import { getDraftableBasePerks, hasPerk } from './perks';
import {
  DRAFT_RESERVATION_COST, FUSION_RESEARCH_IDS, isPerkResearchId, isResearchBossFloor,
  PERK_RESEARCH, REGULAR_RESEARCH_IDS, RESEARCH_START_FLOOR,
} from './perkResearch';
import { ORIGIN_DUEL_FLOOR, ORIGIN_UNASSISTED_PT } from './originDuel';
import { getRelicForLeague, RELICS } from './relics';
import type {
  FighterSpriteId,
  FighterState,
  GymLevels,
  GymMetaState,
  GymSkillId,
  LeagueId,
  MoveId,
  MutatorId,
  PerkId,
  PerkResearchId,
  PlannedBeat,
  RelicId,
  ResearchBossCheckpoint,
  ResearchRunSetup,
  TranscendentGymLevels,
  TranscendentGymSkillId,
} from './types';

export const GYM_STORAGE_KEY = 'gunglove_meta_v1';
export const RUN_STORAGE_KEY = 'gunglove_active_run_v1';
export const GYM_MAX_LEVEL = 3;
export const GYM_LEVEL_COSTS = [1, 2, 3, 4] as const;
export const ATTACK_GYM_LV4_UNLOCK_FLOOR = 81;
export const ATTACK_GYM_LV4_DAMAGE = 2;
const ATTACK_GYM_LV4_DESC = `기본 피해 +${ATTACK_GYM_LV4_DAMAGE}`;

export const ALL_GYM_SKILLS: GymSkillId[] = [
  'jab',
  'cross',
  'upper',
  'hook',
  'step_in',
  'backstep',
  'slip',
];

export interface GymSkillDef {
  id: GymSkillId;
  name: string;
  gunLabel: string;
  accent: string;
  levelDescs: [string, string, string, string?];
}

export const GYM_SKILL_DEFS: Record<GymSkillId, GymSkillDef> = {
  jab: {
    id: 'jab',
    name: '잽 훈련',
    gunLabel: '권총 정밀도',
    accent: '#fbbf24',
    levelDescs: [
      '잽 기본 명중 +7% (80% → 87%)',
      '잽 기본 명중 +14% (94%)',
      '잽 명중 100% · 표식 적 연잽 피해 +1',
      ATTACK_GYM_LV4_DESC,
    ],
  },
  cross: {
    id: 'cross',
    name: '라이트 훈련',
    gunLabel: '저격 안정화',
    accent: '#38bdf8',
    levelDescs: [
      '라이트 기본 명중 +8% (75% → 83%)',
      '라이트 기본 명중 +16% (91%)',
      '라이트 명중 100% · 코너 반동 빈틈 면제',
      ATTACK_GYM_LV4_DESC,
    ],
  },
  upper: {
    id: 'upper',
    name: '어퍼컷 훈련',
    gunLabel: '샷건 근접 제어',
    accent: '#f97316',
    levelDescs: [
      '어퍼컷 기본 명중 +8% (75% → 83%)',
      '어퍼컷 기본 명중 +16% (91%)',
      '어퍼컷 명중 100% · 벽꿍 +1 · 2칸 감쇠 70%→85% 완화',
      ATTACK_GYM_LV4_DESC,
    ],
  },
  hook: {
    id: 'hook',
    name: '훅 훈련',
    gunLabel: '기관단총 실드파쇄',
    accent: '#a78bfa',
    levelDescs: [
      '훅 기본 명중 +7% (80% → 87%)',
      '훅 명중 +14% · 실드 파쇄 피해 +1',
      '훅 명중 100% · 실드 파쇄 시 탄창 +1 회수',
      ATTACK_GYM_LV4_DESC,
    ],
  },
  step_in: {
    id: 'step_in',
    name: '스텝인 훈련',
    gunLabel: '돌진 풋워크',
    accent: '#60a5fa',
    levelDescs: [
      '스텝인 직후 박자 공격 명중 +10%',
      '스텝인 직후 근접(어퍼·훅) 피해 +1',
      '명중 +15% · 전진 중 1회용 가드(-1) 생성',
    ],
  },
  backstep: {
    id: 'backstep',
    name: '백스텝 훈련',
    gunLabel: '아웃복싱 스텝',
    accent: '#94a3b8',
    levelDescs: [
      '백스텝 직후 박자 공격 명중 +10%',
      '적 끝사거리 공격 피격 시 피해 -1',
      '턴당 1회 백스텝 장전 +2탄 (기본 +1)',
    ],
  },
  slip: {
    id: 'slip',
    name: '위빙 훈련',
    gunLabel: '반사신경',
    accent: '#34d399',
    levelDescs: [
      '위빙 기본 회피율 +4%',
      '회피율 +8% · 실패 스침 피해 -1 (최소 1)',
      '회피율 +12% · 연속 위빙 피로 절반(-10%)',
    ],
  },
};

