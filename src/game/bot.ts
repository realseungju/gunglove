import { METATRON_OVERLOAD_HOOK_REACH } from './abyssGatekeepers';
import { getAbyssSpecialist, isAbyssSpecialistMove } from './abyssSpecialists';
import {
  createEnemyScoutState,
  LEAGUES,
  planEnemyBeats,
  recordPlayerTurnForScout,
} from './enemies';
import {
  applyRoundStartEffects,
  canAffordMoveAt,
  createEnemy,
  createPlayer,
  isAresLavaTile,
  projectAmmoTimeline,
  resolveExchange,
} from './engine';
import { calcTuneMaxHpGain, CORNER_TUNE_FLAT_HEAL, createZeroGymLevels, getCheckpointStarterMaxHp } from './meta';
import {
  getEffectiveMoveStats, MOVES, PLAYER_ATTACK_MOVES, PLAYER_FOOTWORK_MOVES, RING_MAX, RING_MIN,
} from './moves';
import {
  fusePerks,
  getAvailableFusions,
  getFusionHintForCandidate,
  hasPerk,
  MAX_PERK_SLOTS,
  pickRandomPerks,
} from './perks';
import { getRealmForFloor, getTowerFloorConfig } from './tower';
import type {
  BeatEvent,
  FighterState,
  GymLevels,
  LeagueId,
  MoveId,
  PerkId,
  PerkResearchId,
  PlannedBeat,
  RelicId,
  TranscendentGymLevels,
} from './types';

export type BotStrategy = 'cross_slip_cheese' | 'jab_combo' | 'infighter' | 'smart_reader';

export interface StrategyReport {
  strategy: BotStrategy;
  runs: number;
  clearRate: number;
  avgTurns: number;
  roundWinRates: number[]; // R1..R5
}

export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function buildPlanByPreference(
  player: FighterState,
  prefsByBeat: MoveId[][],
  enemyPlan: PlannedBeat[],
  gymLevels?: GymLevels,
  hackedMove?: MoveId | null,
): MoveId[] {
  const plan: MoveId[] = [];
  for (let b = 0; b < 3; b++) {
    const prefs = prefsByBeat[b] ?? ['step_in', 'backstep'];
    let picked: MoveId = 'step_in';
    for (const m of prefs) {
      if (m === hackedMove) continue;
      if (
        canAffordMoveAt(
          player.ammo,
          player.maxAmmo,
          plan,
          m,
          enemyPlan,
          gymLevels,
          Boolean(player.overdriveActive && (player.overdrive ?? 0) >= 100),
        )
      ) {
        picked = m;
        break;
      }
    }
    plan.push(picked);
  }
  return plan;
}

function getVisibleMove(beat: PlannedBeat): MoveId | null {
  if (beat.hidden) return null;
  return beat.isFeint && !beat.feintRevealed ? beat.displayMove ?? beat.move : beat.move;
}

export const PLAYER_BOT_STYLES = ['pressure', 'outbox', 'counter', 'rookie', 'careful', 'combo', 'reader'] as const;
export type PlayerBotStyle = typeof PLAYER_BOT_STYLES[number];
export const PLAYER_BOT_KNOWLEDGE = ['unfamiliar', 'adaptive', 'oracle'] as const;
export type PlayerBotKnowledge = typeof PLAYER_BOT_KNOWLEDGE[number];

const PLAYER_STYLE_WEIGHTS: Record<PlayerBotStyle, Partial<Record<MoveId, number>>> = {
  pressure: { jab: 2.2, cross: 0, upper: 1.6, hook: 2, step_in: 1.5, backstep: 0, slip: 0.2 },
  outbox: { jab: 0.9, cross: 2.2, upper: 0.8, hook: 0.1, step_in: 0, backstep: 1.6, slip: 0.4 },
  counter: { jab: 1.2, cross: 1, upper: 1, hook: 1, step_in: 0.7, backstep: 0.4, slip: 1.8 },
  rookie: { jab: 3, cross: 0.4, upper: 0.2, hook: 0.2, step_in: 1.2, backstep: 0.5, slip: -0.4 },
  careful: { jab: 1, cross: 1.2, upper: 0.1, hook: 0.7, step_in: 0.2, backstep: 1.7, slip: 1.1 },
  combo: { jab: 2.4, cross: 0.6, upper: 1.6, hook: 1.6, step_in: 1.3, backstep: 0, slip: 0.1 },
  reader: { jab: 1, cross: 1, upper: 0.8, hook: 1.2, step_in: 0.5, backstep: 0.5, slip: 0.4 },
};

const PLAYER_BOT_MOVES = [...PLAYER_ATTACK_MOVES, ...PLAYER_FOOTWORK_MOVES];

