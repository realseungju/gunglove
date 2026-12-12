import { choosePlayerBotPlan, chooseTowerRunPlan, makeRng, type PlayerBotKnowledge, type PlayerBotStyle } from './bot';
import { createEnemyScoutState, planEnemyBeats, recordPlayerTurnForScout, revealOpeningMove } from './enemies';
import { acceptOriginMercy, applyRoundStartEffects, cloneFighter, createEnemy, createPlayer, resolveExchange } from './engine';
import {
  calcScaledHeal,
  getCornermanRecovery,
  OPPONENT_ANALYSIS_HP_THRESHOLD,
  resolveActiveRelics,
  type CornermanChoice,
} from './meta';
import { ORIGIN_DUEL_FLOOR } from './originDuel';
import { getAvailablePerkResearch, getResearchBossRetryHp, isResearchBossFloor } from './perkResearch';
import { getTowerBossRelic, getTowerFloorConfig } from './tower';
import type { BeatEvent, GymLevels, MoveId, PerkId, PerkResearchId, RelicId, ResearchRunSetup, TranscendentGymLevels } from './types';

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
  equippedRelic: RelicId | null;
  absorbedRelics: RelicId[];
  gym: GymLevels;
  transcendence: TranscendentGymLevels;
  playerStyle?: PlayerBotStyle;
  knowledge?: PlayerBotKnowledge;
  researchRun?: ResearchRunSetup;
  researchBalance?: 'existing' | 'relief' | 'checkpoint';
  allowOriginMercy?: boolean;
  observeTurn?: (floor: number, plan: readonly MoveId[], events: readonly BeatEvent[]) => void;
}

interface TowerArrival {
  hp: number;
  maxHp: number;
  cleared: boolean;
  unassisted: boolean;
  turns: number;
  attempts: number;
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
  const allowOriginMercy = options.allowOriginMercy ?? Boolean(options.researchBalance);

  for (let floor = options.startFloor; floor <= options.endFloor; floor++) {
    const balance = options.researchBalance;
    const config = getTowerFloorConfig(floor, undefined, balance === 'relief' || balance === 'checkpoint');
    let enemy = createEnemy(config.archetype);
    applyRoundStartEffects(player, enemy, config.mutators, relics, transcendence);
    const arrival: TowerArrival = {
      hp: player.hp, maxHp: player.maxHp, cleared: false, unassisted: false,
      turns: 0, attempts: 0, hpLost: 0, researchUsed: [],
    };
    arrivals.set(floor, arrival);

    // A finite sample of the unlimited in-game checkpoint. Every variant gets the same Origin mercy.
    const attemptLimit = balance === 'checkpoint' && isResearchBossFloor(floor) ? 5 : 1;
    const checkpointPlayer = player;
    const checkpointEnemy = enemy;
    for (let attempt = 0; attempt < attemptLimit && !arrival.cleared; attempt++) {
      arrival.attempts++;
      if (attempt > 0) {
        player = cloneFighter(checkpointPlayer);
        player.hp = getResearchBossRetryHp(player);
        enemy = cloneFighter(checkpointEnemy);
      }
      const scout = createEnemyScoutState(4 + attempt);
      let lastExchange: BeatEvent[] = [];
      let mercyUsed = false;
      for (let turn = 1; turn <= 35; turn++) {
        // Keep streams paired by floor, attempt and turn, even if prior fights consume different draws.
        const turnSeed = seed + floor * 83_011 + turn * 1_009 + attempt * 1_931_281;
        if ((player.overdrive ?? 0) >= 100) player.overdriveActive = true;
        const enemyPlan = planEnemyBeats(
          config.archetype, enemy, player, turn, makeRng(turnSeed), scout, config.mutators,
        );
        if (turn === 1 && floor !== options.startFloor && cornerChoice === 'scout' && revealOpeningMove(enemyPlan)) {
          opponentAnalyses++;
        }
        const readyResearch = getAvailablePerkResearch(options.researchRun, perks, player.usedPerkResearch);
        const plan = options.playerStyle
          ? choosePlayerBotPlan(
            options.playerStyle, player, enemy, enemyPlan, gym, perks, lastExchange,
            makeRng(turnSeed + 297_173), readyResearch, options.knowledge,
          )
          : chooseTowerRunPlan(player, enemy, enemyPlan, gym);
        const result = resolveExchange(
          player, enemy, plan, enemyPlan.map((beat) => beat.move), perks,
          enemyPlan.map((beat) => Boolean(beat.isFeint)), makeRng(turnSeed + 973_781),
          gym, relics, config.mutators, floor, transcendence, readyResearch,
        );

        options.observeTurn?.(floor, plan, result.events);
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
        enemy = result.enemy;
        lastExchange = result.events;
        arrival.turns++;
        if (allowOriginMercy && floor === ORIGIN_DUEL_FLOOR && result.winner === 'enemy' && !mercyUsed) {
          acceptOriginMercy(player, enemy);
          mercyUsed = true;
          continue;
        }
        if (result.winner) {
          arrival.cleared = result.winner === 'player';
          arrival.unassisted = arrival.cleared && !mercyUsed && !player.relicChronosUsed;
          break;
        }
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
