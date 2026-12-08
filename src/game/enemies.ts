import { MOVES } from './moves';
import type { EnemyArchetype, EnemyScoutState, FighterState, MoveId, PlannedBeat } from './types';

export const ENEMIES: EnemyArchetype[] = [
  {
    id: 'rookie',
    name: '리키 "루키"',
    title: 'R1 · 스트리트 건복서',
    maxHp: 14,
    maxAmmo: 4,
    styleTip: '정직한 원-투 패턴 · 반동 회피와 위빙 카운터 연습!',
    passiveDesc: '패시브 없음 (기본 건복싱)',
    hideOneBeat: false,
    patterns: [
      ['step_in', 'jab', 'cross'],
      ['jab', 'cross', 'backstep'],
      ['step_in', 'upper', 'backstep'],
      ['jab', 'hook', 'backstep'],
      ['step_in', 'jab', 'hook'],
    ],
  },
  {
    id: 'spartan',
    name: '레오니다스',
    title: 'R2 · 스파르타 창방패 전사',
    maxHp: 18,
    maxAmmo: 4,
    styleTip: '방패는 훅으로 파괴! 장창(2~3칸)은 1칸 안으로 파고들면 헛침!',
    passiveDesc: '호플론 반사: 방패 가드 타격 시 반사 1 피해 (훅 파괴 시 무효)',
    hideOneBeat: false,
    patterns: [
      ['phalanx_march', 'spear_thrust', 'phalanx_march'],
      ['spear_thrust', 'phalanx_march', 'shield_bash'],
      ['step_in', 'phalanx_march', 'spear_thrust'],
      ['phalanx_march', 'shield_bash', 'spear_thrust'],
      ['step_in', 'spear_thrust', 'backstep'],
    ],
  },
  {
    id: 'samurai',
    name: '쿠로가네',
    title: 'R3 · 발도술 사무라이 (중간보스)',
    maxHp: 20,
    maxAmmo: 4,
    styleTip: '발도 준비 때 때리면 기가 풀림! 언제 베어낼지 랜덤(최대 3중첩)',
    passiveDesc: '발도 축적(최대 3중첩): 준비 중 피해 -2 · 피격 시 발도 전부 해제',
    hideOneBeat: true,
    patterns: [
      ['iaido_stance', 'iaido_slash', 'iaido_stance'],
      ['iaido_stance', 'iaido_stance', 'iaido_cleave'],
      ['step_in', 'iaido_stance', 'iaido_cleave'],
      ['iaido_stance', 'iaido_cleave', 'backstep'],
      ['iaido_stance', 'iaido_stance', 'iaido_slash'],
    ],
  },
  {
    id: 'philosopher',
    name: '디오게네스',
    title: 'R4 · 맨손 격투 철학자',
    maxHp: 22,
    maxAmmo: 4,
    styleTip: '같은 기술 반복 금지! 4가지 기술을 섞고 위빙 카운터로 뚫으세요',
    passiveDesc: '변증법적 학습: 피격 기술 학습(Lv1 -1 / Lv2 -2+반격, 카운터는 무시)',
    hideOneBeat: true,
    patterns: [
      ['flow_step', 'palm_strike', 'dialectic_flurry'],
      ['step_in', 'palm_strike', 'flow_step'],
      ['palm_strike', 'dialectic_flurry', 'backstep'],
      ['flow_step', 'dialectic_flurry', 'palm_strike'],
      ['step_in', 'flow_step', 'dialectic_flurry'],
    ],
  },
  {
    id: 'king',
    name: '매그넘 킹',
    title: 'FINAL · 지하 격투장 챔피언',
    maxHp: 26,
    maxAmmo: 5,
    styleTip: 'HP 절반 이하 시 2페이즈 각성(피해 +1 · 매그넘 러시 해금)!',
    passiveDesc: '챔피언 각성: HP 50%↓ 탄창 풀충전 · 전 공격 +1 · 매그넘 러시',
    hideOneBeat: true,
    patterns: [
      ['step_in', 'jab', 'cross'],
      ['guard', 'upper', 'backstep'],
      ['jab', 'cross', 'guard'],
      ['step_in', 'hook', 'upper'],
    ],
    phase2Patterns: [
      ['step_in', 'magnum_rush', 'cross'],
      ['jab', 'cross', 'magnum_rush'],
      ['guard', 'magnum_rush', 'upper'],
      ['step_in', 'upper', 'magnum_rush'],
    ],
  },
];

export function createEnemyScoutState(): EnemyScoutState {
  return {
    seenMoves: new Set<MoveId>(),
    bonusReveals: 0,
  };
}

/**
 * Applies progressive pattern-scouting visibility (7-A):
 * - Turn 1 starts fully hidden ('???') until enemy moves are actually observed.
 * - Any move observed in combat becomes visible on future turns.
 * - Active play (dodges / inducing whiffs) grants bonusReveals that unlock unseen beats early.
 */