/** Simulates a player's read from the telegraph and last exchange, using the UI's ammo projection. */
export function choosePlayerBotPlan(
  style: PlayerBotStyle,
  player: FighterState,
  enemy: FighterState,
  enemyPlan: PlannedBeat[],
  gym: GymLevels,
  perks: PerkId[],
  lastExchange: readonly BeatEvent[],
  rng: () => number,
  research: readonly PerkResearchId[] = [],
  knowledge?: PlayerBotKnowledge,
): MoveId[] {
  const plan: MoveId[] = [];
  let playerPos = player.pos;
  let enemyPos = enemy.pos;
  let marked = enemy.markStacks > 0;
  let shielded = enemy.shield > 0;
  let counterReady = player.counterReady;
  const overdrive = Boolean(player.overdriveActive && (player.overdrive ?? 0) >= 100);
  const rookie = style === 'rookie';
  const careful = style === 'careful';
  const combo = style === 'combo';
  const readsWeakness = knowledge === undefined ? style === 'reader' : knowledge !== 'unfamiliar';
  const readsTells = !rookie || knowledge !== undefined;
  const observations = knowledge === 'unfamiliar' ? [] : lastExchange;
  const isArk = knowledge !== 'unfamiliar' && getRealmForFloor(enemy.abyssFloor)?.id === 'ark';
  const avoidRepeats = isArk && (readsWeakness || !rookie || observations.some(event =>
    event.bonusTags.includes('⚖️ 신벌 · 반복 행동 무효')));
  // Only the chooser receives revealed beats. The exchange still resolves the original feints.
  const planningBeats = knowledge === 'oracle'
    ? enemyPlan.map(beat => ({ ...beat, hidden: false, feintRevealed: true }))
    : enemyPlan;
  const observedMoves = readsWeakness ? planningBeats.map(getVisibleMove) : [];
  const tracksDragon = Boolean(knowledge && readsWeakness && enemy.spriteId === 'bahamut');
  const counterBeat = observedMoves.indexOf('origin_counter_jab');
  const haloOpening = enemy.finaleOpening === 'metatron' ? 2 : enemy.metatronAftershock ? 1 : 0;
  const lowHp = player.hp / player.maxHp < 0.35;
  const stalled = observations.length > 0 && !observations.some(event =>
    event.actor === 'player' && event.type === 'attack_hit' && event.damage > 0);
  const recentPressure = observations.filter(event => event.actor === 'enemy' &&
    (event.type === 'attack_hit' || event.type === 'attack_whiff' || event.type === 'attack_dodged')).length >= 2;

  for (const [beatIndex, beat] of planningBeats.entries()) {
    const visibleMove = readsTells ? getVisibleMove(beat) : null;
    const visible = visibleMove ? MOVES[visibleMove] : null;
    const distance = enemyPos - playerPos;
    const closeOnTell = Math.max(1, distance - (visible?.advanceBefore ?? 0));
    const threatened = visible?.kind === 'attack' &&
      closeOnTell >= visible.minRange && closeOnTell <= visible.maxRange;
    const guessedThreat = readsTells && !visible && recentPressure && distance <= 3;
    const projectedAmmo = projectAmmoTimeline(player.ammo, player.maxAmmo, plan, planningBeats, gym, overdrive, research)
      .at(-1) ?? player.ammo;
    const reversed = enemy.tempoReversedBeat === beatIndex;
    const movesUntilCounter = counterBeat > beatIndex ? observedMoves.slice(beatIndex, counterBeat) : [];
    const distanceBeforeCounter = movesUntilCounter.reduce((gap, move) =>
      move ? gap - MOVES[move].advanceBefore + MOVES[move].recoilAfter : gap, distance);
    const openForFollowUp = (beatIndex < haloOpening || (beatIndex === 0 && enemy.finaleOpening === 'origin'))
      && !plan.some(move => MOVES[move].kind === 'attack');
    const previousMove = plan.at(-1);
    let bestMove: MoveId = 'step_in';
    let bestScore = -Infinity;

    for (const move of PLAYER_BOT_MOVES) {
      const stats = getEffectiveMoveStats(move, perks, true, undefined, Boolean(enemy.rangeInverted));
      if (move === enemy.hackedMove || move === enemy.abyssLockedMove ||
          (avoidRepeats && plan.includes(move)) || (!overdrive && stats.ammoCost > projectedAmmo)) continue;

      let score = (PLAYER_STYLE_WEIGHTS[style][move] ?? 0) + rng() * (rookie ? 3.1 : 2.2);
      const followsSameMove = previousMove === move || (beatIndex === 0 && player.lastMove === move);
      if (followsSameMove && !rookie) score -= 1.1;

      if (stats.kind === 'attack') {
        const actsFirst = visible
          ? (reversed ? stats.speed <= visible.speed : stats.speed >= visible.speed)
          : readsTells && beat.hintKind === 'heavy' && !reversed && stats.speed > 2;
        const approach = actsFirst ? distance : closeOnTell;
        const advance = Math.min(stats.advanceBefore, enemyPos - playerPos - 1);
        const stepsToShot = Math.max(1, approach - advance);
        const min = move === 'cross' && previousMove === 'jab' ? 1 : stats.minRange;
        const max = move === 'cross' && marked && !enemy.rangeInverted ? 5 : stats.maxRange;
        const extraReach = readsWeakness && openForFollowUp && beatIndex < haloOpening && move === 'hook'
          ? METATRON_OVERLOAD_HOOK_REACH : 0;
        const gap = Math.max(0, min - stepsToShot, stepsToShot - max - extraReach);
        score += gap === 0 ? 3 + stats.damage * 0.4 : -3 * gap;
        if (move === 'hook' && (shielded || visibleMove === 'guard')) score += 3;
        if (gap === 0 && stalled) score += 1;
        if (gap === 0 && counterReady) score += 2.4;
        if (gap === 0 && threatened && actsFirst) score += 0.9;
        if (gap === 0 && threatened && visible?.interruptible && actsFirst) score += 2;
        if (gap === 0 && move === 'hook' && previousMove === 'jab') score += 1.4;
        if (careful && !overdrive && projectedAmmo === stats.ammoCost && !counterReady && !stalled) score -= 2.8;
        if (combo && gap === 0) {
          if (previousMove === 'jab' && move !== 'jab') score += 3.5;
          if (previousMove === 'hook' && move === 'upper') score += 4.5;
          if (move === 'jab' && beatIndex < 2 && !overdrive && projectedAmmo >= 3) score += 1.6;
        }
        if (readsWeakness && gap === 0) {
          if (visible?.interruptible && actsFirst && stepsToShot <= 2) score += 5;
          if (openForFollowUp || (visibleMove === 'origin_counter_jab' && distance >= 3 && advance === 0)) score += 5.5;
          if (knowledge && visibleMove === 'mummy_bind' && actsFirst && stepsToShot >= 3) score += 7;
          if (tracksDragon) {
            if (move === 'hook' && (visibleMove === 'dragon_scales' || shielded) && !enemy.dragonScaleLockTurns) score += 7;
            if (move === 'upper' && (enemy.abyssBossOpening === 'core' || previousMove === 'hook')) score += 6;
            if (shielded && (move === 'jab' || move === 'cross')) score -= 3;
          }
        }
        if (gap === 0 && move === 'cross' && marked) score += 0.7;
        if (lowHp && threatened && !actsFirst) score -= 1.7;
      } else if (move === 'slip') {
        score += threatened ? (visible?.speed === 4 ? 3.7 : 4.8) : guessedThreat ? 2.3 : -2;
        if (lowHp && (threatened || guessedThreat)) score += 1.5;
        if (projectedAmmo <= 1 && threatened) score += 1;
        if (plan.includes('slip')) score -= 1.8;
      } else if (move === 'step_in') {
        score += distance >= 4 ? 4 : distance >= 2 ? 1.5 : -1.8;
        if (stalled && distance >= 3 && !threatened) score += 1.2;
        if (projectedAmmo <= 1 && !overdrive) score += 2.5;
      } else {
        score += distance <= 2 ? 2.2 : -0.7;
        if (playerPos === RING_MIN) score -= 4;
        if (projectedAmmo <= 1 && !overdrive) score += 2;
        if (threatened && closeOnTell + 1 > visible.maxRange && playerPos > RING_MIN) score += 2.5;
        if (stalled && !threatened) score -= 1;
      }

      if (careful && move === 'backstep' && playerPos > RING_MIN && projectedAmmo <= 2 && !overdrive) score += 4;
      if (careful && move === 'slip' && (!threatened || visible?.unslippable)) score -= 5;
      if (readsWeakness && move === 'slip' && visible?.unslippable) score -= 8;
      if (readsWeakness && move === 'backstep' && playerPos > RING_MIN &&
          ((movesUntilCounter.length > 0 && distanceBeforeCounter < 3) ||
            (visibleMove === 'origin_counter_jab' && distance === 2))) score += 8;
      if (readsWeakness && move === 'step_in' && observedMoves[beatIndex + 1] === 'judgment_ray' && distance >= 3) score += 5;

      if (tracksDragon && move === 'step_in' && ((distance >= 3 && shielded) ||
          (distance === 2 && visibleMove === 'dragon_breath'))) score += 5;
      if (knowledge && readsWeakness && visibleMove === 'origin_counter_jab' && distance >= 3 &&
          distance - stats.advanceBefore < 3) score -= 8;

      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    const picked = MOVES[bestMove];
    plan.push(bestMove);
    playerPos = Math.min(enemyPos - 1, playerPos + picked.advanceBefore);
    if (visible) enemyPos = Math.max(playerPos + 1, enemyPos - visible.advanceBefore);
    playerPos = Math.max(RING_MIN, playerPos - picked.recoilAfter);
    if (visible) enemyPos = Math.min(RING_MAX, enemyPos + visible.recoilAfter);
    const inCloseRange = enemyPos - playerPos <= 2;
    if (tracksDragon && visibleMove === 'dragon_scales' && !enemy.dragonScaleLockTurns) shielded = true;
    if (bestMove === 'hook' && inCloseRange) shielded = false;
    if (bestMove === 'jab' && distance <= 4) marked = true;
    if (bestMove === 'cross') marked = false;
    if (picked.kind === 'attack') counterReady = false;
    if (bestMove === 'slip' && (threatened || guessedThreat)) counterReady = true;
  }
  return plan;
}

function chooseGatekeeperPlan(
  player: FighterState,
  enemy: FighterState,
  enemyPlan: PlannedBeat[],
  gymLevels: GymLevels,
): MoveId[] {
  const ramses = enemy.spriteId === 'ramses' || enemy.spriteId === 'anubis_guard'
    || getAbyssSpecialist(enemy.spriteId)?.realm === 'pharaoh';
  const plan: MoveId[] = [];
  let playerPos = player.pos;
  let enemyPos = enemy.pos;
  let shielded = enemy.shield > 0 || (!ramses && !enemy.dragonScaleLockTurns);
  let advanced = false;
  let marked = enemy.markStacks > 0;
  const overdrive = Boolean(player.overdriveActive && (player.overdrive ?? 0) >= 100);

  for (const [beatIndex, beat] of enemyPlan.entries()) {
    const enemyMove = getVisibleMove(beat);
    const distance = enemyPos - playerPos;
    const canRetreat = playerPos > RING_MIN;
    const nearOppositeCorners = playerPos <= 2 && enemyPos === RING_MAX;
    const activeGuard = enemyMove === 'sarcophagus_guard' || enemyMove === 'dragon_scales';
    const moveInRange = (move: MoveId) =>
      distance >= MOVES[move].minRange && distance <= MOVES[move].maxRange;
    let preferences: MoveId[];

    if (ramses) {
      if (enemyMove === 'mummy_bind' && moveInRange('mummy_bind')) {
        // One step at the edge can defeat the pull. Closer in, weave it.
        const canOutrangePull =
          distance === 4 && canRetreat && !nearOppositeCorners && !(beatIndex === 0 && player.sandSlowed);
        const canCutPull = enemy.spriteId === 'ramses' && distance === 4 && !advanced &&
          !(beatIndex === 0 && player.sandSlowed);
        preferences = canCutPull ? ['jab', 'backstep', 'slip'] : canOutrangePull ? ['backstep', 'slip'] : ['slip', 'backstep'];
      } else if (enemyMove === 'solar_obelisk' && moveInRange('solar_obelisk')) {
        preferences = distance === 5 && canRetreat && !nearOppositeCorners
          ? ['backstep', 'slip']
          : ['slip', 'step_in'];
      } else if (distance <= 2) {
        preferences = (activeGuard || shielded) && (distance === 2 || beatIndex < 2)
          ? ['hook', 'backstep']
          : canRetreat ? ['backstep', 'hook'] : ['hook', 'upper', 'backstep'];
      } else if (distance <= 4) {
        // Keep space to move through the floor's end-of-turn wind.
        preferences = distance === 4 && nearOppositeCorners && !advanced
          ? ['jab', 'step_in']
          : ['cross', 'step_in'];
      } else {
        preferences = distance === 5 && marked ? ['cross', 'step_in'] : ['step_in'];
      }
    } else if (enemyMove === 'tail_whip' && moveInRange('tail_whip')) {
      preferences = ['slip', 'hook'];
    } else if (distance >= 3 || (enemyMove === 'dragon_breath' && distance === 2)) {
      preferences = ['step_in'];
    } else if (shielded || activeGuard) {
      preferences = ['hook', 'backstep'];
    } else if (distance === 2) {
      preferences = ['step_in', 'upper', 'hook'];
    } else {
      preferences = ['upper', 'hook', 'step_in'];
    }

    const picked = preferences.find((move) =>
      canAffordMoveAt(player.ammo, player.maxAmmo, plan, move, enemyPlan, gymLevels, overdrive),
    ) ?? (ramses ? 'backstep' : 'step_in');
    plan.push(picked);

    if ((picked === 'step_in' || picked === 'jab') && (!ramses || !advanced)) {
      playerPos = Math.min(enemyPos - 1, playerPos + 1);
      advanced = true;
      if (picked === 'jab') marked = true;
    }
    if (picked === 'cross' || picked === 'backstep') {
      playerPos = Math.max(RING_MIN, playerPos - 1);
      if (picked === 'cross') marked = false;
    }
    if (enemyMove === 'backstep') enemyPos = Math.min(RING_MAX, enemyPos + 1);
    if (enemyMove === 'step_in') enemyPos = Math.max(playerPos + 1, enemyPos - 1);
    if (picked === 'upper') enemyPos = Math.min(RING_MAX, enemyPos + 1);

    if (activeGuard) shielded = true;
    if (picked === 'hook' && distance <= 2) shielded = false;
  }
  return plan;
}

function chooseBotPlan(
  strategy: BotStrategy,
  player: FighterState,
  enemy: FighterState,
  enemyPlan: PlannedBeat[],
  gymLevels?: GymLevels,
): MoveId[] {
  const dist = Math.abs(enemy.pos - player.pos);

  if (strategy === 'cross_slip_cheese') {
    if (dist <= 1) {
      return buildPlanByPreference(
        player,
        [
          ['backstep', 'slip'],
          ['cross', 'slip', 'backstep'],
          ['slip', 'backstep'],
        ],
        enemyPlan,
      );
    }
    return buildPlanByPreference(
      player,
      [
        ['cross', 'slip', 'backstep'],
        ['slip', 'cross', 'backstep'],
        ['cross', 'slip', 'backstep'],
      ],
      enemyPlan,
    );
  }

  if (strategy === 'jab_combo') {
    if (dist >= 4) {
      return buildPlanByPreference(
        player,
        [
          ['step_in'],
          ['jab', 'step_in'],
          ['cross', 'upper', 'backstep'],
        ],
        enemyPlan,
      );
    }
    return buildPlanByPreference(
      player,
      [
        ['jab', 'step_in'],
        ['cross', 'upper', 'hook', 'step_in'],
        ['step_in', 'backstep'],
      ],
      enemyPlan,
    );
  }

  if (strategy === 'infighter') {
    if (dist >= 3) {
      return buildPlanByPreference(
        player,
        [
          ['step_in'],
          ['upper', 'step_in'],
          ['hook', 'jab', 'step_in'],
        ],
        enemyPlan,
      );
    }
    return buildPlanByPreference(
      player,
      [
        ['upper', 'hook', 'step_in'],
        ['hook', 'jab', 'step_in'],
        ['step_in', 'backstep'],
      ],
      enemyPlan,
    );
  }

  // smart_reader: actively counters each boss's unique gimmick (honestly reading displayMove & hints!)
  const plan: MoveId[] = [];
  let simDist = dist;
  let simPlayerPos = player.pos;
  let simEnemyShield = enemy.shield;
  let simAirborne = Boolean(enemy.airborne);
  const hacked = enemy.hackedMove ?? null;

  for (let b = 0; b < 3; b++) {
    const eBeat = enemyPlan[b];
    const eMove = getVisibleMove(eBeat);
    const eDef = eMove ? MOVES[eMove] : null;
    const prevMove = b > 0 ? plan[b - 1] : null;

    let prefs: MoveId[];

    if (eMove === 'joker_trap') {
      // Phantom Joker trap: NEVER attack into it! Slip/Backstep/Step-in triggers -4 backfire!
      prefs = ['slip', 'backstep', 'step_in'];
    } else if (eMove === 'emperor_decree') {
      // Magnum Emperor 6th Golden Bullet: interrupt at 1~2 tiles with Hook/Upper/Jab for -6 backfire!
      prefs =
        simDist <= 2
          ? ['hook', 'upper', 'jab', 'step_in']
          : simDist === 3
            ? ['jab', 'step_in', 'hook']
            : ['step_in', 'jab', 'hook'];
    } else if (eMove === 'tidal_wave') {
      // Leviathan Tsunami (2~5 unslippable): dive to dist 1 safe zone!
      prefs = simDist <= 1 ? ['jab', 'hook', 'upper'] : ['step_in', 'jab', 'hook'];
    } else if ((enemy.stealthGlitchTiles?.length ?? 0) > 0) {
      // Zero-Day Stealth Glitch: scan & shatter with Jab/Cross!
      prefs = ['jab', 'cross', 'step_in', 'backstep'];
    } else if (enemy.spriteId === 'prometheus' && (player.solarHeat ?? 0) >= 2 && b === 0) {
      // Prometheus Solar Heat >= 2: cool down via backstep/slip for +3 Solar Blast!
      prefs = ['backstep', 'slip', 'jab'];
    } else if (enemy.rangeInverted) {
      // Alpha & Omega P1 inverted ranges (Upper/Hook 3~5, Cross 1~2)
      prefs =
        simDist >= 3
          ? ['upper', 'hook', 'jab', 'backstep']
          : ['cross', 'jab', 'backstep', 'slip'];
    } else if (eMove === 'magnum_barrage') {
      // Unslippable bullet storm! Must dive into 1~2 tiles and interrupt with speed >= 2 strikes!
      prefs =
        simDist <= 2
          ? prevMove === 'jab'
            ? ['hook', 'upper', 'jab', 'step_in']
            : ['jab', 'hook', 'step_in']
          : simDist === 3
            ? ['jab', 'step_in'] // advancing Jab closes 3->2 at speed 3 and interrupts!
            : ['step_in', 'jab'];
    } else if (
      simEnemyShield > 0 &&
      eMove !== 'flow_step' &&
      eMove !== 'peekaboo_slip' &&
      eMove !== 'ali_shuffle' &&
      eMove !== 'slip' &&
      eMove !== 'gunkata_parry'
    ) {
      // Shatter persistent shield with Hook immediately when in range!
      prefs = simDist <= 2 ? ['hook', 'step_in', 'upper'] : ['step_in', 'hook', 'jab'];
    } else if (
      eMove === 'guard' ||
      eMove === 'phalanx_march' ||
      eMove === 'shoulder_roll' ||
      eMove === 'rope_a_dope' ||
      eMove === 'peekaboo_step' ||
      eMove === 'mafia_guard' ||
      eMove === 'spin_reload' ||
      eMove === 'iron_shirt' ||
      eMove === 'red_hare_charge' ||
      eMove === 'heavy_plating' ||
      eMove === 'plasma_wall' ||
      eMove === 'ares_aegis' ||
      eMove === 'chrono_freeze' ||
      eMove === 'boiler_guard' ||
      eMove === 'rum_rage' ||
      eMove === 'crimson_mist' ||
      eMove === 'sarcophagus_guard' ||
      eMove === 'dragon_scales'
    ) {
      // Break shields with Hook!
      prefs = simDist <= 2 ? ['hook', 'step_in', 'upper'] : ['step_in', 'jab', 'cross'];
    } else if (eMove === 'splash_missile') {
      // Valkyrie red bombing tiles: step off danger tile OR dive into 1-tile blindspot!
      if (enemy.bombTiles?.includes(simPlayerPos)) {
        const canStepInSafe = simDist >= 2 && !enemy.bombTiles.includes(simPlayerPos + 1);
        prefs = canStepInSafe ? ['step_in', 'backstep', 'jab'] : ['backstep', 'step_in', 'jab'];
      } else {
        prefs = simDist <= 2 ? ['step_in', 'upper', 'jab'] : ['jab', 'cross', 'step_in'];
      }
    } else if (enemy.spriteId === 'valkyrie' && (simAirborne || eMove === 'booster_jump')) {
      // Shoot down hovering Valkyrie with ranged Jab/Cross (+2 dmg & Exposed!) — never melee Hook/Upper!
      prefs = simDist <= 4 ? ['jab', 'cross', 'step_in'] : ['step_in', 'cross', 'jab'];
    } else if (enemy.spriteId === 'tesla' && enemy.shockTiles?.includes(simPlayerPos) && b === 0) {
      // Move off Tesla shock tile immediately!
      prefs = simDist >= 2 ? ['step_in', 'backstep'] : ['backstep', 'step_in'];
    } else if (enemy.spriteId === 'kage' && (enemy.cloneStacks ?? 0) > 0) {
      // Target Kage's active random weakness to shatter ALL clones at once!
      const wk = enemy.kageWeakness ?? 'hook';
      if (wk === 'counter') {
        prefs =
          prevMove === 'slip'
            ? simDist <= 2
              ? ['upper', 'hook', 'jab', 'cross']
              : ['cross', 'jab', 'step_in']
            : ['slip', 'step_in', 'jab'];
      } else if (wk === 'hook' || wk === 'upper') {
        prefs =
          simDist <= (wk === 'upper' ? 2 : 2)
            ? [wk, 'jab', 'step_in']
            : ['step_in', wk, 'jab'];
      } else if (wk === 'cross') {
        prefs = simDist >= 2 && simDist <= 4 ? ['cross', 'jab', 'step_in'] : ['backstep', 'cross', 'step_in'];
      } else {
        prefs = simDist <= 3 ? ['jab', 'step_in', 'cross'] : ['step_in', 'jab'];
      }
    } else if (enemy.spriteId === 'brutus' && enemy.overheated) {
      // Brutus Overheated (+3 bonus dmg taken!) — unload highest damage attacks!
      prefs = simDist <= 2 ? ['upper', 'hook', 'jab', 'cross'] : ['cross', 'jab', 'step_in'];
    } else if (enemy.spriteId === 'omega_mkx' && enemy.omegaProtocol === 'sniper' && simDist >= 2) {
      // Dive to dist 1 in Sniper protocol for +2 System Error & Exposed!
      prefs = simDist === 2 ? ['jab', 'step_in', 'upper'] : ['step_in', 'jab', 'cross'];
    } else if (enemy.spriteId === 'monk' && enemy.goldenBodyReady && b === 0) {
      // Pop Monk Golden Body with cheap fast Jab before big hits!
      prefs = simDist <= 3 ? ['jab', 'step_in'] : ['step_in', 'jab'];
    } else if (enemy.spriteId === 'brutus' && (enemy.spinUp ?? 0) >= 1) {
      // Reset Brutus spin-up with Hook or knockback Upper/Cross!
      prefs = simDist <= 2 ? ['hook', 'upper', 'jab'] : ['cross', 'step_in', 'jab'];
    } else if (enemy.spriteId === 'ares' && isAresLavaTile(simPlayerPos, enemy.aresLavaDepth ?? 0) && b === 0) {
      // Escape Ares shrinking lava zone immediately!
      prefs = ['step_in', 'jab', 'hook'];
    } else if (enemy.spriteId === 'reaper' && enemy.reaperTiles?.includes(simPlayerPos) && b === 0) {
      // Step off Reaper doom line tile!
      prefs = simDist >= 2 ? ['step_in', 'backstep'] : ['backstep', 'step_in'];
    } else if (enemy.spriteId === 'reaper' && (enemy.reaperDoom ?? 3) <= 1 && eDef?.kind === 'attack') {
      // Rewind Reaper doom countdown by slipping!
      prefs = ['slip', 'hook', 'backstep'];
    } else if (enemy.spriteId === 'musashi' && eMove === 'heaven_cleave') {
      // Clash Musashi's heaven_cleave with Upper/Cross or Slip Counter!
      prefs = simDist <= 2 ? ['upper', 'cross', 'slip'] : ['cross', 'upper', 'slip'];
    } else if (enemy.spriteId === 'musashi' && enemy.musashiStance) {
      // Respect Musashi's Heaven (use hook/upper) vs Earth (use jab/cross) stance!
      prefs =
        enemy.musashiStance === 'heaven'
          ? simDist <= 2
            ? ['hook', 'upper', 'step_in']
            : ['step_in', 'upper', 'hook']
          : simDist >= 2 && simDist <= 4
            ? ['cross', 'jab', 'backstep']
            : ['jab', 'backstep', 'cross'];
    } else if (enemy.spriteId === 'chronos' && enemy.chronosEchoTiles?.includes(simPlayerPos) && b <= 1) {
      // Move off Chronos P2 echo tile before Beat 2 detonation!
      prefs = simDist >= 2 ? ['step_in', 'backstep'] : ['backstep', 'step_in'];
    } else if (enemy.spriteId === 'chronos' && enemy.tempoReversedBeat === b) {
      // Chronos Tempo Reversal: slow moves (cross/upper) strike FIRST!
      prefs = simDist >= 2 && simDist <= 4 ? ['cross', 'upper', 'hook'] : ['upper', 'hook', 'step_in'];
    } else if (eMove === 'gunkata_parry') {
      // Never jab/hook into Wicks' Gun-Kata parry! Punish with Uppercut or Cross, or step out!
      prefs = simDist <= 2 ? ['upper', 'backstep', 'cross'] : ['cross', 'upper', 'step_in'];
    } else if (eMove === 'laser_aim') {
      // Hit Deadshot to break his laser lock immediately!
      prefs = simDist <= 3 ? ['jab', 'cross', 'step_in'] : ['step_in', 'cross', 'jab'];
    } else if (eMove === 'deadeye_snipe') {
      // Dive into 1-tile sniper blindspot if close (especially when aim is locked & unslippable!)
      if (simDist <= 2) {
        prefs = ['step_in', 'jab', 'upper'];
      } else if ((enemy.deadshotAim ?? 0) > 0) {
        prefs = ['step_in', 'jab', 'cross'];
      } else {
        prefs = ['slip', 'step_in', 'jab'];
      }
    } else if (eMove === 'six_reload') {
      // Billy's 6-shot reload leaves him Exposed! Punish hard!
      prefs = simDist <= 2 ? ['upper', 'hook', 'jab'] : ['cross', 'jab', 'step_in'];
    } else if (eMove === 'tommy_burst') {
      // Slipping Rose's Tommy Burst grants a massive +3 ammo bonus!
      prefs = simDist <= 4 ? ['slip', 'backstep', 'jab'] : ['step_in', 'jab'];
    } else if (eMove === 'iaido_stance') {
      // Interrupt Samurai Iaido charge immediately with Hook (shatter bonus!) or fast Jab!
      prefs = simDist <= 2 ? ['hook', 'jab', 'step_in'] : simDist <= 3 ? ['jab', 'step_in'] : ['step_in', 'cross', 'jab'];
    } else if (eMove === 'flow_step' || eMove === 'peekaboo_slip' || eMove === 'ali_shuffle' || eMove === 'slip') {
      // Do NOT attack into dodge stances -> footwork reload!
      prefs = simDist >= 3 ? ['step_in', 'backstep'] : ['backstep', 'step_in'];
    } else if (eMove === 'peekaboo_upper' && simDist <= 2) {
      // Step out of Tyson's 1-tile execution range or slip!
      prefs = ['backstep', 'slip', 'jab'];
    } else if (eDef && eDef.kind === 'attack' && eDef.damage >= 3) {
      prefs =
        simDist <= eDef.maxRange + eDef.advanceBefore
          ? ['slip', 'backstep', 'jab']
          : ['jab', 'cross', 'step_in'];
    } else if (eBeat.hidden && eBeat.hintKind === 'heavy') {
      // Heavy tempo hint (speed 1-2): likely mid/heavy attack -> Slip or Backstep or outspeed!
      prefs = simDist <= 3 ? ['slip', 'backstep', 'jab'] : ['jab', 'step_in', 'cross'];
    } else if (prevMove === 'slip') {
      prefs =
        simDist === 1
          ? ['upper', 'hook', 'jab', 'step_in']
          : simDist === 2
            ? ['cross', 'hook', 'upper', 'jab', 'step_in']
            : simDist <= 4
              ? ['cross', 'jab', 'step_in']
              : ['step_in', 'jab'];
    } else if (prevMove === 'jab') {
      prefs =
        simDist === 1
          ? ['upper', 'hook', 'backstep']
          : simDist === 2
            ? ['cross', 'hook', 'upper', 'step_in']
            : simDist <= 4
              ? ['cross', 'jab', 'step_in']
              : ['step_in', 'cross'];
    } else if (simDist >= 4) {
      prefs = ['step_in', 'jab', 'cross'];
    } else if (simDist === 1) {
      prefs = ['hook', 'upper', 'jab', 'backstep'];
    } else {
      // Against Philosopher, sort preferred attacks by least-adapted first!
      const attacks: MoveId[] =
        enemy.spriteId === 'ali'
          ? ['jab', 'hook', 'step_in', 'backstep']
          : simDist >= 3
            ? ['jab', 'cross', 'step_in', 'hook']
            : ['jab', 'hook', 'upper', 'cross'];
      if (enemy.spriteId === 'philosopher') {
        attacks.sort((a, z) => (enemy.adaptedMoves[a] ?? 0) - (enemy.adaptedMoves[z] ?? 0));
      }
      prefs = [...attacks, 'step_in'];
    }

    const isSteampunkEnemy = enemy.spriteId === 'count_volt' || enemy.spriteId === 'steam_golem'
      || getAbyssSpecialist(enemy.spriteId)?.realm === 'steampunk';
    if (
      isSteampunkEnemy &&
      b === 2 &&
      plan.length === 2 &&
      MOVES[plan[0]].kind === 'attack' &&
      MOVES[plan[1]].kind === 'attack'
    ) {
      // Respect Steampunk Overpressure Boiler law: mix 1 footwork/slip beat instead of 3-attack spam!
      prefs = eMove && MOVES[eMove].kind === 'attack' && !MOVES[eMove].unslippable
        ? ['slip', 'step_in', 'backstep']
        : simDist >= 3
          ? ['step_in', 'backstep']
          : ['backstep', 'step_in'];
    }
    const isDragonEnemy = enemy.spriteId === 'bahamut' || enemy.spriteId === 'drake_knight';
    if (isDragonEnemy && simEnemyShield > 0) {
      // Respect Dragon Scales law: shatter shield with Hook first (Jab/Cross capped to 1 dmg while shield > 0!)
      prefs = simDist <= 2 ? ['hook', 'step_in', 'upper'] : ['step_in', 'hook', 'jab'];
    }
    const isPharaohEnemy = enemy.spriteId === 'ramses' || enemy.spriteId === 'anubis_guard';
    if (isPharaohEnemy && b === 2 && simDist <= 1) {
      // Respect Pharaoh Quicksand law: avoid ending turn at dist 1!
      prefs = ['backstep', 'cross', 'slip'];
    }

    let picked: MoveId = enemy.abyssLockedMove === 'step_in' ? 'backstep' : 'step_in';
    for (const m of prefs) {
      if (m === hacked || m === enemy.abyssLockedMove) continue;
      if (
        canAffordMoveAt(
          player.ammo,
          player.maxAmmo,
          plan,
          m,
          enemyPlan,
          gymLevels,
          Boolean(player.overdriveActive && (player.overdrive ?? 0) >= 100),
        )
      ) {
        picked = m;
        break;
      }
    }
    plan.push(picked);
    if (picked === 'hook' && simDist <= 2) simEnemyShield = 0;
    if ((picked === 'jab' || picked === 'cross') && simAirborne) simAirborne = false;
    if (eMove === 'booster_jump') simAirborne = true;
    if (eMove === 'splash_missile') simAirborne = false;
    if (
      eMove === 'guard' ||
      eMove === 'phalanx_march' ||
      eMove === 'shoulder_roll' ||
      eMove === 'rope_a_dope' ||
      eMove === 'peekaboo_step' ||
      eMove === 'mafia_guard' ||
      eMove === 'spin_reload' ||
      eMove === 'iron_shirt' ||
      eMove === 'red_hare_charge' ||
      eMove === 'heavy_plating' ||
      eMove === 'plasma_wall' ||
      eMove === 'ares_aegis' ||
      eMove === 'chrono_freeze' ||
      eMove === 'boiler_guard' ||
      eMove === 'rum_rage' ||
      eMove === 'crimson_mist' ||
      eMove === 'sarcophagus_guard' ||
      eMove === 'dragon_scales'
    ) {
      if (picked !== 'hook') simEnemyShield = Math.min(3, simEnemyShield + 1);
    }

    if (picked === 'step_in' || picked === 'jab') {
      simDist = Math.max(1, simDist - 1);
      simPlayerPos = Math.min(5, simPlayerPos + 1);
    }
    if (picked === 'backstep' || picked === 'cross') {
      simDist = Math.min(6, simDist + 1);
      simPlayerPos = Math.max(0, simPlayerPos - 1);
    }
    if (eMove === 'peekaboo_step' || eMove === 'red_hare_charge') {
      simDist = Math.max(1, simDist - 2);
    }
    if (eMove === 'parthian_shot' || eMove === 'booster_jump') {
      simDist = Math.min(6, simDist + 2);
    }
    if (
      eMove === 'step_in' ||
      eMove === 'jab' ||
      eMove === 'phalanx_march' ||
      eMove === 'flow_step' ||
      eMove === 'gunkata_parry' ||
      eMove === 'magnum_rush' ||
      eMove === 'blitz_flurry' ||
      eMove === 'butterfly_sting'
    ) {
      simDist = Math.max(1, simDist - 1);
    }
    if (
      eMove === 'backstep' ||
      eMove === 'cross' ||
      eMove === 'ali_shuffle' ||
      eMove === 'rope_a_dope' ||
      eMove === 'laser_aim'
    ) {
      simDist = Math.min(6, simDist + 1);
    }
  }

  return plan;
}

function hasRealmCounterStrategy(enemy: FighterState): boolean {
  const specialistRealm = getAbyssSpecialist(enemy.spriteId)?.realm;
  if (specialistRealm === 'frost' || specialistRealm === 'casino' || specialistRealm === 'abyss' ||
      specialistRealm === 'ark' || specialistRealm === 'void') return true;
  return enemy.spriteId === 'frost_sentinel' || enemy.spriteId === 'freyja' ||
    enemy.spriteId === 'neon_dealer' || enemy.spriteId === 'royal_flush' ||
    enemy.spriteId === 'deep_acolyte' || enemy.spriteId === 'dagon' ||
    enemy.spriteId === 'ark_sentinel' || enemy.spriteId === 'metatron' ||
    enemy.spriteId === 'void_weaver';
}

function chooseOriginDuelPlan(
  player: FighterState, enemy: FighterState, enemyPlan: PlannedBeat[], gym: GymLevels,
): MoveId[] {
  const preferences: MoveId[][] = [];
  let distance = Math.abs(enemy.pos - player.pos);
  let dodged = player.counterReady;
  for (const beat of enemyPlan) {
    const visible = getVisibleMove(beat);
    if (visible === 'slip') {
      preferences.push(distance >= 3 ? ['step_in', 'backstep'] : ['backstep', 'step_in']);
      distance = distance >= 3 ? distance - 1 : distance + 1;
    } else {
      distance = Math.max(1, distance - 1);
      if (!dodged && (distance <= 2 || visible === 'origin_counter')) {
        preferences.push(['slip', 'backstep']);
        dodged = true;
      } else if (distance <= 2) {
        preferences.push(['upper', 'hook', 'jab', 'slip']);
        dodged = false;
      } else {
        preferences.push(['jab', 'cross', 'step_in']);
      }
    }
  }
  return buildPlanByPreference(player, preferences, enemyPlan, gym);
}

function chooseAbyssCounterPlan(
  player: FighterState, enemy: FighterState, enemyPlan: PlannedBeat[], gym: GymLevels,
): MoveId[] {
  const plan: MoveId[] = [];
  let distance = Math.abs(enemy.pos - player.pos);
  let shield = enemy.shield;
  let frost = player.frostStacks ?? 0;
  const overdrive = Boolean(player.overdriveActive && (player.overdrive ?? 0) >= 100);
  const specialistRealm = getAbyssSpecialist(enemy.spriteId)?.realm;
  const isArk = enemy.spriteId === 'ark_sentinel' || enemy.spriteId === 'metatron' || specialistRealm === 'ark';
  const isVoid = enemy.spriteId === 'void_weaver' || specialistRealm === 'void';
  const isFrost = enemy.spriteId === 'freyja' || enemy.spriteId === 'frost_sentinel' || specialistRealm === 'frost';

  for (const beat of enemyPlan) {
    const visible = getVisibleMove(beat);
    const signature = visible !== null && isAbyssSpecialistMove(visible) ? MOVES[visible] : null;
    const heavy = visible === 'whiteout' || visible === 'royal_showdown' || visible === 'abyssal_call' ||
      visible === 'judgment_ray' || visible === 'origin_pulse' || signature?.interruptible;
    const canCounter = visible !== null && MOVES[visible].kind === 'attack' &&
      distance >= MOVES[visible].minRange && distance <= MOVES[visible].maxRange;
    let preferences: MoveId[];
    if (distance > 4) {
      preferences = ['step_in', 'jab', 'backstep', 'slip'];
    } else if (heavy) {
      preferences = distance > 2 ? ['jab', 'cross', 'step_in'] : ['hook', 'jab', 'upper', 'step_in'];
    } else if (signature && !plan.includes('slip') && (!isFrost || frost === 0) &&
        Math.max(1, distance - signature.advanceBefore) >= signature.minRange &&
        distance <= signature.maxRange + signature.advanceBefore) {
      preferences = ['slip', 'jab', 'hook', 'cross', 'step_in'];
    } else if (canCounter && !plan.includes('slip') &&
        (visible === 'tentacle_lash' || visible === 'loaded_chip' || visible === 'star_shard' ||
          (visible === 'ice_lance' && frost === 0))) {
      preferences = ['slip', 'hook', 'jab', 'cross', 'step_in'];
    } else if (distance <= 2 && (shield > 0 || visible === 'guard')) {
      preferences = ['hook', 'jab', 'upper', 'step_in'];
    } else if (distance <= 2 && isVoid && plan.at(-1) === 'jab') {
      preferences = ['hook', 'upper', 'jab', 'step_in'];
    } else if (distance <= 2 && (plan.at(-1) === 'hook' || (isFrost && frost > 0))) {
      preferences = ['upper', 'jab', 'step_in'];
    } else if (distance <= 2) {
      preferences = ['jab', 'hook', 'upper', 'step_in'];
    } else if (canCounter && !isFrost && !plan.includes('slip')) {
      preferences = ['slip', 'cross', 'jab', 'step_in'];
    } else {
      preferences = ['jab', 'cross', 'step_in'];
    }

    const candidates: MoveId[] = [...preferences, 'step_in', 'backstep', 'slip', 'jab', 'hook', 'upper', 'cross'];
    const picked = candidates.find((move) =>
      move !== enemy.hackedMove && move !== enemy.abyssLockedMove && (!isArk || !plan.includes(move)) &&
      canAffordMoveAt(player.ammo, player.maxAmmo, plan, move, enemyPlan, gym, overdrive),
    ) ?? 'step_in';
    plan.push(picked);
    if (isFrost && (picked === 'slip' || picked === 'backstep')) frost = Math.min(2, frost + 1);
    if (isFrost && (picked === 'jab' || picked === 'upper')) frost = 0;
    if (picked === 'step_in' || picked === 'jab') distance = Math.max(1, distance - 1);
    if (picked === 'backstep' || picked === 'cross' || picked === 'upper') distance = Math.min(6, distance + 1);
    if (visible === 'guard') shield = Math.max(1, shield);
    if (picked === 'hook' && distance <= 2) shield = 0;
  }
  return plan;
}

export function chooseTowerRunPlan(
  player: FighterState,
  enemy: FighterState,
  enemyPlan: PlannedBeat[],
  gymLevels: GymLevels,
): MoveId[] {
  if (enemy.spriteId === 'origin') return chooseOriginDuelPlan(player, enemy, enemyPlan, gymLevels);
  if (hasRealmCounterStrategy(enemy)) return chooseAbyssCounterPlan(player, enemy, enemyPlan, gymLevels);
  const specialistRealm = getAbyssSpecialist(enemy.spriteId)?.realm;
  const realmCounter = enemy.spriteId === 'ramses' || enemy.spriteId === 'anubis_guard' ||
    enemy.spriteId === 'bahamut' || enemy.spriteId === 'drake_knight' ||
    specialistRealm === 'pharaoh' || specialistRealm === 'dragon';
  return realmCounter
    ? chooseGatekeeperPlan(player, enemy, enemyPlan, gymLevels)
    : chooseBotPlan('smart_reader', player, enemy, enemyPlan, gymLevels);
}

export function simulateStrategy(
  strategy: BotStrategy,
  runs = 200,
  baseSeed = 42,
  leagueId: LeagueId = 'arena',
  gymLevels: GymLevels = createZeroGymLevels(),
): StrategyReport {
  const roster = LEAGUES[leagueId].enemies;
  let clears = 0;
  let totalTurns = 0;
  const roundWins = roster.map(() => 0);

  for (let i = 0; i < runs; i++) {
    const rng = makeRng(baseSeed + i * 7919);
    const perks: PerkId[] = [];
    let player = createPlayer(perks);
    let runTurns = 0;

    for (let r = 0; r < roster.length; r++) {
      const arch = roster[r];
      let enemy = createEnemy(arch);
      if (r > 0) {
        const nextMaxAmmo = hasPerk(perks, 'drum_mag') ? 6 : 4;
        // Cornerman logic: heal 35% (min +8) if below 70% HP, else tune diminishing maxHp & flat +3 heal
        const needHeal = player.hp < player.maxHp * 0.7;
        const nextMaxHp = needHeal ? player.maxHp : player.maxHp + calcTuneMaxHpGain(player.maxHp);
        const heal = needHeal ? Math.max(8, Math.round(nextMaxHp * 0.35)) : CORNER_TUNE_FLAT_HEAL;
        player = {
          ...createPlayer(perks),
          maxHp: nextMaxHp,
          hp: Math.min(nextMaxHp, player.hp + heal),
          maxAmmo: nextMaxAmmo,
          ammo: nextMaxAmmo,
        };
      }

      const scout = createEnemyScoutState(4);
      let winner: 'player' | 'enemy' | null = null;
      for (let t = 1; t <= 30 && !winner; t++) {
        runTurns += 1;
        if (strategy === 'smart_reader' && (player.overdrive ?? 0) >= 100) {
          player.overdriveActive = true;
        }
        const ePlan = planEnemyBeats(arch, enemy, player, t, rng, scout);
        const pPlan = chooseBotPlan(strategy, player, enemy, ePlan, gymLevels);
        const res = resolveExchange(
          player,
          enemy,
          pPlan,
          ePlan.map((b) => b.move),
          perks,
          ePlan.map((b) => Boolean(b.isFeint)),
          rng,
          gymLevels,
        );
        recordPlayerTurnForScout(scout, pPlan);
        // Learn enemy moves seen this turn + gain bonus reveals on dodge/whiff/Hook shield breaks!
        let scoutsEarned = 0;
        for (const ev of res.events) {
          if (ev.actor === 'enemy') {
            scout.seenMoves.add(ev.move);
            if (ev.type === 'attack_dodged' || ev.type === 'attack_whiff') scoutsEarned += 1;
          }
          if (ev.actor === 'player' && ev.type === 'guard_break') {
            scoutsEarned += 1;
          }
        }
        scout.bonusReveals = Math.min(2, scoutsEarned);
        player = res.player;
        enemy = res.enemy;
        winner = res.winner;
      }

      if (winner === 'player') {
        roundWins[r]++;
        if (r === roster.length - 1) {
          clears++;
        } else {
          const choices = pickRandomPerks(perks, 3, rng);
          if (choices.length > 0) {
            // Prefer a choice that completes a Mythic Fusion!
            const fusionPick = choices.find((c) => getFusionHintForCandidate(perks, c) !== null);
            const chosenPerk = fusionPick ?? choices[0];
            if (perks.length < MAX_PERK_SLOTS) {
              perks.push(chosenPerk);
            } else if (fusionPick) {
              // Replace a non-ingredient slot when full
              const recipe = getFusionHintForCandidate(perks, fusionPick)!;
              const swapIdx = perks.findIndex((id) => !recipe.ingredients.includes(id));
              if (swapIdx >= 0) perks[swapIdx] = fusionPick;
            }
            const ready = getAvailableFusions(perks);
            if (ready.length > 0) {
              const fused = fusePerks(perks, ready[0].result);
              perks.splice(0, perks.length, ...fused);
            }
          }
        }
      } else {
        break;
      }
    }

    totalTurns += runTurns;
  }

  return {
    strategy,
    runs,
    clearRate: Math.round((clears / runs) * 1000) / 10,
    avgTurns: Math.round((totalTurns / runs) * 10) / 10,
    roundWinRates: roundWins.map((w) => Math.round((w / runs) * 1000) / 10),
  };
}

export interface TowerBossReport {
  floor: number;
  name: string;
  wins: number;
  timeouts: number;
  winRate: number;
  avgTurns: number;
  tactics: {
    desertAimHits: number;
    sandErosions: number;
    scaleShatters: number;
    followUpUpperHits: number;
    dragonBreathHits: number;
    interrupts: number;
    realmCounterHits: number;
    criticalFinishes: number;
    sealBlocks: number;
  };
}

interface TowerSimulationOptions {
  strategy?: 'smart_reader' | 'realm_counter' | PlayerBotStyle;
  seedOffset?: number;
}

export function simulateTowerBosses(
  runs = 100,
  gymLevels: GymLevels = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 },
  perks: PerkId[] = ['double_mark', 'vamp_rounds', 'chrono_mag', 'pierce_scope', 'last_chamber'],
  relics: RelicId[] = ['relic_king'],
  playerMaxHp: number | null = null,
  floors: number[] = [40, 50, 60, 70, 80, 90, 100],
  transcendentLevels?: TranscendentGymLevels,
  { strategy = 'smart_reader', seedOffset = 0 }: TowerSimulationOptions = {},
): TowerBossReport[] {
  return floors.map((floor) => {
    const cfg = getTowerFloorConfig(floor);
    const arch = cfg.archetype;
    // Realistic checkpoint-climb arrival HP (starter HP at checkpoint floor-9 + ~10 HP tuned across 9 floors)
    const effectiveMaxHp = playerMaxHp ?? getCheckpointStarterMaxHp(floor - 9) + 10;
    const isGatekeeper = [140, 150, 160, 170, 180, 190, 200].includes(floor);
    const useRealmCounter = strategy === 'realm_counter' && isGatekeeper;
    const playerStyle = strategy === 'realm_counter' || strategy === 'smart_reader' ? null : strategy;
    const tactics = { desertAimHits: 0, sandErosions: 0, scaleShatters: 0, followUpUpperHits: 0, dragonBreathHits: 0, interrupts: 0, realmCounterHits: 0, criticalFinishes: 0, sealBlocks: 0 };
    let wins = 0;
    let totalTurns = 0;
    let timeouts = 0;
    for (let i = 0; i < runs; i++) {
      const rng = makeRng(9000 + floor * 101 + i * 7919 + seedOffset);
      let player: FighterState = {
        ...createPlayer(perks),
        maxHp: effectiveMaxHp,
        hp: effectiveMaxHp,
      };
      let enemy = createEnemy(arch);
      applyRoundStartEffects(player, enemy, cfg.mutators, relics, transcendentLevels);
      const scout = createEnemyScoutState(4);
      let winner: 'player' | 'enemy' | null = null;
      let lastExchange: BeatEvent[] = [];
      for (let t = 1; t <= 35 && !winner; t++) {
        totalTurns += 1;
        if ((player.overdrive ?? 0) >= 100) player.overdriveActive = true;
        const ePlan = planEnemyBeats(arch, enemy, player, t, rng, scout, cfg.mutators);
        const botRng = makeRng(seedOffset + i * 7919 + floor * 83_011 + t * 1_009 + 297_173);
        const pPlan = playerStyle
          ? choosePlayerBotPlan(playerStyle, player, enemy, ePlan, gymLevels, perks, lastExchange, botRng)
          : useRealmCounter
            ? chooseTowerRunPlan(player, enemy, ePlan, gymLevels)
            : chooseBotPlan('smart_reader', player, enemy, ePlan, gymLevels);
        const res = resolveExchange(
          player,
          enemy,
          pPlan,
          ePlan.map((b) => b.move),
          perks,
          ePlan.map((b) => Boolean(b.isFeint)),
          rng,
          gymLevels,
          relics,
          cfg.mutators,
          floor,
          transcendentLevels,
        );
        if (isGatekeeper) {
          let shatterWindow = (enemy.dragonScaleLockTurns ?? 0) > 0;
          for (const event of res.events) {
            if (event.actor === 'player') {
              if (event.bonusTags.some((tag) => tag.includes('시전 붕괴'))) tactics.interrupts++;
              if (event.bonusTags.includes('⚖️ 치명타로 심판 봉인 해제!')) tactics.criticalFinishes++;
              if (event.bonusTags.some((tag) => tag.startsWith('⚖️ 심판 봉인'))) tactics.sealBlocks++;
              if (event.bonusTags.some((tag) => tag.includes('해동 +2') || tag.includes('정타 +2') ||
                  tag.includes('심연 간파 +3'))) tactics.realmCounterHits++;
            }
            if (event.type === 'attack_hit' && event.damage > 0) {
              if (event.bonusTags.some((tag) => tag.startsWith('☀️ 사막 조준 +'))) tactics.desertAimHits++;
              if (event.bonusTags.includes('🌪️ 모래 늪 침식 -4!')) tactics.sandErosions++;
              if (event.actor === 'enemy' && event.move === 'dragon_breath') tactics.dragonBreathHits++;
              if (shatterWindow && event.actor === 'player' && event.move === 'upper' && event.targetShieldAfter === 0) {
                tactics.followUpUpperHits++;
              }
            }
            if (event.actor === 'player' && event.move === 'hook' &&
                event.bonusTags.includes('🔥 용린 폭발 +6 · 2턴 재생 봉인!')) {
              tactics.scaleShatters++;
              shatterWindow = true;
            }
          }
        }
        recordPlayerTurnForScout(scout, pPlan);
        player = res.player;
        enemy = res.enemy;
        winner = res.winner;
        lastExchange = res.events;
      }
      if (winner === 'player') wins++;
      if (winner === null) timeouts++;
    }
    return {
      floor,
      name: arch.name,
      wins,
      timeouts,
      winRate: Math.round((wins / runs) * 1000) / 10,
      avgTurns: Math.round((totalTurns / runs) * 10) / 10,
      tactics,
    };
  });
}