export function createZeroGymLevels(): GymLevels {
  return {
    jab: 0,
    cross: 0,
    upper: 0,
    hook: 0,
    step_in: 0,
    backstep: 0,
    slip: 0,
  };
}

export const ALL_TRANSCENDENT_SKILLS: TranscendentGymSkillId[] = [
  'iron_heart',
  'power_break',
  'od_core',
  'lucky_gunslinger',
  'relic_resonance',
];

export interface TranscendentGymSkillDef {
  id: TranscendentGymSkillId;
  icon: string;
  name: string;
  maxLevel: number;
  costs: readonly number[];
  unlockFloor: number;
  accent: string;
  summary: string;
  levelDesc: (lv: number) => string;
}

export const TRANSCENDENT_GYM_DEFS: Record<TranscendentGymSkillId, TranscendentGymSkillDef> = {
  iron_heart: {
    id: 'iron_heart',
    icon: '🫀',
    name: '강철 심장',
    maxLevel: 5,
    costs: [2, 3, 4, 6, 8],
    unlockFloor: 101,
    accent: '#f43f5e',
    summary: '시작 최대 HP +4/Lv · 코너맨 회복 효율 +3%/Lv',
    levelDesc: (lv) => `시작 최대 HP +${lv * 4} · 회복 효율 +${lv * 3}%`,
  },
  power_break: {
    id: 'power_break',
    icon: '💥',
    name: '화력 돌파',
    maxLevel: 5,
    costs: [2, 3, 4, 6, 8],
    unlockFloor: 101,
    accent: '#f97316',
    summary: '콤보 피니셔·카운터 피해 +1/Lv · Lv3/5 벽꿍 +1/+2',
    levelDesc: (lv) =>
      `피니셔·카운터 +${lv}뎀${lv >= 5 ? ' · 벽꿍 +2' : lv >= 3 ? ' · 벽꿍 +1' : ''}`,
  },
  od_core: {
    id: 'od_core',
    icon: '⚡',
    name: '오버드라이브 코어',
    maxLevel: 5,
    costs: [2, 3, 4, 6, 8],
    unlockFloor: 101,
    accent: '#fde047',
    summary: '라운드 시작 OD +10%/Lv · OD 충전률 +10%/Lv',
    levelDesc: (lv) => `라운드 시작 OD +${lv * 10}% · 충전 +${lv * 10}%`,
  },
  lucky_gunslinger: {
    id: 'lucky_gunslinger',
    icon: '🎰',
    name: '운명의 건슬링거',
    maxLevel: 5,
    costs: [2, 3, 4, 6, 8],
    unlockFloor: 101,
    accent: '#e879f9',
    summary: '크리 +2%/Lv · 투혼 +5%/Lv · 무료 리롤 (Lv3:1 / Lv5:2)',
    levelDesc: (lv) =>
      `크리 +${lv * 2}% · 투혼 +${lv * 5}%${lv >= 5 ? ' · 무료 리롤 2회' : lv >= 3 ? ' · 무료 리롤 1회' : ''}`,
  },
  relic_resonance: {
    id: 'relic_resonance',
    icon: '🔮',
    name: '유물 공명 해방',
    maxLevel: 1,
    costs: [15],
    unlockFloor: 150,
    accent: '#38bdf8',
    summary: '연전 활성 유물 상한 3슬롯 → 4슬롯 해방 (150F 해금)',
    levelDesc: (lv) => (lv >= 1 ? '연전 활성 유물 4슬롯 해방 완료!' : '150F 돌파 시 해금 · 유물 상한 3→4'),
  },
};

export function createZeroTranscendentLevels(): TranscendentGymLevels {
  return {
    iron_heart: 0,
    power_break: 0,
    od_core: 0,
    lucky_gunslinger: 0,
    relic_resonance: 0,
  };
}

const PROGRESSION_LEAGUE_ORDER: readonly LeagueId[] = [
  'arena',
  'western',
  'legends',
  'martial',
  'cyber',
  'mythic',
];

export function isAscensionTowerUnlocked(meta?: GymMetaState | null): boolean {
  if (!meta) return false;
  return (
    (meta.clearsByLeague?.mythic ?? 0) >= 1 ||
    (meta.highestTowerFloor ?? 31) > 31 ||
    (meta.clearedTowerBossFloors?.length ?? 0) > 0
  );
}

