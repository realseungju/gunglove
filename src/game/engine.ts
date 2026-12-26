import { METATRON_OVERLOAD_HOOK_REACH } from './abyssGatekeepers';
import { isAbyssSpecialistMove } from './abyssSpecialists';
import { createZeroGymLevels, createZeroTranscendentLevels, getGymAttackDamageBonus, getPlayerAttackAccuracy } from './meta';
import { getEffectiveMoveStats, MOVES, RING_MAX, RING_MIN } from './moves';
import {
  getOriginClosingPressure, ORIGIN_COUNTER_JAB_COOLDOWN, ORIGIN_DISTANCE_PUNISH_BONUS, ORIGIN_DUEL_ATTACK_BONUS, ORIGIN_DUEL_COUNTER_BONUS,
  ORIGIN_DUEL_FLOOR, ORIGIN_PLAYER_COUNTER_BONUS,
  ORIGIN_REPEAT_COUNTER_BONUS, ORIGIN_REPEAT_COUNTER_MIN_POWER,
} from './originDuel';
import { hasPerk } from './perks';
import { hasRelic } from './relics';
import { getRealmForFloor, getTowerAttackBonus, isLateAscensionRegularFloor, LATE_ASCENSION_GIANT_SLAYER_CAP, RAMSES_DESERT_AIM_BONUS } from './tower';
import type {
  BeatEvent,
  EnemyArchetype,
  ExchangeResult,
  FighterState,
  GymLevels,
  MoveId,
  MutatorId,
  PerkId,
  PerkResearchId,
  PlannedBeat,
  RealmId,
  RelicId,
  Side,
  TranscendentGymLevels,
} from './types';

export const KAGE_WEAKNESSES: ('jab' | 'cross' | 'hook' | 'upper' | 'counter')[] = [
  'jab',
  'cross',
  'hook',
  'upper',
  'counter',
];

export const BOLT_TRIALS: ('one_two' | 'slip_dodge' | 'hook_break' | 'combo_3')[] = [
  'one_two',
  'slip_dodge',
  'hook_break',
  'combo_3',
];

export function kageWeaknessLabel(w?: FighterState['kageWeakness']): string {
  switch (w) {
    case 'jab':
      return '잽';
    case 'cross':
      return '라이트';
    case 'hook':
      return '훅';
    case 'upper':
      return '어퍼컷';
    case 'counter':
      return '위빙 카운터';
    default:
      return '훅';
  }
}

export function boltTrialLabel(t?: FighterState['boltTrial']): string {
  switch (t) {
    case 'one_two':
      return '원-투(잽→라이트)';
    case 'slip_dodge':
      return '위빙 회피 성공';
    case 'hook_break':
      return '훅 명중·파쇄';
    case 'combo_3':
      return '3연타 피니셔';
    default:
      return '원-투(잽→라이트)';
  }
}

export function isAresLavaTile(pos: number, depth = 0): boolean {
  return depth >= 2 ? pos <= 1 || pos >= 5 : pos === RING_MIN || pos === RING_MAX;
}

function pickDifferent<T>(arr: readonly T[], prev: T | null | undefined, rng: () => number): T {
  const pool = arr.filter((x) => x !== prev);
  const src = pool.length > 0 ? pool : arr;
  return src[Math.floor(rng() * src.length)];
}

export function createPlayer(perks: PerkId[] = []): FighterState {
  const maxAmmo = hasPerk(perks, 'drum_mag') ? 6 : 4;
  return {
    side: 'player',
    name: '키드 볼트',
    title: '도전자',
    hp: 18,
    maxHp: 18,
    ammo: maxAmmo,
    maxAmmo,
    pos: 1,
    markStacks: 0,
    exposed: false,
    counterReady: false,
    guarding: false,
    guardReflect: false,
    shield: 0,
    shieldReflect: false,
    slipping: false,
    peekabooSlipping: false,
    shoulderRolling: false,
    flowing: false,
    gunkataParrying: false,
    deadshotAim: 0,
    goldenBodyReady: false,
    cloneStacks: 0,
    spinUp: 0,
    shockTiles: [],
    copiedPerks: [],
    chronosPhase: undefined,
    chronosRewindUsed: false,
    tempoReversedBeat: undefined,
    iaidoCharge: 0,
    iaidoStanceActive: false,
    adaptedMoves: {},
    enraged: false,
    overdrive: 0,
    overdriveActive: false,
    attackCount: 0,
    phaseStepReady: false,
    solarHeat: 0,
    solarBurstReady: false,
    aliDodgeCharges: 2,
    aliDodgeCooldown: 0,
    reaperMaxHpEroded: 0,
    lastHitMove: null,
    lastMove: null,
    spriteId: 'player',
  };
}

export function createEnemy(archetype: EnemyArchetype): FighterState {
  return {
    side: 'enemy',
    abyssFloor: archetype.abyssFloor,
    name: archetype.name,
    title: archetype.title,
    hp: archetype.maxHp,
    maxHp: archetype.maxHp,
    ammo: archetype.maxAmmo,
    maxAmmo: archetype.maxAmmo,
    pos: 5,
    markStacks: 0,
    exposed: false,
    counterReady: false,
    guarding: false,
    guardReflect: false,
    shield: 0,
    shieldReflect: false,
    slipping: false,
    peekabooSlipping: false,
    shoulderRolling: false,
    flowing: false,
    gunkataParrying: false,
    deadshotAim: 0,
    goldenBodyReady: archetype.id === 'monk',
    cloneStacks: archetype.id === 'kage' ? 1 : 0,
    kageWeakness: archetype.id === 'kage' ? 'hook' : undefined,
    lubuRevived: false,
    spinUp: 0,
    overheated: false,
    shockTiles: [],
    hackedMove: archetype.id === 'mirror09' || archetype.id === 'zero_day' ? 'upper' : null,
    airborne: false,
    bombTiles: [],
    omegaProtocol: archetype.id === 'omega_mkx' ? 'assault' : undefined,
    omegaOverloadTurns: 0,
    reaperDoom: archetype.id === 'reaper' ? 3 : undefined,
    reaperTiles: [],
    reaperReverseBrand: false,
    aresLavaDepth: archetype.id === 'ares' ? 0 : undefined,
    musashiStance: archetype.id === 'musashi' ? 'heaven' : undefined,
    musashiClashBroken: false,
    boltTrial: archetype.id === 'old_bolt' ? 'one_two' : undefined,
    boltTrialBuff: false,
    copiedPerks: [],
    chronosPhase: archetype.id === 'chronos' ? 1 : undefined,
    chronosRewindUsed: false,
    chronosEchoTiles: [],
    tempoReversedBeat: archetype.id === 'chronos' ? 0 : undefined,
    jokerBeatIndex: archetype.id === 'phantom_joker' ? 1 : undefined,
    cylinderChamber: archetype.id === 'magnum_emperor' ? 1 : undefined,
    asuraSealedArms: archetype.id === 'asura' ? 0 : undefined,
    asuraAuras: archetype.id === 'asura' ? ['red', 'blue', 'gold'] : undefined,
    stealthGlitchTiles: [],
    playerMoveUsage: {},
    rangeInverted: archetype.id === 'alpha_omega',
    alphaPhase: archetype.id === 'alpha_omega' ? 1 : undefined,
    mutatorTurnCount: 0,
    iaidoCharge: 0,
    iaidoStanceActive: false,
    adaptedMoves: {},
    enraged: false,
    lastHitMove: null,
    lastMove: null,
    spriteId: archetype.id,
  };
}

/**
 * Applies round-start Ascension Tower mutators & boss relics (Overdrive 50%, ammo cap, opening shield/mines/EMP).
 */
export function applyRoundStartEffects(
  player: FighterState,
  enemy: FighterState,
  mutators: MutatorId[] = [],
  playerRelics: RelicId[] = [],
  transcendentLevels?: TranscendentGymLevels,
): void {
  const tl = transcendentLevels ?? createZeroTranscendentLevels();
  enemy.openingRelicReveal = hasRelic(playerRelics, 'relic_dagon');
  const baseStartOd = (hasRelic(playerRelics, 'relic_creator') ? 50 : 0) + tl.od_core * 10;
  if (baseStartOd > 0) {
    player.overdrive = Math.min(100, Math.max(player.overdrive ?? 0, baseStartOd));
  }
  if (mutators.includes('mut_ammo')) {
    player.ammo = Math.max(1, player.ammo - 1);
    enemy.ammo = Math.max(1, enemy.ammo - 1);
  }
  if (mutators.includes('mut_tempo') && enemy.tempoReversedBeat === undefined) {
    enemy.tempoReversedBeat = 0;
  }
  if (mutators.includes('mut_lava') && enemy.aresLavaDepth === undefined) {
    enemy.aresLavaDepth = 0;
  }
  if (mutators.includes('mut_emp') && !enemy.hackedMove) {
    enemy.hackedMove = 'upper';
  }
  if (mutators.includes('mut_shield')) {
    enemy.shield = Math.min(3, enemy.shield + 1);
  }
  if (mutators.includes('mut_mines') && (!enemy.shockTiles || enemy.shockTiles.length === 0)) {
    enemy.shockTiles = [2, 3];
  }
}

export function resetAfterKnockout(player: FighterState, enemy: FighterState): void {
  player.hp = Math.ceil(player.maxHp / 2);
  player.ammo = player.maxAmmo;
  player.pos = 1;
  enemy.pos = Math.max(4, enemy.pos);
}

export function acceptOriginMercy(player: FighterState, enemy: FighterState): void {
  player.originSlipCounterReady = false;
  player.originSlipCounteredLastTurn = false;
  player.exposed = false;
  player.counterReady = false;
  enemy.counterReady = false;
  enemy.finaleOpening = undefined;
  player.originMercyUsed = true;
  resetAfterKnockout(player, enemy);
}

export function cloneFighter(f: FighterState): FighterState {
  return {
    ...f,
    adaptedMoves: { ...f.adaptedMoves },
    shockTiles: f.shockTiles ? [...f.shockTiles] : undefined,
    bombTiles: f.bombTiles ? [...f.bombTiles] : undefined,
    reaperTiles: f.reaperTiles ? [...f.reaperTiles] : undefined,
    chronosEchoTiles: f.chronosEchoTiles ? [...f.chronosEchoTiles] : undefined,
    copiedPerks: f.copiedPerks ? [...f.copiedPerks] : undefined,
    asuraAuras: f.asuraAuras ? [...f.asuraAuras] : undefined,
    stealthGlitchTiles: f.stealthGlitchTiles ? [...f.stealthGlitchTiles] : undefined,
    playerMoveUsage: f.playerMoveUsage ? { ...f.playerMoveUsage } : undefined,
    usedPerkResearch: f.usedPerkResearch ? { ...f.usedPerkResearch } : undefined,
  };
}

/**
 * Computes projected ammo after each beat so the planning UI validates affordability live.
 * Slip only projects +2 ammo if the opponent's beat is an attack (or hidden '?').
 */
export function projectAmmoTimeline(
  startAmmo: number,
  maxAmmo: number,
  plan: MoveId[],
  enemyPlan?: PlannedBeat[],
  gymLevels?: GymLevels,
  overdriveActive = false,
  research: readonly PerkResearchId[] = [],
): number[] {
  let ammo = startAmmo;
  let drumResearchReady = research.includes('drum_mag');
  let flashResearchReady = research.includes('flash_breaker');
  let backstepBonusUsed = false;
  let attackStreak = 0;
  const out: number[] = [];
  for (let i = 0; i < plan.length; i++) {
    const m = plan[i];
    const def = MOVES[m];
    let gain = def.ammoGain;
    if (m === 'backstep' && (gymLevels?.backstep ?? 0) >= 3 && !backstepBonusUsed) {
      gain += 1;
      backstepBonusUsed = true;
    }
    if (m === 'backstep' && drumResearchReady && ammo <= 2) {
      gain += 1;
      drumResearchReady = false;
    }
    if (m === 'slip') {
      const eBeat = enemyPlan?.[i];
      const shownMove =
        eBeat && !eBeat.hidden
          ? eBeat.isFeint && !eBeat.feintRevealed && eBeat.displayMove
            ? eBeat.displayMove
            : eBeat.move
          : null;
      if (!eBeat || eBeat.hidden || (shownMove && MOVES[shownMove].kind === 'attack')) {
        gain = 2;
      } else {
        gain = 0;
      }
    }
    if (def.kind === 'attack') {
      attackStreak += 1;
      // Infight Combo (Jab -> Hook) refunds +1 ammo so 4-ammo 3-hit combos (Jab->Hook->Upper) work!
      if (m === 'hook' && i > 0 && plan[i - 1] === 'jab') {
        gain += 1;
        if (flashResearchReady) {
          gain += 1;
          flashResearchReady = false;
        }
      }
      // 3-HIT COMBO FINISHER refunds +1 ammo!
      if (attackStreak >= 3) {
        gain += 1;
      }
    } else {
      attackStreak = 0;
    }
    const cost = overdriveActive ? 0 : def.ammoCost;
    ammo = Math.max(0, Math.min(maxAmmo, ammo - cost + gain));
    out.push(ammo);
  }
  return out;
}

export function canAffordMoveAt(
  startAmmo: number,
  maxAmmo: number,
  currentPlan: MoveId[],
  nextMove: MoveId,
  enemyPlan?: PlannedBeat[],
  gymLevels?: GymLevels,
  overdriveActive = false,
  research: readonly PerkResearchId[] = [],
): boolean {
  if (overdriveActive) return true;
  const timeline = projectAmmoTimeline(startAmmo, maxAmmo, currentPlan, enemyPlan, gymLevels, overdriveActive, research);
  const avail = timeline.length > 0 ? timeline[timeline.length - 1] : startAmmo;
  return avail >= MOVES[nextMove].ammoCost;
}

function shiftFighter(
  actor: FighterState,
  opponent: FighterState,
  forwardSteps: number,
): { hitWall: boolean } {
  const dir = actor.side === 'player' ? 1 : -1;
  let remaining = Math.abs(forwardSteps);
  const stepSign = forwardSteps >= 0 ? dir : -dir;
  let hitWall = false;

  while (remaining > 0) {
    const next = actor.pos + stepSign;
    if (next < RING_MIN || next > RING_MAX) {
      hitWall = true;
      break;
    }
    if (next === opponent.pos) {
      break;
    }
    actor.pos = next;
    remaining--;
  }
  return { hitWall };
}

function getEffectiveSpeed(
  actor: FighterState,
  target: FighterState,
  moveId: MoveId,
  playerPerks: PerkId[],
): number {
  let speed = MOVES[moveId].speed;
  if (actor.side === 'player' && MOVES[moveId].kind === 'attack') {
    if (actor.phantomPriority) return 4;
    if (actor.breakStormReady) speed = Math.max(speed, 3);
    // Outboxing Upgrade: Marked Cross upgrades from speed 1 -> 2 (or 3 with Quick Draw!)
    if (moveId === 'cross' && target.markStacks > 0) {
      speed = Math.max(speed, hasPerk(playerPerks, 'quick_draw') ? 3 : 2);
    }
    // Chrono Mag & Godslayer Rail: 2nd consecutive identical attack gains +1 speed (Cross -> 2, reserving speed 3 for Quick Draw!)
    if (actor.lastMove === moveId) {
      if (moveId === 'cross' && hasPerk(playerPerks, 'godslayer_rail')) {
        speed = Math.max(speed, 2);
      } else if (hasPerk(playerPerks, 'chrono_mag')) {
        speed = Math.min(4, speed + 1);
      }
    }
  }
  if ((moveId === 'upper' || moveId === 'hook') && actor.lastHitMove === 'jab') {
    speed = Math.max(speed, 3);
  }
  return speed;
}

export const UPPER_FAR_DODGE_CHANCE = 0.5;

export function getSlipSuccessChance(
  incomingSpeed: number,
  slipUsesThisTurn: number,
  defenderPerks: PerkId[],
  defenderIsPlayer: boolean,
  gymLevels?: GymLevels,
): number {
  const slipLv = defenderIsPlayer ? (gymLevels?.slip ?? 0) : 0;
  let chance = incomingSpeed >= 3 ? 0.75 : 0.88;
  chance += slipLv * 0.04;
  if (slipUsesThisTurn >= 2) {
    chance -= slipLv >= 3 ? 0.1 : 0.2;
  }
  if (defenderIsPlayer && hasPerk(defenderPerks, 'counter_gloves')) chance += 0.08;
  if (defenderIsPlayer && hasPerk(defenderPerks, 'bullet_time')) chance += 0.1;
  return Math.max(0.35, Math.min(0.98, Math.round(chance * 100) / 100));
}

function getUpperFarTaunt(spriteId: FighterState['spriteId']): string {
  switch (spriteId) {
    case 'spartan':
      return '너무 멀다!';
    case 'samurai':
      return '허술하군.';
    case 'philosopher':
      return '뻔한 궤적!';
    case 'floyd':
      return '다 보여!';
    case 'pacman':
      return '너무 느려!';
    case 'foreman':
      return '간지럽군!';
    case 'tyson':
      return '너무 멀어!';
    case 'ali':
      return '나비처럼~';
    case 'billy':
      return '총알보다 느려!';
    case 'rose':
      return '신사답지 않네.';
    case 'deadshot':
      return '사거리 밖이야.';
    case 'wicks':
      return '읽혔다.';
    case 'ricochet_boss':
      return '각도가 뻔해!';
    case 'temujin':
      return '말보다 느리군!';
    case 'monk':
      return '헛된 일격이다.';
    case 'ragnar':
      return '하하하! 빗나갔다!';
    case 'kage':
      return '허상을 쳤군.';
    case 'lubu':
      return '가소롭구나!';
    case 'brutus':
      return '예열 완료.';
    case 'tesla':
      return '계산된 궤적이다.';
    case 'mirror09':
      return '패턴 예측 완료.';
    case 'valkyrie':
      return '사거리 미달!';
    case 'omega_mkx':
      return '타겟 오차 감지.';
    case 'reaper':
      return '죽음은 피할 수 없다.';
    case 'ares':
      return '나약한 주먹이군!';
    case 'musashi':
      return '간격이 틀렸다.';
    case 'old_bolt':
      return '아직 멀었어, 제자!';
    case 'chronos':
      return '시간이 어긋났다.';
    case 'phantom_joker':
      return '하하! 꽝 카드야!';
    case 'magnum_emperor':
      return '황제에게 닿을 줄 알았나?';
    case 'leviathan':
      return '심해에 닿지 않는다!';
    case 'asura':
      return '여섯 팔이 이미 읽었다!';
    case 'zero_day':
      return '404: 타겟 없음.';
    case 'prometheus':
      return '태양을 잡을 순 없다!';
    case 'alpha_omega':
      return '법칙이 너를 거부한다.';
    default:
      return '이걸 맞아줘?';
  }
}

const GIANT_SLAYER_MOVES = new Set<MoveId>([
  'flame_lance',
  'chrono_collapse',
  'card_trick',
  'emperor_decree',
  'tidal_wave',
  'asura_wrath',
  'malware_spike',
  'solar_flare',
  'omega_genesis',
  'cannon_blast',
  'steam_cannon',
  'solar_obelisk',
  'dragon_breath',
]);

/**
 * Giant-Slayer anti-tank bonus: punishes high-HP face-tanking without hurting baseline/checkpoint (<=26 HP) players.
 * - Signature boss moves: 25% of HP above 22 (HP 26 -> +1, HP 42 -> +5, HP 55 -> +8, HP 70 -> +12)
 * - Standard Tower enemy hits: 15% of HP above 26 (HP 26 -> +0, HP 46 -> +3, HP 60 -> +5)
 */
export function calcGiantSlayerBonus(targetHp: number, isSignature = true): number {
  if (isSignature) {
    return Math.max(0, Math.floor((targetHp - 22) * 0.25));
  }
  return Math.max(0, Math.floor((targetHp - 26) * 0.15));
}

/**
 * Resolves a full 3-beat exchange with all boss gimmicks, 34 perks, Tower scaling & anti-tank mechanics.
 */