function applyScoutVisibility(
  moves: MoveId[],
  archetype: EnemyArchetype,
  scoutState?: EnemyScoutState,
  rng = Math.random,
): PlannedBeat[] {
  if (!scoutState) {
    // Legacy fallback when caller does not track scouting
    const beats: PlannedBeat[] = moves.map((move) => ({ move, hidden: false }));
    if (archetype.hideOneBeat) {
      const hideIdx = rng() < 0.5 ? 1 : 2;
      beats[hideIdx].hidden = true;
    }
    return beats;
  }

  const beats: PlannedBeat[] = moves.map((move) => ({
    move,
    hidden: !scoutState.seenMoves.has(move),
    scouted: false,
  }));

  // Spend earned bonusReveals (from dodges/whiffs) to unveil currently hidden beats!
  if (scoutState.bonusReveals > 0) {
    let remaining = scoutState.bonusReveals;
    for (const beat of beats) {
      if (remaining <= 0) break;
      if (beat.hidden) {
        beat.hidden = false;
        beat.scouted = true;
        scoutState.seenMoves.add(beat.move);
        remaining -= 1;
      }
    }
    scoutState.bonusReveals = 0;
  }

  return beats;
}

/**
 * Generates an ammo-valid, archetype-aware 3-beat plan.
 * For Samurai, dynamically randomizes WHEN to unleash accumulated Iaido charges (up to 3 stacks)!
 */
export function planEnemyBeats(
  archetype: EnemyArchetype,
  enemy: FighterState,
  player: FighterState,
  turnNumber: number,
  rng = Math.random,
  scoutState?: EnemyScoutState,
): PlannedBeat[] {
  const dist = Math.abs(enemy.pos - player.pos);

  // Special Samurai dynamic Iaido planner: unpredictable charge vs unleash timing!
  if (archetype.id === 'samurai') {
    const moves: MoveId[] = [];
    let simCharge = enemy.iaidoCharge;
    let simDist = dist;

    for (let b = 0; b < 3; b++) {
      if (simCharge === 0) {
        if (simDist >= 5 && rng() < 0.4) {
          moves.push('step_in');
          simDist = Math.max(1, simDist - 1);
        } else {
          moves.push('iaido_stance');
          simCharge = Math.min(3, simCharge + 1);
        }
      } else if (simCharge >= 3) {
        // Max 3 stacks -> MUST unleash devastating strike!
        const strike: MoveId = simDist <= 2 && rng() < 0.7 ? 'iaido_cleave' : 'iaido_slash';
        moves.push(strike);
        simCharge = 0;
      } else {
        // 1 or 2 stacks: unpredictable! Sometimes charges higher, sometimes unleashes immediately!
        const unleashChance = simCharge === 1 ? 0.55 : 0.75;
        if (rng() < unleashChance) {
          const strike: MoveId =
            simDist <= 2 ? (rng() < 0.65 ? 'iaido_cleave' : 'iaido_slash') : 'iaido_slash';
          moves.push(strike);
          simCharge = 0;
        } else {
          moves.push('iaido_stance');
          simCharge = Math.min(3, simCharge + 1);
        }
      }
    }

    return applyScoutVisibility(moves, archetype, scoutState, rng);
  }

  // Standard & Phase 2 patterns
  const basePool =
    archetype.id === 'king' && enemy.enraged && archetype.phase2Patterns
      ? archetype.phase2Patterns
      : archetype.patterns;

  const candidates = basePool.filter((pat) => {
    if (dist >= 4 && pat[0] !== 'step_in' && pat[0] !== 'phalanx_march' && pat[0] !== 'flow_step') {
      return false;
    }
    if (dist <= 1 && (pat[0] === 'cross' || pat[0] === 'spear_thrust')) return false;
    return true;
  });
  const pool = candidates.length > 0 ? candidates : basePool;
  const chosen = [...pool[(turnNumber + Math.floor(rng() * pool.length)) % pool.length]];

  let simAmmo = enemy.ammo;
  const repaired: MoveId[] = chosen.map((moveId) => {
    const def = MOVES[moveId];
    if (simAmmo < def.ammoCost) {
      const fallback: MoveId =
        archetype.id === 'spartan'
          ? 'phalanx_march'
          : archetype.id === 'philosopher'
            ? 'palm_strike'
            : dist >= 3
              ? 'step_in'
              : 'guard';
      simAmmo = Math.min(enemy.maxAmmo, simAmmo + MOVES[fallback].ammoGain);
      return fallback;
    }
    simAmmo = Math.min(enemy.maxAmmo, simAmmo - def.ammoCost + def.ammoGain);
    return moveId;
  });

  return applyScoutVisibility(repaired, archetype, scoutState, rng);
}