export function isLeagueUnlocked(meta: GymMetaState | null | undefined, leagueId: LeagueId): boolean {
  const idx = PROGRESSION_LEAGUE_ORDER.indexOf(leagueId);
  if (idx <= 0) return true;
  if (!meta) return false;
  if (isAscensionTowerUnlocked(meta)) return true;
  const clears = meta.clearsByLeague;
  if ((clears?.[PROGRESSION_LEAGUE_ORDER[idx - 1]] ?? 0) >= 1) return true;
  for (let i = idx; i < PROGRESSION_LEAGUE_ORDER.length; i++) {
    if ((clears?.[PROGRESSION_LEAGUE_ORDER[i]] ?? 0) >= 1) return true;
  }
  return false;
}

export function isTranscendentGymUnlocked(meta?: GymMetaState | null): boolean {
  return (meta?.highestTowerFloor ?? 31) >= 101;
}

export function getEffectiveTranscendentLevels(meta?: GymMetaState | null): TranscendentGymLevels {
  if (!meta || meta.pureMode || !meta.transcendentUpgrades) return createZeroTranscendentLevels();
  return { ...createZeroTranscendentLevels(), ...meta.transcendentUpgrades };
}

export function getEffectiveMaxActiveRelics(meta?: GymMetaState | null): number {
  const tl = getEffectiveTranscendentLevels(meta);
  return MAX_ACTIVE_RELICS + (tl.relic_resonance >= 1 ? 1 : 0);
}

export function getTranscendentUpgradeCost(
  skill: TranscendentGymSkillId,
  currentLevel: number,
): number | null {
  const def = TRANSCENDENT_GYM_DEFS[skill];
  if (currentLevel < 0 || currentLevel >= def.maxLevel) return null;
  return def.costs[currentLevel] ?? null;
}

export function canUpgradeTranscendentSkill(
  meta: GymMetaState,
  skill: TranscendentGymSkillId,
): boolean {
  const def = TRANSCENDENT_GYM_DEFS[skill];
  if ((meta.highestTowerFloor ?? 31) < def.unlockFloor) return false;
  const cur = meta.transcendentUpgrades?.[skill] ?? 0;
  const cost = getTranscendentUpgradeCost(skill, cur);
  return cost !== null && meta.points >= cost;
}

export function purchaseTranscendentUpgrade(
  meta: GymMetaState,
  skill: TranscendentGymSkillId,
): GymMetaState {
  if (!canUpgradeTranscendentSkill(meta, skill)) return meta;
  const prev = meta.transcendentUpgrades ?? createZeroTranscendentLevels();
  const cur = prev[skill] ?? 0;
  const cost = getTranscendentUpgradeCost(skill, cur);
  if (cost === null) return meta;
  return {
    ...meta,
    points: meta.points - cost,
    transcendentUpgrades: {
      ...prev,
      [skill]: cur + 1,
    },
  };
}

export function getTotalSpentTranscendentPoints(upgrades?: TranscendentGymLevels): number {
  if (!upgrades) return 0;
  let spent = 0;
  for (const id of ALL_TRANSCENDENT_SKILLS) {
    const def = TRANSCENDENT_GYM_DEFS[id];
    const lv = Math.max(0, Math.min(def.maxLevel, upgrades[id] ?? 0));
    for (let i = 0; i < lv; i++) {
      spent += def.costs[i] ?? 0;
    }
  }
  return spent;
}

export function resetTranscendentUpgrades(meta: GymMetaState): GymMetaState {
  const refund = getTotalSpentTranscendentPoints(meta.transcendentUpgrades);
  if (refund === 0) return meta;
  return {
    ...meta,
    points: meta.points + refund,
    transcendentUpgrades: createZeroTranscendentLevels(),
  };
}

export function createDefaultGymMeta(): GymMetaState {
  return {
    points: 0,
    totalEarned: 0,
    clearsByLeague: {
      arena: 0,
      western: 0,
      legends: 0,
      martial: 0,
      cyber: 0,
      mythic: 0,
    },
    upgrades: createZeroGymLevels(),
    transcendentUpgrades: createZeroTranscendentLevels(),
    pureMode: false,
    unlockedRelics: [],
    equippedRelic: null,
    bossEncounters: {},
    highestTowerFloor: 31,
    clearedTowerBossFloors: [],
    perkResearch: [],
  };
}

export const TOWER_CHECKPOINTS = [31, 41, 51, 61, 71, 81, 91, 101, 111, 121, 131, 141, 151, 161, 171, 181, 191] as const;

