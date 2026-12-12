import { choosePlayerBotPlan, chooseTowerRunPlan, makeRng, type PlayerBotStyle } from './bot';
import { createEnemyScoutState, planEnemyBeats, recordPlayerTurnForScout, revealOpeningMove } from './enemies';
import { applyRoundStartEffects, createEnemy, createPlayer, resolveExchange } from './engine';
import {
  calcScaledHeal,
  getCornermanRecovery,
  OPPONENT_ANALYSIS_HP_THRESHOLD,
  resolveActiveRelics,
  type CornermanChoice,
} from './meta';
import { getAvailablePerkResearch } from './perkResearch';
import { getTowerBossRelic, getTowerFloorConfig } from './tower';
import type { BeatEvent, GymLevels, PerkId, PerkResearchId, RelicId, ResearchRunSetup, TranscendentGymLevels } from './types';

export type TowerRecoveryPolicy =
  | 'legacy'
  | 'no-skip-heal'
  | 'opponent-analysis'
  | 'analysis-with-recovery'
  | 'situational-analysis';

export interface TowerRunOptions {
  startFloor: number;
  endFloor: number;
  startHp: number;
  perks: PerkId[];
  equippedRelic: RelicId;
  absorbedRelics: RelicId[];
  gym: GymLevels;
  transcendence: TranscendentGymLevels;
  playerStyle?: PlayerBotStyle;
  researchRun?: ResearchRunSetup;
}

interface TowerArrival {
  hp: number;
  maxHp: number;
  cleared: boolean;
  unassisted: boolean;
  turns: number;
  hpLost: number;
  researchUsed: PerkResearchId[];
}

/** Models an established five-perk build that declines every new perk and rests at altars. */
export function simulateTowerRun(
  options: TowerRunOptions,
  seed: number,
  policy: TowerRecoveryPolicy,
) {
  const { perks, gym, transcendence, equippedRelic } = options;
  const absorbed = [...options.absorbedRelics];
  const relicCap = 3 + transcendence.relic_resonance;
  let relics = resolveActiveRelics(equippedRelic, absorbed, relicCap);
  let player = { ...createPlayer(perks), hp: options.startHp, maxHp: options.startHp };
  const arrivals = new Map<number, TowerArrival>();
  let cornerChoice: CornermanChoice = 'heal';
  let opponentAnalyses = 0;

  for (let floor = options.startFloor; floor <= options.endFloor; floor++) {
    const config = getTowerFloorConfig(floor);
    let enemy = createEnemy(config.archetype);
    applyRoundStartEffects(player, enemy, config.mutators, relics, transcendence);
    const arrival: TowerArrival = { hp: player.hp, maxHp: player.maxHp, cleared: false, unassisted: false, turns: 0, hpLost: 0, researchUsed: [] };
    arrivals.set(floor, arrival);

    const scout = createEnemyScoutState(4);
    let lastExchange: BeatEvent[] = [];
    for (let turn = 1; turn <= 35; turn++) {
      // Keep future floor/turn streams paired even when strategies change this turn's random draws.
      const turnSeed = seed + floor * 83_011 + turn * 1_009;
      if ((player.overdrive ?? 0) >= 100) player.overdriveActive = true;
      const enemyPlan = planEnemyBeats(
        config.archetype, enemy, player, turn, makeRng(turnSeed), scout, config.mutators,
      );
      if (turn === 1 && floor !== options.startFloor && cornerChoice === 'scout' && revealOpeningMove(enemyPlan)) {
        opponentAnalyses++;
      }
      const readyResearch = getAvailablePerkResearch(options.researchRun, perks, player.usedPerkResearch);
      const plan = options.playerStyle
        ? choosePlayerBotPlan(options.playerStyle, player, enemy, enemyPlan, gym, perks, lastExchange, makeRng(turnSeed + 297_173), readyResearch)
        : chooseTowerRunPlan(player, enemy, enemyPlan, gym);
      const result = resolveExchange(
        player, enemy, plan, enemyPlan.map((beat) => beat.move), perks,
        enemyPlan.map((beat) => Boolean(beat.isFeint)), makeRng(turnSeed + 973_781),
        gym, relics, config.mutators, floor, transcendence, readyResearch,
      );

      recordPlayerTurnForScout(scout, plan);
      let bonusReveals = 0;
      for (const event of result.events) {
        if (event.actor === 'enemy') scout.seenMoves.add(event.move);
        if (
          (event.actor === 'enemy' && (event.type === 'attack_dodged' || event.type === 'attack_whiff')) ||
          (event.actor === 'player' && event.type === 'guard_break')
        ) bonusReveals++;
      }
      scout.bonusReveals = Math.min(2, bonusReveals);
      player = result.player;
      arrival.turns = turn;
      enemy = result.enemy;
      lastExchange = result.events;
      if (result.winner) {
        arrival.cleared = result.winner === 'player';
        arrival.unassisted = arrival.cleared && !result.player.relicChronosUsed;
        break;
      }
    }
    arrival.hpLost = Math.max(0, arrival.hp - player.hp);
    arrival.researchUsed = getAvailablePerkResearch(options.researchRun, perks)
      .filter((id) => player.usedPerkResearch?.[id]);
    if (!arrival.cleared || floor === options.endFloor) break;

    const bossRelic = getTowerBossRelic(floor);
    if (bossRelic && !absorbed.includes(bossRelic)) {
      const overflow = relics.length >= relicCap;
      absorbed.push(bossRelic);
      relics = resolveActiveRelics(equippedRelic, absorbed, relicCap);
      if (overflow) player.hp = Math.min(player.maxHp, player.hp + calcScaledHeal(player.maxHp, 0.25, 6));
    }
    if (floor === 100) {
      // Entering 101F from the victory screen carries the build and refills HP with a fresh fighter.
      player = { ...createPlayer(perks), maxHp: player.maxHp, hp: player.maxHp };
      cornerChoice = 'heal';
      continue;
    }
    if (config.isAltarAfter) player.hp = player.maxHp;

    const restoredMaxHp = player.maxHp + (player.reaperMaxHpEroded ?? 0);
    const scoutRecovery = getCornermanRecovery('scout', restoredMaxHp);
    const analyzeAtGate =
      policy === 'opponent-analysis' ||
      policy === 'analysis-with-recovery' ||
      (policy === 'situational-analysis' &&
        player.hp + scoutRecovery.healing >= restoredMaxHp * OPPONENT_ANALYSIS_HP_THRESHOLD);
    const scanBeforeBoss = analyzeAtGate && (floor === 139 || floor === 149);
    const hpRatio = player.hp / player.maxHp;
    cornerChoice = scanBeforeBoss ? 'scout' : hpRatio < 0.7 ? 'heal' : 'tune';
    const recovery = getCornermanRecovery(cornerChoice, restoredMaxHp, transcendence.iron_heart);
    const recoveryHp = scanBeforeBoss && policy === 'opponent-analysis' ? 0 : recovery.healing;
    const legacySkipHeal = policy === 'legacy' ? calcScaledHeal(restoredMaxHp, 0.1, 4) : 0;
    const overdrive = Math.min(100, player.overdrive ?? 0);
    player = {
      ...createPlayer(perks),
      hp: Math.min(recovery.maxHp, player.hp + recoveryHp + legacySkipHeal),
      maxHp: recovery.maxHp,
      overdrive,
    };
  }
  return { arrivals, opponentAnalyses };
}
