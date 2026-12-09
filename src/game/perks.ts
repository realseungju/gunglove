import type { PerkDef, PerkId } from './types';

export const MAX_PERK_SLOTS = 5;

export interface FusionRecipe {
  result: PerkId;
  ingredients: [PerkId, PerkId];
}

export const PERKS: Record<PerkId, PerkDef> = {
  // === SNIPER BUILD (6) ===
  double_mark: {
    id: 'double_mark',
    name: '더블 마킹',
    build: 'sniper',
    tag: '스나이퍼',
    desc: '잽 표식이 2중첩 가능 → 라이트 피해 +3/스택 (최대 9뎀!)',
    accent: '#fbbf24',
  },
  quick_draw: {
    id: 'quick_draw',
    name: '퀵 드로우',
    build: 'sniper',
    tag: '스나이퍼',
    desc: '표식 적 상대로 라이트 속도가 ⚡ → ⚡⚡⚡(선공) 승격',
    accent: '#38bdf8',
  },
  ap_railgun: {
    id: 'ap_railgun',
    name: '철갑 레일건',
    build: 'sniper',
    tag: '스나이퍼',
    desc: '라이트가 가드 관통 & 코너 반동 빈틈 패널티 면제',
    accent: '#0ea5e9',
  },
  ricochet: {
    id: 'ricochet',
    name: '도탄 사격',
    build: 'sniper',
    tag: '스나이퍼',
    desc: '적이 코너 벽(7번 칸)에 있을 때 잽·라이트 추가 피해 +2',
    accent: '#60a5fa',
  },
  hawk_eye: {
    id: 'hawk_eye',
    name: '호크 아이',
    build: 'sniper',
    tag: '스나이퍼',
    desc: '3~5칸 원거리 공격 명중률 +15% & 피해 +1',
    accent: '#7dd3fc',
  },
  mag_recycle: {
    id: 'mag_recycle',
    name: '탄창 리사이클',
    build: 'sniper',
    tag: '스나이퍼',
    desc: '원-투 스나이프(잽 표식→라이트) 적중 시 탄창 +1 즉시 회수',
    accent: '#93c5fd',
  },

  // === BRAWLER BUILD (6) ===
  dragons_breath: {
    id: 'dragons_breath',
    name: '소이탄 샷건',
    build: 'brawler',
    tag: '인파이터',
    desc: '어퍼컷(샷건) 피해 +1 & 코너 벽꿍 추가 피해 +2 (총 +4)',
    accent: '#f97316',
  },
  hammer_hook: {
    id: 'hammer_hook',
    name: '해머 훅',
    build: 'brawler',
    tag: '인파이터',
    desc: '훅(기관단총)에도 적 1칸 넉백 추가 → 연속 벽꿍 루트!',
    accent: '#a78bfa',
  },
  guard_crusher: {
    id: 'guard_crusher',
    name: '가드 크러셔',
    build: 'brawler',
    tag: '인파이터',
    desc: '훅으로 지속 실드·가드 파쇄 성공 시 플레이어 탄창 +2 즉시 장전',
    accent: '#c084fc',
  },
  infight_rush: {
    id: 'infight_rush',
    name: '인파이트 러시',
    build: 'brawler',
    tag: '인파이터',
    desc: '스텝인 직후 박자의 근접 공격(어퍼·훅) 피해 +2',
    accent: '#fb923c',
  },
  iron_gloves: {
    id: 'iron_gloves',
    name: '철벽 글러브',
    build: 'brawler',
    tag: '인파이터',
    desc: '매 턴 시작 시 내 지속 실드 +1 생성(최대 2 · 피격 -2)',
    accent: '#60a5fa',
  },
  break_storm: {
    id: 'break_storm',
    name: '브레이크 스톰',
    build: 'brawler',
    tag: '인파이터',
    desc: '훅으로 실드·가드 파쇄 시 다음 박자 공격 속도 ⚡⚡⚡↑ 선공 승격',
    accent: '#d8b4fe',
  },

  // === TECHNICIAN BUILD (6) ===
  counter_gloves: {
    id: 'counter_gloves',
    name: '카운터 글러브',
    build: 'tech',
    tag: '테크니션',
    desc: '위빙 회피 성공 시 HP +2 회복 & 카운터 추가 피해 +4 (회피 +8%)',
    accent: '#4ade80',
  },
  phantom_backstep: {
    id: 'phantom_backstep',
    name: '잔상 백스텝',
    build: 'tech',
    tag: '테크니션',
    desc: '백스텝 후퇴 시 적 끝사거리 공격 잔상 회피 · 헛격발 유도 시 +2탄·카운터!',
    accent: '#2dd4bf',
  },
  clinch_punish: {
    id: 'clinch_punish',
    name: '빈틈 사냥꾼',
    build: 'tech',
    tag: '테크니션',
    desc: '헛격발·헛위빙·파쇄 빈틈 적 추격 피해 +2 → +4로 강화',
    accent: '#f43f5e',
  },
  drum_mag: {
    id: 'drum_mag',
    name: '드럼 탄창',
    build: 'tech',
    tag: '테크니션',
    desc: '최대 탄창 4 → 6발 & 매 라운드 풀장전',
    accent: '#f5b82e',
  },
  bullet_time: {
    id: 'bullet_time',
    name: '불릿 타임',
    build: 'tech',
    tag: '테크니션',
    desc: '위빙 기본 회피율 +10% & 위빙 스침 실패 시에도 탄창 +1 확보',
    accent: '#34d399',
  },
  trap_step: {
    id: 'trap_step',
    name: '트랩 스텝',
    build: 'tech',
    tag: '테크니션',
    desc: '스텝인·백스텝으로 적 헛격발 유도 시 다음 공격 피해 +3',
    accent: '#5eead4',
  },

  // === COMBO MASTER BUILD (6) ===
  rhythm_engine: {
    id: 'rhythm_engine',
    name: '리듬 엔진',
    build: 'combo',
    tag: '콤보',
    desc: '2연타 콤보 피해 +1 → +2 · 3연타 피니셔 피해 +3 → +5로 강화!',
    accent: '#facc15',
  },
  chaining_jab: {
    id: 'chaining_jab',
    name: '체이닝 잽',
    build: 'combo',
    tag: '콤보',
    desc: '잽→훅(인파이트 연타) 적중 시 적에게 빈틈(Exposed) 부여!',
    accent: '#fbbf24',
  },
  crush_finish: {
    id: 'crush_finish',
    name: '크러시 피니시',
    build: 'combo',
    tag: '콤보',
    desc: '훅→어퍼(바디-헤드) 적중 시 넉백 2 & 벽꿍 추가 피해 +2!',
    accent: '#fb7185',
  },
  overclock_trio: {
    id: 'overclock_trio',
    name: '오버클럭 3박자',
    build: 'combo',
    tag: '콤보',
    desc: '한 턴에 서로 다른 3가지 기술 배치 시 3박자 공격 피해 +3!',
    accent: '#f59e0b',
  },
  speed_demon: {
    id: 'speed_demon',
    name: '스피드 데몬',
    build: 'combo',
    tag: '콤보',
    desc: '적보다 🟢선공으로 적중한 모든 공격 피해 +1!',
    accent: '#22d3ee',
  },
  adrenaline_reload: {
    id: 'adrenaline_reload',
    name: '어드레날린 릴로드',
    build: 'combo',
    tag: '콤보',
    desc: '3-HIT 피니셔 발동 시 HP +2 회복 & 탄창 추가 +1 (총 +2탄)!',
    accent: '#a3e635',
  },

  // === MYTHIC FUSIONS (10 · 2슬롯 → 1슬롯 압축!) ===
  railgun_cannon: {
    id: 'railgun_cannon',
    name: '⚡ 레일건 캐논',
    build: 'mythic',
    tag: '신화 결합',
    desc: '더블 마킹+철갑 레일건 계승 · 표식 2중첩 라이트 시 초광폭 관통 빔(+2 추가, 총 11뎀!)',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['double_mark', 'ap_railgun'],
  },
  quick_ricochet: {
    id: 'quick_ricochet',
    name: '🌪️ 퀵 리코셰',
    build: 'mythic',
    tag: '신화 결합',
    desc: '퀵 드로우+도탄 사격 계승 · 코너 밖에서도 라이트 도탄 추격(+2뎀) & 표식 1스택 유지!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['quick_draw', 'ricochet'],
  },
  inferno_hammer: {
    id: 'inferno_hammer',
    name: '🔥 인페르노 해머',
    build: 'mythic',
    tag: '신화 결합',
    desc: '소이탄 샷건+해머 훅 계승 · 훅→어퍼 벽꿍 시 화염 대폭발(+2 추가, 총 +6 벽꿍!)',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['dragons_breath', 'hammer_hook'],
  },
  shield_eater: {
    id: 'shield_eater',
    name: '💥 실드 이터',
    build: 'mythic',
    tag: '신화 결합',
    desc: '가드 크러셔+인파이트 러시 계승 · 훅 실드 파쇄 시 탄창 풀충전 + 뺏은 실드 내게 흡수!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['guard_crusher', 'infight_rush'],
  },
  phantom_counter: {
    id: 'phantom_counter',
    name: '👻 팬텀 카운터',
    build: 'mythic',
    tag: '신화 결합',
    desc: '카운터 글러브+잔상 백스텝 계승 · 잔상 회피 후 다음 공격 ⚡⚡⚡⚡ 최우선 승격!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['counter_gloves', 'phantom_backstep'],
  },
  reaper_pursuit: {
    id: 'reaper_pursuit',
    name: '🩸 사신의 추격',
    build: 'mythic',
    tag: '신화 결합',
    desc: '빈틈 사냥꾼+드럼 탄창 계승 · 빈틈 적 타격 시 탄창 +2 즉시 장전!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['clinch_punish', 'drum_mag'],
  },
  gunboxing_sonata: {
    id: 'gunboxing_sonata',
    name: '🥊 건복싱 소나타',
    build: 'mythic',
    tag: '신화 결합',
    desc: '리듬 엔진+오버클럭 3박자 계승 · 3연타 피니셔 +6뎀 & 서로 다른 3기술 시 적 강제 빈틈!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['rhythm_engine', 'overclock_trio'],
  },
  flash_breaker: {
    id: 'flash_breaker',
    name: '⚡ 플래시 브레이커',
    build: 'mythic',
    tag: '신화 결합',
    desc: '체이닝 잽+스피드 데몬 계승 · 잽→훅 적중 시 추가 피해 +2 & 적 탄창 -1 탈취!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['chaining_jab', 'speed_demon'],
  },
  deadeye_time: {
    id: 'deadeye_time',
    name: '🎯 데드아이 타임',
    build: 'mythic',
    tag: '신화 결합',
    desc: '호크 아이+불릿 타임 계승 · 위빙 카운터 라이트 발사 시 표식 없이도 원-투(+3) 발동!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['hawk_eye', 'bullet_time'],
  },
  iron_champ: {
    id: 'iron_champ',
    name: '🛡️ 아이언 챔프',
    build: 'mythic',
    tag: '신화 결합',
    desc: '철벽 글러브+어드레날린 릴로드 계승 · 3연타 피니셔 시 HP +3 회복 & 내 지속 실드 +2!',
    accent: '#fde047',
    isFusion: true,
    ingredients: ['iron_gloves', 'adrenaline_reload'],
  },
};