export function recordTowerProgress(
  meta: GymMetaState,
  clearedFloor: number,
  unlockedRelic?: RelicId | null,
  researchRun = false,
): { nextMeta: GymMetaState; earnedPt: number } {
  const prevBest = meta.highestTowerFloor ?? 31;
  const nextBest = Math.max(prevBest, Math.min(200, clearedFloor + 1));
  const isBossFloor = clearedFloor % 10 === 0;
  const prevClearedBosses = meta.clearedTowerBossFloors ?? [];
  const isFirstAbyssBossClear = clearedFloor >= 110 && isBossFloor && !prevClearedBosses.includes(clearedFloor);
  const earnedPt = isBossFloor
    ? clearedFloor >= 110
      ? isFirstAbyssBossClear && !researchRun
        ? 5
        : 3
      : clearedFloor >= 90
        ? 4
        : clearedFloor >= 60
          ? 3
          : 2
    : 0;
  const nextClearedBosses =
    isFirstAbyssBossClear ? [...prevClearedBosses, clearedFloor] : prevClearedBosses;
  const prevRelics = meta.unlockedRelics ?? [];
  const nextRelics =
    unlockedRelic && !prevRelics.includes(unlockedRelic)
      ? [...prevRelics, unlockedRelic]
      : prevRelics;
  return {
    earnedPt,
    nextMeta: {
      ...meta,
      points: meta.points + earnedPt,
      totalEarned: meta.totalEarned + earnedPt,
      highestTowerFloor: nextBest,
      clearedTowerBossFloors: nextClearedBosses,
      unlockedRelics: nextRelics,
    },
  };
}

export function recordBossEncounter(
  meta: GymMetaState,
  bossId: FighterSpriteId,
): GymMetaState {
  const prev = meta.bossEncounters?.[bossId] ?? 0;
  return {
    ...meta,
    bossEncounters: {
      ...(meta.bossEncounters ?? {}),
      [bossId]: prev + 1,
    },
  };
}

export function recordOriginDuelClear(meta: GymMetaState, unassisted: boolean) {
  const tower = recordTowerProgress(meta, ORIGIN_DUEL_FLOOR, 'relic_origin');
  const achievementPt = unassisted && !meta.originUnassistedClear ? ORIGIN_UNASSISTED_PT : 0;
  if (!achievementPt) return { ...tower, achievementPt };
  return {
    earnedPt: tower.earnedPt + achievementPt,
    achievementPt,
    nextMeta: {
      ...tower.nextMeta,
      points: tower.nextMeta.points + achievementPt,
      totalEarned: tower.nextMeta.totalEarned + achievementPt,
      originUnassistedClear: true,
    },
  };
}

export function getBossMasteryLevel(attempts = 1): 0 | 1 | 2 {
  if (attempts >= 4) return 2;
  if (attempts >= 2) return 1;
  return 0;
}

export function getBossMasteryLabel(attempts = 1): string {
  const lv = getBossMasteryLevel(attempts);
  if (lv === 2) return `👁 간파 Lv2 (${attempts}전)`;
  if (lv === 1) return `👁 관찰 Lv1 (${attempts}전)`;
  return `👁 초면 (${Math.max(1, attempts)}전)`;
}

export function getEffectiveGymLevels(meta?: GymMetaState | null): GymLevels {
  if (!meta || meta.pureMode) return createZeroGymLevels();
  return { ...meta.upgrades };
}

export function getGymSkillMaxLevel(skill: GymSkillId, highestFloor = 31): number {
  return highestFloor >= ATTACK_GYM_LV4_UNLOCK_FLOOR ? GYM_SKILL_DEFS[skill].levelDescs.length : GYM_MAX_LEVEL;
}

export function getGymAttackDamageBonus(move: MoveId, levels: GymLevels): number {
  if (move !== 'jab' && move !== 'cross' && move !== 'upper' && move !== 'hook') return 0;
  return levels[move] >= 4 ? ATTACK_GYM_LV4_DAMAGE : 0;
}

export function getUpgradeCost(currentLevel: number, maxLevel = GYM_MAX_LEVEL): number | null {
  if (currentLevel < 0 || currentLevel >= maxLevel) return null;
  return GYM_LEVEL_COSTS[currentLevel] ?? null;
}

export function getTotalSpentPoints(upgrades: GymLevels): number {
  let spent = 0;
  for (const id of ALL_GYM_SKILLS) {
    const lv = Math.max(0, Math.min(GYM_SKILL_DEFS[id].levelDescs.length, upgrades[id] ?? 0));
    for (let i = 0; i < lv; i++) {
      spent += GYM_LEVEL_COSTS[i];
    }
  }
  return spent;
}

export function canUpgradeSkill(meta: GymMetaState, skill: GymSkillId): boolean {
  const cost = getUpgradeCost(meta.upgrades[skill] ?? 0, getGymSkillMaxLevel(skill, meta.highestTowerFloor));
  return cost !== null && meta.points >= cost;
}

