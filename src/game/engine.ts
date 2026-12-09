import { createZeroGymLevels, getPlayerAttackAccuracy } from './meta';
import { getEffectiveMoveStats, MOVES, RING_MAX, RING_MIN } from './moves';
import { hasPerk } from './perks';
import type {
  BeatEvent,
  EnemyArchetype,
  ExchangeResult,
  FighterState,
  GymLevels,
  MoveId,
  PerkId,
  PlannedBeat,
  Side,
} from './types';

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
): ExchangeResult {
  const effectiveGym = gymLevels ?? createZeroGymLevels();
  const player = cloneFighter(initialPlayer);
  const enemy = cloneFighter(initialEnemy);
  player.stepGuardActive = false;
  player.backstepBonusUsed = false;
  player.breakStormReady = false;
  player.trapStepReady = false;
  player.phantomPriority = false;
  if (hasPerk(playerPerks, 'iron_gloves')) {
    player.shield = Math.min(2, player.shield + 1);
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

    const order: { actor: FighterState; target: FighterState; move: MoveId }[] =
      pSpeed >= eSpeed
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
      const stats = getEffectiveMoveStats(move, playerPerks, isPlayer);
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
            targetAmmoAfter: actor.ammo,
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
        if (move === 'peekaboo_step') {
          actor.guarding = true; // Tyson ducks behind tight peek-a-boo guard while rushing 2 tiles!
          actor.shield = Math.min(3, actor.shield + 1);
        }
        const moveTags: string[] =
          move === 'peekaboo_step'
            ? isFeintStep
              ? ['페인트!', `피카부 실드 ${actor.shield}`, `+${stats.ammoGain}탄`]
              : [`피카부 실드 ${actor.shield}`, `+${stats.ammoGain}탄`]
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
        stats.unslippable || (move === 'deadeye_snipe' && aimUsed >= 1),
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
      const effectiveMaxRange =
        move === 'cross' && target.markStacks > 0 ? stats.maxRange + 1 : stats.maxRange;
      const inRange = dist >= stats.minRange && dist <= effectiveMaxRange;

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

        const whiffTags =
          move === 'deadeye_snipe' && dist < stats.minRange
            ? ['저격 사각지대!', '빈틈']
            : cornerRecoil
              ? ['WHIFF!', '코너 반동·빈틈']
              : ['WHIFF!', '빈틈'];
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
          summary:
            move === 'deadeye_snipe' && dist < stats.minRange
              ? `${actor.name} 필중 저격 불가! (1칸 초근접 사각지대 · 빈틈)`
              : `${actor.name} ${stats.shortLabel} 헛격발! (사거리 밖)`,
        });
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

      // Case B0.5: Muhammad Alian passive — auto-evades slow (speed <= 1) non-counter attacks!
      const actorEffSpeed = getEffectiveSpeed(actor, target, move, playerPerks);
      if (
        isPlayer &&
        target.spriteId === 'ali' &&
        actorEffSpeed <= 1 &&
        !actor.counterReady
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (isPlayer) playerComboHits = 0;
        target.counterReady = true;
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['알리 셔플 회피!', '느린 공격 무효'],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${target.name} 나비처럼 자동 회피! (느린 공격 무효 · 셋업/카운터 필수)`,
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
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'attack_whiff',
            damage: 0,
            bonusTags: cornerRecoil
              ? ['빗나감!', `명중 ${pct}%`, '코너 반동·빈틈']
              : ['빗나감!', `명중 ${pct}%`],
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
            summary: `${actor.name} ${stats.shortLabel} 빗나감! (명중 ${pct}%)`,
          });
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

      // Samurai Iaido charge scaling!
      if (move === 'iaido_slash' && iaidoUsed > 0) {
        damage += iaidoUsed; // 3 / 4 / 5
        bonusTags.push(`발도 ${iaidoUsed}중첩!`);
      } else if (move === 'iaido_cleave' && iaidoUsed > 0) {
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

      // Synergy 3: Slip Counter
      if (actor.counterReady) {
        const counterBonus =
          isPlayer && hasPerk(playerPerks, 'counter_gloves') ? 4 : 2;
        damage += counterBonus;
        pierceGuard = true;
        actor.counterReady = false;
        bonusTags.push(`COUNTER +${counterBonus}`);
      }

      // Synergy 4: Whiff Punish (Exposed target) + Fusion Reaper Pursuit (+2 ammo!)
      if (target.exposed) {
        const punishBonus =
          isPlayer && hasPerk(playerPerks, 'clinch_punish') ? 4 : 2;
        damage += punishBonus;
        target.exposed = false;
        bonusTags.push(`헛침 추격 +${punishBonus}`);
        if (isPlayer && hasPerk(playerPerks, 'reaper_pursuit')) {
          actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 2);
          bonusTags.push('사신의 추격 +2탄');
        }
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

      // Knockback & Corner Wall Slam
      const wallSlamBonus =
        stats.wallSlamBonus +
        (isPlayer && move === 'upper' && effectiveGym.upper >= 3 ? 1 : 0) +
        bodyHeadExtraWall;
      let wallSlammed = false;
      if (knockback > 0) {
        const { hitWall } = shiftFighter(target, actor, -knockback);
        if (hitWall) {
          wallSlammed = true;
          damage += wallSlamBonus;
          bonusTags.push(`벽꿍 +${wallSlamBonus}!`);
        }
      }
      if (philosopherRetaliated) {
        shiftFighter(target, actor, -1);
      }

      // Signature Execution Check (Ali Butterfly Sting <20% HP, Tyson Peekaboo Upper wall-slam <25% HP!)
      let executed = false;
      if (!slipGrazed && stats.executeThreshold && target.hp > 0) {
        const preRatio = target.hp / target.maxHp;
        const postRatio = Math.max(0, target.hp - damage) / target.maxHp;
        const wallConditionOk = move !== 'peekaboo_upper' || wallSlammed;
        if (wallConditionOk && (preRatio < stats.executeThreshold || postRatio < stats.executeThreshold)) {
          executed = true;
          damage = Math.max(damage, target.hp);
          bonusTags.push('EXECUTION 처형!!');
        }
      }

      // Apply recoil after firing
      const cornerRecoil = applyRecoil();
      if (cornerRecoil) {
        bonusTags.push('코너 반동·빈틈!');
      }

      // Apply Jab mark (up to 2 stacks with Double Mark perk!)
      if (stats.marksTarget) {
        const maxStacks = isPlayer && hasPerk(playerPerks, 'double_mark') ? 2 : 1;
        target.markStacks = Math.min(maxStacks, target.markStacks + 1);
        bonusTags.push(target.markStacks > 1 ? `표식 x${target.markStacks}` : '표식');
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
        iaidoChargeAfter: target.iaidoCharge,
        deadshotAimAfter: actor.spriteId === 'deadshot' ? actor.deadshotAim : target.deadshotAim,
        cutInText: move === 'magnum_barrage' && beatIndex > 0 ? undefined : stats.cutInText,
        cutInColor: stats.cutInColor,
        isExecution: executed,
        wasFeint: isFeintStep,
        summary: executed
          ? `${actor.name} ${stats.shortLabel} 즉사 처형!! (-${damage} HP)`
          : piercedSlip
            ? `${actor.name} 위빙 불가 탄막 직격! (-${damage} HP)`
            : slipGrazed
              ? `${target.name} 위빙 아슬아슬 스침! (-${damage} HP · 반격 실패)`
              : `${actor.name} ${stats.shortLabel} 명중! (-${damage} HP)`,
      });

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

      // Check Phase 2 Awakening (Magnum King, Ricochet Revolver, Muhammad Alian at HP <= 50%)!
      if (
        (target.spriteId === 'king' ||
          target.spriteId === 'ali' ||
          target.spriteId === 'ricochet_boss') &&
        !target.enraged &&
        target.hp > 0 &&
        target.hp <= Math.ceil(target.maxHp / 2)
      ) {
        target.enraged = true;
        target.ammo = target.maxAmmo;
        const isAli = target.spriteId === 'ali';
        const isRicochet = target.spriteId === 'ricochet_boss';
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: isAli ? 'butterfly_sting' : isRicochet ? 'russian_roulette' : 'magnum_rush',
          type: 'phase_shift',
          damage: 0,
          bonusTags: isAli
            ? ['로프 어 도프 각성!', '전 공격 +1']
            : isRicochet
              ? ['6발 각성!', '러시안 룰렛 해금!']
              : ['2페이즈 각성!', '전 공격 +1'],
          actorPosBefore: target.pos,
          actorPosAfter: target.pos,
          targetPosBefore: actor.pos,
          targetPosAfter: actor.pos,
          actorHpAfter: target.hp,
          targetHpAfter: actor.hp,
          actorAmmoAfter: target.ammo,
          targetAmmoAfter: actor.ammo,
          cutInText: isAli
            ? 'FLOAT LIKE A BUTTERFLY, STING LIKE A BEE!!'
            : isRicochet
              ? 'SIX BULLETS — MORE THAN ENOUGH!!'
              : 'BOW TO THE KING!!',
          cutInColor: '#f5b82e',
          summary: isAli
            ? `${target.name} 2페이즈 각성! 로프 어 도프 & 버터플라이 스팅 해방!`
            : isRicochet
              ? `${target.name} 2페이즈 각성! 6발 풀충전 · 러시안 룰렛 해금!`
              : `${target.name} 2페이즈 각성! 탄창 풀충전 · 매그넘 러시 해금!`,
        });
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
              targetAmmoAfter: slipper.ammo,
              summary: `${slipper.name} 헛위빙! (공격 없음 → 장전 실패·빈틈)`,
            });
          }
        }
      }
    }

    prevBeatPlayerBackstep = playerBacksteppedMoved;
    prevBeatPlayerStepped = playerSteppedMoved;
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
      shownMove === 'spin_reload';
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
