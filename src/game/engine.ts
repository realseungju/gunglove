import { getEffectiveMoveStats, MOVES, RING_MAX, RING_MIN } from './moves';
import type {
  BeatEvent,
  EnemyArchetype,
  ExchangeResult,
  FighterState,
  MoveId,
  PerkId,
  PlannedBeat,
  Side,
} from './types';

export function createPlayer(perks: PerkId[] = []): FighterState {
  const maxAmmo = perks.includes('drum_mag') ? 6 : 4;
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
    slipping: false,
    peekabooSlipping: false,
    shoulderRolling: false,
    flowing: false,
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
    slipping: false,
    peekabooSlipping: false,
    shoulderRolling: false,
    flowing: false,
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
): number[] {
  let ammo = startAmmo;
  const out: number[] = [];
  for (let i = 0; i < plan.length; i++) {
    const m = plan[i];
    const def = MOVES[m];
    let gain = def.ammoGain;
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
): boolean {
  const timeline = projectAmmoTimeline(startAmmo, maxAmmo, currentPlan, enemyPlan);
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
  if (moveId === 'upper' && actor.lastHitMove === 'jab') {
    return 3;
  }
  if (
    actor.side === 'player' &&
    moveId === 'cross' &&
    target.markStacks > 0 &&
    playerPerks.includes('quick_draw')
  ) {
    return 3;
  }
  return base;
}

/**
 * Resolves a full 3-beat exchange deterministically with all 5 boss gimmicks & 12 perks.
 */
export function resolveExchange(
  initialPlayer: FighterState,
  initialEnemy: FighterState,
  playerPlan: MoveId[],
  enemyPlan: MoveId[],
  playerPerks: PerkId[] = [],
  enemyFeintFlags?: boolean[],
): ExchangeResult {
  const player = cloneFighter(initialPlayer);
  const enemy = cloneFighter(initialEnemy);
  const events: BeatEvent[] = [];
  let winner: Side | null = null;

  const beatCount = Math.min(playerPlan.length, enemyPlan.length);
  let prevBeatPlayerBackstep = false;

  for (let beatIndex = 0; beatIndex < beatCount; beatIndex++) {
    if (winner) break;

    let playerBacksteppedMoved = false;

    // Reset per-beat active flags (NOTE: iaidoCharge & adaptedMoves & enraged persist!)
    player.guarding = false;
    player.guardReflect = false;
    player.slipping = false;
    player.peekabooSlipping = false;
    player.shoulderRolling = false;
    player.flowing = false;
    player.iaidoStanceActive = false;

    enemy.guarding = false;
    enemy.guardReflect = false;
    enemy.slipping = false;
    enemy.peekabooSlipping = false;
    enemy.shoulderRolling = false;
    enemy.flowing = false;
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

      // 2. Check ammo
      if (actor.ammo < stats.ammoCost) {
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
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

        if (move === 'slip') {
          actor.slipping = true;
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
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep ? ['페인트!', '필리 쉘'] : ['숄더 롤', '직선 방어'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 필리 쉘 숄더 롤! (직선 흘리기·카운터)`,
          });
        } else if (move === 'rope_a_dope') {
          shiftFighter(actor, target, -1);
          actor.guarding = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: isFeintStep ? ['페인트!', '로프 어 도프'] : ['로프 어 도프', '+2탄'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            wasFeint: isFeintStep,
            summary: `${actor.name} 로프 어 도프! (로프 가드 +2탄)`,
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
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: ['방패 진격', '반사 1'],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            summary: `${actor.name} 방패 진격! (가드 -2 · 반사 1)`,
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
        } else {
          actor.guarding = true;
          events.push({
            beatIndex,
            actor: actor.side,
            target: target.side,
            move,
            type: 'guard_up',
            damage: 0,
            bonusTags: ['가드', `+${stats.ammoGain}탄`],
            actorPosBefore,
            actorPosAfter: actor.pos,
            targetPosBefore,
            targetPosAfter: target.pos,
            actorHpAfter: actor.hp,
            targetHpAfter: target.hp,
            actorAmmoAfter: actor.ammo,
            targetAmmoAfter: target.ammo,
            summary: `${actor.name} 철벽 가드 (+${stats.ammoGain}탄)`,
          });
        }
        continue;
      }

      if (stats.kind === 'move') {
        actor.lastHitMove = null;
        actor.lastMove = move;
        if (stats.advanceBefore > 0) shiftFighter(actor, target, stats.advanceBefore);
        if (stats.recoilAfter > 0) shiftFighter(actor, target, -stats.recoilAfter);
        if (isPlayer && move === 'backstep' && actor.pos < actorPosBefore) {
          playerBacksteppedMoved = true;
        }
        if (move === 'peekaboo_step') {
          actor.guarding = true; // Tyson ducks behind tight peek-a-boo guard while rushing 2 tiles!
        }
        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'move_step',
          damage: 0,
          bonusTags:
            move === 'peekaboo_step'
              ? isFeintStep
                ? ['페인트!', '피카부 가드돌진', `+${stats.ammoGain}탄`]
                : ['피카부 가드돌진', `+${stats.ammoGain}탄`]
              : [`+${stats.ammoGain}탄`],
          actorPosBefore,
          actorPosAfter: actor.pos,
          targetPosBefore,
          targetPosAfter: target.pos,
          actorHpAfter: actor.hp,
          targetHpAfter: target.hp,
          actorAmmoAfter: actor.ammo,
          targetAmmoAfter: target.ammo,
          summary: `${actor.name} ${stats.name} (+${stats.ammoGain}탄)`,
        });
        continue;
      }

      // 4. Attack moves
      const hadJabSetup = actor.lastHitMove === 'jab';
      const hadStepInSetup = actor.lastMove === 'step_in';
      const iaidoUsed = stats.requiresIaido ? actor.iaidoCharge : 0;
      if (stats.requiresIaido) {
        actor.iaidoCharge = 0;
      }

      if (stats.advanceBefore > 0) {
        shiftFighter(actor, target, stats.advanceBefore);
      }

      const dist = Math.abs(actor.pos - target.pos);
      const effectiveMaxRange =
        move === 'cross' && target.markStacks > 0 ? stats.maxRange + 1 : stats.maxRange;
      const inRange = dist >= stats.minRange && dist <= effectiveMaxRange;

      const applyRecoil = (): boolean => {
        if (stats.recoilAfter > 0) {
          const { hitWall } = shiftFighter(actor, target, -stats.recoilAfter);
          if (hitWall && move === 'cross' && !stats.ignoreCornerRecoil) {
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

        const whiffTags = cornerRecoil ? ['WHIFF!', '코너 반동·빈틈'] : ['WHIFF!', '빈틈'];
        // Perk: Phantom Backstep (6-A) — same-beat OR previous-beat backstep whiff grants +2 ammo & Counter!
        if (
          !isPlayer &&
          target.side === 'player' &&
          playerPerks.includes('phantom_backstep') &&
          (playerPlan[beatIndex] === 'backstep' || prevBeatPlayerBackstep)
        ) {
          target.ammo = Math.min(target.maxAmmo, target.ammo + 2);
          target.counterReady = true;
          whiffTags.push('잔상 +2탄·카운터!');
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
          summary: `${actor.name} ${stats.shortLabel} 헛격발! (사거리 밖)`,
        });
        continue;
      }

      // Case B0: Perk Phantom Backstep (6-A) — stepping back to enemy's max-range edge evades via afterimage!
      if (
        !isPlayer &&
        target.side === 'player' &&
        playerPerks.includes('phantom_backstep') &&
        playerBacksteppedMoved &&
        dist === effectiveMaxRange
      ) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        target.counterReady = true;
        target.ammo = Math.min(target.maxAmmo, target.ammo + 2);

        events.push({
          beatIndex,
          actor: actor.side,
          target: target.side,
          move,
          type: 'attack_dodged',
          damage: 0,
          bonusTags: ['잔상 회피 +2탄!', '카운터 장전'],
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

      // Case B1: Target is slipping -> DODGED + Reload +2 + Counter Ready!
      if (target.slipping) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
        target.slipping = false;
        target.counterReady = true;
        target.ammo = Math.min(target.maxAmmo, target.ammo + 2);

        const dodgeTags = ['SLIP +2탄!', '카운터 장전'];
        if (target.side === 'player' && playerPerks.includes('counter_gloves')) {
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
          summary: `${target.name} 위빙 회피 (+2탄)! ${actor.name} 헛격발 → 카운터!`,
        });
        continue;
      }

      // Case B2: Target is Philosopher `flow_step` -> Flexible Dodge + Soft 2-DMG Redirect!
      if (target.flowing) {
        applyRecoil();
        actor.exposed = true;
        actor.lastHitMove = null;
        actor.lastMove = move;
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

      // Case C: HIT! Calculate base + boss + synergy bonuses
      let damage = stats.damage;
      let knockback = stats.knockback;
      let pierceGuard = stats.guardPierce;
      const wasCounter = actor.counterReady;
      const bonusTags: string[] = [];
      if (isFeintStep) {
        bonusTags.push('페인트 기습!');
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

      // Synergy 1: 1-2 Snipe (Jab markStacks -> Cross: +3 per stack!)
      if (move === 'cross' && target.markStacks > 0) {
        const snipeBonus = target.markStacks * 3;
        damage += snipeBonus;
        knockback = Math.max(knockback, 1);
        target.markStacks = 0;
        bonusTags.push(`원-투 스나이프 +${snipeBonus}`);
      }

      // Synergy 2: Setup Shotgun (Jab -> Uppercut)
      if (move === 'upper' && hadJabSetup) {
        knockback = 2;
        bonusTags.push('셋업 샷건!');
      }

      // Perk: Infight Rush (step_in -> upper/hook +2)
      if (
        isPlayer &&
        hadStepInSetup &&
        (move === 'upper' || move === 'hook') &&
        playerPerks.includes('infight_rush')
      ) {
        damage += 2;
        bonusTags.push('인파이트 +2');
      }

      // Perk: Ricochet (jab/cross vs corner enemy +2)
      if (
        isPlayer &&
        (move === 'jab' || move === 'cross') &&
        target.pos === RING_MAX &&
        playerPerks.includes('ricochet')
      ) {
        damage += 2;
        bonusTags.push('도탄 +2');
      }

      // Synergy 3: Slip Counter
      if (actor.counterReady) {
        const counterBonus =
          isPlayer && playerPerks.includes('counter_gloves') ? 4 : 2;
        damage += counterBonus;
        pierceGuard = true;
        actor.counterReady = false;
        bonusTags.push(`COUNTER +${counterBonus}`);
      }

      // Synergy 4: Whiff Punish (Exposed target)
      if (target.exposed) {
        const punishBonus =
          isPlayer && playerPerks.includes('clinch_punish') ? 4 : 2;
        damage += punishBonus;
        target.exposed = false;
        bonusTags.push(`헛침 추격 +${punishBonus}`);
      }

      // Guard & Spartan Reflect interaction
      let brokeGuard = false;
      let reflected = false;
      if (target.guarding) {
        if (stats.guardBreak) {
          target.guarding = false;
          target.guardReflect = false;
          target.exposed = true;
          damage += 2;
          brokeGuard = true;
          bonusTags.push('가드 파괴 +2!');
          if (isPlayer && playerPerks.includes('guard_crusher')) {
            actor.ammo = Math.min(actor.maxAmmo, actor.ammo + 2);
            bonusTags.push('가드크러셔 +2탄');
          }
        } else if (pierceGuard) {
          bonusTags.push('가드 관통!');
        } else {
          damage = Math.max(0, damage - 2);
          bonusTags.push('가드 -2');
          if (target.guardReflect) {
            reflected = true;
            actor.hp = Math.max(0, actor.hp - 1);
            bonusTags.push('방패 반사 -1');
          }
        }
      }

      // Samurai Iaido Stance defense (-2 dmg) & STANCE BREAK on ANY hit!
      if (target.iaidoStanceActive) {
        damage = Math.max(1, damage - 2);
        target.iaidoStanceActive = false;
        bonusTags.push('발도 감쇄 -2');
      }
      if (target.iaidoCharge > 0) {
        target.iaidoCharge = 0;
        bonusTags.push('발도 해제!');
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

      // Knockback & Corner Wall Slam
      let wallSlammed = false;
      if (knockback > 0) {
        const { hitWall } = shiftFighter(target, actor, -knockback);
        if (hitWall) {
          wallSlammed = true;
          damage += stats.wallSlamBonus;
          bonusTags.push(`벽꿍 +${stats.wallSlamBonus}!`);
        }
      }
      if (philosopherRetaliated) {
        shiftFighter(target, actor, -1);
      }

      // Signature Execution Check (Ali Butterfly Sting <20% HP, Tyson Peekaboo Upper wall-slam <25% HP!)
      let executed = false;
      if (stats.executeThreshold && target.hp > 0) {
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
        const maxStacks = isPlayer && playerPerks.includes('double_mark') ? 2 : 1;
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
        iaidoChargeAfter: target.iaidoCharge,
        cutInText: stats.cutInText,
        cutInColor: stats.cutInColor,
        isExecution: executed,
        wasFeint: isFeintStep,
        summary: executed
          ? `${actor.name} ${stats.shortLabel} 즉사 처형!! (-${damage} HP)`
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

      // Check Phase 2 Awakening (Magnum King & Muhammad Alian at HP <= 50%)!
      if (
        (target.spriteId === 'king' || target.spriteId === 'ali') &&
        !target.enraged &&
        target.hp > 0 &&
        target.hp <= Math.ceil(target.maxHp / 2)
      ) {
        target.enraged = true;
        target.ammo = target.maxAmmo;
        const isAli = target.spriteId === 'ali';
        events.push({
          beatIndex,
          actor: target.side,
          target: actor.side,
          move: isAli ? 'butterfly_sting' : 'magnum_rush',
          type: 'phase_shift',
          damage: 0,
          bonusTags: isAli ? ['로프 어 도프 각성!', '전 공격 +1'] : ['2페이즈 각성!', '전 공격 +1'],
          actorPosBefore: target.pos,
          actorPosAfter: target.pos,
          targetPosBefore: actor.pos,
          targetPosAfter: actor.pos,
          actorHpAfter: target.hp,
          targetHpAfter: actor.hp,
          actorAmmoAfter: target.ammo,
          targetAmmoAfter: actor.ammo,
          cutInText: isAli ? 'FLOAT LIKE A BUTTERFLY, STING LIKE A BEE!!' : 'BOW TO THE KING!!',
          cutInColor: '#f5b82e',
          summary: isAli
            ? `${target.name} 2페이즈 각성! 로프 어 도프 & 버터플라이 스팅 해방!`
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

  enemy.guarding = false;
  enemy.guardReflect = false;
  enemy.slipping = false;
  enemy.peekabooSlipping = false;
  enemy.shoulderRolling = false;
  enemy.flowing = false;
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
): string[] {
  const tags: string[] = [];
  for (let i = 0; i < plan.length; i++) {
    if (plan[i] === 'slip' && enemyPlan?.[i] && !enemyPlan[i].hidden) {
      const eBeat = enemyPlan[i];
      const shownMove =
        eBeat.isFeint && !eBeat.feintRevealed && eBeat.displayMove ? eBeat.displayMove : eBeat.move;
      if (MOVES[shownMove].kind !== 'attack') {
        tags.push(`B${i + 1} 헛위빙 주의!`);
      }
    }
    if (i < plan.length - 1) {
      if (plan[i] === 'jab' && plan[i + 1] === 'cross') {
        tags.push(perks.includes('quick_draw') ? '원-투·퀵드로우' : '원-투 스나이프 (+3)');
      }
      if (plan[i] === 'jab' && plan[i + 1] === 'upper') {
        tags.push('셋업 샷건 (선공·넉백2)');
      }
      if (plan[i] === 'slip' && MOVES[plan[i + 1]].kind === 'attack') {
        tags.push('위빙 카운터 (+2·관통)');
      }
      if (
        plan[i] === 'step_in' &&
        (plan[i + 1] === 'upper' || plan[i + 1] === 'hook') &&
        perks.includes('infight_rush')
      ) {
        tags.push('인파이트 러시 (+2)');
      }
    }
  }
  return tags;
}