export const ALL_PERK_IDS: PerkId[] = Object.keys(PERKS) as PerkId[];
export const BASE_PERK_IDS: PerkId[] = ALL_PERK_IDS.filter((id) => !PERKS[id].isFusion);
export const FUSION_RECIPES: FusionRecipe[] = ALL_PERK_IDS.filter((id) => PERKS[id].isFusion && PERKS[id].ingredients).map(
  (id) => ({
    result: id,
    ingredients: PERKS[id].ingredients!,
  }),
);

/**
 * Checks whether player owns `perkId` directly OR via an owned Mythic Fusion that inherited it!
 */
export function hasPerk(owned: PerkId[], perkId: PerkId): boolean {
  if (owned.includes(perkId)) return true;
  for (const id of owned) {
    const ing = PERKS[id]?.ingredients;
    if (ing && (ing[0] === perkId || ing[1] === perkId)) {
      return true;
    }
  }
  return false;
}

/**
 * Lists all Mythic Fusions currently craftable from the player's owned perks.
 */
export function getAvailableFusions(owned: PerkId[]): FusionRecipe[] {
  return FUSION_RECIPES.filter(
    (r) => !owned.includes(r.result) && owned.includes(r.ingredients[0]) && owned.includes(r.ingredients[1]),
  );
}