export function purchaseGymUpgrade(meta: GymMetaState, skill: GymSkillId): GymMetaState {
  const cur = meta.upgrades[skill] ?? 0;
  const cost = getUpgradeCost(cur, getGymSkillMaxLevel(skill, meta.highestTowerFloor));
  if (cost === null || meta.points < cost) return meta;
  return {
    ...meta,
    points: meta.points - cost,
    upgrades: {
      ...meta.upgrades,
      [skill]: cur + 1,
    },
  };
}

export function resetGymUpgrades(meta: GymMetaState): GymMetaState {
  const refund = getTotalSpentPoints(meta.upgrades);
  if (refund === 0) return meta;
  return {
    ...meta,
    points: meta.points + refund,
    upgrades: createZeroGymLevels(),
  };
}

/**
 * Computes active run relics cleanly so swapping or unequipping the Gym relic
 * NEVER leaves the previously equipped relic stuck alongside the new one.
 */
/**
 * Active Boss Relic cap: 1 equipped + up to 2 run-absorbed relics (max 3 total).
 * Excess absorbed relics keep the most recent ones and grant HP/PT resonance bonuses in main.ts.
 */
export const MAX_ACTIVE_RELICS = 3;

export function resolveActiveRelics(
  equippedRelic: RelicId | null,
  runAbsorbedRelics: RelicId[] = [],
  maxActiveRelics = MAX_ACTIVE_RELICS,
): RelicId[] {
  const result: RelicId[] = [];
  if (equippedRelic && equippedRelic !== 'relic_origin') result.push(equippedRelic);
  const absorbedUnique: RelicId[] = [];
  for (const rid of runAbsorbedRelics) {
    if (rid !== 'relic_origin' && !result.includes(rid) && !absorbedUnique.includes(rid)) {
      absorbedUnique.push(rid);
    }
  }
  const maxAbsorbed = Math.max(0, maxActiveRelics - result.length);
  const kept = absorbedUnique.slice(-maxAbsorbed);
  return [...result, ...kept];
}

/**
 * Scales round-end healing proportionally to player maxHp (with a guaranteed floor).
 */
export function calcScaledHeal(maxHp: number, ratio: number, minHeal: number): number {
  return Math.max(minHeal, Math.round(maxHp * ratio));
}

/**
 * Diminishing max-HP growth curve for Cornerman Glove Tuning (still uncapped, prevents vertical HP inflation).
 * <= 50 maxHp: +3 | 51..80 maxHp: +2 | 81+ maxHp: +1
 */
export function calcTuneMaxHpGain(currentMaxHp: number): number {
  if (currentMaxHp <= 50) return 3;
  if (currentMaxHp <= 80) return 2;
  return 1;
}

export const CORNER_TUNE_FLAT_HEAL = 3;
export const OPPONENT_ANALYSIS_HP_THRESHOLD = 0.6;
export type CornermanChoice = 'heal' | 'tune' | 'scout';

export function getCornermanRecovery(choice: CornermanChoice, maxHp: number, ironHeartLevel = 0) {
  if (choice === 'tune') {
    return { maxHp: maxHp + calcTuneMaxHpGain(maxHp), healing: CORNER_TUNE_FLAT_HEAL };
  }
  const healing = choice === 'scout'
    ? Math.min(18, Math.round(maxHp * 0.15))
    : calcScaledHeal(maxHp, 0.35 + ironHeartLevel * 0.03, 8);
  return { maxHp, healing };
}

/**
 * Awards Champion Points exclusively upon clearing a 5-stage league boss.
 * Tuned so a single 30-stage pass yields ~20 PT (out of 42 PT full-max),
 * keeping Gym builds meaningful instead of maxing every skill before R30.
 */
export function awardLeagueClearPoints(
  meta: GymMetaState,
  leagueId: LeagueId,
): { nextMeta: GymMetaState; earned: number; isFirstClear: boolean; unlockedRelic: RelicId | null } {
  const prevClears = meta.clearsByLeague[leagueId] ?? 0;
  const isFirstClear = prevClears === 0;
  const baseTable: Record<LeagueId, number> = {
    arena: 1,
    western: 1,
    legends: 2,
    martial: 2,
    cyber: 3,
    mythic: 4,
  };
  const firstBonusTable: Record<LeagueId, number> = {
    arena: 1,
    western: 1,
    legends: 1,
    martial: 1,
    cyber: 1,
    mythic: 2,
  };
  const earned = baseTable[leagueId] + (isFirstClear ? firstBonusTable[leagueId] : 0);
  const leagueRelic = getRelicForLeague(leagueId);
  const prevRelics = meta.unlockedRelics ?? [];
  const newlyUnlocked = prevRelics.includes(leagueRelic) ? null : leagueRelic;
  const unlockedRelics = newlyUnlocked ? [...prevRelics, newlyUnlocked] : prevRelics;

  const nextMeta: GymMetaState = {
    ...meta,
    points: meta.points + earned,
    totalEarned: meta.totalEarned + earned,
    clearsByLeague: {
      ...meta.clearsByLeague,
      [leagueId]: prevClears + 1,
    },
    unlockedRelics,
    equippedRelic: meta.equippedRelic ?? newlyUnlocked ?? null,
  };
  return { nextMeta, earned, isFirstClear, unlockedRelic: newlyUnlocked };
}

