import { Capacitor, registerPlugin } from '@capacitor/core';
import type { LeagueId, RealmId } from '../game/types';

const LANGUAGE_KEY = 'gunglove_language_v1';
export type GameLanguage = 'ko' | 'en';

const nativeLanguage = registerPlugin<{
  getLanguage(): Promise<{ language?: GameLanguage }>;
  setLanguage(options: { language: GameLanguage }): Promise<void>;
}>('LanguageSettings');

export function recommendLanguage(locales: readonly string[]): GameLanguage {
  for (const locale of locales) {
    const language = locale.toLowerCase().split(/[-_]/)[0];
    if (language === 'ko' || language === 'en') return language;
  }
  return 'en';
}

export function loadLanguage(): GameLanguage | null {
  try {
    const value = window.localStorage.getItem(LANGUAGE_KEY);
    return value === 'ko' || value === 'en' ? value : null;
  } catch {
    return null;
  }
}

export function saveLanguage(language: GameLanguage): void {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // The selection still applies for this session when storage is unavailable.
  }
}

export async function loadAppLanguage(): Promise<GameLanguage | null> {
  if (Capacitor.getPlatform() !== 'android') return loadLanguage();

  const legacyLanguage = loadLanguage();
  try {
    const { language } = await nativeLanguage.getLanguage();
    if (language === 'ko' || language === 'en') return language;
    if (legacyLanguage) await nativeLanguage.setLanguage({ language: legacyLanguage });
  } catch {
    // Use the existing choice if reading or migrating the native preference fails.
  }
  return legacyLanguage;
}

export async function saveAppLanguage(language: GameLanguage): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'android') {
    saveLanguage(language);
    return true;
  }
  try {
    await nativeLanguage.setLanguage({ language });
    return true;
  } catch {
    return false;
  }
}

export const LANGUAGE_LABELS = { ko: '한국어', en: 'English' } as const;

export const UI_TEXT = {
  ko: {
    settings: '설정', language: '언어', close: '닫기', gym: '트레이닝 체육관',
    leagues: '리그 전환', music: '배경음악', sound: '소리', rules: '규칙',
    musicOn: 'BGM 켜짐', musicOff: 'BGM 꺼짐 (효과음 유지)', backExit: '한 번 더 누르면 게임이 종료됩니다',
    tower: '초월의 탑', lastDuel: '마지막 결투', research: '연구', pure: '순정',
    restored: '저장된 진행 이어하기', unlimitedAmmo: '무한 탄창',
    playerPlan: '내 3박자', priority: '선공', ammo: '탄', clear: '비우기',
    resolving: '교전 중...', fight: '격발! (FIGHT)', selectMoves: '3박자 선택',
    choosing: '선택 중', emptySlot: '빈 슬롯', chooseMove: '기술 선택', ammoLeft: '잔탄',
    repeatWarning: '신벌 · 기술 무효 · HP -5', hidden: '미공개', fast: '고속?', heavy: '묵직?',
    fastHint: '공격·자세 혼재', heavyHint: '중·강타 계열', tiles: '칸', damage: '뎀',
    first: '선공', second: '후공', uncertain: '미확정',
    locked: '봉인', dodge: '회피', advance: '앞1칸', retreat: '뒤1칸', phantomRetreat: '뒤1·잔상',
    onboardingTitle: '링 입장!', onboardingSubtitle: '7칸 픽셀 링 위에서 펼치는 3박자 총기 복싱 로그라이트',
    onboardingPlan: '턴마다 공격·이동·위빙을 세 박자에 배치하고 격발하세요.',
    onboardingSpeed: '⚡가 많을수록 선공입니다. 위빙(4) → 잽·스텝(3) → 훅(2) → 라이트·어퍼(1) 순서입니다. 동속은 내 선공입니다.',
    onboardingCounter: '훅으로 방패를 깨고, 위빙으로 강타를 피하면 2탄과 카운터를 얻습니다. 3연타를 적중시키면 피니셔가 발동합니다.',
    start: '링 입장!',
  },
  en: {
    settings: 'Settings', language: 'Language', close: 'Close', gym: 'Training Gym',
    leagues: 'Choose League', music: 'Music', sound: 'Sound', rules: 'Rules',
    musicOn: 'Music on', musicOff: 'Music off (sound effects on)', backExit: 'Press Back again to exit',
    tower: 'Ascension Tower', lastDuel: 'Final Duel', research: 'Research', pure: 'Pure',
    restored: 'Resumed saved run', unlimitedAmmo: 'Unlimited ammo',
    playerPlan: 'Your 3 beats', priority: 'Priority', ammo: 'Ammo', clear: 'Clear',
    resolving: 'Fighting...', fight: 'Fight!', selectMoves: 'Queue 3 moves',
    choosing: 'Next', emptySlot: 'Empty', chooseMove: 'Choose a move', ammoLeft: 'Ammo',
    repeatWarning: 'Penalty · move cancelled · HP -5', hidden: 'Hidden', fast: 'Fast?', heavy: 'Heavy?',
    fastHint: 'Attack or stance', heavyHint: 'Heavy attack', tiles: ' tiles', damage: ' dmg',
    first: 'First', second: 'Second', uncertain: 'Unclear',
    locked: 'Locked', dodge: 'Dodge', advance: 'Advance 1', retreat: 'Retreat 1', phantomRetreat: 'Retreat 1 · phantom',
    onboardingTitle: 'Enter the Ring', onboardingSubtitle: 'Three-beat gun-boxing in a seven-tile pixel ring',
    onboardingPlan: 'Queue attacks, footwork, or slips in three beats, then press Fight.',
    onboardingSpeed: 'More ⚡ means a faster move. Slip (4), Jab and footwork (3), Hook (2), Cross and Uppercut (1). You act first on ties.',
    onboardingCounter: 'Break shields with Hook. Slip past an attack for 2 ammo and a counter. Land three hits in a row for a finisher.',
    start: 'Enter the Ring',
  },
};

export const ENGLISH_LEAGUES: Record<LeagueId, string> = {
  arena: 'Arena', western: 'Western', legends: 'Legends', martial: 'Martial Arts',
  cyber: 'Cyber', mythic: 'Mythic',
};

export const ENGLISH_LEAGUE_SUBTITLES: Record<LeagueId, string> = {
  arena: 'Opening Arena · Fundamentals & Shields',
  western: 'Western Noir · Quick-Draws & Ricochets',
  legends: 'Boxing Legends · Feints & Counters',
  martial: 'Ancient Martial Arts · Iron Body & Clones',
  cyber: 'Cyber Mecha · Heat, EMP & Air Strikes',
  mythic: 'Mythic Finals · Reapers, Lava & Time Stop',
};

export const ENGLISH_LEAGUE_TIERS: Record<LeagueId, string> = {
  arena: 'R1–5 · Starter',
  western: 'R6–10 · Intermediate',
  legends: 'R11–15 · Advanced',
  martial: 'R16–20 · Advanced+',
  cyber: 'R21–25 · Expert',
  mythic: 'R26–30 · Mythic Final',
};

export const ENGLISH_REALMS: Record<RealmId, string> = {
  corsair: 'Corsair Deck', steampunk: 'Steamworks', gothic: 'Blood Moon', pharaoh: 'Pyramid',
  dragon: 'Dragon Caldera', frost: 'Glacier Kingdom', casino: 'Neon Casino', abyss: 'Deep Temple',
  ark: 'Mechanical Heaven', void: 'Void Constellation',
};
