import { createZeroGymLevels, getPlayerAttackAccuracy } from './meta';
import { getEffectiveMoveStats, MOVES, RING_MAX, RING_MIN } from './moves';
import { hasPerk } from './perks';
import { hasRelic } from './relics';
import type {
  BeatEvent,
  EnemyArchetype,
  ExchangeResult,
  FighterState,
  GymLevels,
  MoveId,
  PerkId,
  PlannedBeat,
  RelicId,
  Side,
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
    lastHitMove: null,
    lastMove: null,
    spriteId: 'player',
  };
}

export function createEnemy(archetype: EnemyArchetype): FighterState {
  return {
    side: 'enemy',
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
    hackedMove: archetype.id === 'mirror09' ? 'upper' : null,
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
    iaidoCharge: 0,
    iaidoStanceActive: false,
    adaptedMoves: {},
    enraged: false,
    lastHitMove: null,
    lastMove: null,
    spriteId: archetype.id,
  };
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
): number[] {
  let ammo = startAmmo;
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
      }
      // 3-HIT COMBO FINISHER refunds +1 ammo!
      if (attackStreak >= 3) {
        gain += 1;
      }
    } else {
      attackStreak = 0;
    }
    ammo = Math.max(0, Math.min(maxAmmo, ammo - def.ammoCost + gain));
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
): boolean {
  const timeline = projectAmmoTimeline(startAmmo, maxAmmo, currentPlan, enemyPlan, gymLevels);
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
  const base = MOVES[moveId].speed;
  if (actor.side === 'player' && MOVES[moveId].kind === 'attack') {
    if (actor.phantomPriority) return 4;
    if (actor.breakStormReady) return Math.max(base, 3);
  }
  if ((moveId === 'upper' || moveId === 'hook') && actor.lastHitMove === 'jab') {
    return 3;
  }
  if (
    actor.side === 'player' &&
    moveId === 'cross' &&
    target.markStacks > 0 &&
    hasPerk(playerPerks, 'quick_draw')
  ) {
    return 3;
  }
  return base;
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
    default:
      return '이걸 맞아줘?';
  }
}