export interface AttackAccuracyInput {
  move: MoveId;
  distAfterAdvance: number;
  targetMarked: boolean;
  targetExposed: boolean;
  targetHasGuardOrShield: boolean;
  counterReady: boolean;
  hadJabSetup: boolean;
  hadHookSetup?: boolean;
  hadStepInSetup: boolean;
  hadBackstepSetup: boolean;
  comboChain?: number; // 0=1st hit, 1=2nd consecutive attack, 2+=3rd hit finisher!
  playerPerks?: PerkId[];
  gymLevels: GymLevels;
}

export function getPlayerAttackAccuracy(input: AttackAccuracyInput): {
  chance: number;
  isFarUpper: boolean;
} {
  const lv = input.gymLevels;
  const chain = input.comboChain ?? 0;

  // 3-HIT COMBO FINISHER is always 100% locked-in accuracy!
  if (chain >= 2) {
    return { chance: 1.0, isFarUpper: false };
  }

  let chance = 1.0;
  let isFarUpper = false;

  if (input.move === 'jab') {
    const bonuses = [0, 0.07, 0.14, 0.2];
    chance = 0.8 + bonuses[Math.min(3, lv.jab)];
  } else if (input.move === 'cross') {
    const bonuses = [0, 0.08, 0.16, 0.25];
    chance = 0.75 + bonuses[Math.min(3, lv.cross)];
    if (input.targetMarked) chance += 0.15;
  } else if (input.move === 'upper') {
    const closeBonuses = [0, 0.08, 0.16, 0.25];
    chance = 0.75 + closeBonuses[Math.min(3, lv.upper)];
    if (input.hadJabSetup) chance += 0.25;
    else if (input.hadHookSetup) chance += 0.15;
  } else if (input.move === 'hook') {
    const bonuses = [0, 0.07, 0.14, 0.2];
    chance = 0.8 + bonuses[Math.min(3, lv.hook)];
    if (input.targetHasGuardOrShield) chance += 0.1;
  } else {
    return { chance: 1.0, isFarUpper: false };
  }

  // Combo chain 2-HIT rhythm bonus (+15% accuracy!)
  if (chain === 1 && !isFarUpper) {
    chance += 0.15;
  }

  // Tactical accuracy boosts (Counter / Exposed / Step-in & Backstep Gym training)
  if (!isFarUpper && (input.counterReady || input.targetExposed)) {
    chance += 0.2;
  }
  if (input.hadStepInSetup && lv.step_in > 0) {
    chance += lv.step_in >= 3 ? 0.15 : 0.1;
  }
  if (input.hadBackstepSetup && lv.backstep > 0) {
    chance += 0.1;
  }
  if (input.playerPerks && hasPerk(input.playerPerks, 'hawk_eye') && input.distAfterAdvance >= 3) {
    chance += 0.15;
  }

  // Clamp cleanly (far-edge upper capped at 0.90 max even with footwork boosts)
  const cap = isFarUpper ? 0.9 : 1.0;
  return {
    chance: Math.max(0.35, Math.min(cap, Math.round(chance * 100) / 100)),
    isFarUpper,
  };
}