export function resolveExchange(
  initialPlayer: FighterState,
  initialEnemy: FighterState,
  playerPlan: MoveId[],
  enemyPlan: MoveId[],
  playerPerks: PerkId[] = [],
  enemyFeintFlags?: boolean[],
  rng: () => number = Math.random,
  gymLevels?: GymLevels,
  playerRelics: RelicId[] = [],
  mutators: MutatorId[] = [],
  towerFloor: number | null = null,
  transcendentLevels?: TranscendentGymLevels,
  research: readonly PerkResearchId[] = [],
): ExchangeResult {
  const effectiveGym = gymLevels ?? createZeroGymLevels();
  const tl = transcendentLevels ?? createZeroTranscendentLevels();
  const hasMut = (m: MutatorId) => mutators.includes(m);
  const originDuel = towerFloor === ORIGIN_DUEL_FLOOR && initialEnemy.spriteId === 'origin';
  const metatronDuel = towerFloor === 190 && initialEnemy.spriteId === 'metatron';
  const towerAtkBonus = originDuel ? ORIGIN_DUEL_ATTACK_BONUS : getTowerAttackBonus(towerFloor);
  const activeRealm = originDuel ? null : getRealmForFloor(towerFloor)?.id ?? null;
  const giantSlayerCap = isLateAscensionRegularFloor(towerFloor) ? LATE_ASCENSION_GIANT_SLAYER_CAP : Infinity;
  const player = cloneFighter(initialPlayer);
  const enemy = cloneFighter(initialEnemy);
  const usePerkResearch = (id: PerkResearchId): boolean => {
    if (!research.includes(id) || !playerPerks.includes(id) || player.usedPerkResearch?.[id]) return false;
    (player.usedPerkResearch ??= {})[id] = true;
    return true;
  };
  if (originDuel) {
    enemy.ammo = enemy.maxAmmo;
    if (enemyPlan.includes('origin_counter_jab')) {
      enemy.originCounterJabShown = true;
      enemy.originCounterJabCooldown = ORIGIN_COUNTER_JAB_COOLDOWN;
    } else if (enemy.originCounterJabCooldown) {
      enemy.originCounterJabCooldown--;
    }
  }
  enemy.abyssInsight = false;
  player.stepGuardActive = false;
  player.backstepBonusUsed = false;
  player.breakStormReady = false;
  player.trapStepReady = false;
  player.phantomPriority = false;
  player.steamVentReady = false;
  player.relicVoltReady = false;
  player.aliAutoDodgeUsed = false;
  if (player.aliDodgeCharges === undefined) player.aliDodgeCharges = 2;
  if ((player.aliDodgeCooldown ?? 0) > 0) {
    player.aliDodgeCooldown = Math.max(0, (player.aliDodgeCooldown ?? 0) - 1);
  }
  const isOverdriveTurn = Boolean(player.overdriveActive && (player.overdrive ?? 0) >= 100);
  const chargeOverdrive = (delta: number) => {
    if (!isOverdriveTurn) {
      const scaledDelta = Math.round(delta * (1 + tl.od_core * 0.1));
      player.overdrive = Math.min(100, (player.overdrive ?? 0) + scaledDelta);
    }
  };
  let lastPlayerAttackBeat = -1;
  for (let i = 0; i < playerPlan.length; i++) {
    if (MOVES[playerPlan[i]].kind === 'attack') lastPlayerAttackBeat = i;
  }
  if (hasPerk(playerPerks, 'aegis_reflector')) {
    player.shield = Math.min(3, player.shield + 2);
    player.shieldReflect = true;
  } else if (hasPerk(playerPerks, 'iron_gloves')) {
    player.shield = Math.min(2, player.shield + 1);
  }
  if (hasMut('mut_shield')) {
    enemy.shield = Math.min(3, enemy.shield + 1);
  }
  // Realm 5 (141~150F Dragon Caldera): Enemies regenerate +2 Dragon Scales each turn unless Hook-locked!
  if (activeRealm === 'dragon') {
    if ((enemy.dragonScaleLockTurns ?? 0) > 0) {
      enemy.dragonScaleLockTurns = Math.max(0, (enemy.dragonScaleLockTurns ?? 0) - 1);
    } else {
      enemy.shield = Math.min(3, enemy.shield + 2);
    }
  }
  if (hasMut('mut_tempo') && enemy.tempoReversedBeat === undefined) {
    enemy.tempoReversedBeat = 0;
  }
  if (hasMut('mut_lava') && enemy.aresLavaDepth === undefined) {
    enemy.aresLavaDepth = 0;
  }
  // Boss Relic: Magnum King (HP <= 50% once/round -> full ammo + enraged +1 dmg!)
  if (
    hasRelic(playerRelics, 'relic_king') &&
    !player.relicKingUsed &&
    player.hp <= Math.ceil(player.maxHp / 2)
  ) {
    player.relicKingUsed = true;
    player.enraged = true;
    player.ammo = player.maxAmmo;
  }
  // Shaolin Monk refreshes Golden Body at the start of every turn!
  if (enemy.spriteId === 'monk') {
    enemy.goldenBodyReady = true;
  }
  // Old Bolt copies up to 2 of player's active perks (fallback: double_mark + counter_gloves)
  if (enemy.spriteId === 'old_bolt' && (!enemy.copiedPerks || enemy.copiedPerks.length === 0)) {
    enemy.copiedPerks =
      playerPerks.length >= 2
        ? playerPerks.slice(0, 2)
        : playerPerks.length === 1
          ? [playerPerks[0], 'counter_gloves']
          : ['double_mark', 'counter_gloves'];
  }
  // Chronos Phase 1/2 rotating tempo reversal; Phase 3 sudden death grants +1 ammo/turn + B3 Time Stop!
  if (enemy.spriteId === 'chronos') {
    const ph = enemy.chronosPhase ?? 1;
    if (ph >= 3) {
      enemy.tempoReversedBeat = undefined;
      player.ammo = Math.min(player.maxAmmo, player.ammo + 1);
      enemy.ammo = Math.min(enemy.maxAmmo, enemy.ammo + 1);
    } else if (enemy.tempoReversedBeat === undefined) {
      enemy.tempoReversedBeat = 0;
    }
  }
  const hasOverclockTrio =
    hasPerk(playerPerks, 'overclock_trio') &&
    playerPlan.length === 3 &&
    new Set(playerPlan).size === 3;
  const events: BeatEvent[] = [];
  let winner: Side | null = null;

  const beatCount = Math.min(playerPlan.length, enemyPlan.length);
  let prevBeatPlayerBackstep = false;
  let prevBeatPlayerStepped = false;
  let playerSlipUses = 0;
  let enemySlipUses = 0;
  let playerComboHits = 0;
  const playerComboHitMoves: MoveId[] = [];
  let playerJabCountThisTurn = 0;
  let frostRelicUsed = false;
  let playerForwardMovesThisTurn = 0;
  const playerAttackMoveCounts: Partial<Record<MoveId, number>> = {};
  let boltTrialCompleted = false;
  let asuraCounterplays = 0;
  const nextChronosEchoTiles: number[] = [];
  const arkUsedMoves = new Set<MoveId>();
  const distinctArkPlan = activeRealm === 'ark' && playerPlan.length === 3 && new Set(playerPlan).size === 3;
  let originJabHits = 0;
  let originSlipCounteredThisTurn = false;
  let metatronCritFinish = false;

  beats: for (let beatIndex = 0; beatIndex < beatCount; beatIndex++) {
    if (winner) break;
    const beatEventStart = events.length;

    let playerBacksteppedMoved = false;
    let playerSteppedMoved = false;
    let playerShuffleRetreated = false;
    let jokerTrapActive = false;
    let jokerTrapTriggered = false;
    let enemyCounterJabStunned = false;
    let gatekeeperInterrupt: string | undefined;
    const beatHitReceived: Record<Side, boolean> = { player: false, enemy: false };
    const beatHeavyInterrupt: Record<Side, boolean> = { player: false, enemy: false };

    // Reset per-beat active flags (NOTE: iaidoCharge & adaptedMoves & enraged persist!)
    player.guarding = false;
    player.guardReflect = false;
    player.slipping = false;
    player.peekabooSlipping = false;
    player.shoulderRolling = false;
    player.flowing = false;
    player.gunkataParrying = false;
    player.iaidoStanceActive = false;

    enemy.guarding = false;
    enemy.guardReflect = false;
    enemy.slipping = false;
    enemy.peekabooSlipping = false;
    enemy.shoulderRolling = false;
    enemy.flowing = false;
    enemy.gunkataParrying = false;
    enemy.iaidoStanceActive = false;

    const pMove = playerPlan[beatIndex];
    const recovery = (metatronDuel && enemy.finaleOpening === 'metatron') ||
      (originDuel && enemy.finaleOpening === 'origin') ? enemy.finaleOpening : undefined;
    enemy.finaleOpening = undefined;
    let punishOpening = recovery ?? (metatronDuel && enemy.metatronAftershock ? 'metatron' : undefined);
    if (metatronDuel) enemy.metatronAftershock = recovery === 'metatron' ? true : undefined;
    const eMove = recovery ? 'finale_recover' : enemyPlan[beatIndex];

    let pSpeed = getEffectiveSpeed(player, enemy, pMove, playerPerks);
    if (beatIndex === 0 && player.sandSlowed) {
      pSpeed = Math.max(1, pSpeed - 1);
      player.sandSlowed = false;
    }
    const eSpeed = getEffectiveSpeed(enemy, player, eMove, playerPerks);
    const isTempoReversed =
      (enemy.spriteId === 'chronos' || hasMut('mut_tempo')) &&
      enemy.tempoReversedBeat === beatIndex;
    const isChronosTimeStopBeat =
      enemy.spriteId === 'chronos' &&
      (enemy.chronosPhase ?? 1) >= 3 &&
      beatIndex === 2 &&
      pMove !== 'slip';

    const playerActsFirst = isChronosTimeStopBeat
      ? false
      : isTempoReversed
        ? pSpeed <= eSpeed
        : pSpeed >= eSpeed;
    const order: { actor: FighterState; target: FighterState; move: MoveId }[] = playerActsFirst
      ? [
          { actor: player, target: enemy, move: pMove },
          { actor: enemy, target: player, move: eMove },
        ]
      : [
          { actor: enemy, target: player, move: eMove },
          { actor: player, target: enemy, move: pMove },
        ];

    const beatFirstActor: Side = order[0].actor.side;
    for (const step of order) {
      if (winner) break;
      const { actor, target, move } = step;
      const isPlayer = actor.side === 'player';
      if (originDuel && !isPlayer && !recovery && events.slice(beatEventStart).some(
        (event) => event.actor === 'player' && event.type === 'attack_whiff',
      )) actor.counterReady = true;
      const actorPerks = isPlayer ? playerPerks : (actor.copiedPerks ?? []);
      const stats = getEffectiveMoveStats(
        move,
        actorPerks,
        isPlayer || actorPerks.length > 0,
        isPlayer ? playerRelics : undefined,
        isPlayer && Boolean(enemy.rangeInverted),
      );
      const isFeintStep = !isPlayer && Boolean(enemyFeintFlags?.[beatIndex]);

      // Track player's attack usage for R80 Zero-Day Ghost Hacker!
      if (isPlayer && enemy.spriteId === 'zero_day' && MOVES[move].kind === 'attack') {
        if (!enemy.playerMoveUsage) enemy.playerMoveUsage = {};
        enemy.playerMoveUsage[move] = (enemy.playerMoveUsage[move] ?? 0) + 1;
      }

      const actorPosBefore = actor.pos;
      const targetPosBefore = target.pos;

      if (isPlayer && activeRealm === 'ark') {
        if (arkUsedMoves.has(move)) {
          actor.lastHitMove = null;
          actor.lastMove = move;
          playerComboHits = 0;
          const penalty = Math.min(5, actor.hp);
          actor.hp -= penalty;
          const punishment: BeatEvent = {
            beatIndex, actor: 'enemy', target: 'player', move, type: 'move_locked', damage: penalty,
            bonusTags: ['⚖️ 신벌 · 반복 행동 무효'],
            actorPosBefore: targetPosBefore, actorPosAfter: target.pos,
            targetPosBefore: actorPosBefore, targetPosAfter: actor.pos,
            actorHpAfter: target.hp, targetHpAfter: actor.hp,
            actorAmmoAfter: target.ammo, targetAmmoAfter: actor.ammo,
            summary: `같은 기술을 반복해 신벌을 받았습니다. HP -${penalty}`,
          };
          events.push(punishment);
          if (actor.hp === 0) {
            winner = 'enemy';
            events.push({ ...punishment, type: 'ko', damage: 0, summary: '⚖️ 신벌 K.O.!' });
          }
          continue;
        }
        arkUsedMoves.add(move);
      }

      if (isPlayer && activeRealm === 'abyss' && enemy.abyssLockedMove === move) {
        actor.lastHitMove = null;
        actor.lastMove = move;
        playerComboHits = 0;
        events.push({
          beatIndex, actor: 'player', target: 'enemy', move, type: 'move_locked', damage: 0,
          bonusTags: ['👁️ 심연의 광기 · 기술 봉인'],
          actorPosBefore, actorPosAfter: actor.pos, targetPosBefore, targetPosAfter: target.pos,
          actorHpAfter: actor.hp, targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo, targetAmmoAfter: target.ammo,
          summary: `${stats.shortLabel} 기술이 심연의 광기로 봉인됐습니다.`,
        });
        continue;
      }

      // 1. Check Samurai Iaido prerequisite BEFORE ammo/attack
      if (stats.requiresIaido && actor.iaidoCharge <= 0) {
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'iaido_broken',
          damage: 0,
          bonusTags: ['발도 해제!', '빈틈'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          iaidoChargeAfter: 0,
          summary: `${actor.name} 발도가 풀려 헛동작! (빈틈 노출)`,
        });
        continue;
      }

      // 1a. Check Counter-Jab / Stopper-Jab Stun! Cancels enemy's follow-up attack on this beat!
      if (!isPlayer && enemyCounterJabStunned && stats.kind === 'attack') {
        const isStopper = hasPerk(playerPerks, 'stopper_jab');
        if (isStopper) actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        chargeOverdrive(20);
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'barrage_broken',
          damage: 0,
          bonusTags: isStopper
            ? ['⚡ 스톱퍼 잽 저지!', '공격 무효 · 빈틈!']
            : ['⚡ 카운터 잽 저지!', '적 공격 무효화!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          actorShieldAfter: actor.shield,
          targetShieldAfter: target.shield,
          overdriveAfter: player.overdrive,
          summary: `${actor.name} 선공 카운터 잽에 막혀 ${stats.shortLabel} 무효화!${isStopper ? ' (빈틈!)' : ''}`,
        });
        continue;
      }

      if (!isPlayer && move === 'finale_recover') {
        events.push({
          beatIndex, actor: 'enemy', target: 'player', move, type: 'move_step', damage: 0,
          bonusTags: [metatronDuel ? '광륜 과부하 · 정렬 중' : '중심 무너짐 · 자세 회복'],
          actorPosBefore, actorPosAfter: actor.pos, targetPosBefore, targetPosAfter: target.pos,
          actorHpAfter: actor.hp, targetHpAfter: target.hp, actorAmmoAfter: actor.ammo, targetAmmoAfter: target.ammo,
          summary: metatronDuel ? '메타트론이 한 박자 동안 광륜을 정렬합니다.' : '초대가 한 박자 동안 자세를 고칩니다.',
        });
        continue;
      }

      // 1b. Check interruptible barrage (Magnum King Barrage OR R50 Magnum Emperor Golden Decree!)
      const emperorInterrupted = move === 'emperor_decree' && beatHeavyInterrupt[actor.side];
      const ventedCannon = !isPlayer && actor.abyssBossOpening === 'vent' && move === 'steam_cannon';
      const gatekeeperStop = isPlayer ? undefined : gatekeeperInterrupt ?? (ventedCannon ? '보일러 감압 · 증기 캐논 불발!' : undefined);
      if (gatekeeperStop || (stats.interruptible && move !== 'emperor_decree' && beatHitReceived[actor.side]) || emperorInterrupted) {
        if (ventedCannon) actor.abyssBossOpening = undefined;
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (emperorInterrupted) {
          actor.hp = Math.max(0, actor.hp - 6);
          actor.ammo = 0;
          actor.cylinderChamber = 1;
          chargeOverdrive(25);
        }
        const haloOverload = !isPlayer && metatronDuel && move === 'judgment_ray' && beatHitReceived.enemy;
        if (haloOverload) enemy.finaleOpening = 'metatron';
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'barrage_broken',
          finaleOpening: haloOverload ? 'metatron' : undefined,
          damage: emperorInterrupted ? 6 : 0,
          bonusTags: emperorInterrupted
            ? ['💥 황금 실린더 역폭발 -6!', '적 탄창 0 · 빈틈!']
            : haloOverload ? ['광륜 과부하!', '두 박자 내 첫 후속타 확정 명중'] : [gatekeeperStop ?? '난사 중단!', '빈틈'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          actorShieldAfter: actor.shield,
          targetShieldAfter: target.shield,
          cylinderChamberAfter: emperorInterrupted ? 1 : undefined,
          overdriveAfter: player.overdrive,
          cutInText: emperorInterrupted ? '💥 GOLDEN CYLINDER BACKFIRE!!' : undefined,
          cutInColor: emperorInterrupted ? '#f5b82e' : undefined,
          summary: emperorInterrupted
            ? `${actor.name} 황금탄 장전 저지 → 실린더 대역폭발! (-6 HP · 탄창 0 · 빈틈!)`
            : gatekeeperStop ?? `${actor.name} 선공 피격으로 ${stats.shortLabel} 시전 중단! (빈틈 노출)`,
        });
        if (emperorInterrupted && actor.hp <= 0) {
          winner = target.side;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'hook',
            type: 'ko',
            damage: 0,
            bonusTags: ['실린더 역폭발 K.O.!'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: 0,
            actorAmmoAfter: target.ammo,
            targetAmmoAfter: actor.ammo,
            summary: `${actor.name} 실린더 역폭발 K.O.! ${target.name} 승리!`,
          });
          break;
        }
        continue;
      }

      // 2. Check ammo (Overdrive turn costs 0 ammo!)
      const effectiveAmmoCost = (isPlayer ? isOverdriveTurn : originDuel) ? 0 : stats.ammoCost;
      if (actor.ammo < effectiveAmmoCost) {
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'no_ammo',
          damage: 0,
          bonusTags: ['탄 없음!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${actor.name} 탄창 비어 헛격발!`,
        });
        continue;
      }

      const lowAmmoBeforeMove = actor.ammo <= 2;
      actor.ammo = Math.min(actor.maxAmmo, actor.ammo - effectiveAmmoCost + stats.ammoGain);
      let frostTag: string | undefined;
      if (isPlayer && activeRealm === 'frost' && (move === 'slip' || move === 'backstep')) {
        const oldStacks = actor.frostStacks ?? 0;
        if (oldStacks < 2) {
          actor.frostStacks = oldStacks + 1;
          if (actor.frostStacks === 2) {
            actor.ammo = Math.max(0, actor.ammo - 2);
            frostTag = '❄️ 동결 · 탄 -2 · 위빙 -35%p';
          } else {
            frostTag = '❄️ 서리 +1';
          }
        }
      }

      // 3. Defense / Stance / Footwork moves
      if (stats.kind === 'defense') {
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;

        if (move === 'slip') {
          actor.slipping = true;
          if (isPlayer) {
            playerSlipUses += 1;
            if (activeRealm === 'steampunk') actor.steamVentReady = true;
            if (hasRelic(playerRelics, 'relic_volt')) actor.relicVoltReady = true;
          } else {
            enemySlipUses += 1;
          }
          let cooledSolar = false;
          if (isPlayer && target.spriteId === 'prometheus' && (actor.solarHeat ?? 0) >= 2) {
            actor.solarHeat = 0;
            actor.solarBurstReady = true;
            cooledSolar = true;
          }
          const slipTags = isFeintStep ? ['페인트!', '회피 대기'] : ['회피 대기'];
          if (frostTag) slipTags.push(frostTag);
          if (cooledSolar) slipTags.push('❄️ 태양열 냉각 (+3 폭발탄!)');
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: slipTags,
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            solarHeatAfter: cooledSolar ? 0 : undefined,
            wasFeint: isFeintStep,
            summary: cooledSolar
              ? `${actor.name} 위빙 냉각! 태양열 → ☀️ 태양 폭발탄(+3) 장전!`
              : `${actor.name} 위빙 태세 (공격 회피 시 +2탄)`,
          });
        } else if (move === 'peekaboo_slip') {
          actor.slipping = true;
          actor.peekabooSlipping = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: isFeintStep ? ['페인트!', '피카부 위빙'] : ['피카부 위빙', '무패널티'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 피카부 위빙! (헛위빙 패널티 0)`,
          });
        } else if (move === 'ali_shuffle') {
          shiftFighter(actor, target, -1);
          actor.slipping = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: isFeintStep ? ['페인트!', '알리 셔플'] : ['알리 셔플', '나비 회피'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 알리 셔플! (후퇴 + 나비 회피 태세)`,
          });
        } else if (move === 'shoulder_roll') {
          actor.shoulderRolling = true;
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '필리 쉘', `실드 ${actor.shield}`]
              : ['숄더 롤', `실드 ${actor.shield}`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} 필리 쉘 숄더 롤! (직선 흘리기 · 지속 실드 ${actor.shield})`,
          });
        } else if (move === 'rope_a_dope') {
          shiftFighter(actor, target, -1);
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 2);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '로프 어 도프', `실드 ${actor.shield}`]
              : ['로프 어 도프', `실드 ${actor.shield}`, '+2탄'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} 로프 어 도프! (지속 실드 ${actor.shield} · +2탄)`,
          });
        } else if (move === 'iaido_stance') {
          actor.iaidoCharge = Math.min(3, actor.iaidoCharge + 1);
          actor.iaidoStanceActive = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'iaido_charge',
            damage: 0,
            bonusTags: [`발도 기 ${actor.iaidoCharge}/3`, '피해 -2'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            iaidoChargeAfter: actor.iaidoCharge,
            summary: `${actor.name} 발도 준비! (기 ${actor.iaidoCharge}/3 · 피격 시 해제)`,
          });
        } else if (move === 'phalanx_march') {
          shiftFighter(actor, target, stats.advanceBefore);
          actor.guarding = true;
          actor.guardReflect = true;
          actor.shield = Math.min(3, actor.shield + 2);
          actor.shieldReflect = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '방패 진격', `반사실드 ${actor.shield}`]
              : ['방패 진격', `반사실드 ${actor.shield}`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            actorShieldReflectAfter: actor.shieldReflect,
            targetShieldAfter: target.shield,
            targetShieldReflectAfter: target.shieldReflect,
            wasFeint: isFeintStep,
            summary: `${actor.name} 방패 진격! (지속 반사실드 ${actor.shield} · 훅으로 파쇄!)`,
          });
        } else if (move === 'flow_step') {
          shiftFighter(actor, target, stats.advanceBefore);
          actor.flowing = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: ['유연한 흘리기'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            summary: `${actor.name} 유연한 흘리기 태세 (공격 시 2뎀 반격)`,
          });
        } else if (move === 'six_reload') {
          actor.exposed = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'move_step',
            damage: 0,
            bonusTags: ['6발 풀장전!', '빈틈 노출!'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            summary: `${actor.name} 리볼버 6발 풀장전! (장전 직후 빈틈 노출!)`,
          });
        } else if (move === 'laser_aim') {
          shiftFighter(actor, target, -1);
          actor.deadshotAim = Math.min(2, (actor.deadshotAim ?? 0) + 1);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'iaido_charge',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', `조준 x${actor.deadshotAim}/2`, '위빙불가 저격']
              : [`레이저 락온 x${actor.deadshotAim}/2`, '위빙불가 저격'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            deadshotAimAfter: actor.deadshotAim,
            wasFeint: isFeintStep,
            summary: `${actor.name} 레이저 조준! (조준 x${actor.deadshotAim}/2 · 피격 시 해제)`,
          });
        } else if (move === 'gunkata_parry') {
          shiftFighter(actor, target, stats.advanceBefore);
          actor.gunkataParrying = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '건카타 흘리기']
              : ['건카타 흘리기', '잽·훅 반격'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 건카타 흘리기! (근접 잽·훅 반격 -2·탄-1 / 어퍼·라이트로 파훼)`,
          });
        } else if (move === 'mafia_guard' || move === 'spin_reload') {
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
          const label = move === 'mafia_guard' ? '방탄 코트' : '리볼버 스핀';
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', label, `실드 ${actor.shield}`]
              : [label, `실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} ${label}! (지속 실드 ${actor.shield} · +${stats.ammoGain}탄)`,
          });
        } else if (move === 'iron_shirt' || move === 'heavy_plating') {
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 2);
          const label = move === 'iron_shirt' ? '철포삼' : '중장갑 전개';
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', label, `실드 ${actor.shield}`]
              : [label, `실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} ${label}! (지속 실드 ${actor.shield} · +${stats.ammoGain}탄)`,
          });
        } else if (move === 'plasma_wall' || move === 'chrono_freeze') {
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
          const label = move === 'chrono_freeze' ? '시간 방벽' : '플라즈마 방벽';
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', label, `실드 ${actor.shield}`]
              : [label, `실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} ${label}! (지속 실드 ${actor.shield} · +${stats.ammoGain}탄)`,
          });
        } else if (move === 'booster_jump') {
          shiftFighter(actor, target, -1);
          actor.airborne = true;
          const bSecond =
            target.pos + 1 < actor.pos ? target.pos + 1 : Math.max(RING_MIN, target.pos - 1);
          const bTiles = Array.from(new Set([target.pos, bSecond])).filter((t) => t !== actor.pos);
          actor.bombTiles = bTiles;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '공중 호버!', `🎯폭격 ${bTiles.map((t) => t + 1).join('·')}칸`]
              : ['🚀 공중 호버!', `🎯폭격 ${bTiles.map((t) => t + 1).join('·')}칸`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            airborneAfter: true,
            bombTilesAfter: [...bTiles],
            wasFeint: isFeintStep,
            summary: `${actor.name} 호버 락온! (공중 부양 · ${bTiles.map((t) => `${t + 1}번`).join('·')}칸 🎯폭격 예고!)`,
          });
        } else if (move === 'soul_blink') {
          shiftFighter(actor, target, -2);
          actor.reaperTiles = [target.pos];
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '👻 망령 도약!', `💀사선 ${target.pos + 1}칸`]
              : ['👻 망령 도약!', `💀사선 ${target.pos + 1}칸`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            reaperTilesAfter: [...actor.reaperTiles],
            wasFeint: isFeintStep,
            summary: `${actor.name} 망령 도약! (2칸 유령 후퇴 · ${target.pos + 1}번 칸 💀사선 설치!)`,
          });
        } else if (move === 'ares_aegis') {
          shiftFighter(actor, target, 1);
          actor.guarding = true;
          actor.guardReflect = true;
          actor.shield = Math.min(3, actor.shield + 2);
          actor.shieldReflect = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '아이기스', `반사실드 ${actor.shield}`]
              : ['아이기스', `반사실드 ${actor.shield}`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            actorShieldReflectAfter: actor.shieldReflect,
            targetShieldAfter: target.shield,
            targetShieldReflectAfter: target.shieldReflect,
            wasFeint: isFeintStep,
            summary: `${actor.name} 전쟁신의 아이기스! (반사실드 ${actor.shield} · 훅으로 파쇄!)`,
          });
        } else if (move === 'valhalla_roar') {
          actor.hp = Math.min(actor.maxHp, actor.hp + 3);
          actor.exposed = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'move_step',
            damage: 0,
            bonusTags: ['HP +3', '+2탄', '빈틈 노출!'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            summary: `${actor.name} 발할라 함성! (HP +3 · +2탄 · 빈틈 노출!)`,
          });
        } else if (move === 'shadow_clone') {
          shiftFighter(actor, target, -1);
          actor.cloneStacks = Math.min(3, (actor.cloneStacks ?? 0) + 1);
          const wk = kageWeaknessLabel(actor.kageWeakness);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', `분신 x${actor.cloneStacks}/3`]
              : [`분신 x${actor.cloneStacks}/3`, `약점:${wk}`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            cloneStacksAfter: actor.cloneStacks,
            kageWeaknessAfter: actor.kageWeakness,
            wasFeint: isFeintStep,
            summary: `${actor.name} 그림자 분신술! (분신 ${actor.cloneStacks}/3 · 파훼 약점: ${wk}!)`,
          });
        } else if (move === 'shock_mine') {
          const secondTile =
            target.pos + 1 < actor.pos
              ? target.pos + 1
              : Math.max(RING_MIN, target.pos - 1);
          const tiles = Array.from(new Set([target.pos, secondTile])).filter((t) => t !== actor.pos);
          actor.shockTiles = tiles;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', `감전 ${tiles.map((t) => t + 1).join('·')}칸!`]
              : [`감전 ${tiles.map((t) => t + 1).join('·')}칸!`, '이동 회피!'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            shockTilesAfter: [...tiles],
            wasFeint: isFeintStep,
            summary: `${actor.name} 감전 지뢰 설치! (${tiles.map((t) => `${t + 1}번`).join('·')} 칸 — 벗어나세요!)`,
          });
        } else if (move === 'joker_trap') {
          jokerTrapActive = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '🃏 조커 트랩!', '공격 시 탄0!']
              : ['🃏 조커 트랩!', '공격 금지 · 스텝/위빙 파훼!'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 🃏 조커 트랩 전개! (공격 시 탄0·빈틈 / 위빙·스텝으로 역폭발!)`,
          });
        } else if (move === 'stealth_hack') {
          shiftFighter(actor, target, -1);
          const pool: number[] = [];
          for (let t = RING_MIN; t <= RING_MAX; t++) {
            if (t !== actor.pos && t !== target.pos) pool.push(t);
          }
          const decoy1 = pool.splice(Math.floor(rng() * pool.length), 1)[0] ?? RING_MAX;
          const decoy2 = pool.splice(Math.floor(rng() * pool.length), 1)[0] ?? Math.max(RING_MIN, RING_MAX - 1);
          const glitchTiles = Array.from(new Set([actor.pos, decoy1, decoy2])).sort((a, b) => a - b);
          actor.stealthGlitchTiles = glitchTiles;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '💻 시야 해킹 은신!', '잽·라이트 스캔!']
              : ['💻 시야 해킹 은신!', '위치 ??? · 잽/라이트 스캔!'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            stealthGlitchTilesAfter: [...glitchTiles],
            wasFeint: isFeintStep,
            summary: `${actor.name} 💻 시야 해킹 은신! 위치 3곳 분산 — 잽·라이트 원거리 스캔으로 해제!`,
          });
        } else if (move === 'rule_rewrite') {
          actor.rangeInverted = !actor.rangeInverted;
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: [
              actor.rangeInverted ? '👁️ 사거리 반전 ON!' : '👁️ 사거리 정상 복귀!',
              `실드 ${actor.shield}`,
            ],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            rangeInvertedAfter: actor.rangeInverted,
            wasFeint: isFeintStep,
            summary: actor.rangeInverted
              ? `${actor.name} 👁️ 법칙 개변! 원거리↔근접 사거리 반전 발동! (실드 ${actor.shield})`
              : `${actor.name} 👁️ 법칙 복구! 사거리 정상화 (실드 ${actor.shield})`,
          });
        } else if (move === 'rum_rage') {
          actor.hp = Math.min(actor.maxHp, actor.hp + 4);
          actor.shield = Math.min(3, actor.shield + 1);
          actor.enraged = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '🥃 럼주 광폭!', `HP+4 · 실드 ${actor.shield}`]
              : ['🥃 럼주 광폭!', 'HP +4 · 각성 +1', `실드 ${actor.shield}`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} 🥃 럼주 광폭! (HP +4 · +${stats.ammoGain}탄 · 실드 ${actor.shield} · 각성!)`,
          });
        } else if (move === 'crimson_mist') {
          shiftFighter(actor, target, -1);
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '진홍 안개', `실드 ${actor.shield}`]
              : ['🌫️ 진홍 안개', `실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} 🌫️ 진홍 안개화! (1칸 후퇴 · 지속 실드 ${actor.shield} · +${stats.ammoGain}탄)`,
          });
        } else if (move === 'sarcophagus_guard') {
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 2);
          const heal = actor.spriteId === 'ramses' ? 1 : 3;
          actor.hp = Math.min(actor.maxHp, actor.hp + heal);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '석관 방벽', `HP+${heal} · 실드 ${actor.shield}`]
              : ['⚱️ 석관 방벽', `HP +${heal}`, `실드 ${actor.shield}`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} ⚱️ 황금 석관 방벽! (HP +${heal} · 지속 실드 ${actor.shield} · +${stats.ammoGain}탄)`,
          });
        } else if (move === 'dragon_scales') {
          actor.guarding = true;
          actor.guardReflect = true;
          actor.shield = Math.min(3, actor.shield + 2);
          actor.shieldReflect = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '용린 갑각', `반사실드 ${actor.shield}`]
              : ['🛡️ 용린 갑각', `반사실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            actorShieldReflectAfter: actor.shieldReflect,
            targetShieldAfter: target.shield,
            targetShieldReflectAfter: target.shieldReflect,
            wasFeint: isFeintStep,
            summary: `${actor.name} 🛡️ 용린 갑각 전개! (반사실드 ${actor.shield} · 훅 파쇄 시 용린 폭발 +6!)`,
          });
        } else if (move === 'boiler_guard') {
          actor.guarding = true;
          actor.guardReflect = true;
          actor.shield = Math.min(3, actor.shield + 2);
          actor.shieldReflect = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', '보일러 방벽', `반사실드 ${actor.shield}`]
              : ['♨️ 보일러 방벽', `반사실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            actorShieldReflectAfter: actor.shieldReflect,
            targetShieldAfter: target.shield,
            targetShieldReflectAfter: target.shieldReflect,
            wasFeint: isFeintStep,
            summary: `${actor.name} ♨️ 고압 보일러 방벽! (반사실드 ${actor.shield} · 훅 파쇄 시 역폭발 -5!)`,
          });
        } else {
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep
              ? ['페인트!', `실드 ${actor.shield}`, `+${stats.ammoGain}탄`]
              : [`지속 실드 ${actor.shield}`, `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            wasFeint: isFeintStep,
            summary: `${actor.name} 철벽 가드! (지속 실드 ${actor.shield} · +${stats.ammoGain}탄)`,
          });
        }
        continue;
      }

      if (stats.kind === 'move') {
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) {
          playerComboHits = 0;
          if (activeRealm === 'steampunk' && (move === 'step_in' || move === 'backstep')) {
            actor.steamVentReady = true;
          }
          if (hasRelic(playerRelics, 'relic_volt') && (move === 'step_in' || move === 'backstep')) {
            actor.relicVoltReady = true;
          }
        }
        let sandRootedMove = false;
        if (stats.advanceBefore > 0) {
          if (isPlayer && activeRealm === 'pharaoh') {
            if (playerForwardMovesThisTurn >= 1) {
              sandRootedMove = true;
            } else {
              playerForwardMovesThisTurn += 1;
              shiftFighter(actor, target, stats.advanceBefore);
            }
          } else {
            shiftFighter(actor, target, stats.advanceBefore);
          }
        }
        if (stats.recoilAfter > 0) shiftFighter(actor, target, -stats.recoilAfter);
        if (isPlayer && move === 'backstep' && actor.pos < actorPosBefore) {
          playerBacksteppedMoved = true;
          playerSteppedMoved = true;
        }
        if (isPlayer && move === 'step_in' && actor.pos > actorPosBefore) {
          playerSteppedMoved = true;
        }
        let extraBackstepAmmo = false;
        if (isPlayer && move === 'backstep' && effectiveGym.backstep >= 3 && !actor.backstepBonusUsed) {
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
          actor.backstepBonusUsed = true;
          extraBackstepAmmo = true;
        }
        let cooledSolar = false;
        if (isPlayer && move === 'backstep' && target.spriteId === 'prometheus' && (actor.solarHeat ?? 0) >= 2) {
          actor.solarHeat = 0;
          actor.solarBurstReady = true;
          cooledSolar = true;
        }
        let grantedStepGuard = false;
        if (isPlayer && move === 'step_in' && effectiveGym.step_in >= 3) {
          actor.stepGuardActive = true;
          grantedStepGuard = true;
        }
        if (move === 'peekaboo_step' || move === 'red_hare_charge') {
          actor.guarding = true;
          actor.shield = Math.min(3, actor.shield + 1);
        }
        const rushShieldLabel = move === 'red_hare_charge' ? '적토마 실드' : '피카부 실드';
        const moveTags: string[] =
          move === 'peekaboo_step' || move === 'red_hare_charge'
            ? isFeintStep
              ? ['페인트!', `${rushShieldLabel} ${actor.shield}`, `+${stats.ammoGain}탄`]
              : [`${rushShieldLabel} ${actor.shield}`, `+${stats.ammoGain}탄`]
            : isFeintStep
              ? ['페인트!', `+${stats.ammoGain}탄`]
              : [extraBackstepAmmo ? '+2탄(훈련)' : `+${stats.ammoGain}탄`];
        if (isPlayer && move === 'backstep' && lowAmmoBeforeMove && actor.ammo < actor.maxAmmo && usePerkResearch('drum_mag')) {
          actor.ammo += 1;
          moveTags.push('드럼 탄창 연구 +1탄');
        }
        if (frostTag) moveTags.push(frostTag);
        if (grantedStepGuard) moveTags.push('스텝 가드(-1)');
        if (cooledSolar) moveTags.push('❄️ 태양열 냉각 (+3 폭발탄!)');
        if (sandRootedMove) moveTags.push('🌪️ 모래 늪 속박(전진 불가!)');
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'move_step',
          damage: 0,
          bonusTags: moveTags,
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          actorShieldAfter: actor.shield,
          targetShieldAfter: target.shield,
          solarHeatAfter: cooledSolar ? 0 : undefined,
          wasFeint: isFeintStep,
          summary: cooledSolar
            ? `${actor.name} 백스텝 냉각! 태양열 → ☀️ 태양 폭발탄(+3) 장전!`
            : move === 'peekaboo_step'
              ? `${actor.name} ${stats.name} (실드 ${actor.shield} · +${stats.ammoGain}탄)`
              : extraBackstepAmmo
                ? `${actor.name} ${stats.name} (전술 후퇴 +2탄!)`
                : grantedStepGuard
                  ? `${actor.name} ${stats.name} (+${stats.ammoGain}탄 · 스텝 가드)`
                  : `${actor.name} ${stats.name} (+${stats.ammoGain}탄)`,
        });
        continue;
      }

      // 4. Attack moves
      const hadJabSetup = actor.lastHitMove === 'jab';
      const hadHookSetup = actor.lastHitMove === 'hook';
      const hadStepInSetup = actor.lastMove === 'step_in';
      const hadBackstepSetup = actor.lastMove === 'backstep';
      const iaidoUsed = stats.requiresIaido ? actor.iaidoCharge : 0;
      if (stats.requiresIaido) {
        actor.iaidoCharge = 0;
      }
      const aimUsed = move === 'deadeye_snipe' ? (actor.deadshotAim ?? 0) : 0;
      if (move === 'deadeye_snipe') {
        actor.deadshotAim = 0;
      }
      // Track Player attack count for Relic Emperor (every 6th attack = Golden Bullet!)
      let isRelicGoldenBullet = false;
      if (isPlayer) {
        actor.attackCount = (actor.attackCount ?? 0) + 1;
        if (hasRelic(playerRelics, 'relic_emperor') && actor.attackCount % 6 === 0) {
          isRelicGoldenBullet = true;
        }
      }
      // Track R50 Magnum Emperor 6-chamber golden cylinder!
      let isEmperorSixth = false;
      if (!isPlayer && (move === 'golden_cylinder' || move === 'emperor_decree')) {
        const curChamber = actor.cylinderChamber ?? 1;
        if (curChamber >= 6) {
          isEmperorSixth = true;
          actor.cylinderChamber = 1;
        } else {
          actor.cylinderChamber = curChamber + 1;
        }
      }
      const ignoresEvasion =
        isPlayer && (move === 'jab' || move === 'cross') && hasPerk(playerPerks, 'pierce_scope');
      const effectiveUnslippable = Boolean(
        stats.unslippable ||
          isRelicGoldenBullet ||
          isEmperorSixth ||
          ignoresEvasion ||
          (move === 'deadeye_snipe' && aimUsed >= 1) ||
          (move === 'death_toll' && (actor.reaperDoom ?? 3) <= 0),
      );

      let isFatiguedJab = false;
      if (isPlayer) {
        playerAttackMoveCounts[move] = (playerAttackMoveCounts[move] ?? 0) + 1;
        if (move === 'jab') {
          playerJabCountThisTurn += 1;
          if (playerJabCountThisTurn >= 2) {
            isFatiguedJab = true;
          }
        }
      }

      let effectiveAdvanceBefore =
        isPlayer && move === 'jab' && isFatiguedJab ? 0 : stats.advanceBefore;
      if (isPlayer && activeRealm === 'pharaoh' && effectiveAdvanceBefore > 0) {
        if (playerForwardMovesThisTurn >= 1) {
          effectiveAdvanceBefore = 0;
        } else {
          playerForwardMovesThisTurn += 1;
        }
      }
      if (effectiveAdvanceBefore > 0) {
        shiftFighter(actor, target, effectiveAdvanceBefore);
      }

      // R40 Phantom Joker Trap! Attacking into joker_trap zeros player ammo & exposes!
      if (isPlayer && jokerTrapActive) {
        jokerTrapTriggered = true;
        actor.ammo = 0;
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        playerComboHits = 0;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['🃏 조커 트랩 발동!', '탄창 0 · 빈틈!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: 0,
          targetAmmoAfter: target.ammo,
          summary: `${target.name} 🃏 조커 트랩 적중! ${actor.name} 탄창 전량 소실 · 빈틈 노출!`,
        });
        continue;
      }

      // Russian Roulette 50% Blank Shot! (Clicks harmlessly & exposes Ricochet!)
      if (move === 'russian_roulette' && rng() < 0.5) {
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (target.slipping) {
          target.slipping = false; // Do not punish defender for slipping a blank chamber
        }
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_whiff',
          damage: 0,
          bonusTags: ['찰칵! 공포탄!', '리코셰 빈틈!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${actor.name} 러시안 룰렛 — 찰칵! 공포탄! (빈틈 노출!)`,
        });
        continue;
      }

      // One-Two Stepback Snipe: Jab/Mark setup Cross at point-blank dist === 1 steps back 1 tile before firing
      // (replaces post-shot recoil so it doesn't double-recoil). If pinned in corner, fires a 70% emergency shot!
      let usedOneTwoStepback = false;
      let pointBlankCrossFalloff = false;
      if (
        isPlayer &&
        move === 'cross' &&
        stats.minRange >= 2 &&
        Math.abs(actor.pos - target.pos) === 1 &&
        (target.markStacks > 0 || actor.lastHitMove === 'jab' || actor.lastMove === 'jab')
      ) {
        const preBackPos = actor.pos;
        shiftFighter(actor, target, -1);
        if (actor.pos !== preBackPos) {
          usedOneTwoStepback = true;
        } else {
          pointBlankCrossFalloff = true;
        }
      }

      const dist = Math.abs(actor.pos - target.pos);
      const omegaSniperExt =
        actor.spriteId === 'omega_mkx' && actor.omegaProtocol === 'sniper' ? 1 : 0;
      const effectiveMinRange = pointBlankCrossFalloff ? 1 : stats.minRange;
      const effectiveMaxRange =
        (move === 'cross' && target.markStacks > 0 ? stats.maxRange + 1 : stats.maxRange) +
        omegaSniperExt +
        (isPlayer && punishOpening === 'metatron' && move === 'hook' ? METATRON_OVERLOAD_HOOK_REACH : 0);
      // Valkyrie splash_missile: when bombTiles are locked, hits ONLY targets standing on a red bombing tile!
      const isBombLocked = move === 'splash_missile' && (actor.bombTiles?.length ?? 0) > 0;
      const inRange = isBombLocked
        ? Boolean(actor.bombTiles?.includes(target.pos))
        : dist >= effectiveMinRange && dist <= effectiveMaxRange;
      if (move === 'splash_missile') {
        actor.bombTiles = [];
        actor.airborne = false;
      }

      const ignoreCornerRecoil =
        stats.ignoreCornerRecoil ||
        (isPlayer && move === 'cross' && (effectiveGym.cross >= 3 || target.markStacks > 0));
      const applyRecoil = (): boolean => {
        if (stats.recoilAfter > 0 && !usedOneTwoStepback) {
          const { hitWall } = shiftFighter(actor, target, -stats.recoilAfter);
          if (hitWall && move === 'cross' && !ignoreCornerRecoil) {
            actor.exposed = true;
            return true;
          }
        }
        return false;
      };

      // Case A: Out of range -> WHIFF!
      if (!inRange) {
        const cornerRecoil = applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;

        const isTidalBlindspot = !isPlayer && move === 'tidal_wave' && dist < stats.minRange;
        if (isTidalBlindspot && target.side === 'player') {
          target.counterReady = true;
        }

        const whiffTags = isBombLocked
          ? ['🎯 폭격 회피!', '안전 칸 탈출!']
          : isTidalBlindspot
            ? ['🌊 대해일 사각지대!', '카운터 장전', '빈틈']
            : (move === 'deadeye_snipe' || move === 'splash_missile') && dist < stats.minRange
              ? [move === 'splash_missile' ? '미사일 사각지대!' : '저격 사각지대!', '빈틈']
              : cornerRecoil
                ? ['WHIFF!', '코너 반동·빈틈']
                : ['WHIFF!', '빈틈'];
        // Boss Relic: Ricochet Revolver — 50% lucky chance a missed/whiffed player shot bounces off the wall for 2 dmg!
        let relicRicochetHit = false;
        if (isPlayer && hasRelic(playerRelics, 'relic_ricochet') && rng() < 0.5) {
          relicRicochetHit = true;
          target.hp = Math.max(0, target.hp - 2);
          whiffTags.push('🤠 유물 도탄 +2!');
        }
        // Perk: Phantom Backstep (6-A) OR Butterfly Shuffle — backstep/shuffle-jab whiff grants +2 ammo & Counter!
        if (
          !isPlayer &&
          target.side === 'player' &&
          ((hasPerk(playerPerks, 'phantom_backstep') &&
            (playerPlan[beatIndex] === 'backstep' || prevBeatPlayerBackstep)) ||
            (hasPerk(playerPerks, 'butterfly_shuffle') && playerShuffleRetreated))
        ) {
          target.ammo = Math.min(target.maxAmmo, target.ammo + 2);
          target.counterReady = true;
          whiffTags.push(playerShuffleRetreated ? '🦋 나비 셔플 +2탄·카운터!' : '잔상 +2탄·카운터!');
          if (hasPerk(playerPerks, 'phantom_counter')) {
            target.phantomPriority = true;
            whiffTags.push('팬텀 최우선!');
          }
        }
        // Perk: Trap Step — inducing whiff via step_in/backstep grants +3 dmg on next player attack!
        if (
          !isPlayer &&
          target.side === 'player' &&
          hasPerk(playerPerks, 'trap_step') &&
          (playerSteppedMoved || prevBeatPlayerStepped)
        ) {
          target.trapStepReady = true;
          whiffTags.push('트랩 스텝 +3!');
        }

        const outspacedCounter = !isPlayer && originDuel && move === 'origin_counter_jab' && dist >= 3;
        if (outspacedCounter) {
          actor.counterReady = false;
          enemy.finaleOpening = 'origin';
          punishOpening = 'origin';
          whiffTags.push('중심 무너짐!', '후속 공격 확정 명중');
        }
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_whiff',
          finaleOpening: outspacedCounter ? 'origin' : undefined,
          damage: 0,
          bonusTags: whiffTags,
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          iaidoChargeAfter: actor.iaidoCharge,
          deadshotAimAfter: actor.deadshotAim,
          bombTilesAfter: move === 'splash_missile' ? [] : undefined,
          airborneAfter: move === 'splash_missile' ? false : undefined,
          summary: isBombLocked
            ? `${actor.name} 융단 폭격 빗나감! (안전 칸 탈출 성공!)`
            : isTidalBlindspot
              ? `${actor.name} ${stats.shortLabel} 불가! (1칸 초근접 잠수 회피 · 카운터 장전!)`
              : (move === 'deadeye_snipe' || move === 'splash_missile') && dist < stats.minRange
                ? `${actor.name} ${stats.shortLabel} 불가! (1칸 초근접 사각지대 · 빈틈)`
                : relicRicochetHit
                  ? `${actor.name} 헛격발 → 🤠 유물 도탄 반사 2뎀 명중!`
                  : `${actor.name} ${stats.shortLabel} 헛격발! (사거리 밖)`,
        });
        if (relicRicochetHit && target.hp <= 0) {
          winner = actor.side;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'ko',
            damage: 0,
            bonusTags: ['🤠 유물 도탄 K.O.!'],
            actorPosBefore: actor.pos,
            actorPosAfter: actor.pos,
            targetPosBefore: target.pos,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: 0,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            summary: `${target.name} 유물 도탄 K.O.! ${actor.name} 승리!`,
          });
          break;
        }
        continue;
      }

      // Case B0: Perk Phantom Backstep (6-A) — stepping back to enemy's max-range edge evades via afterimage!
      if (
        !isPlayer &&
        !effectiveUnslippable &&
        target.side === 'player' &&
        hasPerk(playerPerks, 'phantom_backstep') &&
        playerBacksteppedMoved &&
        dist === effectiveMaxRange
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        target.counterReady = true;
        target.ammo = Math.min(target.maxAmmo, target.ammo + 2);
        const phantomTags = ['잔상 회피 +2탄!', '카운터 장전'];
        if (hasPerk(playerPerks, 'phantom_counter')) {
          target.hp = Math.min(target.maxHp, target.hp + 2);
          target.phantomPriority = true;
          phantomTags.push('HP +2', '팬텀 최우선!');
        }

        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: phantomTags,
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          iaidoChargeAfter: actor.iaidoCharge,
          summary: `${target.name} 잔상 백스텝 회피 (+2탄)! ${actor.name} 끝사거리 헛침 → 카운터!`,
        });
        continue;
      }

      // Case B0.2: Perk Shadow Step / Fusion Phase Step — stepping in phases through enemy ranged attacks (dist >= 2)!
      if (
        !isPlayer &&
        !effectiveUnslippable &&
        target.side === 'player' &&
        hasPerk(playerPerks, 'shadow_step') &&
        playerPlan[beatIndex] === 'step_in' &&
        dist >= 2 &&
        rng() < 0.5
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        target.counterReady = true;
        target.ammo = Math.min(target.maxAmmo, target.ammo + 2);
        chargeOverdrive(25);
        const shadowTags = ['⚡ 섀도우 스텝 회피!', '+2탄·카운터'];
        if (hasPerk(playerPerks, 'phase_step')) {
          target.phaseStepReady = true;
          shadowTags.push('차원 도약(+4·확정크리)!');
        }
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: shadowTags,
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          overdriveAfter: player.overdrive,
          summary: `${target.name} ⚡ 섀도우 스텝으로 원거리 공격 관통 회피! (+2탄 · 카운터!)`,
        });
        continue;
      }

      // Case B0.5: Muhammad Alian passive OR Player Relic Ali (max 2/round, 2-turn cooldown, +1 ammo, no free counter!)
      const actorEffSpeed = getEffectiveSpeed(actor, target, move, playerPerks);
      const isRelicAliDodge =
        !isPlayer &&
        hasRelic(playerRelics, 'relic_ali') &&
        (target.aliDodgeCharges ?? 2) > 0 &&
        (target.aliDodgeCooldown ?? 0) === 0 &&
        actorEffSpeed <= 1 &&
        !actor.counterReady &&
        !effectiveUnslippable;
      if (
        (isPlayer && target.spriteId === 'ali' && actorEffSpeed <= 1 && !actor.counterReady && !ignoresEvasion) ||
        isRelicAliDodge
      ) {
        applyRecoil();
        actor.exposed = !isRelicAliDodge;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;
        if (isRelicAliDodge) {
          target.aliAutoDodgeUsed = true;
          target.aliDodgeCharges = Math.max(0, (target.aliDodgeCharges ?? 2) - 1);
          target.aliDodgeCooldown = 2;
          target.ammo = Math.min(target.maxAmmo, target.ammo + 1);
        } else {
          target.counterReady = true;
        }
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: isRelicAliDodge
            ? ['🦋 나비 유물 회피!', `+1탄 (잔여 ${target.aliDodgeCharges ?? 0}회)`]
            : ['알리 셔플 회피!', '느린 공격 무효'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: isRelicAliDodge
            ? `${target.name} 🦋 나비 유물 자동 회피 (+1탄 · 잔여 ${target.aliDodgeCharges ?? 0}회)!`
            : `${target.name} 나비처럼 자동 회피! (느린 공격 무효 · 셋업/카운터 필수)`,
        });
        continue;
      }

      // Case B0.54: Valkyrie Airborne Hover — evades melee Hook/Upper in mid-air (shoot down with Jab/Cross!)
      if (isPlayer && target.airborne && (move === 'hook' || move === 'upper')) {
        applyRecoil();
        actor.lastHitMove = null;
        actor.lastMove = move;
        playerComboHits = 0;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['🚀 공중 호버 회피!', '잽·라이트로 격추!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          airborneAfter: true,
          summary: `${target.name} 공중 호버로 근접 타격 회피! (잽·라이트로 격추하세요!)`,
        });
        continue;
      }

      // Case B0.545: R80 Zero-Day Stealth Glitch — melee Hook/Upper has 50% miss chance vs stealth hologram!
      if (
        isPlayer &&
        (target.stealthGlitchTiles?.length ?? 0) > 0 &&
        (move === 'hook' || move === 'upper') &&
        !isOverdriveTurn &&
        !hasPerk(playerPerks, 'pierce_scope') &&
        rng() < 0.5
      ) {
        applyRecoil();
        actor.lastHitMove = null;
        actor.lastMove = move;
        playerComboHits = 0;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['💻 글리치 허상 타격!', '잽·라이트로 스캔!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          stealthGlitchTilesAfter: [...(target.stealthGlitchTiles ?? [])],
          summary: `${target.name} 💻 홀로그램 허상 타격! (잽·라이트 원거리 스캔으로 은신 해제!)`,
        });
        continue;
      }

      // Case B0.55: Kage Shadow Clones (0..3) — non-weakness hits sacrifice 1 clone to shield Kage (0 dmg)!
      // Matching Kage's current random weakness shatters ALL clones with massive bonus damage!
      if (isPlayer && (target.cloneStacks ?? 0) > 0) {
        const wk = target.kageWeakness ?? 'hook';
        const matchedWeakness = wk === 'counter' ? actor.counterReady : move === wk;
        if (!matchedWeakness) {
          applyRecoil();
          target.cloneStacks = Math.max(0, (target.cloneStacks ?? 1) - 1);
          actor.lastHitMove = null;
          actor.lastMove = move;
          playerComboHits = 0;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'attack_dodged',
            damage: 0,
            bonusTags: [`분신 대신 피격! (${target.cloneStacks}남음)`, `🎯약점: ${kageWeaknessLabel(wk)}!`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            cloneStacksAfter: target.cloneStacks,
            kageWeaknessAfter: target.kageWeakness,
            summary: `${target.name} 분신이 대신 맞고 소멸! (남은 분신 ${target.cloneStacks} · 약점: ${kageWeaknessLabel(wk)}!)`,
          });
          continue;
        }
      }

      // Case B0.56: Musashi Heaven/Earth Dual-Blade Stance Reflection!
      // Heaven (☀️ 천): reflects ranged jab/cross (-2 counter)! Earth (🌙 지): reflects close hook/upper (-2 counter)!
      if (
        isPlayer &&
        target.spriteId === 'musashi' &&
        !actor.counterReady &&
        !target.musashiClashBroken &&
        !ignoresEvasion
      ) {
        const stance = target.musashiStance ?? 'heaven';
        const isReflectedMove =
          (stance === 'heaven' && (move === 'jab' || move === 'cross')) ||
          (stance === 'earth' && (move === 'hook' || move === 'upper'));
        if (isReflectedMove) {
          applyRecoil();
          actor.exposed = true;
          actor.lastHitMove = null;
          actor.lastMove = move;
          playerComboHits = 0;
          actor.hp = Math.max(0, actor.hp - 2);
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'attack_dodged',
            damage: 0,
            bonusTags:
              stance === 'heaven'
                ? ['☀️ 천(天) 쌍검 반사 -2!', '어퍼·훅으로 파훼!']
                : ['🌙 지(地) 쌍검 반사 -2!', '잽·라이트로 파훼!'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            musashiStanceAfter: stance,
            summary:
              stance === 'heaven'
                ? `${target.name} ☀️ 천(天) 태세로 원거리 반사! (-2 HP · 어퍼/훅으로 파훼!)`
                : `${target.name} 🌙 지(地) 태세로 근접 반사! (-2 HP · 잽/라이트로 파훼!)`,
          });
          if (actor.hp <= 0) {
            winner = target.side;
            events.push({
              beatIndex,
              actor: target.side,
              target: actor.side,
              move: 'cross_slash',
              type: 'ko',
              damage: 0,
              bonusTags: ['쌍검 반사 K.O.!'],
              actorPosBefore: target.pos,
              actorPosAfter: target.pos,
              targetPosBefore: actor.pos,
              targetPosAfter: actor.pos,
              actorHpAfter: target.hp,
              targetHpAfter: 0,
              actorAmmoAfter: target.ammo,
              targetAmmoAfter: actor.ammo,
              summary: `${actor.name} 이도류 반사 K.O.! ${target.name} 승리!`,
            });
            break;
          }
          continue;
        }
      }

      // Case B0.57: Musashi heaven_cleave CLASH! Meeting it with Counter OR same-speed Cross/Upper triggers ⚔️ CLASH!!
      if (
        !isPlayer &&
        move === 'heaven_cleave' &&
        (target.counterReady || playerPlan[beatIndex] === 'cross' || playerPlan[beatIndex] === 'upper')
      ) {
        actor.musashiClashBroken = true;
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        target.counterReady = true;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['⚔️ CLASH!! 검극 승리!', '무사시 기절 (다음 타 2배!)'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          isClash: true,
          cutInText: '⚔️ CLASH!! 찰나의 합 승리!!',
          cutInColor: '#fef08a',
          summary: `${target.name} ⚔️ CLASH(합) 승리!! ${actor.name} 자세 완전 붕괴 (다음 공격 2배 피해!)`,
        });
        continue;
      }

      // Case B0.6: Floyd Shoulder Roll deflects straight jab/cross completely & loads counter!
      if (
        isPlayer &&
        target.shoulderRolling &&
        (move === 'jab' || move === 'cross') &&
        !actor.counterReady &&
        !stats.guardPierce &&
        !ignoresEvasion
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;
        target.shoulderRolling = false;
        target.counterReady = true;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['숄더 롤 흘리기!', '카운터 장전'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${target.name} 숄더 롤로 직선 타격 흘리기! (어퍼·훅으로 파훼)`,
        });
        continue;
      }

      // Case B0.7: Wicks Gun-Kata Parry deflects close Jab/Hook (dist <= 2), counters -2 HP & steals 1 ammo!
      if (
        isPlayer &&
        target.gunkataParrying &&
        (move === 'jab' || move === 'hook') &&
        dist <= 2 &&
        !actor.counterReady &&
        !stats.guardPierce &&
        !ignoresEvasion
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        playerComboHits = 0;
        target.gunkataParrying = false;
        actor.hp = Math.max(0, actor.hp - 2);
        const stoleAmmo = actor.ammo > 0;
        if (stoleAmmo) actor.ammo = Math.max(0, actor.ammo - 1);
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: stoleAmmo ? ['건카타 반격 -2!', '탄창 탈취 -1!'] : ['건카타 반격 -2!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${target.name} 건카타 흘리기! ${actor.name} 반격(-2 HP${stoleAmmo ? '·탄-1' : ''}) (어퍼·라이트 파훼)`,
        });
        if (actor.hp <= 0) {
          winner = target.side;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'gunkata_parry',
            type: 'ko',
            damage: 0,
            bonusTags: ['K.O.!'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: 0,
            actorAmmoAfter: target.ammo,
            targetAmmoAfter: actor.ammo,
            summary: `${actor.name} 건카타 반격 K.O.! ${target.name} 승리!`,
          });
          break;
        }
        continue;
      }

      // Case B1: Target is slipping -> DODGED (+2/+3 ammo & Counter) OR GRAZE on failed standard Slip!
      // Unslippable attacks (Magnum Barrage, Aimed Deadeye Snipe) pierce Slip completely!
      let slipGrazed = false;
      let piercedSlip = false;
      if (target.slipping) {
        if (effectiveUnslippable) {
          target.slipping = false;
          piercedSlip = true;
        } else {
          const isSignaturePerfectSlip = target.peekabooSlipping || target.lastMove === 'ali_shuffle';
          const targetSlipUses = target.side === 'player' ? playerSlipUses : enemySlipUses;
          const slipChance = isSignaturePerfectSlip
            ? 1
            : getSlipSuccessChance(
                actorEffSpeed,
                targetSlipUses,
                playerPerks,
                target.side === 'player',
                effectiveGym,
              );

          const frostPenalty = activeRealm === 'frost' && target.side === 'player' && (target.frostStacks ?? 0) === 2
            ? 0.35 : 0;
          if (isSignaturePerfectSlip || rng() < Math.max(0.05, slipChance - frostPenalty)) {
            applyRecoil();
            // Slip grants Counter (+2 & pierce) +2 ammo (+3 vs Tommy Burst!) WITHOUT double-dipping Exposed!
            actor.lastHitMove = null;
            actor.lastMove = move;
            if (isPlayer) playerComboHits = 0;
            target.slipping = false;
            target.counterReady = true;
            if (originDuel && target.side === 'player') target.originSlipCounterReady = true;
            const slipAmmoGain = move === 'tommy_burst' ? 3 : 2;
            target.ammo = Math.min(target.maxAmmo, target.ammo + slipAmmoGain);

            const dodgeTags =
              move === 'tommy_burst'
                ? ['토미 회피 +3탄!', '카운터 장전']
                : ['SLIP +2탄!', '카운터 장전'];
            if (target.side === 'player') {
              chargeOverdrive(25);
              if (activeRealm === 'abyss') {
                enemy.abyssInsight = true;
                enemy.abyssCounterReady = true;
                dodgeTags.push('👁️ 심연 간파 · 다음 적 행동 전부 공개');
              }
              if (actor.spriteId === 'asura') asuraCounterplays += 1;
            }
            if (target.side === 'player' && hasPerk(playerPerks, 'counter_gloves')) {
              const cgHeal = activeRealm === 'gothic' ? 1 : 2;
              target.hp = Math.min(target.maxHp, target.hp + cgHeal);
              dodgeTags.push(`HP +${cgHeal}`);
            }
            if (target.side === 'player' && activeRealm === 'gothic') {
              actor.hp = Math.max(0, actor.hp - 6);
              dodgeTags.push('🥈 은탄 출혈 -6!');
              if (actor.spriteId === 'dracula') {
                actor.abyssBossOpening = 'silver';
                dodgeTags.push('은탄 낙인 · 다음 적중 흡혈 차단');
              }
            }
            if (target.side === 'player' && target.markStacks > 0) {
              target.markStacks = Math.max(0, target.markStacks - 1);
              dodgeTags.push('표식 정화 -1!');
            }
            if (target.side === 'player' && actor.spriteId === 'reaper') {
              actor.reaperDoom = Math.min(3, (actor.reaperDoom ?? 3) + 1);
              actor.reaperReverseBrand = true;
              dodgeTags.push(`💀 카운트 되감기(${actor.reaperDoom})·역낙인+3!`);
            }
            if (target.side === 'player' && actor.spriteId === 'old_bolt' && actor.boltTrial === 'slip_dodge') {
              boltTrialCompleted = true;
            }
            if (move === 'gatling_spin') {
              const nextHeat = (actor.spinUp ?? 0) + 1;
              if (nextHeat >= 3) {
                actor.spinUp = 0;
                actor.overheated = true;
                actor.exposed = true;
                dodgeTags.push('🔥 과열 유발! (방열 +3뎀)');
              } else {
                actor.spinUp = nextHeat;
              }
            }

            events.push({
              beatIndex,
              actor: actor.side,
              target: target.side,
              move,
              type: 'attack_dodged',
              damage: 0,
              bonusTags: dodgeTags,
              actorPosBefore,
              actorPosAfter: actor.pos,
              targetPosBefore,
              targetPosAfter: target.pos,
              actorHpAfter: actor.hp,
              targetHpAfter: target.hp,
              actorAmmoAfter: actor.ammo,
              targetAmmoAfter: target.ammo,
              iaidoChargeAfter: actor.iaidoCharge,
              deadshotAimAfter: actor.deadshotAim,
              reaperDoomAfter: actor.spriteId === 'reaper' ? actor.reaperDoom : undefined,
              spinUpAfter: move === 'gatling_spin' ? actor.spinUp : undefined,
              overheatedAfter: move === 'gatling_spin' ? actor.overheated : undefined,
              overdriveAfter: target.side === 'player' ? player.overdrive : undefined,
              summary: `${target.name} 위빙 회피 (+${slipAmmoGain}탄)! ${actor.name} 헛격발 → 카운터!`,
            });
            continue;
          }

          // Standard Slip failed -> GRAZE (half damage, no knockback/execution, no counter/ammo!)
          target.slipping = false;
          slipGrazed = true;
        }
      }

      // Case B2: Target is Philosopher `flow_step` -> Flexible Dodge + Soft 2-DMG Redirect!
      if (target.flowing && !ignoresEvasion) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;
        target.flowing = false;
        actor.hp = Math.max(0, actor.hp - 2);

        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['흘리기 반격 -2!'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${target.name} 유연한 흘리기! ${actor.name} 역습 (-2 HP)`,
        });

        if (actor.hp <= 0) {
          winner = target.side;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'flow_step',
            type: 'ko',
            damage: 0,
            bonusTags: ['K.O.!'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: 0,
            actorAmmoAfter: target.ammo,
            targetAmmoAfter: actor.ammo,
            summary: `${actor.name} K.O.! ${target.name} 승리!`,
          });
          break;
        }
        continue;
      }

      // Case B3: Player Base Accuracy Roll (75~80% Lv0 -> up to 100% via Gym/Setups/Combos/Overdrive/Pierce Scope!)
      // Corsair Storm Deck (101~110F) applies -20% wave sway to 3+ tile ranged shots even with Pierce Scope!
      const stormDeckRangedPenalty =
        isPlayer && activeRealm === 'corsair' && dist >= 3 && !isOverdriveTurn && !isRelicGoldenBullet ? 0.2 : 0;
      if (isPlayer && !punishOpening && !isOverdriveTurn && (!ignoresEvasion || stormDeckRangedPenalty > 0) && !isRelicGoldenBullet) {
        const acc = getPlayerAttackAccuracy({
          move,
          distAfterAdvance: dist,
          targetMarked: target.markStacks > 0,
          targetExposed: target.exposed,
          targetHasGuardOrShield: target.guarding || target.shield > 0 || target.iaidoStanceActive,
          counterReady: actor.counterReady,
          hadJabSetup,
          hadHookSetup,
          hadStepInSetup,
          hadBackstepSetup,
          comboChain: playerComboHits,
          playerPerks,
          gymLevels: effectiveGym,
        });
        const repeatPenalty =
          hasMut('mut_jab_read') && (playerAttackMoveCounts[move] ?? 0) >= 2 ? 0.2 : 0;
        const baseAcc = ignoresEvasion ? 1 : acc.chance;
        const effectiveAccChance = Math.max(0.3, baseAcc - repeatPenalty - stormDeckRangedPenalty);
        if (effectiveAccChance < 1 && rng() >= effectiveAccChance) {
          const pct = Math.round(effectiveAccChance * 100);
          playerComboHits = 0;
          if (acc.isFarUpper) {
            const taunt = getUpperFarTaunt(target.spriteId);
            actor.exposed = true;
            actor.lastHitMove = null;
            actor.lastMove = move;
            events.push({
              beatIndex,
              actor: actor.side,
              target: target.side,
              move,
              type: 'attack_dodged',
              damage: 0,
              bonusTags: [`끝사거리 ${pct}% 회피!`, taunt, '빈틈'],
              actorPosBefore,
              actorPosAfter: actor.pos,
              targetPosBefore,
              targetPosAfter: target.pos,
              actorHpAfter: actor.hp,
              targetHpAfter: target.hp,
              actorAmmoAfter: actor.ammo,
              targetAmmoAfter: target.ammo,
              actorShieldAfter: actor.shield,
              targetShieldAfter: target.shield,
              summary: `${target.name} "${taunt}" — 원거리 어퍼컷 가볍게 회피! (명중 ${pct}% · 빈틈)`,
            });
            continue;
          }

          // Standard accuracy miss: consumes ammo & applies recoil, but NO unfair Exposed penalty!
          const cornerRecoil = applyRecoil();
          actor.lastHitMove = null;
          actor.lastMove = move;
          let relicBounceHit = false;
          const missTags = cornerRecoil
            ? ['빗나감!', `명중 ${pct}%`, '코너 반동·빈틈']
            : ['빗나감!', `명중 ${pct}%`];
          if (hasPerk(playerPerks, 'double_nothing') && actor.ammo > 0) {
            actor.ammo = Math.max(0, actor.ammo - 1);
            missTags.push('🎲 빗나감 -1탄');
          }
          if (hasRelic(playerRelics, 'relic_ricochet') && rng() < 0.5) {
            relicBounceHit = true;
            target.hp = Math.max(0, target.hp - 2);
            missTags.push('🤠 유물 도탄 +2!');
          }
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'attack_whiff',
            damage: relicBounceHit ? 2 : 0,
            bonusTags: missTags,
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            actorShieldAfter: actor.shield,
            targetShieldAfter: target.shield,
            summary: relicBounceHit
              ? `${actor.name} 빗나감 → 🤠 유물 도탄 반사 2뎀!`
              : `${actor.name} ${stats.shortLabel} 빗나감! (명중 ${pct}%)`,
          });
          if (relicBounceHit && target.hp <= 0) {
            winner = actor.side;
            events.push({
              beatIndex,
              actor: actor.side,
              target: target.side,
              move,
              type: 'ko',
              damage: 0,
              bonusTags: ['🤠 유물 도탄 K.O.!'],
              actorPosBefore: actor.pos,
              actorPosAfter: actor.pos,
              targetPosBefore: target.pos,
              targetPosAfter: target.pos,
              actorHpAfter: actor.hp,
              targetHpAfter: 0,
              actorAmmoAfter: actor.ammo,
              targetAmmoAfter: target.ammo,
              summary: `${target.name} 유물 도탄 K.O.! ${actor.name} 승리!`,
            });
            break;
          }
          continue;
        }
      }

      // Case C: HIT! Calculate base + boss + synergy bonuses
      // Interrupting Magnum King's Barrage (or Emperor's Decree with Hook/Upper) strictly requires close-range (1~2 tiles)!
      const specialistCast = isPlayer && isAbyssSpecialistMove(eMove) && MOVES[eMove].interruptible;
      if (specialistCast) beatHitReceived[target.side] = true;
      if (dist <= 2) {
        beatHitReceived[target.side] = true;
        if (isPlayer && (move === 'hook' || move === 'upper')) {
          beatHeavyInterrupt[target.side] = true;
        }
      }
      if (isPlayer) {
        chargeOverdrive(15);
      } else {
        chargeOverdrive(15);
      }
      let damage = stats.damage;
      let knockback = stats.knockback;
      let pierceGuard = stats.guardPierce || isRelicGoldenBullet || (!isPlayer && isEmperorSixth);
      if (!isPlayer && originDuel && move === 'origin_counter_jab') actor.counterReady = true;
      const wasCounter = actor.counterReady;
      const finalePunish = isPlayer ? punishOpening : undefined;
      const bonusTags: string[] = [];
      if (finalePunish === 'origin') {
        damage += ORIGIN_DISTANCE_PUNISH_BONUS;
        bonusTags.push('중심 무너짐 +' + ORIGIN_DISTANCE_PUNISH_BONUS + '!');
      } else if (finalePunish === 'metatron') {
        bonusTags.push('광륜 과부하 · 확정 명중');
      }
      const gymPower = isPlayer ? getGymAttackDamageBonus(move, effectiveGym) : 0;
      if (gymPower > 0) {
        damage += gymPower;
        bonusTags.push(`Lv4 훈련 +${gymPower}`);
      }
      if (isPlayer && activeRealm === 'ark' && beatIndex === lastPlayerAttackBeat && distinctArkPlan) {
        damage += 3;
        pierceGuard = true;
        bonusTags.push('⚖️ 성역 돌파 +3 · 관통!');
      }
      if (usedOneTwoStepback) {
        bonusTags.push('🔫 원-투 스텝백!');
      }
      let customCutInText: string | undefined =
        move === 'magnum_barrage' && beatIndex > 0 ? undefined : stats.cutInText;
      let customCutInColor: string | undefined = stats.cutInColor;
      if (isFeintStep) {
        bonusTags.push('페인트 기습!');
      }
      if (piercedSlip) {
        bonusTags.push(move === 'deadeye_snipe' ? '락온 위빙 불가!' : '위빙 불가 탄막!');
      }
      const abyssCast = eMove === 'whiteout' || eMove === 'royal_showdown' || eMove === 'abyssal_call' ||
        eMove === 'judgment_ray' || eMove === 'origin_pulse';
      if (isPlayer && !abyssCast && !specialistCast && MOVES[eMove].interruptible) {
        const isEmp = enemyPlan[beatIndex] === 'emperor_decree';
        if (isEmp) {
          bonusTags.push(
            dist <= 2 && (move === 'hook' || move === 'upper')
              ? '황금탄 역폭발 저지!'
              : '훅·어퍼 근접 저지 필요!',
          );
        } else {
          bonusTags.push(dist <= 2 ? '근접 난사 저지!' : '3칸↑ 난사 중단 불가!');
        }
      }

      // === JAB & CROSS OUTBOXING UPGRADE ===
      // 0) R70 Asura: fast Jab beating an enemy attack counts as blue-aura counterplay even without Counter-Jab perk!
      if (
        isPlayer &&
        move === 'jab' &&
        beatFirstActor === 'player' &&
        MOVES[eMove].kind === 'attack' &&
        target.spriteId === 'asura'
      ) {
        asuraCounterplays += 1;
        bonusTags.push('🔵 잽 선공 파훼!');
      }
      // 1) Perk Counter-Jab / Fusion Stopper-Jab: fast Jab beating an enemy attack cancels enemy attack (halved on fatigued 2nd+ jab!)
      if (
        isPlayer &&
        move === 'jab' &&
        beatFirstActor === 'player' &&
        MOVES[eMove].kind === 'attack' &&
        hasPerk(playerPerks, 'counter_jab')
      ) {
        const isStopper = hasPerk(playerPerks, 'stopper_jab');
        const baseStunChance = isStopper ? 0.65 : target.markStacks > 0 ? 0.6 : 0.4;
        const stunChance = isFatiguedJab ? baseStunChance * 0.5 : baseStunChance;
        if (rng() < stunChance) {
          enemyCounterJabStunned = true;
          if (isStopper) {
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
            bonusTags.push('⚡ 스톱퍼 잽 스턴! (+1탄·적 공격 무효!)');
          } else {
            bonusTags.push('⚡ 카운터 잽 스턴! (적 공격 무효!)');
          }
        }
      }
      // 2) Cross Long-Range Bonus (+1 dmg & +12% Lucky Crit at dist >= 3); guard pierce belongs to AP Railgun / Railgun Cannon!
      const isLongRangeCross = isPlayer && move === 'cross' && dist >= 3;
      if (isLongRangeCross) {
        damage += 1;
        bonusTags.push('🎯 장거리 저격 +1!');
      }

      // === OVERDRIVE FINISHER (+3 dmg & Guard Pierce on final attack beat!) ===
      if (isPlayer && isOverdriveTurn && beatIndex === lastPlayerAttackBeat) {
        damage += 3;
        pierceGuard = true;
        customCutInText = '⚡ 1-2-BANG!! OVERDRIVE!!';
        customCutInColor = '#fde047';
        bonusTags.push('🔥 OVERDRIVE 피니시 +3!');
      }
      // === RELIC EMPEROR (6th Attack = Golden Bullet +4 & Guard Pierce!) ===
      if (isRelicGoldenBullet) {
        damage += 4;
        pierceGuard = true;
        bonusTags.push('🪙 황금탄 +4·관통!');
      }
      // === TOWER BOSSES: R50 Emperor, R60 Leviathan, R70 Asura, R80 Zero-Day, R90 Prometheus ===
      if (!isPlayer && isEmperorSixth) {
        damage = Math.max(damage, 7);
        bonusTags.push('👑 6발째 황금탄 (위빙불가 7뎀)!');
      }
      if (move === 'harpoon_pull') {
        shiftFighter(target, actor, 2);
        bonusTags.push('⚓ 작살 견인 (2칸 끌어당김)!');
      }
      if (move === 'mummy_bind') {
        shiftFighter(target, actor, 1);
        bonusTags.push('🩹 붕대 견인(1칸)!');
      }
      if (!isPlayer && actor.spriteId === 'asura' && (actor.asuraSealedArms ?? 0) > 0) {
        const sealed = actor.asuraSealedArms ?? 0;
        damage = Math.max(1, damage - sealed);
        bonusTags.push(`🔥 봉인된 팔 -${sealed}`);
      }
      // === TOWER FLOOR ATTACK SCALING & GIANT-SLAYER ANTI-TANK ===
      if (!isPlayer && originDuel && move !== 'origin_counter_jab') {
        const closingPressure = getOriginClosingPressure(initialEnemy, target);
        if (closingPressure > 0) {
          damage += closingPressure;
          bonusTags.push('마무리 압박 +' + closingPressure);
        }
      }
      if (!isPlayer && towerAtkBonus > 0) {
        damage += towerAtkBonus;
        bonusTags.push(`⚔️ 초월 위력 +${towerAtkBonus}`);
      }
      if (!isPlayer) {
        const signature = GIANT_SLAYER_MOVES.has(move);
        const giantSlayer = signature || towerAtkBonus > 0
          ? Math.min(giantSlayerCap, calcGiantSlayerBonus(target.hp, signature))
          : 0;
        if (giantSlayer > 0) {
          damage += giantSlayer;
          bonusTags.push(signature ? `🩸 거인 학살 +${giantSlayer}` : `🩸 초월 거인학살 +${giantSlayer}`);
        }
        if (hasMut('mut_giant_slayer') && stats.damage >= 4) {
          const bonus = Math.min(giantSlayerCap - giantSlayer, Math.max(1, Math.round(target.hp * 0.15)));
          if (bonus > 0) {
            damage += bonus;
            bonusTags.push(`🩸 변이 거인학살 +${bonus}`);
          }
        }
      }
      // === MUTATORS: Blood Arena (+1), Sniper Ring (dist>=3 +2), Melee Thorns (dist<=2 -1 reflect) ===
      if (hasMut('mut_blood')) {
        damage += 1;
        bonusTags.push('🩸 혈전 +1');
      }
      if (hasMut('mut_sniper_ring') && dist >= 3) {
        damage += 2;
        bonusTags.push('🎯 장거리 증폭 +2');
      }
      let thornsReflected = false;
      if (hasMut('mut_thorns') && dist <= 2) {
        actor.hp = Math.max(0, actor.hp - 1);
        thornsReflected = true;
        bonusTags.push('🌵 근접 가시 -1');
      }

      // League 2 Western & Noir move bonuses!
      if (move === 'deadeye_snipe' && aimUsed > 0) {
        damage += aimUsed * 2;
        bonusTags.push(`레이저 락온 +${aimUsed * 2}!`);
      }
      if (move === 'pencil_counter' && (target.ammo <= 1 || target.exposed)) {
        damage += 2;
        bonusTags.push('탄창 압박 +2!');
      }
      if (
        move === 'ricochet_shot' &&
        (target.pos === RING_MIN || target.lastMove === 'backstep' || prevBeatPlayerBackstep)
      ) {
        damage += 2;
        pierceGuard = true;
        bonusTags.push('벽면 도탄 +2·관통!');
      }
      if (move === 'russian_roulette') {
        bonusTags.push('실탄 격발!!');
      }

      // League 4, 5, 6 & Ascension Tower boss attack & weakness bonuses!
      let applyPostHitExposed = false;
      // R80 Zero-Day Stealth Scan Crash: ranged Jab/Cross clears stealth, unlocks weapon & deals +3 System Crash!
      if (
        isPlayer &&
        (target.stealthGlitchTiles?.length ?? 0) > 0 &&
        (move === 'jab' || move === 'cross')
      ) {
        target.stealthGlitchTiles = [];
        target.hackedMove = null;
        damage += 3;
        applyPostHitExposed = true;
        bonusTags.push('🔍 스캔 크래시! (+3·은신해제·잠금해방!)');
      }
      // R90 Prometheus Bidirectional Solar Heat!
      let solarBurnedSelf = false;
      if (isPlayer && target.spriteId === 'prometheus') {
        if (actor.solarBurstReady) {
          actor.solarBurstReady = false;
          damage += 3;
          bonusTags.push('☀️ 태양 폭발탄 +3!');
        }
        const nextHeat = (actor.solarHeat ?? 0) + 1;
        if (nextHeat >= 4) {
          actor.hp = Math.max(0, actor.hp - 2);
          actor.solarHeat = 2;
          solarBurnedSelf = true;
          bonusTags.push('🔥 태양 과열 화상 -2! (백스텝/위빙 냉각)');
        } else {
          actor.solarHeat = nextHeat;
          damage += nextHeat;
          bonusTags.push(`☀️ 태양열 +${nextHeat}`);
        }
      }
      if (isPlayer && (target.cloneStacks ?? 0) > 0) {
        // Player matched Kage's random weakness -> SHATTER ALL CLONES for +2 per clone + Exposed (for next hit)!
        const shatteredClones = target.cloneStacks ?? 0;
        target.cloneStacks = 0;
        damage += shatteredClones * 2;
        applyPostHitExposed = true;
        target.kageWeakness = pickDifferent(KAGE_WEAKNESSES, target.kageWeakness, rng);
        bonusTags.push(`🎯 약점 파훼! 분신x${shatteredClones} 전멸(+${shatteredClones * 2}·빈틈!)`);
      }
      // Kage Shadow Clones assist every Kage attack hit (+1 dmg per clone!)
      if (!isPlayer && actor.spriteId === 'kage' && (actor.cloneStacks ?? 0) > 0) {
        const assist = actor.cloneStacks ?? 0;
        damage += assist;
        bonusTags.push(`분신 합동 +${assist}!`);
      }
      // Valkyrie Shot Down from mid-air by Jab/Cross (+2 dmg & Exposed crash for next hit!)
      if (isPlayer && target.airborne && (move === 'jab' || move === 'cross')) {
        target.airborne = false;
        target.bombTiles = [];
        applyPostHitExposed = true;
        damage += 2;
        bonusTags.push('🎯 공중 격추! (+2·추락 빈틈!)');
      }
      // Brutus Overheated Cooling vulnerability (+3 dmg taken!)
      if (isPlayer && target.spriteId === 'brutus' && target.overheated) {
        damage += 3;
        bonusTags.push('🔥 과열 방열 약점 +3!');
      }
      // Omega MK-X 3-Mode Protocol effects!
      if (!isPlayer && actor.spriteId === 'omega_mkx' && actor.omegaProtocol === 'assault') {
        damage += 1;
        bonusTags.push('🔴 돌격 프로토콜 +1');
      }
      if (isPlayer && target.spriteId === 'omega_mkx') {
        if (target.omegaProtocol === 'assault') {
          damage += 1;
          bonusTags.push('🔴 장갑 개방 +1');
        } else if (target.omegaProtocol === 'sniper' && dist === 1) {
          damage += 2;
          applyPostHitExposed = true;
          bonusTags.push('🔵 근접 시스템 오류 +2!');
        }
        if ((target.omegaOverloadTurns ?? 0) > 0) {
          damage += 2;
          bonusTags.push('🟣 방벽 과부하 +2!');
        }
      }
      if (actor.spriteId === 'ragnar') {
        const berserk = Math.min(3, Math.floor((actor.maxHp - actor.hp) / 6));
        if (berserk > 0) {
          damage += berserk;
          bonusTags.push(`피의 광폭 +${berserk}!`);
        }
      }
      if (move === 'gatling_spin') {
        const sp = actor.spinUp ?? 0;
        if (sp > 0) {
          const spinBonus = Math.min(2, sp) * 2;
          damage += spinBonus;
          bonusTags.push(`열기 Lv${sp} +${spinBonus}!`);
        }
        if (sp + 1 >= 3) {
          actor.spinUp = 0;
          actor.overheated = true;
          actor.exposed = true;
          bonusTags.push('🔥 과열! 다음 턴 방열(+3뎀)!');
        } else {
          actor.spinUp = sp + 1;
        }
      }
      if (move === 'arc_bolt' && actor.shockTiles?.includes(target.pos)) {
        damage += 2;
        if (target.ammo > 0) target.ammo = Math.max(0, target.ammo - 1);
        bonusTags.push('⚡ 연쇄 번개 +2·탄-1!');
      }
      // League 6 Reaper Soul Harvest (25% current HP + -2 maxHp erosion) & Reverse Brand (+3)!
      if (!isPlayer && actor.spriteId === 'reaper' && move === 'reaper_brand') {
        const harvestDmg = Math.max(4, Math.round(target.hp * 0.25));
        damage = Math.max(damage, harvestDmg);
        actor.reaperDoom = Math.max(0, (actor.reaperDoom ?? 3) - 1);
        bonusTags.push(`💀 영혼 수확(25%→${harvestDmg})`, `카운트 ${actor.reaperDoom}!`);
        if (target.maxHp > 10) {
          const erode = Math.min(2, target.maxHp - 10);
          target.maxHp -= erode;
          target.reaperMaxHpEroded = (target.reaperMaxHpEroded ?? 0) + erode;
          if (target.hp > target.maxHp) target.hp = target.maxHp;
          bonusTags.push(`최대HP -${erode}`);
        }
      }
      if (isPlayer && target.spriteId === 'reaper' && target.reaperReverseBrand) {
        target.reaperReverseBrand = false;
        damage += 3;
        bonusTags.push('💀 사신 역낙인 +3!');
      }
      // League 6 Musashi Heaven/Earth Counter-Stance Vulnerability (+2 & Exposed!) & CLASH 2x!
      if (isPlayer && target.spriteId === 'musashi') {
        const stance = target.musashiStance ?? 'heaven';
        const brokeStance =
          (stance === 'heaven' && (move === 'hook' || move === 'upper')) ||
          (stance === 'earth' && (move === 'jab' || move === 'cross'));
        if (brokeStance) {
          damage += 2;
          applyPostHitExposed = true;
          bonusTags.push(stance === 'heaven' ? '☀️ 천(天) 파훼 +2·빈틈!' : '🌙 지(地) 파훼 +2·빈틈!');
        }
        if (target.musashiClashBroken) {
          target.musashiClashBroken = false;
          damage *= 2;
          bonusTags.push('⚔️ CLASH 기절 2배!!');
        }
      }
      // League 6 Old Bolt Trial Buff (+1 dmg if player failed previous trial)
      if (!isPlayer && actor.spriteId === 'old_bolt' && actor.boltTrialBuff) {
        damage += 1;
        bonusTags.push('🥊 스승 훈계 +1');
      }
      // League 6 Chronos P2 Echo Tile recording!
      if (
        !isPlayer &&
        actor.spriteId === 'chronos' &&
        (actor.chronosPhase ?? 1) === 2 &&
        (move === 'chrono_pulse' || move === 'time_rift')
      ) {
        if (!nextChronosEchoTiles.includes(targetPosBefore)) {
          nextChronosEchoTiles.push(targetPosBefore);
        }
        bonusTags.push(`⏳ 잔상 각인(${targetPosBefore + 1}칸)`);
      }

      // Samurai & Musashi Iaido charge scaling!
      if ((move === 'iaido_slash' || move === 'cross_slash') && iaidoUsed > 0) {
        damage += iaidoUsed; // 3 / 4 / 5
        bonusTags.push(`발도 ${iaidoUsed}중첩!`);
      } else if ((move === 'iaido_cleave' || move === 'heaven_cleave') && iaidoUsed > 0) {
        damage += iaidoUsed * 2; // 6 / 8 / 10
        bonusTags.push(`발도 ${iaidoUsed}중첩!`);
      }

      // Philosopher Dialectic Flurry bonus vs marked/exposed target
      if (move === 'dialectic_flurry' && (target.markStacks > 0 || target.exposed)) {
        damage += 2;
        bonusTags.push('논파 +2');
      }

      // Magnum King Phase 2 Enrage bonus
      if (actor.enraged) {
        damage += 1;
        bonusTags.push('각성 +1');
      }

      // Consume one-shot priority boosts when player lands a hit
      if (isPlayer) {
        actor.breakStormReady = false;
        actor.phantomPriority = false;
      }

      // Synergy 1: 1-2 Snipe (Jab markStacks -> Cross: +3 per stack! Deadeye Time also triggers on Counter!)
      const triggerDeadeyeSnipe =
        isPlayer && move === 'cross' && target.markStacks === 0 && wasCounter && hasPerk(playerPerks, 'deadeye_time');
      if (move === 'cross' && (target.markStacks > 0 || triggerDeadeyeSnipe)) {
        const stacksUsed = Math.max(1, target.markStacks);
        const snipeBonus = stacksUsed * 3;
        damage += snipeBonus;
        knockback = Math.max(knockback, 1);
        target.markStacks = isPlayer && hasPerk(playerPerks, 'quick_ricochet') ? 1 : 0;
        bonusTags.push(triggerDeadeyeSnipe ? '데드아이 원-투 +3!' : `원-투 스나이프 +${snipeBonus}`);
        if (isPlayer && stacksUsed >= 2 && hasPerk(playerPerks, 'railgun_cannon')) {
          damage += 2;
          bonusTags.push('레일건 캐논 +2!');
        }
        if (isPlayer && hasPerk(playerPerks, 'mag_recycle')) {
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
          bonusTags.push('리사이클 +1탄');
        }
      }

      // Synergy 2: Setup Shotgun (Jab -> Uppercut)
      if (move === 'upper' && hadJabSetup) {
        knockback = 2;
        bonusTags.push('셋업 샷건!');
      }

      // Synergy 2b: Infight Flurry (Jab -> Hook: speed 3 +1 ammo refund!)
      if (isPlayer && move === 'hook' && hadJabSetup) {
        actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
        bonusTags.push('인파이트 연타 (+1탄)');
        if (hasPerk(playerPerks, 'chaining_jab')) {
          target.exposed = true;
          bonusTags.push('체이닝 빈틈!');
        }
        if (hasPerk(playerPerks, 'flash_breaker')) {
          damage += 2;
          if (target.ammo > 0) target.ammo = Math.max(0, target.ammo - 1);
          bonusTags.push('플래시 +2·-1탄!');
          if (actor.ammo < actor.maxAmmo && usePerkResearch('flash_breaker')) {
            actor.ammo += 1;
            bonusTags.push('플래시 브레이커 연구 +1탄');
          }
        }
      }

      // Synergy 2c: Body-Head Break (Hook -> Uppercut: +2 dmg & guard pierce!)
      let bodyHeadExtraWall = 0;
      if (isPlayer && move === 'upper' && hadHookSetup) {
        damage += 2;
        pierceGuard = true;
        bonusTags.push('바디-헤드 (+2·관통)');
        if (hasPerk(playerPerks, 'crush_finish')) {
          knockback = Math.max(knockback, 2);
          bodyHeadExtraWall += 2;
          bonusTags.push('크러시 넉백2!');
        }
        if (hasPerk(playerPerks, 'inferno_hammer')) {
          bodyHeadExtraWall += 2;
        }
      }

      // Boxing Combo Chain (Player consecutive hits in a turn: 2-HIT +1/+2, 3-HIT FINISHER requires >=2 distinct moves!)
      let triggeredRealFinisher = false;
      if (isPlayer) {
        if (playerComboHits === 0) playerComboHitMoves.length = 0;
        playerComboHits += 1;
        playerComboHitMoves.push(move);
        const hasComboVariety = new Set(playerComboHitMoves).size >= 2;
        if (playerComboHits === 2) {
          const hit2Bonus = hasPerk(playerPerks, 'rhythm_engine') ? 2 : 1;
          damage += hit2Bonus;
          bonusTags.push(`2-HIT COMBO (+${hit2Bonus})`);
        } else if (playerComboHits >= 3 && !hasComboVariety) {
          damage += 1;
          bonusTags.push('단조 3연타(+1 · 기술 조합 시 피니셔!)');
        } else if (playerComboHits >= 3) {
          triggeredRealFinisher = true;
          const hit3Bonus =
            (hasPerk(playerPerks, 'gunboxing_sonata')
              ? 6
              : hasPerk(playerPerks, 'rhythm_engine')
                ? 5
                : 3) + tl.power_break;
          damage += hit3Bonus;
          pierceGuard = true;
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
          bonusTags.push(`3-HIT FINISHER!! (+${hit3Bonus}·+1탄)`);
          if (hasPerk(playerPerks, 'adrenaline_reload')) {
            const rawHealAmt = hasPerk(playerPerks, 'iron_champ') ? 3 : 2;
            const healAmt = activeRealm === 'gothic' ? Math.max(1, Math.floor(rawHealAmt / 2)) : rawHealAmt;
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
            if (hasPerk(playerPerks, 'iron_champ')) {
              actor.shield = Math.min(3, actor.shield + 2);
              bonusTags.push(`아이언챔프 HP+${healAmt}·실드+2!`);
            } else {
              bonusTags.push(`아드레날린 HP+${healAmt}·+1탄`);
            }
          }
          if (hasRelic(playerRelics, 'relic_asura')) {
            target.shield = 0;
            target.shieldReflect = false;
            applyPostHitExposed = true;
            bonusTags.push('🔥 아수라 육완 실드 전파괴·빈틈!');
          }
        }
      }

      if (isPlayer && activeRealm === 'pharaoh' && dist >= 3) {
        const desertAim = target.spriteId === 'ramses' ? RAMSES_DESERT_AIM_BONUS : 3;
        damage += desertAim;
        bonusTags.push(`☀️ 사막 조준 +${desertAim}!`);
      }
      if (isPlayer && hasRelic(playerRelics, 'relic_ramses') && (move === 'jab' || move === 'cross') && dist >= 3) {
        damage += 2;
        bonusTags.push('🏜️ 태양석 +2!');
      }

      // Steampunk Realm Law (♨️ Steam Vent after footwork) & Relic Volt (⚙️ Steam Core)
      if (isPlayer && actor.steamVentReady) {
        actor.steamVentReady = false;
        damage += 2;
        actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
        bonusTags.push('♨️ 증기 배기 +2·+1탄!');
      }
      if (isPlayer && actor.relicVoltReady) {
        actor.relicVoltReady = false;
        damage += 2;
        actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
        bonusTags.push('⚙️ 증기 코어 +2·+1탄!');
      }

      // New Outboxing, Wildcard & Transcendent Fusion Perks!
      let guaranteedPhaseCrit = false;
      let bloodReaperHealed = false;
      if (isPlayer && actor.phaseStepReady) {
        actor.phaseStepReady = false;
        damage += 4;
        guaranteedPhaseCrit = true;
        bonusTags.push('⚡ 차원 도약 +4·확정크리!');
      }
      if (isPlayer && actor.lastMove === move && hasPerk(playerPerks, 'chrono_mag')) {
        actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
        if (move === 'cross' && hasPerk(playerPerks, 'godslayer_rail')) {
          damage += 2;
          bonusTags.push('🎯 신살 연사 +2·+1탄');
        } else {
          bonusTags.push('⏳ 시간 탄창 +1탄');
        }
      }
      if (isPlayer && actor.ammo === 0 && effectiveAmmoCost > 0) {
        if (hasPerk(playerPerks, 'zero_nova')) {
          damage += 5;
          knockback = Math.max(knockback, 2);
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 2);
          applyPostHitExposed = true;
          bonusTags.push('🔥 제로 버스트 +5·넉백2·+2탄!');
        } else if (hasPerk(playerPerks, 'last_chamber')) {
          damage += 3;
          applyPostHitExposed = true;
          bonusTags.push('🔥 잔탄 폭발 +3·빈틈!');
        }
      }
      if (isPlayer && hasPerk(playerPerks, 'blood_reaper') && target.hp / target.maxHp <= 0.35) {
        damage += 3;
        pierceGuard = true;
        const brHeal = activeRealm === 'gothic' ? 1 : 2;
        actor.hp = Math.min(actor.maxHp, actor.hp + brHeal);
        bloodReaperHealed = true;
        bonusTags.push(`🩸 피의 학살자 +3·HP+${brHeal}!`);
      } else if (isPlayer && hasPerk(playerPerks, 'executioner') && target.hp / target.maxHp <= 0.3) {
        damage += 2;
        pierceGuard = true;
        bonusTags.push('💀 사형 집행 +2·관통!');
      }

      // New Base & Fusion Perks: Hawk Eye, Speed Demon, Trap Step, Overclock Trio
      if (isPlayer && dist >= 3 && hasPerk(playerPerks, 'hawk_eye')) {
        damage += 1;
        bonusTags.push('호크 아이 +1');
      }
      if (isPlayer && beatFirstActor === 'player' && hasPerk(playerPerks, 'speed_demon')) {
        damage += 1;
        bonusTags.push('스피드 데몬 +1');
      }
      if (isPlayer && actor.trapStepReady) {
        damage += 3;
        actor.trapStepReady = false;
        bonusTags.push('트랩 스텝 +3!');
      }
      if (isPlayer && hasOverclockTrio && beatIndex === 2) {
        damage += 3;
        bonusTags.push('오버클럭 +3!');
        if (hasPerk(playerPerks, 'gunboxing_sonata')) {
          target.exposed = true;
          bonusTags.push('소나타 빈틈!');
        }
      }

      // Gym Lv3 Jab Mastery: +1 bonus damage when jabbing an already-marked target!
      if (isPlayer && move === 'jab' && target.markStacks > 0 && effectiveGym.jab >= 3) {
        damage += 1;
        bonusTags.push('연잽 +1');
      }

      // Gym Lv2 Step-in Footwork: +1 close-range damage after step_in!
      if (
        isPlayer &&
        hadStepInSetup &&
        (move === 'upper' || move === 'hook') &&
        effectiveGym.step_in >= 2
      ) {
        damage += 1;
        bonusTags.push('풋워크 +1');
      }

      // Perk: Infight Rush (step_in -> upper/hook: +2, plain point-blank dist === 1 without step_in: +1!)
      if (
        isPlayer &&
        (hadStepInSetup || dist === 1) &&
        (move === 'upper' || move === 'hook') &&
        hasPerk(playerPerks, 'infight_rush')
      ) {
        const infightBonus = hadStepInSetup ? 2 : 1;
        damage += infightBonus;
        bonusTags.push(hadStepInSetup ? '인파이트 +2' : '인파이트 밀착 +1');
      }
      // Perk: Dragon's Breath point-blank dist === 1 extra flame +1!
      if (isPlayer && move === 'upper' && dist === 1 && hasPerk(playerPerks, 'dragons_breath')) {
        damage += 1;
        bonusTags.push('🔥 초근접 소이탄 +1');
      }

      // Perk: Ricochet (jab/cross vs corner enemy +2) & Fusion Quick Ricochet (cross anywhere +2!)
      if (
        isPlayer &&
        (move === 'jab' || move === 'cross') &&
        target.pos === RING_MAX &&
        hasPerk(playerPerks, 'ricochet')
      ) {
        damage += 2;
        bonusTags.push('도탄 +2');
      } else if (
        isPlayer &&
        move === 'cross' &&
        target.pos !== RING_MAX &&
        hasPerk(playerPerks, 'quick_ricochet')
      ) {
        damage += 2;
        bonusTags.push('퀵 리코셰 +2');
      }

      // Synergy 3: Slip Counter (player OR Old Bolt with copied counter_gloves! + Transcendent Power Break!)
      if (actor.counterReady) {
        const counterBonus =
          !isPlayer && originDuel ? ORIGIN_DUEL_COUNTER_BONUS
            : (hasPerk(actorPerks, 'counter_gloves') ? 4 : 2) + (isPlayer ? tl.power_break : 0);
        damage += counterBonus;
        pierceGuard = true;
        actor.counterReady = false;
        bonusTags.push(`COUNTER +${counterBonus}`);
        if (isPlayer && originDuel) {
          const fromSlip = Boolean(actor.originSlipCounterReady);
          const repeat = fromSlip && tl.power_break >= ORIGIN_REPEAT_COUNTER_MIN_POWER &&
            (originSlipCounteredThisTurn || actor.originSlipCounteredLastTurn);
          const bonus = repeat ? ORIGIN_REPEAT_COUNTER_BONUS : ORIGIN_PLAYER_COUNTER_BONUS;
          originSlipCounteredThisTurn ||= fromSlip;
          actor.originSlipCounterReady = false;
          if (finalePunish !== 'origin') {
            damage += bonus;
            bonusTags.push(repeat ? `전진 압박 돌파 +${bonus} · 연속 반격!` : `전진 압박 돌파 +${bonus}!`);
          }
        }
      }

      // Synergy 4: Whiff Punish (Exposed target) + Fusion Reaper Pursuit (+2 ammo!)
      if (target.exposed) {
        const punishBonus = hasPerk(actorPerks, 'clinch_punish') ? 4 : 2;
        damage += punishBonus;
        target.exposed = false;
        bonusTags.push(`헛침 추격 +${punishBonus}`);
        if (isPlayer && hasPerk(playerPerks, 'reaper_pursuit')) {
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 2);
          bonusTags.push('사신의 추격 +2탄');
        }
      }
      if (applyPostHitExposed) {
        target.exposed = true;
      }

      // Guard, Persistent Shield & Spartan Reflect interaction
      let brokeGuard = false;
      let reflected = false;
      const hadBoilerShield = target.spriteId === 'count_volt' && target.shield > 0 && target.shieldReflect;
      const targetHasProtection = target.guarding || target.shield > 0;
      if (targetHasProtection) {
        if (stats.guardBreak) {
          const shatteredStacks = Math.max(1, target.shield);
          target.guarding = false;
          target.guardReflect = false;
          target.shoulderRolling = false;
          target.shield = 0;
          target.shieldReflect = false;
          target.exposed = true;
          const breakBonus =
            (shatteredStacks >= 2 ? 3 : 2) +
            (isPlayer && effectiveGym.hook >= 2 ? 1 : 0) +
            (isPlayer && hasRelic(playerRelics, 'relic_lubu') ? 2 : 0);
          damage += breakBonus;
          brokeGuard = true;
          if (isPlayer) {
            chargeOverdrive(25);
            if (target.spriteId === 'asura') asuraCounterplays += 1;
          }
          bonusTags.push(
            isPlayer && hasRelic(playerRelics, 'relic_lubu')
              ? `🐉 방천 파쇄 +${breakBonus}!`
              : shatteredStacks >= 2
                ? `실드 파쇄 +${breakBonus}!`
                : `가드 파쇄 +${breakBonus}!`,
          );
          if (target.ammo > 0) {
            target.ammo = Math.max(0, target.ammo - 1);
            bonusTags.push('적 -1탄');
          }
          if (isPlayer && effectiveGym.hook >= 3) {
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
            bonusTags.push('실드회수 +1탄');
          }
          if (isPlayer && target.spriteId === 'omega_mkx' && target.omegaProtocol === 'aegis') {
            target.omegaOverloadTurns = 2;
            bonusTags.push('🟣 시스템 과부하(2턴 +2뎀)!');
          }
          if (isPlayer && (target.spriteId === 'count_volt' || target.spriteId === 'steam_golem')) {
            damage += 5;
            bonusTags.push('♨️ 보일러 역폭발 +5!');
          }
          if (isPlayer && activeRealm === 'dragon') {
            damage += 6;
            target.dragonScaleLockTurns = 2;
            bonusTags.push('🔥 용린 폭발 +6 · 2턴 재생 봉인!');
          }
          if (isPlayer && target.spriteId === 'reaper') {
            target.reaperDoom = Math.min(3, (target.reaperDoom ?? 3) + 1);
            target.reaperReverseBrand = true;
            bonusTags.push(`💀 카운트 되감기(${target.reaperDoom})·역낙인+3!`);
          }
          if (isPlayer && hasPerk(playerPerks, 'break_storm')) {
            actor.breakStormReady = true;
            bonusTags.push('브레이크 선공↑');
          }
          if (isPlayer && hasPerk(playerPerks, 'shield_eater')) {
            actor.ammo = actor.maxAmmo;
            actor.shield = Math.min(3, actor.shield + shatteredStacks);
            bonusTags.push('실드 흡수·풀탄!');
          } else if (isPlayer && hasPerk(playerPerks, 'guard_crusher')) {
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 2);
            bonusTags.push('가드크러셔 +2탄');
          }
        } else if (pierceGuard) {
          bonusTags.push('가드 관통!');
        } else if (
          isPlayer &&
          hasRelic(playerRelics, 'relic_lubu') &&
          (move === 'upper' || move === 'hook') &&
          target.guarding &&
          target.shield === 0
        ) {
          bonusTags.push('🐉 방천 가드 관통!');
        } else {
          damage = Math.max(0, damage - 2);
          bonusTags.push(target.shield > 0 ? `실드 -2(${target.shield})` : '가드 -2');
          if (target.guardReflect || target.shieldReflect) {
            const reflectDmg =
              !isPlayer && target.side === 'player' && hasPerk(playerPerks, 'aegis_reflector')
                ? 3
                : !isPlayer && target.side === 'player' && hasPerk(playerPerks, 'thorn_shield')
                  ? 2
                  : 1;
            reflected = true;
            actor.hp = Math.max(0, actor.hp - reflectDmg);
            bonusTags.push(
              reflectDmg >= 3
                ? '🪞 이지스 반사 -3!'
                : reflectDmg === 2
                  ? '🪞 가시 방패 -2!'
                  : '방패 반사 -1',
            );
          } else if (
            !isPlayer &&
            target.side === 'player' &&
            target.shield > 0 &&
            hasPerk(playerPerks, 'thorn_shield')
          ) {
            const reflectDmg = hasPerk(playerPerks, 'aegis_reflector') ? 3 : 2;
            reflected = true;
            actor.hp = Math.max(0, actor.hp - reflectDmg);
            bonusTags.push(reflectDmg >= 3 ? '🪞 이지스 반사 -3!' : '🪞 가시 방패 -2!');
          }
          // Persistent Shield brace resists 1-tile knockback unless shattered or pierced!
          if (target.shield > 0 && knockback === 1) {
            knockback = 0;
            bonusTags.push('실드 버팀');
          }
          // Chip 1 stack only when hitting residual persistent shield on a non-guarding beat
          if (target.shield > 0 && !target.guarding) {
            target.shield = Math.max(0, target.shield - 1);
            if (target.shield === 0) target.shieldReflect = false;
          }
        }
      }

      // Samurai Iaido Stance defense (-2 dmg) & STANCE BREAK on ANY hit! (Hook shatters for +2 bonus!)
      if (target.iaidoStanceActive) {
        if (stats.guardBreak) {
          target.iaidoStanceActive = false;
          target.exposed = true;
          const iaidoBreakBonus = 2 + (isPlayer && effectiveGym.hook >= 2 ? 1 : 0);
          damage += iaidoBreakBonus;
          brokeGuard = true;
          bonusTags.push(`발도 파쇄 +${iaidoBreakBonus}!`);
          if (target.ammo > 0) {
            target.ammo = Math.max(0, target.ammo - 1);
            bonusTags.push('적 -1탄');
          }
          if (isPlayer && effectiveGym.hook >= 3) {
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
            bonusTags.push('실드회수 +1탄');
          }
          if (isPlayer && target.spriteId === 'omega_mkx' && target.omegaProtocol === 'aegis') {
            target.omegaOverloadTurns = 2;
            bonusTags.push('🟣 시스템 과부하(2턴 +2뎀)!');
          }
          if (isPlayer && (target.spriteId === 'count_volt' || target.spriteId === 'steam_golem')) {
            damage += 5;
            bonusTags.push('♨️ 보일러 역폭발 +5!');
          }
          if (isPlayer && activeRealm === 'dragon') {
            damage += 6;
            target.dragonScaleLockTurns = 2;
            bonusTags.push('🔥 용린 폭발 +6 · 2턴 재생 봉인!');
          }
          if (isPlayer && target.spriteId === 'reaper') {
            target.reaperDoom = Math.min(3, (target.reaperDoom ?? 3) + 1);
            target.reaperReverseBrand = true;
            bonusTags.push(`💀 카운트 되감기(${target.reaperDoom})·역낙인+3!`);
          }
          if (isPlayer && hasPerk(playerPerks, 'break_storm')) {
            actor.breakStormReady = true;
            bonusTags.push('브레이크 선공↑');
          }
          if (isPlayer && hasPerk(playerPerks, 'shield_eater')) {
            actor.ammo = actor.maxAmmo;
            actor.shield = Math.min(3, actor.shield + 1);
            bonusTags.push('실드 흡수·풀탄!');
          } else if (isPlayer && hasPerk(playerPerks, 'guard_crusher')) {
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 2);
            bonusTags.push('가드크러셔 +2탄');
          }
        } else {
          damage = Math.max(1, damage - 2);
          target.iaidoStanceActive = false;
          bonusTags.push('발도 감쇄 -2');
        }
      }
      if (target.iaidoCharge > 0) {
        target.iaidoCharge = 0;
        bonusTags.push('발도 해제!');
      }
      if ((target.deadshotAim ?? 0) > 0) {
        target.deadshotAim = 0;
        bonusTags.push('조준 해제!');
      }
      // Brutus Gatling Spin-up reset on Hook or Knockback hit!
      if ((target.spinUp ?? 0) > 0 && (move === 'hook' || knockback > 0)) {
        target.spinUp = 0;
        bonusTags.push('예열 초기화!');
      }

      // Philosopher Adaptation Passive (Counter ignores adaptation!)
      let philosopherRetaliated = false;
      if (target.spriteId === 'philosopher' && isPlayer) {
        const adaptLv = target.adaptedMoves[move] ?? 0;
        if (!wasCounter && adaptLv > 0) {
          damage = Math.max(1, damage - adaptLv);
          if (adaptLv >= 2) {
            philosopherRetaliated = true;
            actor.hp = Math.max(0, actor.hp - 1);
            bonusTags.push('완전 간파(-2·반격)');
          } else {
            bonusTags.push('학습 Lv1 (-1)');
          }
        }
        // Learn this move (up to Lv2)
        target.adaptedMoves[move] = Math.min(2, adaptLv + 1);
      }

      // Floyd passive Philly Shell: straight jab/cross reduced by 1 & arms counter (hooks/uppers ignore!)
      if (
        isPlayer &&
        target.spriteId === 'floyd' &&
        (move === 'jab' || move === 'cross') &&
        !wasCounter &&
        !pierceGuard
      ) {
        damage = Math.max(1, damage - 1);
        target.counterReady = true;
        bonusTags.push('필리 쉘 (-1)');
      }

      // Pacman Blitz Flurry passive: landing a hit reloads +1 ammo to keep relentless pressure!
      if (move === 'blitz_flurry') {
        actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
        bonusTags.push('연타 +1탄');
      }

      // Foreman Heavyweight Toughness + Super Armor: -1 dmg on non-counter hits & ignores 1-tile knockback!
      if (target.spriteId === 'foreman') {
        if (!wasCounter && !pierceGuard) {
          damage = Math.max(1, damage - 1);
          bonusTags.push('헤비급 맷집 (-1)');
        }
        if (knockback === 1) {
          knockback = 0;
          bonusTags.push('슈퍼아머!');
        }
      }

      // Gym Lv3 Step-in Guard (-1 dmg once) & Lv2 Backstep Outboxing (-1 dmg at enemy max range)
      if (!isPlayer && target.side === 'player') {
        if (target.stepGuardActive) {
          damage = Math.max(1, damage - 1);
          target.stepGuardActive = false;
          bonusTags.push('스텝 가드 -1');
        }
        if (effectiveGym.backstep >= 2 && dist === effectiveMaxRange) {
          damage = Math.max(1, damage - 1);
          bonusTags.push('아웃복싱 -1');
        }
      }

      // Slip Graze mitigation: failed standard slip reduces damage by half & cancels knockback/execution!
      if (slipGrazed) {
        const grazeMitigation = target.side === 'player' && effectiveGym.slip >= 2 ? 1 : 0;
        damage = Math.max(1, Math.floor(damage / 2) - grazeMitigation);
        knockback = 0;
        bonusTags.push('위빙 스침! (피해 반감)');
        if (!isPlayer && target.side === 'player' && hasPerk(playerPerks, 'bullet_time')) {
          target.ammo = Math.min(target.maxAmmo, target.ammo + 1);
          bonusTags.push('불릿타임 +1탄');
        }
      }

      // Corsair Storm Deck (101~110F): 3+ tile ranged attacks lose knockback (prevents static sniper corner-pinning!)
      if (isPlayer && activeRealm === 'corsair' && dist >= 3 && knockback > 0) {
        knockback = 0;
        bonusTags.push('🌊 파도 넉백 무효');
      }

      // Knockback & Corner Wall Slam (Ares Burning Corners add +2 flame burn! Power Break Lv3/5 adds +1/+2!)
      const isAresArena = actor.spriteId === 'ares' || target.spriteId === 'ares';
      const powerBreakWall = isPlayer ? (tl.power_break >= 5 ? 2 : tl.power_break >= 3 ? 1 : 0) : 0;
      const wallSlamBonus =
        stats.wallSlamBonus +
        (isPlayer && move === 'upper' && effectiveGym.upper >= 3 ? 1 : 0) +
        powerBreakWall +
        (isAresArena ? 2 : 0) +
        bodyHeadExtraWall;
      let wallSlammed = false;
      if (knockback > 0) {
        const { hitWall } = shiftFighter(target, actor, -knockback);
        if (hitWall) {
          wallSlammed = true;
          damage += wallSlamBonus;
          if (isPlayer && move === 'upper' && hadHookSetup && usePerkResearch('inferno_hammer')) {
            damage += 1;
            bonusTags.push('인페르노 해머 연구 +1 피해');
          }
          bonusTags.push(isAresArena ? `🔥 화염 벽꿍 +${wallSlamBonus}!` : `벽꿍 +${wallSlamBonus}!`);
        }
        // Ares Lava Ring-Out: knocking Ares onto a lava tile deals +4 lava burn & melts his shield!
        if (
          isPlayer &&
          target.spriteId === 'ares' &&
          isAresLavaTile(target.pos, target.aresLavaDepth ?? 0)
        ) {
          damage += 4;
          target.shield = 0;
          target.shieldReflect = false;
          target.exposed = true;
          bonusTags.push('🔥 용암 추락 +4·방패 용해!');
        }
      }
      if (philosopherRetaliated) {
        shiftFighter(target, actor, -1);
      }

      // === DISTANCE FALLOFF: Uppercut 2-tile spread (70%, Gym Lv3 85%) & Jab/Cross max-range falloff chance! ===
      if (pointBlankCrossFalloff && damage > 0) {
        damage = Math.max(1, Math.round(damage * 0.7));
        bonusTags.push('💨 코너 영거리 감쇠(70%)');
      } else if (move === 'upper' && dist >= 2 && !(isPlayer && enemy.rangeInverted) && damage > 0) {
        const mult = isPlayer && effectiveGym.upper >= 3 ? 0.85 : 0.7;
        damage = Math.max(1, Math.round(damage * mult));
        bonusTags.push(mult >= 0.85 ? '💨 2칸 산탄 감쇠(85%)' : '💨 2칸 산탄 감쇠(70%)');
      } else if (
        (move === 'jab' || move === 'cross') &&
        dist === effectiveMaxRange &&
        damage > 0 &&
        !(isPlayer && isOverdriveTurn) &&
        !(isPlayer && (hasPerk(playerPerks, 'hawk_eye') || hasRelic(playerRelics, 'relic_ramses')))
      ) {
        const threshold = move === 'jab' ? 0.6 : 0.65; // 40% chance for Jab, 35% chance for Cross!
        if (rng() >= threshold) {
          damage = Math.max(1, Math.round(damage * 0.7));
          bonusTags.push('💨 끝사거리 감쇠(70%)');
        }
      }

      // Shaolin Monk Golden Body: first hit each turn deals 0 damage & sheds golden shell!
      let goldenBodyBlocked = false;
      if (isPlayer && target.spriteId === 'monk' && target.goldenBodyReady) {
        target.goldenBodyReady = false;
        goldenBodyBlocked = true;
        damage = 0;
        knockback = 0;
        bonusTags.push('금강불괴! (0뎀·껍질 해제)');
      }

      // LUCKY CRITICAL HIT (Base 12%, clutch/counter/3-HIT 20%, Cross dist>=3 2x, Double Nothing +12%, Creator +10%, Mut Roulette 35%!)
      let isLuckyEvent = false;
      if (isPlayer && !goldenBodyBlocked && damage > 0) {
        const guaranteedOmega = triggeredRealFinisher && hasRelic(playerRelics, 'relic_omega');
        const guaranteedSeal = target.spriteId === 'metatron' && (target.metatronSealStrikes ?? 0) >= 2;
        const overloadSeal = finalePunish === 'metatron' && (target.metatronSealStrikes ?? 0) > 0;
        const guaranteedCrit = guaranteedOmega || guaranteedPhaseCrit || guaranteedSeal || overloadSeal;
        const clutchBoost =
          actor.hp <= Math.ceil(actor.maxHp * 0.35) || wasCounter || playerComboHits >= 3;
        let critProb = hasMut('mut_roulette') ? 0.35 : clutchBoost ? 0.2 : 0.12;
        if (isLongRangeCross) critProb += 0.12;
        if (hasPerk(playerPerks, 'double_nothing')) critProb += 0.12;
        if (hasRelic(playerRelics, 'relic_creator')) critProb += 0.1;
        if (tl.lucky_gunslinger > 0) critProb += tl.lucky_gunslinger * 0.02;
        critProb = Math.min(0.85, critProb);
        // Keep the historical window [0.43 - critProb, 0.43) so deterministic seeded tests remain stable!
        const luckyMin = Math.max(0, 0.43 - critProb);
        const luckyMax = Math.min(1, luckyMin + critProb);
        const luckyRoll = guaranteedCrit ? 0.35 : rng();
        if (guaranteedCrit || (luckyRoll >= luckyMin && luckyRoll < luckyMax)) {
          const critBonus = hasPerk(playerPerks, 'double_nothing') ? 4 : 2;
          const critAmmo = hasPerk(playerPerks, 'jackpot_revolver') ? 2 : 1;
          damage += critBonus;
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + critAmmo);
          if (hasPerk(playerPerks, 'jackpot_revolver')) {
            actor.shield = Math.min(3, actor.shield + 1);
          }
          isLuckyEvent = true;
          bonusTags.push(
            guaranteedSeal
              ? '⚖️ 봉인 균열 · 확정 크리티컬!'
              : guaranteedPhaseCrit
              ? `⚡ 차원 확정 크리! +${critBonus}·+${critAmmo}탄`
              : guaranteedOmega
                ? `⚡ 오버클럭 확정 크리! +${critBonus}·+${critAmmo}탄`
                : hasPerk(playerPerks, 'jackpot_revolver')
                  ? `🎰 잭팟 크리! +${critBonus}·+${critAmmo}탄·실드+1`
                  : `🍀 럭키 크리티컬! +${critBonus}·+${critAmmo}탄`,
          );
        }
      }

      // Perk: Vamp Rounds — close-range (1~2) 3+ dmg hit heals +1 HP (25%, or 100% on wall slam!)
      if (
        isPlayer &&
        !goldenBodyBlocked &&
        !bloodReaperHealed &&
        hasPerk(playerPerks, 'vamp_rounds') &&
        dist <= 2 &&
        damage >= 3 &&
        (wallSlammed || rng() < 0.25)
      ) {
        const studied = actor.hp < actor.maxHp && usePerkResearch('vamp_rounds');
        const heal = studied ? Math.min(2, actor.maxHp - actor.hp) : 1;
        actor.hp = Math.min(actor.maxHp, actor.hp + heal);
        bonusTags.push(studied ? '🩸 흡혈 탄환 연구 +' + heal + ' HP' : '🩸 흡혈 +1 HP');
      }

      // Signature Execution Check (Ali <20% HP, Tyson wall-slam <25% HP, Reaper Doom 0 Death Toll!)
      let executed = false;
      if (!slipGrazed && move === 'death_toll' && ((actor.reaperDoom ?? 3) <= 0 || target.markStacks >= 2) && target.hp > 0) {
        if ((actor.reaperDoom ?? 3) <= 0) {
          const tollDmg = Math.max(9, Math.round(target.hp * 0.5));
          damage = Math.max(tollDmg, damage);
          actor.reaperDoom = 3;
          bonusTags.push(`💀 사신 카운트 0! 죽음의 선고(50%→${tollDmg})!!`);
          if (target.hp <= damage) executed = true;
        } else {
          executed = true;
          damage = Math.max(damage, target.hp);
          target.markStacks = 0;
          bonusTags.push('💀 사신의 선고 처형!!');
        }
      } else if (!slipGrazed && stats.executeThreshold && target.hp > 0) {
        const preRatio = target.hp / target.maxHp;
        const postRatio = Math.max(0, target.hp - damage) / target.maxHp;
        const wallConditionOk = move !== 'peekaboo_upper' || wallSlammed;
        if (wallConditionOk && (preRatio < stats.executeThreshold || postRatio < stats.executeThreshold)) {
          executed = true;
          damage = Math.max(damage, target.hp);
          bonusTags.push('EXECUTION 처형!!');
        }
      }

      // LUCKY CLUTCH 1HP SURVIVAL (20% once/round when player would drop from >1 HP to 0 by non-execution!)
      if (
        !isPlayer &&
        !executed &&
        !target.luckyGutsUsed &&
        target.hp > 1 &&
        target.hp - damage <= 0
      ) {
        const gutsRoll = rng();
        const gutsUpper = 0.45 + tl.lucky_gunslinger * 0.05;
        if (gutsRoll >= 0.25 && gutsRoll < gutsUpper) {
          target.luckyGutsUsed = true;
          damage = target.hp - 1;
          isLuckyEvent = true;
          bonusTags.push('🍀 기적의 투혼! 1HP 생존!!');
        }
      }

      // Apply recoil after firing (+ Shuffle Jab auto-backstep after fast Jab hit!)
      const cornerRecoil = applyRecoil();
      if (cornerRecoil) {
        bonusTags.push('코너 반동·빈틈!');
      }
      if (
        isPlayer &&
        move === 'jab' &&
        beatFirstActor === 'player' &&
        hasPerk(playerPerks, 'shuffle_jab')
      ) {
        const prevShufflePos = actor.pos;
        shiftFighter(actor, target, -1);
        if (actor.pos < prevShufflePos) {
          playerBacksteppedMoved = true;
          playerSteppedMoved = true;
          playerShuffleRetreated = true;
          bonusTags.push('🦋 셔플 백스텝!');
        }
      }

      // Apply Jab / Reaper mark (up to 2 stacks with Double Mark OR Reaper!)
      if (stats.marksTarget) {
        const maxStacks =
          hasPerk(actorPerks, 'double_mark') || move === 'reaper_brand' ? 2 : 1;
        target.markStacks = Math.min(maxStacks, target.markStacks + 1);
        bonusTags.push(target.markStacks > 1 ? `표식 x${target.markStacks}` : '표식');
      }

      // Track Old Bolt trial completion! (Reaper doom rewind is restricted to Slip & Hook shield-shatter!)
      if (isPlayer && target.spriteId === 'old_bolt') {
        if (target.boltTrial === 'one_two' && move === 'cross' && bonusTags.some((t) => t.includes('원-투'))) {
          boltTrialCompleted = true;
        } else if (target.boltTrial === 'hook_break' && move === 'hook') {
          boltTrialCompleted = true;
        } else if (target.boltTrial === 'combo_3' && playerComboHits >= 3) {
          boltTrialCompleted = true;
        }
      }

      // Realm 5 (141~150F Dragon Caldera): Dragon Scales cap light ranged hits (Jab/Cross) to 1 dmg while shield > 0!
      if (
        isPlayer &&
        activeRealm === 'dragon' &&
        target.shield > 0 &&
        (move === 'jab' || move === 'cross') &&
        damage > 1
      ) {
        damage = 1;
        bonusTags.push('🛡️ 용린 감쇄(1뎀 고정! 훅 파쇄 필수!)');
      }

      if (isPlayer && brokeGuard && move === 'hook') {
        if (hadBoilerShield) {
          target.abyssBossOpening = 'vent';
          bonusTags.push('보일러 감압 · 다음 증기 캐논 불발');
        } else if (target.spriteId === 'bahamut' && activeRealm === 'dragon') {
          target.abyssBossOpening = 'core';
          bonusTags.push('용린 핵 노출 · 다음 어퍼컷 +4');
        }
      }

      // Realm 3 (121~130F Gothic Blood Moon) & blood_fang: Enemy drains HP on hit (35%, capped at +10)!
      if (!isPlayer && damage > 0) {
        if (actor.abyssBossOpening === 'silver') {
          actor.abyssBossOpening = undefined;
          bonusTags.push('은탄 낙인 · 흡혈 차단');
        } else if (activeRealm === 'gothic') {
          const drain = Math.min(10, Math.max(2, Math.round(damage * 0.35))) + (move === 'blood_fang' ? 2 : 0);
          actor.hp = Math.min(actor.maxHp, actor.hp + drain);
          bonusTags.push(`🩸 블러드 문 흡혈 +${drain}!`);
        } else if (move === 'blood_fang') {
          actor.hp = Math.min(actor.maxHp, actor.hp + 2);
          bonusTags.push('🩸 흡혈 +2!');
        }
      }

      if (damage > 0) {
        if (!isPlayer && originDuel && move === 'origin_jab' && ++originJabHits === 3) {
          damage += 2;
          bonusTags.push('초대의 3연속 잽 +2!');
        }
        if (isPlayer) {
          if (beatFirstActor === 'player' && target.ammo >= MOVES[eMove].ammoCost) {
            if (target.spriteId === 'blackbeard' && eMove === 'cannon_blast') {
              gatekeeperInterrupt = '갑판 대포 심지 절단!';
            } else if (target.spriteId === 'ramses' && eMove === 'mummy_bind' && dist >= 3) {
              gatekeeperInterrupt = '3칸 이상 선공 · 붕대 견인 절단!';
            }
          }
          if (move === 'upper' && target.abyssBossOpening === 'core') {
            target.abyssBossOpening = undefined;
            damage += 4;
            bonusTags.push('용린 핵 직격 +4!');
          }
          if (abyssCast && beatFirstActor === 'player' && target.ammo >= MOVES[eMove].ammoCost) {
            const castPunish = 7;
            damage += castPunish;
            const stillCasting = eMove === 'judgment_ray' && !beatHitReceived.enemy;
            bonusTags.push((stillCasting ? '시전 압박 +' : '💥 시전 붕괴 +') + castPunish + '!');
          }
          if (activeRealm === 'frost' && (actor.frostStacks ?? 0) > 0 &&
              (move === 'upper' || stats.advanceBefore > 0)) {
            actor.frostStacks = 0;
            damage += 2;
            bonusTags.push('🔥 해동 +2!');
            if (move === 'upper' && target.spriteId === 'freyja') {
              damage += 3;
              target.ammo = Math.max(0, target.ammo - 1);
              bonusTags.push('얼음 왕관 파쇄 +3 · 적 탄창 −1!');
            }
          }
          if (move === 'upper' && !frostRelicUsed && hasRelic(playerRelics, 'relic_frost')) {
            frostRelicUsed = true;
            damage += 2;
            bonusTags.push('❄️ 서리 심장 +2!');
          }
          if (activeRealm === 'casino') {
            if (isLuckyEvent) {
              enemy.casinoTax = true;
              enemy.shield = Math.min(3, enemy.shield + 1);
              bonusTags.push('🎰 딜러 세금 · 적 실드 +1');
            } else {
              if (brokeGuard || wasCounter || playerComboHits >= 2) {
                damage += 2;
                bonusTags.push('🃏 정타 +2!');
              }
              if (target.spriteId === 'royal_flush' && enemy.casinoTax && brokeGuard && move === 'hook') {
                enemy.casinoTax = false;
                actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
                bonusTags.push('판돈 회수 · 세금 해제 · 탄창 +1!');
              }
            }
          }
          if (activeRealm === 'abyss') {
            if (brokeGuard || (move === 'jab' && (wasCounter || enemyCounterJabStunned))) {
              enemy.abyssInsight = true;
              enemy.abyssCounterReady = true;
            }
            if (enemy.abyssCounterReady) {
              enemy.abyssCounterReady = false;
              damage += 3;
              bonusTags.push('👁️ 심연 간파 +3!');
            }
          }
        } else if (activeRealm === 'casino' && enemy.casinoTax) {
          enemy.casinoTax = false;
          damage += 2;
          bonusTags.push('🎰 딜러 세금 +2!');
        }
      }
      if (isPlayer && activeRealm === 'void') {
        const cap = Math.max(1, Math.floor(target.maxHp * 0.20));
        if (damage > cap) {
          damage = cap;
          bonusTags.push('🕳️ 사건의 지평선 · 단일 피해 20% 제한');
        }
      }
      if (isPlayer && target.spriteId === 'metatron' && damage >= target.hp) {
        if (isLuckyEvent) {
          metatronCritFinish = true;
          bonusTags.push('⚖️ 치명타로 심판 봉인 해제!');
        } else {
          damage = Math.max(0, target.hp - 1);
          target.metatronSealStrikes = Math.min(2, (target.metatronSealStrikes ?? 0) + 1);
          bonusTags.push(`⚖️ 심판 봉인 · 치명타로 마무리 (${target.metatronSealStrikes}/2)`);
        }
      }
      target.hp = Math.max(0, target.hp - damage);
      actor.lastHitMove = move;
      actor.lastMove = move;
      if (!cornerRecoil) {
        actor.exposed = false;
      }

      const eventType = brokeGuard
        ? 'guard_break'
        : wallSlammed
          ? 'wall_slam'
          : 'attack_hit';

      if (finalePunish && damage > 0) {
        enemy.finaleOpening = undefined;
        if (finalePunish === 'metatron') enemy.metatronAftershock = undefined;
        punishOpening = undefined;
      }
      events.push({
        beatIndex,
        actor: actor.side,
        target: target.side,
        move,
        type: eventType,
        finalePunish: damage > 0 ? finalePunish : undefined,
        damage,
        bonusTags,
        actorPosBefore,
        actorPosAfter: actor.pos,
        targetPosBefore,
        targetPosAfter: target.pos,
        actorHpAfter: actor.hp,
        targetHpAfter: target.hp,
        actorAmmoAfter: actor.ammo,
        targetAmmoAfter: target.ammo,
        actorShieldAfter: actor.shield,
        targetShieldAfter: target.shield,
        targetShieldReflectAfter: target.shieldReflect,
        iaidoChargeAfter: actor.spriteId === 'musashi' ? actor.iaidoCharge : target.iaidoCharge,
        deadshotAimAfter: actor.spriteId === 'deadshot' ? actor.deadshotAim : target.deadshotAim,
        spinUpAfter: actor.spriteId === 'brutus' ? actor.spinUp : target.spinUp,
        overheatedAfter: actor.spriteId === 'brutus' ? actor.overheated : target.overheated,
        cloneStacksAfter: target.cloneStacks,
        kageWeaknessAfter: target.spriteId === 'kage' ? target.kageWeakness : actor.kageWeakness,
        bombTilesAfter: actor.spriteId === 'valkyrie' ? actor.bombTiles : target.bombTiles,
        airborneAfter: actor.spriteId === 'valkyrie' ? actor.airborne : target.airborne,
        reaperDoomAfter: actor.spriteId === 'reaper' ? actor.reaperDoom : target.reaperDoom,
        musashiStanceAfter: actor.spriteId === 'musashi' ? actor.musashiStance : target.musashiStance,
        overdriveAfter: player.overdrive,
        stealthGlitchTilesAfter:
          target.spriteId === 'zero_day'
            ? [...(target.stealthGlitchTiles ?? [])]
            : actor.spriteId === 'zero_day'
              ? [...(actor.stealthGlitchTiles ?? [])]
              : undefined,
        cylinderChamberAfter:
          actor.spriteId === 'magnum_emperor'
            ? actor.cylinderChamber
            : target.spriteId === 'magnum_emperor'
              ? target.cylinderChamber
              : undefined,
        solarHeatAfter: target.spriteId === 'prometheus' ? player.solarHeat : undefined,
        rangeInvertedAfter:
          target.spriteId === 'alpha_omega'
            ? target.rangeInverted
            : actor.spriteId === 'alpha_omega'
              ? actor.rangeInverted
              : undefined,
        isLucky: isLuckyEvent,
        cutInText: customCutInText,
        cutInColor: customCutInColor,
        isExecution: executed,
        wasFeint: isFeintStep,
        summary: executed
          ? `${actor.name} ${stats.shortLabel} 즉사 처형!! (-${damage} HP)`
          : goldenBodyBlocked
            ? `${target.name} 금강불괴 발동! 첫 피격 0뎀 무효화 (껍질 해제!)`
            : piercedSlip
              ? `${actor.name} 위빙 불가 탄막 직격! (-${damage} HP)`
              : slipGrazed
                ? `${target.name} 위빙 아슬아슬 스침! (-${damage} HP · 반격 실패)`
                : `${actor.name} ${stats.shortLabel} 명중! (-${damage} HP)`,
      });

      // Boss Relic: Chronos Hourglass — 1/round auto-revive at 50% HP & full ammo!
      if (
        target.hp <= 0 &&
        target.side === 'player' &&
        hasRelic(playerRelics, 'relic_chronos') &&
        !target.relicChronosUsed
      ) {
        target.relicChronosUsed = true;
        target.hp = Math.ceil(target.maxHp / 2);
        target.ammo = target.maxAmmo;
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: 'chrono_freeze',
          type: 'phase_shift',
          damage: 0,
          bonusTags: ['⏳ 시간 되감기 부활!', 'HP 50% · 풀탄창!'],
          actorPosBefore: target.pos,
          actorPosAfter: target.pos,
          targetPosBefore: actor.pos,
          targetPosAfter: actor.pos,
          actorHpAfter: target.hp,
          targetHpAfter: actor.hp,
          actorAmmoAfter: target.ammo,
          targetAmmoAfter: actor.ammo,
          cutInText: 'CHRONOS REWIND!!',
          cutInColor: '#2dd4bf',
          summary: `${target.name} ⏳ 크로노스의 모래시계 발동! 시간 되감기 자동 부활!`,
        });
      }

      // Lu Bu Soul Rebirth: first time HP hits 0, his blazing warrior spirit rises, roars, dives back in & revives at 80% HP!
      if (target.hp <= 0 && target.spriteId === 'lubu' && !target.lubuRevived) {
        target.lubuRevived = true;
        target.enraged = true;
        target.hp = Math.ceil(target.maxHp * 0.8);
        target.ammo = target.maxAmmo;
        target.shield = 0;
        target.exposed = false;
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: 'musou_rampage',
          type: 'phase_shift',
          damage: 0,
          bonusTags: ['🔥 무쌍 영혼 강림!!', 'HP 80% 부활 · 풀탄 · 각성+1!'],
          actorPosBefore: target.pos,
          actorPosAfter: target.pos,
          targetPosBefore: actor.pos,
          targetPosAfter: actor.pos,
          actorHpAfter: target.hp,
          targetHpAfter: actor.hp,
          actorAmmoAfter: target.ammo,
          targetAmmoAfter: actor.ammo,
          actorShieldAfter: 0,
          isLubuSoulRebirth: true,
          cutInText: 'DO NOT PURSUE LU BU!!',
          cutInColor: '#ef4444',
          summary: `${target.name} 쓰러짐 → 천하무쌍 영혼 강림!! HP 80%(${target.hp}) 부활 · 무쌍 난무 해방!!`,
        });
      }

      // Check target KO
      if (target.hp <= 0) {
        winner = actor.side;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'ko',
          damage: 0,
          bonusTags: executed ? ['EXECUTION K.O.!!'] : ['K.O.!'],
          actorPosBefore: actor.pos,
          actorPosAfter: actor.pos,
          targetPosBefore: target.pos,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: 0,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          cutInText: stats.cutInText,
          cutInColor: stats.cutInColor,
          isExecution: executed,
          summary: executed
            ? `${actor.name} 시그니처 처형 K.O.!!`
            : `${target.name} K.O.! ${actor.name} 승리!`,
        });
        break;
      }

      // Check actor KO from Spartan/Thorn reflect, Philosopher Lv2 counter, Melee Thorns, or Prometheus overheat!
      if ((reflected || philosopherRetaliated || thornsReflected || solarBurnedSelf) && actor.hp <= 0) {
        winner = target.side;
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: reflected ? 'phalanx_march' : solarBurnedSelf ? 'solar_flare' : 'palm_strike',
          type: 'ko',
          damage: 0,
          bonusTags: [solarBurnedSelf ? '태양 과열 K.O.!' : '반사 K.O.!'],
          actorPosBefore: target.pos,
          actorPosAfter: target.pos,
          targetPosBefore: actor.pos,
          targetPosAfter: actor.pos,
          actorHpAfter: target.hp,
          targetHpAfter: 0,
          actorAmmoAfter: target.ammo,
          targetAmmoAfter: actor.ammo,
          summary: `${actor.name} ${solarBurnedSelf ? '태양 과열' : '반격'} K.O.! ${target.name} 승리!`,
        });
        break;
      }

      // Check Phase 2 Awakening (King, Ricochet, Ali, Omega MK-X at HP <= 50%; Lu Bu awakens via Soul Rebirth!)
      if (
        (target.spriteId === 'king' ||
          target.spriteId === 'ali' ||
          target.spriteId === 'ricochet_boss' ||
          target.spriteId === 'omega_mkx') &&
        !target.enraged &&
        target.hp > 0 &&
        target.hp <= Math.ceil(target.maxHp / 2)
      ) {
        target.enraged = true;
        target.ammo = target.maxAmmo;
        const phaseMeta: Record<
          string,
          { move: MoveId; tags: string[]; cut: string; color: string; sum: string }
        > = {
          ali: {
            move: 'butterfly_sting',
            tags: ['로프 어 도프 각성!', '전 공격 +1'],
            cut: 'FLOAT LIKE A BUTTERFLY, STING LIKE A BEE!!',
            color: '#f5b82e',
            sum: `${target.name} 2페이즈 각성! 로프 어 도프 & 버터플라이 스팅 해방!`,
          },
          ricochet_boss: {
            move: 'russian_roulette',
            tags: ['6발 각성!', '러시안 룰렛 해금!'],
            cut: 'SIX BULLETS — MORE THAN ENOUGH!!',
            color: '#f5b82e',
            sum: `${target.name} 2페이즈 각성! 6발 풀충전 · 러시안 룰렛 해금!`,
          },
          lubu: {
            move: 'musou_rampage',
            tags: ['천하무쌍 각성!', '가드관통 난무 해금!'],
            cut: 'DO NOT PURSUE LU BU!!',
            color: '#ef4444',
            sum: `${target.name} 2페이즈 천하무쌍 각성! 가드관통 무쌍 난무 해금!`,
          },
          omega_mkx: {
            move: 'omega_overdrive',
            tags: ['풀 아스널 각성!', '전 공격 +1'],
            cut: 'SYSTEM OVERDRIVE: FULL ARSENAL!!',
            color: '#a78bfa',
            sum: `${target.name} 2페이즈 시스템 오버드라이브! 풀 아스널 해금!`,
          },
          king: {
            move: 'magnum_rush',
            tags: ['2페이즈 각성!', '전 공격 +1'],
            cut: 'BOW TO THE KING!!',
            color: '#f5b82e',
            sum: `${target.name} 2페이즈 각성! 탄창 풀충전 · 매그넘 러시 해금!`,
          },
        };
        const pm = phaseMeta[target.spriteId] ?? phaseMeta.king;
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: pm.move,
          type: 'phase_shift',
          damage: 0,
          bonusTags: pm.tags,
          actorPosBefore: target.pos,
          actorPosAfter: target.pos,
          targetPosBefore: actor.pos,
          targetPosAfter: actor.pos,
          actorHpAfter: target.hp,
          targetHpAfter: actor.hp,
          actorAmmoAfter: target.ammo,
          targetAmmoAfter: actor.ammo,
          cutInText: pm.cut,
          cutInColor: pm.color,
          summary: pm.sum,
        });
      }

      // Check Chronos 3-Phase Shifts (P2 <= 66% Time Rewind +6 HP; P3 <= 33% Sudden Death 0 Ammo)!
      if (target.spriteId === 'chronos' && target.hp > 0) {
        const curPhase = target.chronosPhase ?? 1;
        if (curPhase === 1 && !target.chronosRewindUsed && target.hp <= Math.ceil(target.maxHp * 0.66)) {
          target.chronosPhase = 2;
          target.chronosRewindUsed = true;
          target.enraged = true;
          target.tempoReversedBeat = undefined;
          target.hp = Math.min(target.maxHp, target.hp + 6);
          target.ammo = target.maxAmmo;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'time_rift',
            type: 'phase_shift',
            damage: 0,
            bonusTags: ['⏳ 2페이즈: 시간 되감기!', 'HP +6 · 풀탄창!'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: actor.hp,
            actorAmmoAfter: target.ammo,
            targetAmmoAfter: actor.ammo,
            chronosPhaseAfter: 2,
            cutInText: 'TIME REWIND!!',
            cutInColor: '#2dd4bf',
            summary: `${target.name} 2페이즈: 시간 되감기 발동! (HP +6 · 풀탄창 · 전 공격 +1!)`,
          });
        } else if (curPhase === 2 && target.hp <= Math.ceil(target.maxHp * 0.33)) {
          target.chronosPhase = 3;
          target.ammo = 0;
          actor.ammo = 0;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'chrono_collapse',
            type: 'phase_shift',
            damage: 0,
            bonusTags: ['⏳ 3페이즈: 서든데스!', '전원 0탄 리셋!'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: actor.hp,
            actorAmmoAfter: 0,
            targetAmmoAfter: 0,
            chronosPhaseAfter: 3,
            cutInText: 'TIME STOPS IN THIS RING.',
            cutInColor: '#2dd4bf',
            summary: `${target.name} 3페이즈 돌입! 시간 정지 — 전원 탄창 0 서든데스!!`,
          });
        }
      }

      // Check R100 Alpha & Omega 3-Phase Shifts (P2 <= 66% 6-Champion Arsenal; P3 <= 33% Pure 10 vs 10 Duel!)
      if (target.spriteId === 'alpha_omega' && target.hp > 0) {
        const aPhase = target.alphaPhase ?? 1;
        if (aPhase === 1 && target.hp <= Math.ceil(target.maxHp * 0.66)) {
          target.alphaPhase = 2;
          target.enraged = true;
          target.rangeInverted = false;
          target.ammo = target.maxAmmo;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'omega_genesis',
            type: 'phase_shift',
            damage: 0,
            bonusTags: ['🌌 2막: 6챔피언 필살기 소환!', '사거리 정상화 · 풀탄창!'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: actor.hp,
            actorAmmoAfter: target.ammo,
            targetAmmoAfter: actor.ammo,
            rangeInvertedAfter: false,
            cutInText: 'ACT II — SIX CHAMPIONS ARISE!!',
            cutInColor: '#c084fc',
            summary: `${target.name} 2막 개방! 6리그 챔피언 필살기 소환! (사거리 정상화 · 각성 +1)`,
          });
        } else if (aPhase === 2 && target.hp <= Math.ceil(target.maxHp * 0.33)) {
          target.alphaPhase = 3;
          target.rangeInverted = false;
          target.shield = 0;
          target.shieldReflect = false;
          actor.shield = 0;
          actor.shieldReflect = false;
          target.hp = 10;
          actor.hp = Math.min(actor.maxHp, 10);
          target.ammo = target.maxAmmo;
          actor.ammo = actor.maxAmmo;
          events.push({
            beatIndex,
            actor: target.side,
            target: actor.side,
            move: 'omega_genesis',
            type: 'phase_shift',
            damage: 0,
            bonusTags: ['👑 3막: 순수 건복싱 라스트 라운드!', 'HP 10 vs 10 · 남은 박자 취소'],
            actorPosBefore: target.pos,
            actorPosAfter: target.pos,
            targetPosBefore: actor.pos,
            targetPosAfter: actor.pos,
            actorHpAfter: target.hp,
            targetHpAfter: actor.hp,
            actorAmmoAfter: target.ammo,
            targetAmmoAfter: actor.ammo,
            actorShieldAfter: 0,
            targetShieldAfter: 0,
            rangeInvertedAfter: false,
            cutInText: 'FINAL ACT — PURE 10 vs 10!!',
            cutInColor: '#fde047',
            summary: `${target.name} 3막 최후의 결투! 양쪽 HP 10 · 새 턴에서 3박자를 다시 선택!`,
          });
          break beats;
        }
      }
    }

    // End of beat: R40 Phantom Joker Trap Backfire! If player used non-attack (slip/step/backstep), Joker explodes for -3 & Exposed!
    if (!winner && jokerTrapActive && !jokerTrapTriggered) {
      enemy.hp = Math.max(0, enemy.hp - 3);
      enemy.exposed = true;
      if (player.slipping) {
        player.slipping = false; // Successfully outplayed the Joker Trap — do NOT penalize as empty slip!
        player.counterReady = true;
      }
      chargeOverdrive(25);
      events.push({
        beatIndex,
        actor: 'player',
        target: 'enemy',
        move: 'joker_trap',
        type: 'guard_break',
        damage: 3,
        bonusTags: ['🃏 조커 역폭발 -3!', '적 빈틈 노출!'],
        actorPosBefore: player.pos,
        actorPosAfter: player.pos,
        targetPosBefore: enemy.pos,
        targetPosAfter: enemy.pos,
        actorHpAfter: player.hp,
        targetHpAfter: enemy.hp,
        actorAmmoAfter: player.ammo,
        targetAmmoAfter: enemy.ammo,
        overdriveAfter: player.overdrive,
        summary: `${player.name} 조커 트랩 간파! 🃏 카드 역폭발 → ${enemy.name} -3 HP & 빈틈!`,
      });
      if (enemy.hp <= 0) {
        winner = 'player';
        events.push({
          beatIndex,
          actor: 'player',
          target: 'enemy',
          move: 'joker_trap',
          type: 'ko',
          damage: 0,
          bonusTags: ['조커 역폭발 K.O.!'],
          actorPosBefore: player.pos,
          actorPosAfter: player.pos,
          targetPosBefore: enemy.pos,
          targetPosAfter: enemy.pos,
          actorHpAfter: player.hp,
          targetHpAfter: 0,
          actorAmmoAfter: player.ammo,
          targetAmmoAfter: enemy.ammo,
          summary: `${enemy.name} 조커 역폭발 K.O.! ${player.name} 승리!`,
        });
      }
    }

    if (originDuel && !recovery && !winner && !playerActsFirst && events.slice(beatEventStart).some(
      (event) => event.actor === 'player' && event.type === 'attack_whiff',
    )) enemy.counterReady = true;

    // End of beat: empty Slip Whiff penalty!
    if (!winner) {
      for (const [slipper, opp] of [
        [player, enemy],
        [enemy, player],
      ] as [FighterState, FighterState][]) {
        if (slipper.slipping) {
          slipper.slipping = false;
          if (slipper.peekabooSlipping) {
            // Tyson Peek-a-Boo Slip: ZERO empty-slip penalty, steps forward 1 tile instead!
            slipper.peekabooSlipping = false;
            const before = slipper.pos;
            shiftFighter(slipper, opp, 1);
            events.push({
              beatIndex,
              actor: slipper.side,
              target: opp.side,
              move: 'peekaboo_slip',
              type: 'move_step',
              damage: 0,
              bonusTags: ['피카부 무패널티!', '전진 +1'],
              actorPosBefore: before,
              actorPosAfter: slipper.pos,
              targetPosBefore: opp.pos,
              targetPosAfter: opp.pos,
              actorHpAfter: slipper.hp,
              targetHpAfter: opp.hp,
              actorAmmoAfter: slipper.ammo,
              targetAmmoAfter: opp.ammo,
              summary: `${slipper.name} 피카부 전진! (헛위빙 빈틈 없음)`,
            });
          } else if (slipper.lastMove === 'ali_shuffle') {
            // Ali Shuffle: graceful footwork with ZERO empty-slip penalty!
            events.push({
              beatIndex,
              actor: slipper.side,
              target: opp.side,
              move: 'ali_shuffle',
              type: 'move_step',
              damage: 0,
              bonusTags: ['나비 스텝!', '빈틈 없음'],
              actorPosBefore: slipper.pos,
              actorPosAfter: slipper.pos,
              targetPosBefore: opp.pos,
              targetPosAfter: opp.pos,
              actorHpAfter: slipper.hp,
              targetHpAfter: opp.hp,
              actorAmmoAfter: slipper.ammo,
              targetAmmoAfter: opp.ammo,
              summary: `${slipper.name} 화려한 나비 스텝! (빈틈 없음)`,
            });
          } else {
            slipper.exposed = true;
            events.push({
              beatIndex,
              actor: slipper.side,
              target: opp.side,
              move: 'slip',
              type: 'slip_whiff',
              damage: 0,
              bonusTags: ['헛위빙!', '빈틈'],
              actorPosBefore: slipper.pos,
              actorPosAfter: slipper.pos,
              targetPosBefore: opp.pos,
              targetPosAfter: opp.pos,
              actorHpAfter: slipper.hp,
              targetHpAfter: opp.hp,
              actorAmmoAfter: slipper.ammo,
              targetAmmoAfter: opp.ammo,
              summary: `${slipper.name} 헛위빙! (공격 없음 → 장전 실패·빈틈)`,
            });
          }
        }
      }
      // Tesla Shocker End-of-Beat Electric Hazard check!
      if (enemy.shockTiles && enemy.shockTiles.includes(player.pos)) {
        enemy.shockTiles = enemy.shockTiles.filter((t) => t !== player.pos);
        player.hp = Math.max(0, player.hp - 2);
        events.push({
          beatIndex,
          actor: 'enemy',
          target: 'player',
          move: 'shock_mine',
          type: 'attack_hit',
          damage: 2,
          bonusTags: ['⚡ 감전 장판 -2!'],
          actorPosBefore: enemy.pos,
          actorPosAfter: enemy.pos,
          targetPosBefore: player.pos,
          targetPosAfter: player.pos,
          actorHpAfter: enemy.hp,
          targetHpAfter: player.hp,
          actorAmmoAfter: enemy.ammo,
          targetAmmoAfter: player.ammo,
          shockTilesAfter: [...enemy.shockTiles],
          summary: `${player.name} 감전 지뢰 위에서 감전! (-2 HP)`,
        });
        if (player.hp <= 0) {
          if (hasRelic(playerRelics, 'relic_chronos') && !player.relicChronosUsed) {
            player.relicChronosUsed = true;
            player.hp = Math.ceil(player.maxHp / 2);
            player.ammo = player.maxAmmo;
            events.push({
              beatIndex,
              actor: 'player',
              target: 'enemy',
              move: 'chrono_freeze',
              type: 'phase_shift',
              damage: 0,
              bonusTags: ['⏳ 시간 되감기 부활!'],
              actorPosBefore: player.pos,
              actorPosAfter: player.pos,
              targetPosBefore: enemy.pos,
              targetPosAfter: enemy.pos,
              actorHpAfter: player.hp,
              targetHpAfter: enemy.hp,
              actorAmmoAfter: player.ammo,
              targetAmmoAfter: enemy.ammo,
              cutInText: 'CHRONOS REWIND!!',
              cutInColor: '#2dd4bf',
              summary: `${player.name} ⏳ 크로노스의 모래시계 발동! 자동 부활!`,
            });
          } else {
            winner = 'enemy';
            events.push({
              beatIndex,
              actor: 'enemy',
              target: 'player',
              move: 'shock_mine',
              type: 'ko',
              damage: 0,
              bonusTags: ['감전 K.O.!'],
              actorPosBefore: enemy.pos,
              actorPosAfter: enemy.pos,
              targetPosBefore: player.pos,
              targetPosAfter: player.pos,
              actorHpAfter: enemy.hp,
              targetHpAfter: 0,
              actorAmmoAfter: enemy.ammo,
              targetAmmoAfter: player.ammo,
              summary: `${player.name} 감전 K.O.! ${enemy.name} 승리!`,
            });
          }
        }
      }

      // Reaper End-of-Beat Doom Tile (💀사선) hazard check — 15% current HP (min 2)!
      if (!winner && enemy.reaperTiles && enemy.reaperTiles.includes(player.pos)) {
        enemy.reaperTiles = enemy.reaperTiles.filter((t) => t !== player.pos);
        const tileDmg = Math.max(2, Math.round(player.hp * 0.15));
        player.hp = Math.max(0, player.hp - tileDmg);
        enemy.reaperDoom = Math.max(0, (enemy.reaperDoom ?? 3) - 1);
        events.push({
          beatIndex,
          actor: 'enemy',
          target: 'player',
          move: 'soul_blink',
          type: 'attack_hit',
          damage: tileDmg,
          bonusTags: [`💀 사선 침식 -${tileDmg}(15%)!`, `카운트 ${enemy.reaperDoom}!`],
          actorPosBefore: enemy.pos,
          actorPosAfter: enemy.pos,
          targetPosBefore: player.pos,
          targetPosAfter: player.pos,
          actorHpAfter: enemy.hp,
          targetHpAfter: player.hp,
          actorAmmoAfter: enemy.ammo,
          targetAmmoAfter: player.ammo,
          reaperTilesAfter: [...enemy.reaperTiles],
          reaperDoomAfter: enemy.reaperDoom,
          summary: `${player.name} 저승 사선 타일 침식! (-${tileDmg} HP · 사신 카운트 ${enemy.reaperDoom}!)`,
        });
        if (player.hp <= 0) {
          winner = 'enemy';
          events.push({
            beatIndex,
            actor: 'enemy',
            target: 'player',
            move: 'soul_blink',
            type: 'ko',
            damage: 0,
            bonusTags: ['사선 K.O.!'],
            actorPosBefore: enemy.pos,
            actorPosAfter: enemy.pos,
            targetPosBefore: player.pos,
            targetPosAfter: player.pos,
            actorHpAfter: enemy.hp,
            targetHpAfter: 0,
            actorAmmoAfter: enemy.ammo,
            targetAmmoAfter: player.ammo,
            summary: `${player.name} 저승 사선 K.O.! ${enemy.name} 승리!`,
          });
        }
      }

      // Chronos P2 Past-Turn Time Echo detonation on Beat 2 (beatIndex === 1)!
      if (
        !winner &&
        beatIndex === 1 &&
        enemy.spriteId === 'chronos' &&
        enemy.chronosEchoTiles &&
        enemy.chronosEchoTiles.length > 0
      ) {
        const hitEcho = enemy.chronosEchoTiles.includes(player.pos);
        enemy.chronosEchoTiles = [];
        if (hitEcho) {
          player.hp = Math.max(0, player.hp - 3);
          events.push({
            beatIndex,
            actor: 'enemy',
            target: 'player',
            move: 'time_rift',
            type: 'attack_hit',
            damage: 3,
            bonusTags: ['⏳ 과거 시간 잔상 -3!'],
            actorPosBefore: enemy.pos,
            actorPosAfter: enemy.pos,
            targetPosBefore: player.pos,
            targetPosAfter: player.pos,
            actorHpAfter: enemy.hp,
            targetHpAfter: player.hp,
            actorAmmoAfter: enemy.ammo,
            targetAmmoAfter: player.ammo,
            chronosEchoTilesAfter: [],
            summary: `${player.name} 과거의 시간 잔상에 피격! (-3 HP · 예고 칸에서 벗어나세요!)`,
          });
          if (player.hp <= 0) {
            winner = 'enemy';
            events.push({
              beatIndex,
              actor: 'enemy',
              target: 'player',
              move: 'time_rift',
              type: 'ko',
              damage: 0,
              bonusTags: ['시간 잔상 K.O.!'],
              actorPosBefore: enemy.pos,
              actorPosAfter: enemy.pos,
              targetPosBefore: player.pos,
              targetPosAfter: player.pos,
              actorHpAfter: enemy.hp,
              targetHpAfter: 0,
              actorAmmoAfter: enemy.ammo,
              targetAmmoAfter: player.ammo,
              summary: `${player.name} 과거 잔상 K.O.! ${enemy.name} 승리!`,
            });
          }
        }
      }
    }

    prevBeatPlayerBackstep = playerBacksteppedMoved;
    prevBeatPlayerStepped = playerSteppedMoved;
  }

  // End-of-turn Ares / mut_lava Shrinking Lava Arena hazard!
  if (!winner && (enemy.spriteId === 'ares' || hasMut('mut_lava'))) {
    const lavaDepth = enemy.aresLavaDepth ?? 0;
    if (isAresLavaTile(player.pos, lavaDepth)) {
      player.hp = Math.max(0, player.hp - 2);
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'flame_lance',
        type: 'attack_hit',
        damage: 2,
        bonusTags: ['🔥 용암 화상 -2!'],
        actorPosBefore: enemy.pos,
        actorPosAfter: enemy.pos,
        targetPosBefore: player.pos,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: player.hp,
        actorAmmoAfter: enemy.ammo,
        targetAmmoAfter: player.ammo,
        summary: `${player.name} 용암 지대에서 화상! (-2 HP · 중앙으로 탈출하세요!)`,
      });
      if (player.hp <= 0) {
        winner = 'enemy';
        events.push({
          beatIndex: 2,
          actor: 'enemy',
          target: 'player',
          move: 'flame_lance',
          type: 'ko',
          damage: 0,
          bonusTags: ['화상 K.O.!'],
          actorPosBefore: enemy.pos,
          actorPosAfter: enemy.pos,
          targetPosBefore: player.pos,
          targetPosAfter: player.pos,
          actorHpAfter: enemy.hp,
          targetHpAfter: 0,
          actorAmmoAfter: enemy.ammo,
          targetAmmoAfter: player.ammo,
          summary: `${player.name} 용암 화상 K.O.! ${enemy.name} 승리!`,
        });
      }
    } else if (isAresLavaTile(enemy.pos, lavaDepth)) {
      enemy.hp = Math.max(0, enemy.hp - 2);
      events.push({
        beatIndex: 2,
        actor: 'player',
        target: 'enemy',
        move: 'upper',
        type: 'attack_hit',
        damage: 2,
        bonusTags: ['🔥 아레스 용암 화상 -2!'],
        actorPosBefore: player.pos,
        actorPosAfter: player.pos,
        targetPosBefore: enemy.pos,
        targetPosAfter: enemy.pos,
        actorHpAfter: player.hp,
        targetHpAfter: enemy.hp,
        actorAmmoAfter: player.ammo,
        targetAmmoAfter: enemy.ammo,
        summary: `${enemy.name} 용암 지대에서 화상! (-2 HP)`,
      });
      if (enemy.hp <= 0) {
        winner = 'player';
        events.push({
          beatIndex: 2,
          actor: 'player',
          target: 'enemy',
          move: 'upper',
          type: 'ko',
          damage: 0,
          bonusTags: ['화상 K.O.!'],
          actorPosBefore: player.pos,
          actorPosAfter: player.pos,
          targetPosBefore: enemy.pos,
          targetPosAfter: enemy.pos,
          actorHpAfter: player.hp,
          targetHpAfter: 0,
          actorAmmoAfter: player.ammo,
          targetAmmoAfter: enemy.ammo,
          summary: `${enemy.name} 용암 화상 K.O.! ${player.name} 승리!`,
        });
      }
    }
  }

  // End-of-turn Realm Laws (101F+ Abyss Staircase!)
  // 1) Corsair Storm Deck (101~110F): Alternating wave drift shifts both fighters 1 tile left or right!
  if (!winner && activeRealm === 'corsair') {
    const waveDir: 1 | -1 = player.corsairWaveDir ?? 1;
    player.corsairWaveDir = waveDir === 1 ? -1 : 1;
    const pBefore = player.pos;
    const eBefore = enemy.pos;
    if (waveDir === 1) {
      // Shift right: move enemy (right side) first, then player
      shiftFighter(enemy, player, -1);
      shiftFighter(player, enemy, 1);
    } else {
      // Shift left: move player (left side) first, then enemy
      shiftFighter(player, enemy, -1);
      shiftFighter(enemy, player, 1);
    }
    if (player.pos !== pBefore || enemy.pos !== eBefore) {
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'cannon_blast',
        type: 'move_step',
        damage: 0,
        bonusTags: [waveDir === 1 ? '🌊 폭풍 파도 (우측 1칸 표류)' : '🌊 폭풍 파도 (좌측 1칸 표류)'],
        actorPosBefore: eBefore,
        actorPosAfter: enemy.pos,
        targetPosBefore: pBefore,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: player.hp,
        actorAmmoAfter: enemy.ammo,
        targetAmmoAfter: player.ammo,
        summary: `🌊 폭풍 갑판 파도! 양쪽 ${waveDir === 1 ? '우측' : '좌측'}으로 1칸 표류!`,
      });
    }
  }
  // 2) Steampunk Overpressure Boiler (111~120F): All-3-attack spam triggers boiler explosion (-6 HP & -2 ammo)!
  if (
    !winner &&
    activeRealm === 'steampunk' &&
    playerPlan.length === 3 &&
    playerPlan.every((m) => MOVES[m].kind === 'attack')
  ) {
    player.hp = Math.max(0, player.hp - 6);
    player.ammo = Math.max(0, player.ammo - 2);
    events.push({
      beatIndex: 2,
      actor: 'enemy',
      target: 'player',
      move: 'steam_cannon',
      type: 'attack_hit',
      damage: 6,
      bonusTags: ['♨️ 보일러 과압 폭발! (-6 HP · 탄 -2)', '풋워크 혼합 필수!'],
      actorPosBefore: enemy.pos,
      actorPosAfter: enemy.pos,
      targetPosBefore: player.pos,
      targetPosAfter: player.pos,
      actorHpAfter: enemy.hp,
      targetHpAfter: player.hp,
      actorAmmoAfter: enemy.ammo,
      targetAmmoAfter: player.ammo,
      summary: `♨️ 과압 보일러 폭발! 3연속 공격 과부하로 ${player.name} -6 HP & 탄창 -2!`,
    });
    if (player.hp <= 0) {
      winner = 'enemy';
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'steam_cannon',
        type: 'ko',
        damage: 0,
        bonusTags: ['과압 폭발 K.O.!'],
        actorPosBefore: enemy.pos,
        actorPosAfter: enemy.pos,
        targetPosBefore: player.pos,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: 0,
        actorAmmoAfter: enemy.ammo,
        targetAmmoAfter: player.ammo,
        summary: `${player.name} 보일러 과압 폭발 K.O.! ${enemy.name} 승리!`,
      });
    }
  }

  // 3) Pharaoh Quicksand (131~140F): Ending turn at point-blank dist === 1 causes sand erosion (-4 HP & B1 speed -1)!
  if (!winner && activeRealm === 'pharaoh' && Math.abs(enemy.pos - player.pos) <= 1) {
    player.hp = Math.max(0, player.hp - 4);
    player.sandSlowed = true;
    events.push({
      beatIndex: 2,
      actor: 'enemy',
      target: 'player',
      move: 'mummy_bind',
      type: 'attack_hit',
      damage: 4,
      bonusTags: ['🌪️ 모래 늪 침식 -4!', '다음 턴 B1 속도 -1!'],
      actorPosBefore: enemy.pos,
      actorPosAfter: enemy.pos,
      targetPosBefore: player.pos,
      targetPosAfter: player.pos,
      actorHpAfter: enemy.hp,
      targetHpAfter: player.hp,
      actorAmmoAfter: enemy.ammo,
      targetAmmoAfter: player.ammo,
      summary: `🌪️ 모래 늪 침식! 초근접 종료로 ${player.name} -4 HP & 다음 턴 B1 속도 -1!`,
    });
    if (player.hp <= 0) {
      winner = 'enemy';
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'mummy_bind',
        type: 'ko',
        damage: 0,
        bonusTags: ['모래 침식 K.O.!'],
        actorPosBefore: enemy.pos,
        actorPosAfter: enemy.pos,
        targetPosBefore: player.pos,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: 0,
        actorAmmoAfter: enemy.ammo,
        targetAmmoAfter: player.ammo,
        summary: `${player.name} 모래 늪 침식 K.O.! ${enemy.name} 승리!`,
      });
    }
  }

  // End-of-turn: R60 Leviathan Deep-Sea Current (pushes player left 1 tile) & mut_wind (pushes both back 1 tile) & mut_sudden!
  if (!winner && enemy.spriteId === 'leviathan') {
    const prevPos = player.pos;
    shiftFighter(player, enemy, -1);
    if (player.pos !== prevPos) {
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'tidal_wave',
        type: 'move_step',
        damage: 0,
        bonusTags: ['🌊 심해 해류 (좌측 1칸 밀림)'],
        actorPosBefore: enemy.pos,
        actorPosAfter: enemy.pos,
        targetPosBefore: prevPos,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: player.hp,
        actorAmmoAfter: enemy.ammo,
        targetAmmoAfter: player.ammo,
        summary: `🌊 심해 해류! ${player.name} 왼쪽으로 1칸 밀려남`,
      });
    }
  }
  if (!winner && activeRealm === 'void') {
    const playerBefore = player.pos;
    const enemyBefore = enemy.pos;
    shiftFighter(player, enemy, Math.sign(3 - player.pos));
    shiftFighter(enemy, player, -Math.sign(3 - enemy.pos));
    if (player.pos !== playerBefore || enemy.pos !== enemyBefore) {
      events.push({
        beatIndex: 2, actor: 'enemy', target: 'player', move: 'origin_pulse', type: 'move_step', damage: 0,
        bonusTags: ['🕳️ 사건의 지평선 · 중앙 견인'],
        actorPosBefore: enemyBefore, actorPosAfter: enemy.pos,
        targetPosBefore: playerBefore, targetPosAfter: player.pos,
        actorHpAfter: enemy.hp, targetHpAfter: player.hp,
        actorAmmoAfter: enemy.ammo, targetAmmoAfter: player.ammo,
        summary: '중력이 두 전투원을 중앙으로 끌어당깁니다.',
      });
    }
  }
  if (!winner && hasMut('mut_wind')) {
    const pBefore = player.pos;
    const eBefore = enemy.pos;
    shiftFighter(player, enemy, -1);
    shiftFighter(enemy, player, -1);
    if (player.pos !== pBefore || enemy.pos !== eBefore) {
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'backstep',
        type: 'move_step',
        damage: 0,
        bonusTags: ['💨 강풍 회랑 (서로 1칸 밀림)'],
        actorPosBefore: eBefore,
        actorPosAfter: enemy.pos,
        targetPosBefore: pBefore,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: player.hp,
        actorAmmoAfter: enemy.ammo,
        targetAmmoAfter: player.ammo,
        summary: `💨 강풍 회랑! 양쪽 모두 1칸씩 뒤로 밀려남`,
      });
    }
  }
  if (!winner && hasMut('mut_sudden')) {
    enemy.mutatorTurnCount = (enemy.mutatorTurnCount ?? 0) + 1;
    if (enemy.mutatorTurnCount >= 5) {
      player.ammo = 0;
      enemy.ammo = 0;
      player.hp = Math.max(1, player.hp - 2);
      enemy.hp = Math.max(1, enemy.hp - 2);
      events.push({
        beatIndex: 2,
        actor: 'enemy',
        target: 'player',
        move: 'chrono_collapse',
        type: 'attack_hit',
        damage: 2,
        bonusTags: ['⏳ 5턴 서든데스!', '전원 0탄 · 출혈 -2!'],
        actorPosBefore: enemy.pos,
        actorPosAfter: enemy.pos,
        targetPosBefore: player.pos,
        targetPosAfter: player.pos,
        actorHpAfter: enemy.hp,
        targetHpAfter: player.hp,
        actorAmmoAfter: 0,
        targetAmmoAfter: 0,
        summary: `⏳ 서든데스 발동! 양쪽 0탄 리셋 & 출혈 -2 HP!`,
      });
    }
  }

  // Overdrive reset after active Overdrive turn!
  if (isOverdriveTurn) {
    player.overdrive = 0;
    player.overdriveActive = false;
  }

  // Clear beat-temporary states between turns (persist iaidoCharge, adaptedMoves, enraged, markStacks, counterReady!)
  player.guarding = false;
  player.guardReflect = false;
  player.slipping = false;
  player.peekabooSlipping = false;
  player.shoulderRolling = false;
  player.flowing = false;
  player.exposed = false;
  player.lastHitMove = null;
  player.lastMove = null;
  player.stepGuardActive = false;
  player.backstepBonusUsed = false;

  enemy.guarding = false;
  enemy.guardReflect = false;
  enemy.slipping = false;
  enemy.peekabooSlipping = false;
  enemy.shoulderRolling = false;
  enemy.flowing = false;
  enemy.gunkataParrying = false;
  enemy.iaidoStanceActive = false;
  enemy.exposed = false;
  enemy.lastHitMove = null;
  enemy.lastMove = null;

  // End-of-turn rotating boss mechanics for next turn's planning UI!
  if (!winner) {
    if (enemy.spriteId === 'kage') {
      enemy.kageWeakness = pickDifferent(KAGE_WEAKNESSES, enemy.kageWeakness, rng);
    }
    if (enemy.spriteId === 'brutus' && enemy.overheated && initialEnemy.overheated) {
      // Cooling turn completed -> reset heat back to 0!
      enemy.overheated = false;
      enemy.spinUp = 0;
    }
    if (enemy.spriteId === 'mirror09' || hasMut('mut_emp')) {
      const attackMoves: MoveId[] = ['jab', 'cross', 'upper', 'hook'];
      enemy.hackedMove = pickDifferent(attackMoves, enemy.hackedMove, rng);
    }
    // R80 Zero-Day Ghost Hacker: dynamically locks player's MOST-USED attack move!
    if (enemy.spriteId === 'zero_day') {
      const usage = enemy.playerMoveUsage ?? {};
      const attackMoves: MoveId[] = ['upper', 'hook', 'cross', 'jab'];
      let topMove: MoveId = 'upper';
      let topCount = -1;
      for (const m of attackMoves) {
        const c = usage[m] ?? 0;
        if (c > topCount) {
          topCount = c;
          topMove = m;
        }
      }
      enemy.hackedMove = topCount > 0 ? topMove : pickDifferent(attackMoves, enemy.hackedMove, rng);
    }
    // R70 Asura: 2+ counterplays in a turn permanently seals 1 pair of arms (-1 dmg each, max 3)!
    if (enemy.spriteId === 'asura' && asuraCounterplays >= 2 && (enemy.asuraSealedArms ?? 0) < 3) {
      enemy.asuraSealedArms = Math.min(3, (enemy.asuraSealedArms ?? 0) + 1);
      events.push({
        beatIndex: 2,
        actor: 'player',
        target: 'enemy',
        move: 'asura_wrath',
        type: 'phase_shift',
        damage: 0,
        bonusTags: [`🔥 아수라 팔 봉인! (${enemy.asuraSealedArms}/3)`, `적 전 공격 -${enemy.asuraSealedArms}`],
        actorPosBefore: player.pos,
        actorPosAfter: player.pos,
        targetPosBefore: enemy.pos,
        targetPosAfter: enemy.pos,
        actorHpAfter: player.hp,
        targetHpAfter: enemy.hp,
        actorAmmoAfter: player.ammo,
        targetAmmoAfter: enemy.ammo,
        cutInText: `ASURA ARM SEALED (${enemy.asuraSealedArms}/3)!!`,
        cutInColor: '#f59e0b',
        summary: `🔥 아수라 정석 파훼 성공! 여섯 팔 중 ${enemy.asuraSealedArms}쌍 영구 봉인 (적 피해 -${enemy.asuraSealedArms})!`,
      });
    }
    if (hasMut('mut_mines') && enemy.spriteId !== 'tesla') {
      const t1 = player.pos;
      const t2 = player.pos + 1 < enemy.pos ? player.pos + 1 : Math.max(RING_MIN, player.pos - 1);
      enemy.shockTiles = Array.from(new Set([t1, t2])).filter((t) => t !== enemy.pos);
    }
    if (hasMut('mut_tempo') && enemy.spriteId !== 'chronos') {
      enemy.tempoReversedBeat = ((enemy.tempoReversedBeat ?? 0) + 1) % 3;
    }
    if (enemy.spriteId === 'omega_mkx') {
      if ((enemy.omegaOverloadTurns ?? 0) > 0) {
        enemy.omegaOverloadTurns = Math.max(0, (enemy.omegaOverloadTurns ?? 0) - 1);
      }
      const nextProto: Record<'assault' | 'sniper' | 'aegis', 'assault' | 'sniper' | 'aegis'> = {
        assault: 'sniper',
        sniper: 'aegis',
        aegis: 'assault',
      };
      enemy.omegaProtocol = nextProto[enemy.omegaProtocol ?? 'assault'];
      if (enemy.omegaProtocol === 'aegis') {
        enemy.shield = Math.min(3, enemy.shield + 2);
        enemy.shieldReflect = true;
      }
    }
    if (enemy.spriteId === 'ares' || hasMut('mut_lava')) {
      enemy.aresLavaDepth = Math.min(2, (enemy.aresLavaDepth ?? 0) + 1);
    }
    if (enemy.spriteId === 'musashi') {
      enemy.musashiStance = enemy.musashiStance === 'heaven' ? 'earth' : 'heaven';
    }
    if (enemy.spriteId === 'old_bolt') {
      if (boltTrialCompleted) {
        player.hp = Math.min(player.maxHp, player.hp + 2);
        player.ammo = player.maxAmmo;
        player.counterReady = true;
        enemy.boltTrialBuff = false;
        events.push({
          beatIndex: 2,
          actor: 'player',
          target: 'enemy',
          move: 'step_in',
          type: 'move_step',
          damage: 0,
          bonusTags: ['🥊 스승 시험 합격!!', 'HP+2·풀탄·카운터!'],
          actorPosBefore: player.pos,
          actorPosAfter: player.pos,
          targetPosBefore: enemy.pos,
          targetPosAfter: enemy.pos,
          actorHpAfter: player.hp,
          targetHpAfter: enemy.hp,
          actorAmmoAfter: player.ammo,
          targetAmmoAfter: enemy.ammo,
          cutInText: '훌륭하다, 제자여!! (시험 합격)',
          cutInColor: '#4ade80',
          summary: `🥊 올드 볼트 시험 [${boltTrialLabel(enemy.boltTrial)}] 합격!! HP +2 · 풀탄창 · 카운터 장전!`,
        });
      } else {
        enemy.boltTrialBuff = true;
        enemy.shield = Math.min(3, enemy.shield + 1);
      }
      enemy.boltTrial = pickDifferent(BOLT_TRIALS, enemy.boltTrial, rng);
    }
    if (enemy.spriteId === 'chronos') {
      const ph = enemy.chronosPhase ?? 1;
      if (ph < 3) {
        enemy.tempoReversedBeat = ((enemy.tempoReversedBeat ?? 0) + 1) % 3;
      }
      if (ph === 2 && nextChronosEchoTiles.length > 0) {
        enemy.chronosEchoTiles = [...nextChronosEchoTiles];
      }
    }
  }

  if (activeRealm === 'abyss') {
    const lifted = enemy.spriteId === 'dagon' && initialEnemy.abyssInsight &&
      !winner && playerPlan.length === 3 && new Set(playerPlan).size === 3;
    enemy.abyssLockedMove = lifted ? undefined : playerPlan[0];
  }
  // Reflect and hazard damage also respect the finale seal.
  if (enemy.spriteId === 'metatron' && enemy.hp <= 0 && !metatronCritFinish) {
    enemy.hp = 1;
    enemy.metatronSealStrikes = Math.min(2, (enemy.metatronSealStrikes ?? 0) + 1);
    if (winner === 'player') winner = player.hp <= 0 ? 'enemy' : null;
    for (let index = events.length - 1; index >= 0; index--) {
      const event = events[index];
      if (event.type === 'ko' && event.target === 'enemy') {
        events.splice(index, 1);
      } else if (event.actor === 'enemy' && event.actorHpAfter <= 0) {
        event.actorHpAfter = 1;
      } else if (event.target === 'enemy' && event.targetHpAfter <= 0) {
        event.targetHpAfter = 1;
        event.bonusTags.push('⚖️ 심판 봉인 · 치명타 필요');
      }
    }
  }

  if (originDuel) player.originSlipCounteredLastTurn = originSlipCounteredThisTurn;

  return {
    events,
    winner,
    player,
    enemy,
  };
}

export function detectPlannedCombos(
  plan: MoveId[],
  enemyPlan?: PlannedBeat[],
  perks: PerkId[] = [],
  enemyShield = 0,
  initialDist?: number,
  realmId?: RealmId | null,
): string[] {
  const tags: string[] = [];
  let shieldStillUp = enemyShield > 0;
  let simDist = initialDist;
  let slipCount = 0;
  for (let i = 0; i < plan.length; i++) {
    const eBeat = enemyPlan?.[i];
    const shownMove =
      eBeat && !eBeat.hidden
        ? eBeat.isFeint && !eBeat.feintRevealed && eBeat.displayMove
          ? eBeat.displayMove
          : eBeat.move
        : null;
    if (plan[i] === 'slip') {
      slipCount += 1;
      if (shownMove && MOVES[shownMove].unslippable) {
        tags.push(`B${i + 1} 위빙 불가! 선공 타격!`);
      } else if (shownMove && MOVES[shownMove].kind !== 'attack') {
        tags.push(`B${i + 1} 헛위빙 주의!`);
      } else if (slipCount >= 2) {
        tags.push(`B${i + 1} 연속 위빙 피로 (-20%)`);
      }
    }
    if (shownMove === 'magnum_barrage' && MOVES[plan[i]].kind === 'attack') {
      const prevM = i > 0 ? plan[i - 1] : null;
      const effSpd =
        (plan[i] === 'upper' || plan[i] === 'hook') && prevM === 'jab'
          ? 3
          : plan[i] === 'cross' && hasPerk(perks, 'quick_draw')
            ? 3
            : MOVES[plan[i]].speed;
      const distAtHit =
        simDist !== undefined ? Math.max(1, simDist - MOVES[plan[i]].advanceBefore) : 2;
      if (effSpd >= 2) {
        if (distAtHit <= 2) {
          if (!tags.includes('1~2칸 난사 중단!')) tags.push('1~2칸 난사 중단!');
        } else {
          tags.push(`B${i + 1} 3칸↑ 중단 불가 (1~2칸 진입!)`);
        }
      }
    }
    const enemyRaisesShield =
      shownMove === 'guard' ||
      shownMove === 'phalanx_march' ||
      shownMove === 'shoulder_roll' ||
      shownMove === 'rope_a_dope' ||
      shownMove === 'peekaboo_step' ||
      shownMove === 'iaido_stance' ||
      shownMove === 'mafia_guard' ||
      shownMove === 'spin_reload' ||
      shownMove === 'iron_shirt' ||
      shownMove === 'red_hare_charge' ||
      shownMove === 'heavy_plating' ||
      shownMove === 'plasma_wall' ||
      shownMove === 'booster_jump' ||
      shownMove === 'ares_aegis' ||
      shownMove === 'chrono_freeze' ||
      shownMove === 'rule_rewrite';
    if (shownMove === 'joker_trap' && MOVES[plan[i]].kind === 'attack') {
      tags.push(`B${i + 1} 🃏 조커 트랩 주의! (위빙·스텝으로 역폭발!)`);
    }
    if (shownMove === 'emperor_decree' && (plan[i] === 'hook' || plan[i] === 'upper')) {
      tags.push(`B${i + 1} 💥 1~2칸 황금 실린더 역폭발 저지!`);
    }
    if (shownMove === 'gunkata_parry' && (plan[i] === 'jab' || plan[i] === 'hook')) {
      tags.push(`B${i + 1} 건카타 반격 주의! (어퍼·라이트 추천)`);
    }
    if (plan[i] === 'hook' && (shieldStillUp || enemyRaisesShield)) {
      tags.push('훅 실드 파쇄 (+2~3·적-1탄)');
      shieldStillUp = false;
    } else if (enemyRaisesShield) {
      shieldStillUp = true;
    }
    if (plan[i] === 'upper' && simDist !== undefined && simDist === 2) {
      tags.push(`B${i + 1} 어퍼 2칸 산탄 감쇠(70%) · 1칸=100%!`);
    }
    if (i < plan.length - 1) {
      if (plan[i] === 'jab' && plan[i + 1] === 'cross') {
        tags.push(hasPerk(perks, 'quick_draw') ? '원-투·퀵드로우' : '원-투 스나이프 (+3)');
      }
      if (plan[i] === 'jab' && plan[i + 1] === 'upper') {
        tags.push('셋업 샷건 (전진밀착·선공·넉백2)');
      }
      if (plan[i] === 'jab' && plan[i + 1] === 'hook') {
        tags.push('인파이트 연타 (선공·+1탄)');
      }
      if (plan[i] === 'hook' && plan[i + 1] === 'upper') {
        tags.push('바디-헤드 (+2·관통)');
      }
      if (plan[i] === 'slip' && MOVES[plan[i + 1]].kind === 'attack') {
        tags.push('위빙 카운터 (+2·관통)');
      }
      if (
        plan[i] === 'step_in' &&
        (plan[i + 1] === 'upper' || plan[i + 1] === 'hook') &&
        hasPerk(perks, 'infight_rush')
      ) {
        tags.push('인파이트 러시 (+2)');
      }
    }
    if (simDist !== undefined) {
      if (plan[i] === 'step_in') simDist = Math.max(1, simDist - 1);
      if (plan[i] === 'jab' && !hasPerk(perks, 'shuffle_jab')) simDist = Math.max(1, simDist - 1);
      if (plan[i] === 'backstep' || plan[i] === 'cross') simDist = Math.min(6, simDist + 1);
    }
  }
  if (
    plan.length === 3 &&
    MOVES[plan[0]].kind === 'attack' &&
    MOVES[plan[1]].kind === 'attack' &&
    MOVES[plan[2]].kind === 'attack'
  ) {
    if (realmId === 'steampunk') {
      tags.push('♨️ 경고! 3공격 과압 폭발(-6·탄-2) · 풋워크 섞기!');
    } else if (new Set(plan).size >= 2) {
      tags.push('🔥 3-HIT 피니셔 (+3·관통·+1탄)');
    } else {
      tags.push('⚠️ 동일 3연타 (피니셔 제외 · 기술 섞기!)');
    }
  } else if (
    realmId === 'steampunk' &&
    plan.some((m) => m === 'step_in' || m === 'backstep' || m === 'slip') &&
    plan.some((m) => MOVES[m].kind === 'attack')
  ) {
    tags.push('♨️ 증기 배기 준비 (+2뎀·+1탄!)');
  }
  if (realmId === 'corsair' && plan.includes('cross')) {
    tags.push('🌊 폭풍 갑판: 3칸↑ 명중 -20% · 넉백 0');
  }
  if (realmId === 'gothic' && !plan.includes('slip')) {
    tags.push('🩸 블러드 문: 맞딜 시 적 50% 흡혈 · 위빙 추천!');
  }
  if (realmId === 'pharaoh' && simDist !== undefined && simDist <= 1) {
    tags.push('🌪️ 경고! 1칸 종료 시 모래 침식(-4·속도-1) · 백스텝!');
  }
  if (realmId === 'dragon' && enemyShield > 0 && !plan.includes('hook')) {
    tags.push('🛡️ 경고! 용린 실드 중 잽·라이트 1뎀 · 훅 파쇄 필수!');
  }
  return tags;
}
