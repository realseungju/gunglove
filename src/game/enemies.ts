import { MOVES } from './moves';
import type { EnemyArchetype, EnemyScoutState, FighterState, LeagueId, MoveId, PlannedBeat } from './types';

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

export const BOXING_LEGENDS_ENEMIES: EnemyArchetype[] = [
  {
    id: 'floyd',
    name: '플로이드 "머니 쉘"',
    title: 'L2-1 · 필리 쉘 디펜스 마스터',
    maxHp: 21,
    maxAmmo: 4,
    styleTip: '직선(잽·라이트)은 숄더 롤에 막히고 6뎀 역습! 어퍼·훅으로 뚫으세요',
    passiveDesc: '필리 쉘: 잽·라이트 감쇄+카운터 장전 · 페인트 35%',
    hideOneBeat: false,
    feintChance: 0.35,
    patterns: [
      ['shoulder_roll', 'pull_counter', 'backstep'],
      ['step_in', 'shoulder_roll', 'pull_counter'],
      ['jab', 'shoulder_roll', 'pull_counter'],
      ['shoulder_roll', 'pull_counter', 'shoulder_roll'],
      ['step_in', 'pull_counter', 'shoulder_roll'],
    ],
  },
  {
    id: 'pacman',
    name: '매니 "팩맨" 볼트',
    title: 'L2-2 · 사우스포 초속 연타',
    maxHp: 23,
    maxAmmo: 4,
    styleTip: '명중 시 탄창 회복하는 고속 전진 연타! 페인트 스텝인 주의',
    passiveDesc: '사우스포 연타: 블리츠 명중 시 +1탄 · 페인트 40%',
    hideOneBeat: false,
    feintChance: 0.4,
    patterns: [
      ['blitz_flurry', 'jab', 'blitz_flurry'],
      ['step_in', 'blitz_flurry', 'hook'],
      ['blitz_flurry', 'hook', 'backstep'],
      ['jab', 'blitz_flurry', 'step_in'],
      ['step_in', 'jab', 'blitz_flurry'],
    ],
  },
  {
    id: 'foreman',
    name: '조지 "빅 슬래머"',
    title: 'L2-3 · 헤비급 파괴전차 (중간보스)',
    maxHp: 26,
    maxAmmo: 4,
    styleTip: '헤비급 맷집(-1) & 슈퍼아머! 강타 페인트에 헛위빙 낚이지 마세요',
    passiveDesc: '슈퍼아머(넉백 면역) · 비카운터 피해 -1 · 넉백 3 · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['step_in', 'heavy_cross', 'guard'],
      ['guard', 'wrecking_upper', 'heavy_cross'],
      ['step_in', 'wrecking_upper', 'heavy_cross'],
      ['heavy_cross', 'guard', 'wrecking_upper'],
    ],
  },
  {
    id: 'tyson',
    name: '아이언 "마이크" 타이거',
    title: 'L2-4 · 피카부 초근접 괴물',
    maxHp: 24,
    maxAmmo: 4,
    styleTip: '2칸 가드 돌진 + 헛위빙0! 1칸 보통속도 피카부 어퍼(6뎀·25%↓처형) 주의',
    passiveDesc: '피카부: 2칸 가드 돌진 · 헛위빙 0 · 1칸 6뎀 처형 · 페인트 50%',
    hideOneBeat: true,
    feintChance: 0.5,
    patterns: [
      ['peekaboo_step', 'peekaboo_upper', 'hook'],
      ['peekaboo_slip', 'peekaboo_upper', 'peekaboo_step'],
      ['peekaboo_step', 'peekaboo_slip', 'peekaboo_upper'],
      ['peekaboo_slip', 'hook', 'peekaboo_upper'],
    ],
  },
  {
    id: 'ali',
    name: '무하마드 알리안',
    title: 'L2-FINAL · 나비와 벌의 전설',
    maxHp: 28,
    maxAmmo: 5,
    styleTip: '속도1 자동 회피 + 무패널티 셔플! 잽 셋업·카운터 필수, HP 20%↓ 즉사 처형!',
    passiveDesc: '알리 셔플(무패널티·속도1 자동회피) · 20%↓ 처형 · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['ali_shuffle', 'flicker_jab', 'butterfly_sting'],
      ['flicker_jab', 'ali_shuffle', 'butterfly_sting'],
      ['step_in', 'flicker_jab', 'ali_shuffle'],
      ['ali_shuffle', 'butterfly_sting', 'flicker_jab'],
    ],
    phase2Patterns: [
      ['rope_a_dope', 'butterfly_sting', 'flicker_jab'],
      ['ali_shuffle', 'butterfly_sting', 'ali_shuffle'],
      ['rope_a_dope', 'flicker_jab', 'butterfly_sting'],
      ['flicker_jab', 'butterfly_sting', 'rope_a_dope'],
    ],
  },
];

export const LEAGUES: Record<
  LeagueId,
  { id: LeagueId; name: string; shortLabel: string; enemies: EnemyArchetype[] }