export function loadGymMeta(): GymMetaState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultGymMeta();
    }
    const raw = window.localStorage.getItem(GYM_STORAGE_KEY);
    if (!raw) return createDefaultGymMeta();
    const parsed = JSON.parse(raw) as Partial<GymMetaState>;
    const defaults = createDefaultGymMeta();
    const highestTowerFloor = typeof parsed.highestTowerFloor === 'number'
      ? Math.max(31, Math.min(200, Math.floor(parsed.highestTowerFloor)))
      : 31;
    const upgrades = createZeroGymLevels();
    for (const id of ALL_GYM_SKILLS) {
      const val = parsed.upgrades?.[id];
      const maxLevel = getGymSkillMaxLevel(id, highestTowerFloor);
      upgrades[id] = typeof val === 'number' ? Math.max(0, Math.min(maxLevel, Math.floor(val))) : 0;
    }
    const transcendentUpgrades = createZeroTranscendentLevels();
    for (const id of ALL_TRANSCENDENT_SKILLS) {
      const val = parsed.transcendentUpgrades?.[id];
      const maxLv = TRANSCENDENT_GYM_DEFS[id].maxLevel;
      transcendentUpgrades[id] = typeof val === 'number' ? Math.max(0, Math.min(maxLv, Math.floor(val))) : 0;
    }
    return {
      points: typeof parsed.points === 'number' && parsed.points >= 0 ? Math.floor(parsed.points) : defaults.points,
      totalEarned:
        typeof parsed.totalEarned === 'number' && parsed.totalEarned >= 0
          ? Math.floor(parsed.totalEarned)
          : defaults.totalEarned,
      clearsByLeague: {
        arena: typeof parsed.clearsByLeague?.arena === 'number' ? Math.max(0, Math.floor(parsed.clearsByLeague.arena)) : 0,
        western:
          typeof parsed.clearsByLeague?.western === 'number'
            ? Math.max(0, Math.floor(parsed.clearsByLeague.western))
            : 0,
        legends:
          typeof parsed.clearsByLeague?.legends === 'number'
            ? Math.max(0, Math.floor(parsed.clearsByLeague.legends))
            : 0,
        martial:
          typeof parsed.clearsByLeague?.martial === 'number'
            ? Math.max(0, Math.floor(parsed.clearsByLeague.martial))
            : 0,
        cyber:
          typeof parsed.clearsByLeague?.cyber === 'number'
            ? Math.max(0, Math.floor(parsed.clearsByLeague.cyber))
            : 0,
        mythic:
          typeof parsed.clearsByLeague?.mythic === 'number'
            ? Math.max(0, Math.floor(parsed.clearsByLeague.mythic))
            : 0,
      },
      upgrades,
      transcendentUpgrades,
      pureMode: Boolean(parsed.pureMode),
      unlockedRelics: Array.isArray(parsed.unlockedRelics)
        ? parsed.unlockedRelics.filter((r): r is RelicId => typeof r === 'string' && r in RELICS)
        : [],
      equippedRelic:
        typeof parsed.equippedRelic === 'string' && parsed.equippedRelic !== 'relic_origin' && parsed.equippedRelic in RELICS
          ? (parsed.equippedRelic as RelicId)
          : null,
      bossEncounters:
        parsed.bossEncounters && typeof parsed.bossEncounters === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.bossEncounters).filter(
                ([, v]) => typeof v === 'number' && v > 0,
              ),
            )
          : {},
      highestTowerFloor,
      clearedTowerBossFloors: Array.isArray(parsed.clearedTowerBossFloors)
        ? parsed.clearedTowerBossFloors.filter((n): n is number => typeof n === 'number' && n >= 100)
        : [],
      originUnassistedClear: parsed.originUnassistedClear === true,
      perkResearch: Array.isArray(parsed.perkResearch)
        ? [...new Set(parsed.perkResearch.filter(isPerkResearchId))]
        : [],
    };
  } catch {
    return createDefaultGymMeta();
  }
}

type GymSave = Partial<GymMetaState> & { activeRun?: SavedRunSnapshot | null };

function readGymSave(storage: Storage): GymSave {
  try {
    return JSON.parse(storage.getItem(GYM_STORAGE_KEY) ?? 'null') ?? {};
  } catch {
    return {};
  }
}

function writeGymSave(patch: GymSave): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const storage = window.localStorage;
    storage.setItem(GYM_STORAGE_KEY, JSON.stringify({ ...readGymSave(storage), ...patch }));
    return true;
  } catch {
    return false;
  }
}

export function saveGymMeta(meta: GymMetaState): boolean {
  return writeGymSave(meta);
}

export function saveGymMetaWithActiveRun(meta: GymMetaState, activeRun: SavedRunSnapshot | null): boolean {
  return writeGymSave({ ...meta, activeRun });
}