/**
 * If picking `candidateId` would complete a Mythic Fusion with an already-owned perk, returns that recipe!
 */
export function getFusionHintForCandidate(owned: PerkId[], candidateId: PerkId): FusionRecipe | null {
  for (const r of FUSION_RECIPES) {
    if (owned.includes(r.result)) continue;
    if (r.ingredients[0] === candidateId && owned.includes(r.ingredients[1])) return r;
    if (r.ingredients[1] === candidateId && owned.includes(r.ingredients[0])) return r;
  }
  return null;
}

/**
 * Combines 2 ingredient perks into 1 Mythic Fusion perk, freeing 1 perk slot!
 */
export function fusePerks(owned: PerkId[], fusionId: PerkId): PerkId[] {
  const def = PERKS[fusionId];
  if (!def?.isFusion || !def.ingredients) return owned;
  const [a, b] = def.ingredients;
  if (!owned.includes(a) || !owned.includes(b)) return owned;
  const remaining = owned.filter((id) => id !== a && id !== b);
  return [...remaining, fusionId];
}

/**
 * Replaces an existing perk at `replaceIdx` with `newPerkId` (for 5-slot cap management).
 */
export function replacePerkAt(owned: PerkId[], replaceIdx: number, newPerkId: PerkId): PerkId[] {
  if (replaceIdx < 0 || replaceIdx >= owned.length) return owned;
  const next = [...owned];
  next[replaceIdx] = newPerkId;
  return next;
}

/**
 * Picks random base perks not already owned (and not already absorbed into an owned Mythic Fusion).
 */
export function pickRandomPerks(owned: PerkId[], count = 3, rng = Math.random): PerkId[] {
  const pool = BASE_PERK_IDS.filter((id) => !hasPerk(owned, id));
  const shuffled = [...pool].sort(() => rng() - 0.5);
  return shuffled.slice(0, count);
}