> = {
  arena: {
    id: 'arena',
    name: '리그 1 · 이종 격투장',
    shortLabel: '리그 1',
    enemies: ENEMIES,
  },
  legends: {
    id: 'legends',
    name: '전설 복싱 챔피언 리그',
    shortLabel: '복싱 전설',
    enemies: BOXING_LEGENDS_ENEMIES,
  },
};

export function createEnemyScoutState(): EnemyScoutState {
  return {
    seenMoves: new Set<MoveId>(),
    bonusReveals: 0,
  };
}

function maybeAssignFeint(
  beats: PlannedBeat[],
  archetype: EnemyArchetype,
  turnNumber: number,
  rng: () => number,
): void {
  const chance = archetype.feintChance ?? 0;
  if (chance <= 0 || turnNumber < 2) return;
  if (rng() >= chance) return;

  // Pick a revealed beat that makes sense to disguise as a feint
  const candidates: { idx: number; disguise: MoveId }[] = [];
  beats.forEach((b, idx) => {
    if (b.hidden) return;
    const def = MOVES[b.move];
    // Attack feint: disguise fast attack as step_in / ali_shuffle / peekaboo_step!
    if (def.kind === 'attack' && def.speed >= 2) {
      const fakeMove: MoveId =
        archetype.id === 'tyson'
          ? 'peekaboo_step'
          : archetype.id === 'ali'
            ? 'ali_shuffle'
            : 'step_in';
      candidates.push({ idx, disguise: fakeMove });
    } else if (def.kind === 'defense' || def.kind === 'move') {
      // Bait-slip feint: disguise guard/shuffle as a heavy attack to bait empty slips!
      const fakeAttack: MoveId =
        archetype.id === 'foreman'
          ? 'heavy_cross'
          : archetype.id === 'ali'
            ? 'butterfly_sting'
            : archetype.id === 'tyson'
              ? 'peekaboo_upper'
              : 'hook';
      candidates.push({ idx, disguise: fakeAttack });
    }
  });

  if (candidates.length === 0) return;
  const pick = candidates[Math.floor(rng() * candidates.length)];
  beats[pick.idx].isFeint = true;
  beats[pick.idx].displayMove = pick.disguise;
  beats[pick.idx].feintRevealed = false;
}

/**
 * Applies progressive pattern-scouting visibility (7-A) + progressive feints:
 * - Turn 1 starts fully hidden ('???') until enemy moves are actually observed.
 * - Any move observed in combat becomes visible on future turns.
 * - Active play (dodges / inducing whiffs) grants bonusReveals that unlock unseen beats OR see through feints!
 */
function applyScoutVisibility(
  moves: MoveId[],
  archetype: EnemyArchetype,
  turnNumber: number,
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

  maybeAssignFeint(beats, archetype, turnNumber, rng);

  // Spend earned bonusReveals (from dodges/whiffs) to unveil hidden beats OR expose feints!
  if (scoutState.bonusReveals > 0) {
    let remaining = scoutState.bonusReveals;
    for (const beat of beats) {
      if (remaining <= 0) break;
      if (beat.hidden) {
        beat.hidden = false;
        beat.scouted = true;
        scoutState.seenMoves.add(beat.move);
        remaining -= 1;
      } else if (beat.isFeint && !beat.feintRevealed) {
        beat.feintRevealed = true;
        beat.scouted = true;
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

    return applyScoutVisibility(moves, archetype, turnNumber, scoutState, rng);
  }

  // Standard & Phase 2 patterns (Magnum King & Muhammad Alian!)
  const basePool =
    (archetype.id === 'king' || archetype.id === 'ali') && enemy.enraged && archetype.phase2Patterns
      ? archetype.phase2Patterns
      : archetype.patterns;

  const candidates = basePool.filter((pat) => {
    if (
      dist >= 4 &&
      pat[0] !== 'step_in' &&
      pat[0] !== 'phalanx_march' &&
      pat[0] !== 'flow_step' &&
      pat[0] !== 'peekaboo_step' &&
      pat[0] !== 'blitz_flurry'
    ) {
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
            : archetype.id === 'floyd'
              ? 'shoulder_roll'
              : archetype.id === 'tyson'
                ? dist >= 2
                  ? 'peekaboo_step'
                  : 'peekaboo_slip'
                : archetype.id === 'ali'
                  ? enemy.enraged
                    ? 'rope_a_dope'
                    : 'ali_shuffle'
                  : dist >= 3
                    ? 'step_in'
                    : 'guard';
      simAmmo = Math.min(enemy.maxAmmo, simAmmo + MOVES[fallback].ammoGain);
      return fallback;
    }
    simAmmo = Math.min(enemy.maxAmmo, simAmmo - def.ammoCost + def.ammoGain);
    return moveId;
  });

  return applyScoutVisibility(repaired, archetype, turnNumber, scoutState, rng);
}