export function clearGymMeta(): GymMetaState {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(GYM_STORAGE_KEY);
      window.localStorage.removeItem(RUN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return createDefaultGymMeta();
}

export function isTrueEndingUnlocked(meta: GymMetaState): boolean {
  return meta.clearedTowerBossFloors?.includes(200) ?? false;
}

export function canPurchasePerkResearch(meta: GymMetaState, id: PerkResearchId): boolean {
  return isTrueEndingUnlocked(meta)
    && !meta.perkResearch?.includes(id)
    && meta.points >= PERK_RESEARCH[id].cost;
}

export function purchasePerkResearch(meta: GymMetaState, id: PerkResearchId): GymMetaState {
  if (!canPurchasePerkResearch(meta, id)) return meta;
  return {
    ...meta,
    points: meta.points - PERK_RESEARCH[id].cost,
    perkResearch: [...(meta.perkResearch ?? []), id],
  };
}

export function prepareResearchRun(meta: GymMetaState, setup: ResearchRunSetup): GymMetaState | null {
  if (!isTrueEndingUnlocked(meta) || meta.pureMode) return null;
  if (setup.regular && (!REGULAR_RESEARCH_IDS.includes(setup.regular) || !meta.perkResearch?.includes(setup.regular))) return null;
  if (setup.fusion && (!FUSION_RESEARCH_IDS.includes(setup.fusion) || !meta.perkResearch?.includes(setup.fusion))) return null;
  if (!setup.reservedPerk) return meta;
  if (meta.points < DRAFT_RESERVATION_COST || !getDraftableBasePerks([]).includes(setup.reservedPerk)) return null;
  return { ...meta, points: meta.points - DRAFT_RESERVATION_COST };
}

export function getCheckpointStarterPerkCount(floor: number): number {
  if (floor >= 81) return 4;
  if (floor >= 61) return 3;
  if (floor >= 41) return 2;
  return 0;
}

export function getCheckpointStarterMaxHp(floor: number): number {
  if (floor >= 191) return 88;
  if (floor >= 181) return 84;
  if (floor >= 171) return 80;
  if (floor >= 161) return 76;
  if (floor >= 151) return 72;
  if (floor >= 141) return 68;
  if (floor >= 131) return 64;
  if (floor >= 121) return 60;
  if (floor >= 111) return 56;
  if (floor >= 101) return 52;
  if (floor >= 91) return 88;
  if (floor >= 81) return 44;
  if (floor >= 71) return 40;
  if (floor >= 61) return 36;
  if (floor >= 51) return 32;
  if (floor >= 41) return 28;
  return 24;
}

export interface SavedRunSnapshot {
  version: 1;
  leagueId: LeagueId;
  towerFloor: number | null;
  activeMutators: MutatorId[];
  roundIndex: number;
  turnNumber: number;
  player: FighterState;
  enemy: FighterState;
  enemySeenMoves: MoveId[];
  enemyBonusReveals: number;
  enemyLastPatternKey?: string;
  enemyRecentPlayerMoves: MoveId[];
  enemyLastBarrageTurn?: number;
  enemyStageAttempts?: number;
  enemyPlan: PlannedBeat[];
  perks: PerkId[];
  runAbsorbedRelics: RelicId[];
  reviveUsedThisRun: boolean;
  originDuel?: 'active' | 'revived' | 'offer';
  researchRun?: ResearchRunSetup;
  researchBossCheckpoint?: ResearchBossCheckpoint;
  pendingReward?: {
    perkChoices: PerkId[];
    cornerChoice: CornermanChoice;
    pendingSwapPerk: PerkId | null;
    showAltar: boolean;
    starterDraftRemaining: number;
    luckyJackpotText: string | null;
    perkRerolledThisRound: boolean;
    freeRerollsUsed: number;
  };
  stats: {
    turns: number;
    whiffsInduced: number;
    countersLanded: number;
  };
}

export function saveActiveRun(snap: SavedRunSnapshot): boolean {
  return writeGymSave({ activeRun: snap });
}

export function loadActiveRun(): SavedRunSnapshot | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const storage = window.localStorage;
    const saved = readGymSave(storage);
    const parsed = saved.activeRun === undefined
      ? JSON.parse(storage.getItem(RUN_STORAGE_KEY) ?? 'null') as Partial<SavedRunSnapshot> | null
      : saved.activeRun;
    if (!parsed || parsed.version !== 1 || !parsed.player || !parsed.enemy || !Array.isArray(parsed.enemyPlan)) {
      return null;
    }
    const originOffer = parsed.towerFloor === ORIGIN_DUEL_FLOOR && parsed.originDuel === 'offer';
    const canRetry = parsed.researchRun && isResearchBossFloor(parsed.towerFloor)
      && parsed.researchBossCheckpoint?.floor === parsed.towerFloor;
    const defeated = parsed.player.hp <= 0;
    if ((defeated && !originOffer && !canRetry)
      || (parsed.enemy.hp <= 0 && !parsed.pendingReward && !(defeated && canRetry))) return null;
    if (parsed.researchRun && (parsed.towerFloor ?? 0) < RESEARCH_START_FLOOR) return null;
    return parsed as SavedRunSnapshot;
  } catch {
    return null;
  }
}

export function clearActiveRun(): void {
  if (!writeGymSave({ activeRun: null })) return;
  try {
    window.localStorage.removeItem(RUN_STORAGE_KEY);
  } catch {
    // The null snapshot already masks the legacy key.
  }
}
