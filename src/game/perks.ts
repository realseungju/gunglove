import type { PerkDef, PerkId } from './types';

export const PERKS: Record<PerkId, PerkDef> = {
  // === SNIPER BUILD ===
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
    desc: '표식 적 상대로 라이트 속도가 느림 → 빠름(선공) 승격',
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

  // === BRAWLER BUILD ===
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

  // === TECHNICIAN BUILD ===
  counter_gloves: {
    id: 'counter_gloves',
    name: '카운터 글러브',
    build: 'tech',
    tag: '테크니션',
    desc: '위빙 회피 성공 시 HP +2 회복 & 카운터 추가 피해 +4',
    accent: '#4ade80',
  },
  phantom_backstep: {
    id: 'phantom_backstep',
    name: '잔상 백스텝',
    build: 'tech',
    tag: '테크니션',
    desc: '백스텝 후퇴 시 적 끝사거리 공격 잔상 회피 · 직전 박자 포함 헛격발 시 +2탄 & 카운터!',
    accent: '#2dd4bf',
  },
  clinch_punish: {
    id: 'clinch_punish',
    name: '빈틈 사냥꾼',
    build: 'tech',
    tag: '테크니션',
    desc: '헛격발·헛위빙 빈틈 적 추격 피해 +2 → +4로 강화',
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
};

export const ALL_PERK_IDS: PerkId[] = Object.keys(PERKS) as PerkId[];

export function pickRandomPerks(owned: PerkId[], count = 3, rng = Math.random): PerkId[] {
  const pool = ALL_PERK_IDS.filter((id) => !owned.includes(id));
  const shuffled = [...pool].sort(() => rng() - 0.5);
  return shuffled.slice(0, count);
}