/**
 * Resolves a full 3-beat exchange with all boss gimmicks, 12 perks, far-edge uppercut dodge & slip graze.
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
): ExchangeResult {
  const effectiveGym = gymLevels ?? createZeroGymLevels();
  const player = cloneFighter(initialPlayer);
  const enemy = cloneFighter(initialEnemy);
  player.stepGuardActive = false;
  player.backstepBonusUsed = false;
  player.breakStormReady = false;
  player.trapStepReady = false;
  player.phantomPriority = false;
  player.aliAutoDodgeUsed = false;
  if (hasPerk(playerPerks, 'iron_gloves')) {
    player.shield = Math.min(2, player.shield + 1);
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
  let boltTrialCompleted = false;
  const nextChronosEchoTiles: number[] = [];

  for (let beatIndex = 0; beatIndex < beatCount; beatIndex++) {
    if (winner) break;

    let playerBacksteppedMoved = false;
    let playerSteppedMoved = false;
    const beatHitReceived: Record<Side, boolean> = { player: false, enemy: false };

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
    const eMove = enemyPlan[beatIndex];

    const pSpeed = getEffectiveSpeed(player, enemy, pMove, playerPerks);
    const eSpeed = getEffectiveSpeed(enemy, player, eMove, playerPerks);
    const isTempoReversed = enemy.spriteId === 'chronos' && enemy.tempoReversedBeat === beatIndex;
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
      const actorPerks = isPlayer ? playerPerks : (actor.copiedPerks ?? []);
      const stats = getEffectiveMoveStats(
        move,
        actorPerks,
        isPlayer || actorPerks.length > 0,
        isPlayer ? playerRelics : undefined,
      );
      const isFeintStep = !isPlayer && Boolean(enemyFeintFlags?.[beatIndex]);

      const actorPosBefore = actor.pos;
      const targetPosBefore = target.pos;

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

      // 1b. Check interruptible barrage (e.g. Magnum King Barrage cancelled if hit earlier this beat!)
      if (stats.interruptible && beatHitReceived[actor.side]) {
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'barrage_broken',
          damage: 0,
          bonusTags: ['난사 중단!', '빈틈'],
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
          summary: `${actor.name} 선공 피격으로 매그넘 난사 중단! (빈틈 노출)`,
        });
        continue;
      }

      // 2. Check ammo
      if (actor.ammo < stats.ammoCost) {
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

      actor.ammo = Math.min(actor.maxAmmo, actor.ammo - stats.ammoCost + stats.ammoGain);

      // 3. Defense / Stance / Footwork moves
      if (stats.kind === 'defense') {
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;

        if (move === 'slip') {
          actor.slipping = true;
          if (isPlayer) playerSlipUses += 1;
          else enemySlipUses += 1;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'slip_ready',
            damage: 0,
            bonusTags: isFeintStep ? ['페인트!', '회피 대기'] : ['회피 대기'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 위빙 태세 (공격 회피 시 +2탄)`,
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
        if (isPlayer) playerComboHits = 0;
        if (stats.advanceBefore > 0) shiftFighter(actor, target, stats.advanceBefore);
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
        if (grantedStepGuard) moveTags.push('스텝 가드(-1)');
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
          wasFeint: isFeintStep,
          summary:
            move === 'peekaboo_step'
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
      const effectiveUnslippable = Boolean(
        stats.unslippable ||
          (move === 'deadeye_snipe' && aimUsed >= 1) ||
          (move === 'death_toll' && (actor.reaperDoom ?? 3) <= 0),
      );

      if (stats.advanceBefore > 0) {
        shiftFighter(actor, target, stats.advanceBefore);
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

      const dist = Math.abs(actor.pos - target.pos);
      const omegaSniperExt =
        actor.spriteId === 'omega_mkx' && actor.omegaProtocol === 'sniper' ? 1 : 0;
      const effectiveMaxRange =
        (move === 'cross' && target.markStacks > 0 ? stats.maxRange + 1 : stats.maxRange) +
        omegaSniperExt;
      // Valkyrie splash_missile: when bombTiles are locked, hits ONLY targets standing on a red bombing tile!
      const isBombLocked = move === 'splash_missile' && (actor.bombTiles?.length ?? 0) > 0;
      const inRange = isBombLocked
        ? Boolean(actor.bombTiles?.includes(target.pos))
        : dist >= stats.minRange && dist <= effectiveMaxRange;
      if (move === 'splash_missile') {
        actor.bombTiles = [];
        actor.airborne = false;
      }

      const ignoreCornerRecoil =
        stats.ignoreCornerRecoil || (isPlayer && move === 'cross' && effectiveGym.cross >= 3);
      const applyRecoil = (): boolean => {
        if (stats.recoilAfter > 0) {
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

        const whiffTags = isBombLocked
          ? ['🎯 폭격 회피!', '안전 칸 탈출!']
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
        // Perk: Phantom Backstep (6-A) — same-beat OR previous-beat backstep whiff grants +2 ammo & Counter!
        if (
          !isPlayer &&
          target.side === 'player' &&
          hasPerk(playerPerks, 'phantom_backstep') &&
          (playerPlan[beatIndex] === 'backstep' || prevBeatPlayerBackstep)
        ) {
          target.ammo = Math.min(target.maxAmmo, target.ammo + 2);
          target.counterReady = true;
          whiffTags.push('잔상 +2탄·카운터!');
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

        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_whiff',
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

      // Case B0.5: Muhammad Alian passive OR Player Relic Ali — auto-evades slow (speed <= 1) non-counter attacks!
      const actorEffSpeed = getEffectiveSpeed(actor, target, move, playerPerks);
      const isRelicAliDodge =
        !isPlayer &&
        hasRelic(playerRelics, 'relic_ali') &&
        !target.aliAutoDodgeUsed &&
        actorEffSpeed <= 1 &&
        !actor.counterReady &&
        !effectiveUnslippable;
      if (
        (isPlayer && target.spriteId === 'ali' && actorEffSpeed <= 1 && !actor.counterReady) ||
        isRelicAliDodge
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;
        if (isRelicAliDodge) target.aliAutoDodgeUsed = true;
        target.counterReady = true;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: isRelicAliDodge
            ? ['🦋 나비 유물 회피!', '카운터 장전']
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
            ? `${target.name} 🦋 나비 유물 자동 회피! (느린 공격 무효 → 카운터!)`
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
      if (isPlayer && target.spriteId === 'musashi' && !actor.counterReady && !target.musashiClashBroken) {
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
        !stats.guardPierce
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
        !stats.guardPierce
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

          if (isSignaturePerfectSlip || rng() < slipChance) {
            applyRecoil();
            // Slip grants Counter (+2 & pierce) +2 ammo (+3 vs Tommy Burst!) WITHOUT double-dipping Exposed!
            actor.lastHitMove = null;
            actor.lastMove = move;
            if (isPlayer) playerComboHits = 0;
            target.slipping = false;
            target.counterReady = true;
            const slipAmmoGain = move === 'tommy_burst' ? 3 : 2;
            target.ammo = Math.min(target.maxAmmo, target.ammo + slipAmmoGain);

            const dodgeTags =
              move === 'tommy_burst'
                ? ['토미 회피 +3탄!', '카운터 장전']
                : ['SLIP +2탄!', '카운터 장전'];
            if (target.side === 'player' && hasPerk(playerPerks, 'counter_gloves')) {
              target.hp = Math.min(target.maxHp, target.hp + 2);
              dodgeTags.push('HP +2');
            }
            if (target.side === 'player' && target.markStacks > 0) {
              target.markStacks = Math.max(0, target.markStacks - 1);
              dodgeTags.push('표식 정화 -1!');
            }
            if (target.side === 'player' && actor.spriteId === 'reaper') {
              actor.reaperDoom = Math.min(3, (actor.reaperDoom ?? 3) + 2);
              actor.reaperReverseBrand = true;
              dodgeTags.push(`💀 카운트 되감기(${actor.reaperDoom})·역낙인+2!`);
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
      if (target.flowing) {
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

      // Case B3: Player Base Accuracy Roll (75~80% Lv0 -> up to 100% via Gym/Setups/Combos!)
      if (isPlayer) {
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
        if (acc.chance < 1 && rng() >= acc.chance) {
          const pct = Math.round(acc.chance * 100);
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
      // Interrupting Magnum King's Barrage strictly requires close-range (1~2 tiles) pressure!
      if (dist <= 2) {
        beatHitReceived[target.side] = true;
      }
      let damage = stats.damage;
      let knockback = stats.knockback;
      let pierceGuard = stats.guardPierce;
      const wasCounter = actor.counterReady;
      const bonusTags: string[] = [];
      if (isFeintStep) {
        bonusTags.push('페인트 기습!');
      }
      if (piercedSlip) {
        bonusTags.push(move === 'deadeye_snipe' ? '락온 위빙 불가!' : '위빙 불가 탄막!');
      }
      if (isPlayer && MOVES[enemyPlan[beatIndex]]?.interruptible) {
        bonusTags.push(dist <= 2 ? '근접 난사 저지!' : '3칸↑ 난사 중단 불가!');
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

      // League 4, 5, 6 boss attack & weakness bonuses!
      let applyPostHitExposed = false;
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
      // League 6 Reaper Doom Countdown & Reverse Brand!
      if (!isPlayer && actor.spriteId === 'reaper' && move === 'reaper_brand') {
        actor.reaperDoom = Math.max(0, (actor.reaperDoom ?? 3) - 1);
        bonusTags.push(`💀 사신 카운트 ${actor.reaperDoom}!`);
      }
      if (isPlayer && target.spriteId === 'reaper' && target.reaperReverseBrand) {
        target.reaperReverseBrand = false;
        damage += 2;
        bonusTags.push('💀 사신 역낙인 +2!');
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

      // Boxing Combo Chain (Player consecutive hits in a turn: 2-HIT +1/+2, 3-HIT FINISHER +3/+5/+6 & pierce & +1/+2 ammo!)
      if (isPlayer) {
        playerComboHits += 1;
        if (playerComboHits === 2) {
          const hit2Bonus = hasPerk(playerPerks, 'rhythm_engine') ? 2 : 1;
          damage += hit2Bonus;
          bonusTags.push(`2-HIT COMBO (+${hit2Bonus})`);
        } else if (playerComboHits >= 3) {
          const hit3Bonus = hasPerk(playerPerks, 'gunboxing_sonata')
            ? 6
            : hasPerk(playerPerks, 'rhythm_engine')
              ? 5
              : 3;
          damage += hit3Bonus;
          pierceGuard = true;
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
          bonusTags.push(`3-HIT FINISHER!! (+${hit3Bonus}·+1탄)`);
          if (hasPerk(playerPerks, 'adrenaline_reload')) {
            const healAmt = hasPerk(playerPerks, 'iron_champ') ? 3 : 2;
            actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
            if (hasPerk(playerPerks, 'iron_champ')) {
              actor.shield = Math.min(3, actor.shield + 2);
              bonusTags.push('아이언챔프 HP+3·실드+2!');
            } else {
              bonusTags.push('아드레날린 HP+2·+1탄');
            }
          }
        }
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

      // Perk: Infight Rush (step_in -> upper/hook +2)
      if (
        isPlayer &&
        hadStepInSetup &&
        (move === 'upper' || move === 'hook') &&
        hasPerk(playerPerks, 'infight_rush')
      ) {
        damage += 2;
        bonusTags.push('인파이트 +2');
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

      // Synergy 3: Slip Counter (player OR Old Bolt with copied counter_gloves!)
      if (actor.counterReady) {
        const counterBonus = hasPerk(actorPerks, 'counter_gloves') ? 4 : 2;
        damage += counterBonus;
        pierceGuard = true;
        actor.counterReady = false;
        bonusTags.push(`COUNTER +${counterBonus}`);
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
            (shatteredStacks >= 2 ? 3 : 2) + (isPlayer && effectiveGym.hook >= 2 ? 1 : 0);
          damage += breakBonus;
          brokeGuard = true;
          bonusTags.push(shatteredStacks >= 2 ? `실드 파쇄 +${breakBonus}!` : `가드 파쇄 +${breakBonus}!`);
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
          if (isPlayer && target.spriteId === 'reaper') {
            target.reaperDoom = Math.min(3, (target.reaperDoom ?? 3) + 2);
            target.reaperReverseBrand = true;
            bonusTags.push(`💀 카운트 되감기(${target.reaperDoom})!`);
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
        } else {
          damage = Math.max(0, damage - 2);
          bonusTags.push(target.shield > 0 ? `실드 -2(${target.shield})` : '가드 -2');
          if (target.guardReflect || target.shieldReflect) {
            reflected = true;
            actor.hp = Math.max(0, actor.hp - 1);
            bonusTags.push('방패 반사 -1');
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
          if (isPlayer && target.spriteId === 'reaper') {
            target.reaperDoom = Math.min(3, (target.reaperDoom ?? 3) + 2);
            target.reaperReverseBrand = true;
            bonusTags.push(`💀 카운트 되감기(${target.reaperDoom})!`);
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

      // Knockback & Corner Wall Slam (Ares Burning Corners add +2 flame burn!)
      const isAresArena = actor.spriteId === 'ares' || target.spriteId === 'ares';
      const wallSlamBonus =
        stats.wallSlamBonus +
        (isPlayer && move === 'upper' && effectiveGym.upper >= 3 ? 1 : 0) +
        (isAresArena ? 2 : 0) +
        bodyHeadExtraWall;
      let wallSlammed = false;
      if (knockback > 0) {
        const { hitWall } = shiftFighter(target, actor, -knockback);
        if (hitWall) {
          wallSlammed = true;
          damage += wallSlamBonus;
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

      // Shaolin Monk Golden Body: first hit each turn deals 0 damage & sheds golden shell!
      let goldenBodyBlocked = false;
      if (isPlayer && target.spriteId === 'monk' && target.goldenBodyReady) {
        target.goldenBodyReady = false;
        goldenBodyBlocked = true;
        damage = 0;
        knockback = 0;
        bonusTags.push('금강불괴! (0뎀·껍질 해제)');
      }

      // LUCKY CRITICAL HIT (Player attacks: 12% base, 20% clutch/counter/3-HIT, OR 100% on 3-HIT with Relic Omega!)
      let isLuckyEvent = false;
      if (isPlayer && !goldenBodyBlocked && damage > 0) {
        const guaranteedOmega = playerComboHits >= 3 && hasRelic(playerRelics, 'relic_omega');
        const clutchBoost =
          actor.hp <= Math.ceil(actor.maxHp * 0.35) || wasCounter || playerComboHits >= 3;
        const luckyRoll = guaranteedOmega ? 0.35 : rng();
        const luckyMin = clutchBoost ? 0.23 : 0.31;
        if (guaranteedOmega || (luckyRoll >= luckyMin && luckyRoll < 0.43)) {
          damage += 2;
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 1);
          isLuckyEvent = true;
          bonusTags.push(
            guaranteedOmega ? '⚡ 오버클럭 확정 크리! +2·+1탄' : '🍀 럭키 크리티컬! +2·+1탄',
          );
        }
      }

      // Signature Execution Check (Ali <20% HP, Tyson wall-slam <25% HP, Reaper Doom 0 Death Toll!)
      let executed = false;
      if (!slipGrazed && move === 'death_toll' && ((actor.reaperDoom ?? 3) <= 0 || target.markStacks >= 2) && target.hp > 0) {
        if ((actor.reaperDoom ?? 3) <= 0) {
          damage = Math.max(8, damage);
          actor.reaperDoom = 3;
          bonusTags.push('💀 사신 카운트 0! 죽음의 선고(8뎀)!!');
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
        if (gutsRoll >= 0.25 && gutsRoll < 0.45) {
          target.luckyGutsUsed = true;
          damage = target.hp - 1;
          isLuckyEvent = true;
          bonusTags.push('🍀 기적의 투혼! 1HP 생존!!');
        }
      }

      // Apply recoil after firing
      const cornerRecoil = applyRecoil();
      if (cornerRecoil) {
        bonusTags.push('코너 반동·빈틈!');
      }

      // Apply Jab / Reaper mark (up to 2 stacks with Double Mark OR Reaper!)
      if (stats.marksTarget) {
        const maxStacks =
          hasPerk(actorPerks, 'double_mark') || move === 'reaper_brand' ? 2 : 1;
        target.markStacks = Math.min(maxStacks, target.markStacks + 1);
        bonusTags.push(target.markStacks > 1 ? `표식 x${target.markStacks}` : '표식');
      }

      // Track Reaper 3-HIT Finisher doom rewind & Old Bolt trial completion!
      if (isPlayer && target.spriteId === 'reaper' && playerComboHits >= 3) {
        target.reaperDoom = Math.min(3, (target.reaperDoom ?? 3) + 2);
        target.reaperReverseBrand = true;
        bonusTags.push(`💀 3연타 되감기(${target.reaperDoom})!`);
      }
      if (isPlayer && target.spriteId === 'old_bolt') {
        if (target.boltTrial === 'one_two' && move === 'cross' && bonusTags.some((t) => t.includes('원-투'))) {
          boltTrialCompleted = true;
        } else if (target.boltTrial === 'hook_break' && move === 'hook') {
          boltTrialCompleted = true;
        } else if (target.boltTrial === 'combo_3' && playerComboHits >= 3) {
          boltTrialCompleted = true;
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

      events.push({
        beatIndex,
        actor: actor.side,
        target: target.side,
        move,
        type: eventType,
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
        isLucky: isLuckyEvent,
        cutInText: move === 'magnum_barrage' && beatIndex > 0 ? undefined : stats.cutInText,
        cutInColor: stats.cutInColor,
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

      // Check actor KO from Spartan reflect or Philosopher Lv2 counter
      if ((reflected || philosopherRetaliated) && actor.hp <= 0) {
        winner = target.side;
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: reflected ? 'phalanx_march' : 'palm_strike',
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
          summary: `${actor.name} 반격 K.O.! ${target.name} 승리!`,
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
    }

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

      // Reaper End-of-Beat Doom Tile (💀사선) hazard check!
      if (!winner && enemy.reaperTiles && enemy.reaperTiles.includes(player.pos)) {
        enemy.reaperTiles = enemy.reaperTiles.filter((t) => t !== player.pos);
        player.hp = Math.max(0, player.hp - 2);
        enemy.reaperDoom = Math.max(0, (enemy.reaperDoom ?? 3) - 1);
        events.push({
          beatIndex,
          actor: 'enemy',
          target: 'player',
          move: 'soul_blink',
          type: 'attack_hit',
          damage: 2,
          bonusTags: ['💀 사선 침식 -2!', `카운트 ${enemy.reaperDoom}!`],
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
          summary: `${player.name} 저승 사선 타일 침식! (-2 HP · 사신 카운트 ${enemy.reaperDoom}!)`,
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

  // End-of-turn Ares Shrinking Lava Arena hazard!
  if (!winner && enemy.spriteId === 'ares') {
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
    if (enemy.spriteId === 'mirror09') {
      const attackMoves: MoveId[] = ['jab', 'cross', 'upper', 'hook'];
      enemy.hackedMove = pickDifferent(attackMoves, enemy.hackedMove, rng);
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
    if (enemy.spriteId === 'ares') {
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
      shownMove === 'chrono_freeze';
    if (shownMove === 'gunkata_parry' && (plan[i] === 'jab' || plan[i] === 'hook')) {
      tags.push(`B${i + 1} 건카타 반격 주의! (어퍼·라이트 추천)`);
    }
    if (plan[i] === 'hook' && (shieldStillUp || enemyRaisesShield)) {
      tags.push('훅 실드 파쇄 (+2~3·적-1탄)');
      shieldStillUp = false;
    } else if (enemyRaisesShield) {
      shieldStillUp = true;
    }
    if (plan[i] === 'upper' && simDist !== undefined && simDist >= 3) {
      const hasSetup =
        (i > 0 && (plan[i - 1] === 'jab' || plan[i - 1] === 'hook' || plan[i - 1] === 'slip')) ||
        (i === 2 &&
          MOVES[plan[0]].kind === 'attack' &&
          MOVES[plan[1]].kind === 'attack');
      if (!hasSetup) {
        tags.push(`B${i + 1} 끝사거리 어퍼 (50% 회피 주의!)`);
      }
    }
    if (i < plan.length - 1) {
      if (plan[i] === 'jab' && plan[i + 1] === 'cross') {
        tags.push(hasPerk(perks, 'quick_draw') ? '원-투·퀵드로우' : '원-투 스나이프 (+3)');
      }
      if (plan[i] === 'jab' && plan[i + 1] === 'upper') {
        tags.push('셋업 샷건 (선공·확정·넉백2)');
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
      if (plan[i] === 'step_in' || plan[i] === 'upper') simDist = Math.max(1, simDist - 1);
      if (plan[i] === 'backstep' || plan[i] === 'cross') simDist = Math.min(6, simDist + 1);
    }
  }
  if (
    plan.length === 3 &&
    MOVES[plan[0]].kind === 'attack' &&
    MOVES[plan[1]].kind === 'attack' &&
    MOVES[plan[2]].kind === 'attack'
  ) {
    tags.push('🔥 3-HIT 피니셔 (+3·관통·+1탄)');
  }
  return tags;
}
