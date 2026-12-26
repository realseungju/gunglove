import { getAbyssEncounter } from './abyssEncounters';
import { getAbyssGatekeeper } from './abyssGatekeepers';
import { createAbyssSpecialists, getAbyssSpecialistHp } from './abyssSpecialists';
import { ORIGIN_DUEL_NAME, ORIGIN_DUEL_PATTERNS } from './originDuel';
import { RESEARCH_START_FLOOR } from './perkResearch';
import {
  BOXING_LEGENDS_ENEMIES,
  CYBER_ENEMIES,
  ENEMIES,
  MARTIAL_ENEMIES,
  MYTHIC_ENEMIES,
  WESTERN_ENEMIES,
} from './enemies';
import type { EnemyArchetype, FighterSpriteId, MutatorId, RealmId, RelicId } from './types';

export const MAX_PLAYABLE_TOWER_FLOOR = 200;
export const RAMSES_DESERT_AIM_BONUS = 6;

export interface RealmDef {
  id: RealmId;
  icon: string;
  name: string;
  lawName: string;
  lawShort: string;
  lawDesc: string;
  counterHint: string;
  accent: string;
  floorStart: number;
  floorEnd: number;
}

export const REALM_DEFS: Partial<Record<RealmId, RealmDef>> = {
  corsair: {
    id: 'corsair',
    icon: '🏴‍☠️',
    name: '심연의 해적선',
    lawName: '🌊 폭풍 갑판',
    lawShort: '원거리 -20%/넉백0 · 파도 표류',
    lawDesc:
      '폭풍우 갑판! 3칸↑ 원거리 공격은 명중 -20% & 넉백 0(벽꿍·고정 저격 봉쇄). 매 턴 종료 시 파도로 양쪽이 1칸씩 교대 표류!',
    counterHint: '스텝인·전진 잽으로 매 턴 거리를 다시 잡는 중·근접 유동전으로 돌파!',
    accent: '#38bdf8',
    floorStart: 101,
    floorEnd: 110,
  },
  steampunk: {
    id: 'steampunk',
    icon: '⚙️',
    name: '황동 스팀펑크',
    lawName: '♨️ 과압 보일러',
    lawShort: '3공격 과압(-6·탄-2) / 풋워크 배기(+2·+1탄)',
    lawDesc:
      '한 턴에 공격 3회 배치 시 증기 과압 폭발(-6 고정·탄-2)! 반대로 스텝인·백스텝·위빙을 1박자 이상 섞으면 증기 배기(+2뎀·+1탄)!',
    counterHint: '3연타 풀공격 날먹 금지 → 풋워크·위빙을 섞은 2박자 템포·카운터전으로 돌파!',
    accent: '#f59e0b',
    floorStart: 111,
    floorEnd: 120,
  },
  gothic: {
    id: 'gothic',
    icon: '🦇',
    name: '고딕 블러드 캐슬',
    lawName: '🩸 블러드 문',
    lawShort: '적 피격 시 35% 흡혈(최대10) · 위빙 시 은탄 출혈 -6',
    lawDesc:
      '붉은 만월! 플레이어가 피격될 때마다 적이 피해의 35%(최대 10)만큼 HP 흡혈 & 내 전투 회복 절반! 단, 위빙/잔상 회피 성공 시 은탄 출혈(-6)!',
    counterHint: '고체력 맞딜 탱킹 금지(적 피가 도로 참) → 위빙·잔상 회피 & 은탄 카운터로 무피격 제압!',
    accent: '#f43f5e',
    floorStart: 121,
    floorEnd: 130,
  },
  pharaoh: {
    id: 'pharaoh',
    icon: '🏜️',
    name: '침몰한 피라미드',
    lawName: '🌪️ 모래 늪',
    lawShort: '전진 1회 제한 · 1칸 종료 시 침식(-4·B1속도-1) · 3칸↑ +3',
    lawDesc:
      '모래 늪! 1턴 전진 이동 1회 제한 & 1칸 초근접 종료 시 모래 침식(-4 HP · 다음 턴 B1 속도 -1)! 3칸↑ 원거리 타격은 사막 조준 +3뎀!',
    counterHint: '전진 잽/스텝인 1칸 인파이팅 봉쇄 → 백스텝·라이트·셔플 2~4칸 아웃복싱으로 돌파!',
    accent: '#eab308',
    floorStart: 131,
    floorEnd: 140,
  },
  dragon: {
    id: 'dragon',
    icon: '🐉',
    name: '용혈의 화산 성채',
    lawName: '🛡️ 용린 갑각',
    lawShort: '매 턴 실드+2(잽·라이트 1뎀 고정) · 훅 파쇄 폭발(+6·2턴 봉인)',
    lawDesc:
      '강화 용린! 적이 매 턴 실드 +2 재생, 실드가 남아있으면 잽·라이트 피해 1 고정(관통 무시)! 훅 실드 파쇄 시 용린 폭발(+6뎀·2턴 재생 봉인)!',
    counterHint: '잽·라이트 경량 저격 무력화 → 훅 실드 파쇄 후 어퍼컷·바디-헤드 강타로 돌파!',
    accent: '#ef4444',
    floorStart: 141,
    floorEnd: 150,
  },
  frost: {
    id: 'frost',
    icon: '❄️',
    name: '영원의 빙하 왕국',
    lawName: '❄️ 절대영도 서리',
    lawShort: '위빙·백스텝당 서리 +1 · 2중첩 동결: 탄-2·위빙 -35%p',
    lawDesc: '위빙·백스텝을 쓸 때마다 서리가 쌓입니다. 2중첩에서 탄창을 2 잃고 위빙 성공률이 35%p 낮아집니다. 어퍼컷·전진 공격을 맞히면 서리가 녹고 피해 +2.',
    counterHint: '앞으로 붙어 잽이나 어퍼컷을 맞히세요. 백색 폭풍은 빠른 공격으로 끊을 수 있습니다.',
    accent: '#67e8f9',
    floorStart: 151,
    floorEnd: 160,
  },
  casino: {
    id: 'casino',
    icon: '🎰',
    name: '광기의 네온 카지노',
    lawName: '🎰 하우스 룰',
    lawShort: '크리마다 적 실드+1·다음 적중+2 · 비크리 콤보·카운터·파쇄 +2',
    lawDesc: '플레이어 크리티컬마다 적 실드가 1 늘고 적의 다음 적중 피해가 2 늘어납니다. 크리티컬이 아닌 콤보·카운터·파쇄에는 피해 +2가 붙습니다.',
    counterHint: '훅으로 실드를 깨고 기술을 섞으세요. 로얄 플러시는 빠른 타격으로 끊을 수 있습니다.',
    accent: '#f472b6',
    floorStart: 161,
    floorEnd: 170,
  },
  abyss: {
    id: 'abyss',
    icon: '🐙',
    name: '심해 크툴루 신전',
    lawName: '👁️ 심연의 광기',
    lawShort: '적 행동 2개 은폐 · 직전 첫 기술 1턴 봉인',
    lawDesc: '적 행동 2칸이 숨겨지고 직전 턴에 배치한 첫 기술을 다음 턴에 사용할 수 없습니다. 위빙 회피·훅 파쇄·카운터 잽으로 간파하면 다음 적 행동 3칸 공개와 다음 적중 피해 +3을 얻습니다.',
    counterHint: '턴마다 시동기를 바꾸세요. 위빙이나 훅 파쇄로 간파하고 심해의 부름을 선공으로 끊으세요.',
    accent: '#2dd4bf',
    floorStart: 171,
    floorEnd: 180,
  },
  ark: {
    id: 'ark', icon: '👼', name: '기계 천국 아크', lawName: '⚖️ 순결의 율법',
    lawShort: '같은 턴 반복 기술은 무효·HP -5 · 3종 혼합 마지막 공격 +3·관통',
    lawDesc: '한 턴에 같은 기술을 다시 쓰면 해당 행동이 무효화되고 HP를 5 잃습니다. 서로 다른 기술 3개를 배치하면 마지막 공격이 피해 +3과 가드 관통을 얻습니다.',
    counterHint: '잽·훅·어퍼 또는 풋워크를 섞으세요. 심판 광선은 선공으로 끊을 수 있습니다.',
    accent: '#fbbf24', floorStart: 181, floorEnd: 190,
  },
  void: {
    id: 'void', icon: '🌌', name: '공허의 성좌', lawName: '🕳️ 사건의 지평선',
    lawShort: '턴 종료 시 중앙으로 1칸 견인 · 한 번의 타격은 적 최대 HP의 20%까지',
    lawDesc: '턴이 끝나면 두 전투원이 중앙 4번 칸으로 1칸씩 끌려갑니다. 플레이어의 한 번의 타격으로 적이 잃는 HP는 최대 HP의 20%까지입니다.',
    counterHint: '한 방 대신 여러 타격을 연결하세요. 중력 이동 후 간격을 재고 느린 특수기는 선공으로 끊으세요.',
    accent: '#c084fc', floorStart: 191, floorEnd: 200,
  },
};

export function getRealmForFloor(floor: number | null | undefined): RealmDef | null {
  if (floor === null || floor === undefined || floor < 101) return null;
  if (floor <= 110) return REALM_DEFS.corsair ?? null;
  if (floor <= 120) return REALM_DEFS.steampunk ?? null;
  if (floor <= 130) return REALM_DEFS.gothic ?? null;
  if (floor <= 140) return REALM_DEFS.pharaoh ?? null;
  if (floor <= 150) return REALM_DEFS.dragon ?? null;
  if (floor <= 160) return REALM_DEFS.frost ?? null;
  if (floor <= 170) return REALM_DEFS.casino ?? null;
  if (floor <= 180) return REALM_DEFS.abyss ?? null;
  if (floor <= 190) return REALM_DEFS.ark ?? null;
  if (floor <= 200) return REALM_DEFS.void ?? null;
  return null;
}

export interface MutatorDef {
  id: MutatorId;
  icon: string;
  name: string;
  shortDesc: string;
  accent: string;
}

export const MUTATORS: Record<MutatorId, MutatorDef> = {
  mut_tempo: {
    id: 'mut_tempo',
    icon: '⚡',
    name: '역류하는 링',
    shortDesc: '매 턴 1박자 속도 역전(⚡ 최선공!)',
    accent: '#2dd4bf',
  },
  mut_lava: {
    id: 'mut_lava',
    icon: '🔥',
    name: '축소 용암 링',
    shortDesc: '양끝 용암(T3+ 1·2·6·7칸 확대!)',
    accent: '#f97316',
  },
  mut_mines: {
    id: 'mut_mines',
    icon: '🎯',
    name: '전술 지뢰밭',
    shortDesc: '매 턴 링 2칸 감전 지뢰(-2)',
    accent: '#38bdf8',
  },
  mut_emp: {
    id: 'mut_emp',
    icon: '🔒',
    name: '사이버 EMP',
    shortDesc: '매 턴 공격 버튼 1개 잠금',
    accent: '#e879f9',
  },
  mut_shield: {
    id: 'mut_shield',
    icon: '🛡️',
    name: '개막 철벽',
    shortDesc: '보스 매 턴 실드 +1 (훅 파쇄!)',
    accent: '#60a5fa',
  },
  mut_roulette: {
    id: 'mut_roulette',
    icon: '🎰',
    name: '럭키 대난투',
    shortDesc: '럭키 크리티컬 확률 35% 폭증!',
    accent: '#fde047',
  },
  mut_wind: {
    id: 'mut_wind',
    icon: '💨',
    name: '강풍 회랑',
    shortDesc: '매 턴 종료 시 서로 1칸 밀려남',
    accent: '#94a3b8',
  },
  mut_blood: {
    id: 'mut_blood',
    icon: '🩸',
    name: '혈전 투기장',
    shortDesc: '모든 공격 피해 +1 (고화력전!)',
    accent: '#ef4444',
  },
  mut_fog: {
    id: 'mut_fog',
    icon: '🌑',
    name: '짙은 안개',
    shortDesc: '적 2칸 영구 ??? (간파 필수)',
    accent: '#818cf8',
  },
  mut_ammo: {
    id: 'mut_ammo',
    icon: '🔫',
    name: '탄창 압박',
    shortDesc: '양쪽 시작 탄창 -1 제한',
    accent: '#f59e0b',
  },
  mut_mirror: {
    id: 'mut_mirror',
    icon: '🪞',
    name: '거울의 방',
    shortDesc: '보스 B3이 내 직전 B1 복사',
    accent: '#f0abfc',
  },
  mut_sudden: {
    id: 'mut_sudden',
    icon: '⏳',
    name: '5턴 서든데스',
    shortDesc: '5턴 경과 시 0탄 & 매 턴 출혈 -2',
    accent: '#fb7185',
  },
  mut_thorns: {
    id: 'mut_thorns',
    icon: '🌵',
    name: '근접 가시 오라',
    shortDesc: '1~2칸 근접 시 반사 1뎀 (잽·라이트 권장!)',
    accent: '#a3e635',
  },
  mut_sniper_ring: {
    id: 'mut_sniper_ring',
    icon: '🎯',
    name: '장거리 증폭 링',
    shortDesc: '3칸↑ 원거리 적중 시 모든 공격 +2뎀!',
    accent: '#22d3ee',
  },
  mut_giant_slayer: {
    id: 'mut_giant_slayer',
    icon: '🩸',
    name: '거인 학살',
    shortDesc: '적 강타(기본 4+) 적중 시 내 현재 HP 15% 추가 피해!',
    accent: '#f43f5e',
  },
  mut_jab_read: {
    id: 'mut_jab_read',
    icon: '👁️',
    name: '연타 간파',
    shortDesc: '같은 턴 동일 공격 반복 시 2타째부터 명중 -20%!',
    accent: '#c084fc',
  },
};

export const LATE_ASCENSION_GIANT_SLAYER_CAP = 4;

export function isLateAscensionRegularFloor(floor: number | null | undefined): boolean {
  return floor !== null && floor !== undefined && floor >= 81 && floor <= 99 && floor !== 90;
}

export function getTowerAttackBonus(floor: number | null | undefined): number {
  if (floor === null || floor === undefined || floor < 31) return 0;
  if (floor <= 45) return 1;
  if (floor <= 65) return 2;
  if (floor <= 85 || (floor >= 88 && floor <= 90)) return 4;
  if (floor <= 100) return 5;
  return 6 + Math.floor((floor - 101) / 10);
}

export const TOWER_BOSS_MUTATORS: Partial<Record<number, MutatorId[]>> = {
  70: ['mut_blood'],
  80: ['mut_ammo'],
  90: ['mut_lava'],
  100: ['mut_tempo'],
  110: ['mut_blood'],
  120: ['mut_shield'],
  130: ['mut_roulette'],
  140: ['mut_sniper_ring'],
  150: ['mut_blood'],
};

export const ALL_MUTATOR_IDS: MutatorId[] = Object.keys(MUTATORS) as MutatorId[];

export const TOWER_BOSSES: Record<number, EnemyArchetype> = {
  40: {
    id: 'phantom_joker',
    name: '"팬텀 조커"',
    title: '40F · 운명의 카드 마술사',
    maxHp: 44,
    maxAmmo: 5,
    styleTip: '매 턴 🃏조커 함정 박자에 공격하면 탄창 0·빈틈! 조커 박자를 위빙/스텝으로 넘기면 역폭발(-3·빈틈)!',
    passiveDesc: '🃏 운명의 3카드 (조커 박자 공격 시 탄0·빈틈 / 풋워크·위빙으로 넘기면 조커 역폭발 -3!) · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['card_trick', 'joker_trap', 'card_trick'],
      ['joker_trap', 'card_trick', 'backstep'],
      ['card_trick', 'card_trick', 'joker_trap'],
      ['guard', 'joker_trap', 'card_trick'],
      ['slip', 'card_trick', 'joker_trap'],
      ['joker_trap', 'guard', 'card_trick'],
    ],
  },
  50: {
    id: 'magnum_emperor',
    name: '진·매그넘 엠퍼러',
    title: '50F · 황금 실린더 황제',
    maxHp: 52,
    maxAmmo: 6,
    styleTip: '6발째 황금탄(위빙불가 7뎀)! 황금탄 박자에 1~2칸 초근접 훅/어퍼 선공 시 실린더 역폭발(-6·탄0)!',
    passiveDesc: '👑 6연발 황금 실린더 (6발째 위빙불가 7뎀 · 1~2칸 훅/어퍼 선공 차단 시 역폭발 -6!) · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['golden_cylinder', 'golden_cylinder', 'emperor_decree'],
      ['step_in', 'golden_cylinder', 'emperor_decree'],
      ['guard', 'golden_cylinder', 'golden_cylinder'],
      ['golden_cylinder', 'emperor_decree', 'golden_cylinder'],
      ['slip', 'golden_cylinder', 'emperor_decree'],
      ['golden_cylinder', 'guard', 'emperor_decree'],
    ],
  },
  60: {
    id: 'leviathan',
    name: '레비아탄 MK-Z',
    title: '60F · 심해 거대 기갑',
    maxHp: 70,
    maxAmmo: 5,
    styleTip: '매 턴 심해 해류로 왼쪽 1칸 밀림! 위빙불가 대해일(2~5칸)은 1칸 초근접 잠수(스텝인)로 사각지대 회피 + 카운터 장전!',
    passiveDesc: '🌊 심해 해류(매 턴 왼쪽 1칸 밀림) + 위빙불가 대해일(2~5칸 · 1칸 초근접 회피 시 카운터 장전!) · 페인트 45%',
    hideOneBeat: true,
    feintChance: 0.45,
    patterns: [
      ['harpoon_pull', 'tidal_wave', 'heavy_plating'],
      ['heavy_plating', 'harpoon_pull', 'tidal_wave'],
      ['tidal_wave', 'harpoon_pull', 'backstep'],
      ['harpoon_pull', 'heavy_plating', 'tidal_wave'],
      ['guard', 'tidal_wave', 'harpoon_pull'],
      ['tidal_wave', 'heavy_plating', 'harpoon_pull'],
    ],
  },
  70: {
    id: 'asura',
    name: '"아수라"',
    title: '70F · 육도 팔완의 무신',
    maxHp: 78,
    maxAmmo: 6,
    styleTip: '3박자 🔴위빙 / 🔵잽선공 / 🟡훅파쇄 3색 오라! 한 턴 2개 이상 파훼 시 아수라의 팔 영구 봉인(-1뎀)!',
    passiveDesc: '🔥 6팔 3색 오라 (한 턴 2박자 이상 정석 파훼 시 팔 1쌍 영구 봉인 · 최대 -3뎀!) · 페인트 50%',
    hideOneBeat: true,
    feintChance: 0.5,
    patterns: [
      ['asura_wrath', 'asura_palm', 'guard'],
      ['asura_palm', 'asura_wrath', 'asura_palm'],
      ['guard', 'asura_wrath', 'asura_palm'],
      ['asura_wrath', 'guard', 'asura_palm'],
      ['step_in', 'asura_wrath', 'asura_palm'],
      ['asura_palm', 'guard', 'asura_wrath'],
    ],
  },
  80: {
    id: 'zero_day',
    name: '"제로데이"',
    title: '80F · 고스트 해커 (시야 은신)',
    maxHp: 88,
    maxAmmo: 6,
    styleTip: '가장 많이 쓴 주무기 실시간 잠금 + 시야 해킹 위치 은신! 잽·라이트 장거리 스캔 적중 시 은신 해제(+3·무기 해방)!',
    passiveDesc: '💻 최다 사용 주무기 실시간 봉인 + 시야 글리치 은신 → 잽·라이트 스캔 적중 시 크래시 +3 & 해방! · 페인트 50%',
    hideOneBeat: true,
    feintChance: 0.5,
    patterns: [
      ['stealth_hack', 'malware_spike', 'malware_spike'],
      ['malware_spike', 'stealth_hack', 'malware_spike'],
      ['stealth_hack', 'backstep', 'malware_spike'],
      ['guard', 'stealth_hack', 'malware_spike'],
      ['stealth_hack', 'malware_spike', 'backstep'],
      ['malware_spike', 'guard', 'stealth_hack'],
    ],
  },
  90: {
    id: 'prometheus',
    name: '"프로메테우스"',
    title: '90F · 태초의 태양신',
    maxHp: 90,
    maxAmmo: 6,
    styleTip: '내 공격마다 태양열(+1뎀) 축적, 4스택 초과 시 화상(-2)! 백스텝·위빙 냉각 시 태양 폭발탄(+3뎀) 장전!',
    passiveDesc: '☀️ 양방향 태양열 (공격 시 +1뎀/스택 · 4스택 화상 → 백스텝/위빙 냉각 시 +3 태양 폭발!) · 페인트 50%',
    hideOneBeat: true,
    feintChance: 0.5,
    patterns: [
      ['solar_flare', 'phoenix_dive', 'guard'],
      ['phoenix_dive', 'solar_flare', 'solar_flare'],
      ['solar_flare', 'guard', 'phoenix_dive'],
      ['step_in', 'solar_flare', 'phoenix_dive'],
      ['slip', 'solar_flare', 'phoenix_dive'],
      ['phoenix_dive', 'guard', 'solar_flare'],
    ],
  },
  100: {
    id: 'alpha_omega',
    name: '알파 & 오메가',
    title: '100F · 링의 창조주 (진 최종보스)',
    maxHp: 108,
    maxAmmo: 6,
    styleTip: '1막 사거리 반전 · 2막 공개된 필살기 1개를 읽기 · 3막은 HP 10 대 10에서 새 턴 시작',
    passiveDesc: '👁️ 1막 사거리 반전 · 2막 챔피언 필살기 1개 확정 공개 · 3막 남은 박자 취소 후 새 결투',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['rule_rewrite', 'omega_genesis', 'guard'],
      ['omega_genesis', 'rule_rewrite', 'omega_genesis'],
      ['guard', 'omega_genesis', 'rule_rewrite'],
      ['slip', 'omega_genesis', 'rule_rewrite'],
      ['omega_genesis', 'guard', 'omega_genesis'],
      ['rule_rewrite', 'slip', 'omega_genesis'],
    ],
    phase2Patterns: [
      ['magnum_barrage', 'ricochet_shot', 'musou_rampage'],
      ['butterfly_sting', 'omega_overdrive', 'chrono_collapse'],
      ['ricochet_shot', 'musou_rampage', 'omega_overdrive'],
      ['omega_genesis', 'butterfly_sting', 'chrono_collapse'],
      ['guard', 'musou_rampage', 'omega_overdrive'],
      ['chrono_collapse', 'ricochet_shot', 'omega_genesis'],
    ],
    phase3Patterns: [
      ['jab', 'cross', 'upper'],
      ['jab', 'hook', 'upper'],
      ['slip', 'cross', 'jab'],
      ['step_in', 'hook', 'upper'],
      ['jab', 'upper', 'cross'],
      ['hook', 'jab', 'cross'],
    ],
  },
  110: {
    id: 'blackbeard',
    name: '해적왕 "블랙비어드"',
    title: '110F · 심연의 해적선 수문장',
    maxHp: 120,
    maxAmmo: 6,
    styleTip: '🌊 폭풍 갑판(원거리 -20%/넉백0·파도 표류)! 럼주 광폭 실드는 훅으로 부수고 갑판 대포는 위빙 카운터!',
    passiveDesc: '🏴‍☠️ 폭풍 갑판 + 럼주 광폭(실드+회복+각성) · 가드관통 대포 넉백 2! · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['musket_volley', 'cannon_blast', 'rum_rage'],
      ['rum_rage', 'musket_volley', 'cannon_blast'],
      ['step_in', 'musket_volley', 'cannon_blast'],
      ['musket_volley', 'rum_rage', 'musket_volley'],
      ['cannon_blast', 'musket_volley', 'backstep'],
      ['musket_volley', 'guard', 'cannon_blast'],
    ],
  },
  120: {
    id: 'count_volt',
    name: '증기 황제 "볼트 백작"',
    title: '120F · 황동 스팀펑크 수문장',
    maxHp: 132,
    maxAmmo: 6,
    styleTip: '♨️ 과압 보일러(3공격 -6 / 풋워크 배기 +2·+1탄)! 2~5칸 증기 캐논은 1칸 스텝인으로 사각지대 회피 + 보일러 방벽 훅 파쇄(-5)!',
    passiveDesc: '⚙️ 과압 보일러 + 위빙불가 증기 캐논(1칸 사각지대!) · 보일러 반사방벽 훅 파쇄 시 역폭발 -5! · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['boiler_guard', 'piston_smash', 'steam_cannon'],
      ['piston_smash', 'steam_cannon', 'boiler_guard'],
      ['steam_cannon', 'boiler_guard', 'piston_smash'],
      ['step_in', 'piston_smash', 'steam_cannon'],
      ['boiler_guard', 'steam_cannon', 'piston_smash'],
      ['piston_smash', 'boiler_guard', 'steam_cannon'],
    ],
  },
  130: {
    id: 'dracula',
    name: '진조 "드라큘라"',
    title: '130F · 고딕 블러드 캐슬 수문장',
    maxHp: 145,
    maxAmmo: 6,
    styleTip: '🩸 블러드 문(피격 시 적 50% 흡혈)! 맞딜 금지 → 위빙·잔상 회피로 은탄 출혈(-4) 누적하며 카운터!',
    passiveDesc: '🦇 블러드 문(적 피격 50% 흡혈) + 송곳니 추가 흡혈 + 박쥐 후퇴 포격 · 위빙 시 은탄 -4! · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['blood_fang', 'bat_swarm', 'crimson_mist'],
      ['crimson_mist', 'blood_fang', 'bat_swarm'],
      ['bat_swarm', 'blood_fang', 'blood_fang'],
      ['step_in', 'blood_fang', 'crimson_mist'],
      ['blood_fang', 'crimson_mist', 'bat_swarm'],
      ['bat_swarm', 'crimson_mist', 'blood_fang'],
    ],
  },
  140: {
    id: 'ramses',
    name: '불멸의 파라오 "람세스"',
    title: '140F · 침몰한 피라미드 수문장',
    maxHp: 158,
    maxAmmo: 6,
    styleTip: `🌪️ 모래 늪(1칸 종료 시 -4·속도-1)! 견인을 끊고 3칸↑ 사막 조준(+${RAMSES_DESERT_AIM_BONUS}뎀)으로 제압!`,
    passiveDesc: '🏜️ 모래 늪 + 붕대 견인 + 가드관통 태양석 빔 + 석관 회복 방벽(HP +1) · 3칸↑ 사막 조준! · 페인트 55%',
    hideOneBeat: true,
    feintChance: 0.55,
    patterns: [
      ['mummy_bind', 'solar_obelisk', 'sarcophagus_guard'],
      ['sarcophagus_guard', 'mummy_bind', 'solar_obelisk'],
      ['solar_obelisk', 'mummy_bind', 'backstep'],
      ['mummy_bind', 'sarcophagus_guard', 'solar_obelisk'],
      ['backstep', 'solar_obelisk', 'mummy_bind'],
      ['sarcophagus_guard', 'solar_obelisk', 'mummy_bind'],
    ],
  },
  150: {
    id: 'bahamut',
    name: '화염 고룡 "바하무트"',
    title: '150F · 용혈의 화산 성채 수문장',
    maxHp: 175,
    maxAmmo: 6,
    styleTip: '🛡️ 용린 갑각(실드 중 잽·라이트 1뎀)! 훅으로 용린 폭발(+6·2턴 봉인) 후 1칸 스텝인으로 용염 브레스 사각지대 돌파!',
    passiveDesc: '🐉 매 턴 용린 실드 +2(잽·라이트 1뎀 고정) + 2~5칸 위빙불가 용염 브레스 · 훅 파쇄 시 +6 & 2턴 봉인! · 페인트 60%',
    hideOneBeat: true,
    feintChance: 0.6,
    patterns: [
      ['dragon_scales', 'tail_whip', 'dragon_breath'],
      ['tail_whip', 'dragon_breath', 'dragon_scales'],
      ['dragon_breath', 'dragon_scales', 'tail_whip'],
      ['step_in', 'tail_whip', 'dragon_breath'],
      ['dragon_scales', 'dragon_breath', 'tail_whip'],
      ['tail_whip', 'dragon_scales', 'dragon_breath'],
    ],
  },
  160: {
    id: 'freyja',
    name: '빙결 여왕 프레이야',
    title: '160F · 영원의 빙하 왕국 수문장',
    maxHp: 190,
    maxAmmo: 6,
    styleTip: '앞으로 붙어 잽이나 어퍼컷을 맞히세요. 백색 폭풍은 빠른 공격으로 끊을 수 있습니다.',
    passiveDesc: '위빙·백스텝당 서리 +1 · 2중첩 동결: 탄-2·위빙 -35%p',
    hideOneBeat: true,
    feintChance: 0.48,
    patterns: [
      ['whiteout','guard','ice_lance'],
      ['ice_lance','whiteout','backstep'],
      ['guard','ice_lance','whiteout'],
      ['step_in','whiteout','ice_lance'],
      ['guard','whiteout','ice_lance'],
      ['ice_lance','guard','whiteout'],
    ],
  },
  170: {
    id: 'royal_flush',
    name: '딜러 로얄 플러시',
    title: '170F · 광기의 네온 카지노 수문장',
    maxHp: 205,
    maxAmmo: 6,
    styleTip: '훅으로 실드를 깨고 기술을 섞으세요. 로얄 플러시는 빠른 타격으로 끊을 수 있습니다.',
    passiveDesc: '크리마다 적 실드+1·다음 적중+2 · 비크리 콤보·카운터·파쇄 +2',
    hideOneBeat: true,
    feintChance: 0.48,
    patterns: [
      ['royal_showdown','guard','loaded_chip'],
      ['loaded_chip','royal_showdown','backstep'],
      ['guard','loaded_chip','royal_showdown'],
      ['step_in','royal_showdown','loaded_chip'],
      ['guard','royal_showdown','loaded_chip'],
      ['loaded_chip','guard','royal_showdown'],
    ],
  },
  180: {
    id: 'dagon',
    name: '심연의 군주 다곤',
    title: '180F · 심해 크툴루 신전 수문장',
    maxHp: 220,
    maxAmmo: 6,
    styleTip: '턴마다 시동기를 바꾸세요. 위빙이나 훅 파쇄로 간파하고 심해의 부름을 선공으로 끊으세요.',
    passiveDesc: '적 행동 2개 은폐 · 직전 첫 기술 1턴 봉인',
    hideOneBeat: true,
    feintChance: 0.48,
    patterns: [
      ['abyssal_call','guard','tentacle_lash'],
      ['tentacle_lash','abyssal_call','backstep'],
      ['guard','tentacle_lash','abyssal_call'],
      ['step_in','abyssal_call','tentacle_lash'],
      ['guard','abyssal_call','tentacle_lash'],
      ['tentacle_lash','guard','abyssal_call'],
    ],
  },
  190: {
    id: 'metatron',
    name: '대천사 메타트론',
    title: '190F · 기계 천국 아크 수문장',
    maxHp: 235,
    maxAmmo: 6,
    styleTip: '같은 기술을 반복하면 신벌! 치명타로만 마무리할 수 있습니다. 오메가 유물의 3-HIT 확정 크리, 창조주 유물을 활용하세요.',
    passiveDesc: '같은 턴 반복 기술은 무효·HP -5 · 3종 혼합 마지막 공격 +3·관통 · 치명타로만 마무리',
    hideOneBeat: true,
    feintChance: 0.50,
    patterns: [
      ['judgment_ray', 'arc_blade', 'arc_blade'],
      ['arc_blade', 'judgment_ray', 'guard'],
      ['guard', 'arc_blade', 'judgment_ray'],
      ['arc_blade', 'arc_blade', 'guard'],
      ['judgment_ray', 'step_in', 'arc_blade'],
      ['arc_blade', 'guard', 'judgment_ray'],
    ],
  },
  200: {
    id: 'origin',
    name: ORIGIN_DUEL_NAME,
    title: '200F · 마지막 결투',
    maxHp: 180,
    maxAmmo: 6,
    styleTip: '전진 잽을 위빙으로 흘리고 반격하세요. 초대의 카운터는 마지막 박자에 표시됩니다.',
    passiveDesc: '무한 탄창 · 전진 잽 3연타 · 위빙이 반복되면 카운터 순서를 바꿈',
    hideOneBeat: false,
    patterns: ORIGIN_DUEL_PATTERNS.map((pattern) => [...pattern]),
  },
};

const REALM_NORMAL_ENEMIES: Record<RealmId, EnemyArchetype[]> = {
  corsair: [
    {
      id: 'corsair_gunner',
      name: '유령선 포수',
      title: '심연의 해적선 갑판원',
      maxHp: 96,
      maxAmmo: 5,
      styleTip: '🌊 폭풍 갑판! 원거리 저격 명중 -20% & 매 턴 파도 표류 → 중근접으로 파고들어 제압!',
      passiveDesc: '🏴‍☠️ 머스킷 연사 + 갑판 대포 · 럼주 실드 전개',
      hideOneBeat: true,
      feintChance: 0.45,
      patterns: [
        ['musket_volley', 'cannon_blast', 'guard'],
        ['step_in', 'musket_volley', 'musket_volley'],
        ['rum_rage', 'musket_volley', 'cannon_blast'],
        ['musket_volley', 'backstep', 'cannon_blast'],
        ['guard', 'musket_volley', 'cannon_blast'],
      ],
    },
  ],
  steampunk: [
    {
      id: 'steam_golem',
      name: '황동 증기 골렘',
      title: '황동 공방 파수꾼',
      maxHp: 108,
      maxAmmo: 5,
      styleTip: '♨️ 과압 보일러! 3공격 연타 금지(과압 폭발 -6) → 풋워크·위빙 섞어 증기 배기(+2·+1탄)로 격파!',
      passiveDesc: '⚙️ 피스톤 강타 + 고압 증기 캐논 · 보일러 반사방벽',
      hideOneBeat: true,
      feintChance: 0.45,
      patterns: [
        ['boiler_guard', 'piston_smash', 'steam_cannon'],
        ['piston_smash', 'piston_smash', 'boiler_guard'],
        ['steam_cannon', 'guard', 'piston_smash'],
        ['step_in', 'piston_smash', 'steam_cannon'],
        ['boiler_guard', 'steam_cannon', 'backstep'],
      ],
    },
  ],
  gothic: [
    {
      id: 'crimson_thrall',
      name: '진홍의 흡혈귀',
      title: '고딕 블러드 캐슬 사냥꾼',
      maxHp: 124,
      maxAmmo: 5,
      styleTip: '🩸 블러드 문! 피격 시 적 50% 흡혈 → 맞딜 금지, 위빙 회피로 은탄 출혈(-4) 누적!',
      passiveDesc: '🦇 흡혈 송곳니 + 박쥐 포격 · 진홍 안개 방벽',
      hideOneBeat: true,
      feintChance: 0.48,
      patterns: [
        ['blood_fang', 'bat_swarm', 'crimson_mist'],
        ['crimson_mist', 'blood_fang', 'blood_fang'],
        ['bat_swarm', 'guard', 'blood_fang'],
        ['step_in', 'blood_fang', 'bat_swarm'],
        ['blood_fang', 'crimson_mist', 'bat_swarm'],
      ],
    },
  ],
  pharaoh: [
    {
      id: 'anubis_guard',
      name: '아누비스 수호자',
      title: '침몰한 피라미드 문지기',
      maxHp: 138,
      maxAmmo: 5,
      styleTip: '🌪️ 모래 늪! 1칸 밀착 종료 시 침식(-4·속도-1) → 백스텝·라이트 3칸↑ 사막 조준(+3뎀)!',
      passiveDesc: '🏜️ 붕대 견인 + 태양석 빔 · 황금 석관 방벽',
      hideOneBeat: true,
      feintChance: 0.48,
      patterns: [
        ['mummy_bind', 'solar_obelisk', 'sarcophagus_guard'],
        ['sarcophagus_guard', 'mummy_bind', 'mummy_bind'],
        ['solar_obelisk', 'backstep', 'mummy_bind'],
        ['mummy_bind', 'guard', 'solar_obelisk'],
        ['backstep', 'solar_obelisk', 'sarcophagus_guard'],
      ],
    },
  ],
  dragon: [
    {
      id: 'drake_knight',
      name: '용혈 기사',
      title: '화산 성채 용린 전사',
      maxHp: 152,
      maxAmmo: 5,
      styleTip: '🛡️ 용린 갑각(실드 중 잽·라이트 1뎀)! 반드시 훅으로 용린 폭발(+6·2턴 봉인) 후 어퍼 강타!',
      passiveDesc: '🐉 매 턴 용린 실드 +2 · 용미 넉백 & 용염 브레스',
      hideOneBeat: true,
      feintChance: 0.5,
      patterns: [
        ['dragon_scales', 'tail_whip', 'dragon_breath'],
        ['tail_whip', 'tail_whip', 'dragon_scales'],
        ['dragon_breath', 'guard', 'tail_whip'],
        ['step_in', 'tail_whip', 'dragon_breath'],
        ['dragon_scales', 'dragon_breath', 'tail_whip'],
      ],
    },
  ],
  frost: [
    {
      id: 'frost_sentinel',
      name: '빙하 파수꾼',
      title: '영원의 빙하 왕국',
      maxHp: 169,
      maxAmmo: 5,
      styleTip: '앞으로 붙어 잽이나 어퍼컷을 맞히세요. 백색 폭풍은 빠른 공격으로 끊을 수 있습니다.',
      passiveDesc: '위빙·백스텝당 서리 +1 · 2중첩 동결: 탄-2·위빙 -35%p',
      hideOneBeat: true,
      feintChance: 0.32,
      patterns: [
        ['ice_lance','guard','whiteout'],
        ['step_in','ice_lance','backstep'],
        ['guard','ice_lance','whiteout'],
        ['ice_lance','backstep','ice_lance'],
        ['whiteout','step_in','guard'],
      ],
    },
  ],
  casino: [
    {
      id: 'neon_dealer',
      name: '네온 테이블 딜러',
      title: '광기의 네온 카지노',
      maxHp: 184,
      maxAmmo: 5,
      styleTip: '훅으로 실드를 깨고 기술을 섞으세요. 로얄 플러시는 빠른 타격으로 끊을 수 있습니다.',
      passiveDesc: '크리마다 적 실드+1·다음 적중+2 · 비크리 콤보·카운터·파쇄 +2',
      hideOneBeat: true,
      feintChance: 0.32,
      patterns: [
        ['loaded_chip','guard','royal_showdown'],
        ['step_in','loaded_chip','backstep'],
        ['guard','loaded_chip','royal_showdown'],
        ['loaded_chip','backstep','loaded_chip'],
        ['royal_showdown','step_in','guard'],
      ],
    },
  ],
  abyss: [
    {
      id: 'deep_acolyte',
      name: '심해의 사도',
      title: '심해 크툴루 신전',
      maxHp: 199,
      maxAmmo: 5,
      styleTip: '턴마다 시동기를 바꾸세요. 위빙이나 훅 파쇄로 간파하고 심해의 부름을 선공으로 끊으세요.',
      passiveDesc: '적 행동 2개 은폐 · 직전 첫 기술 1턴 봉인',
      hideOneBeat: true,
      feintChance: 0.32,
      patterns: [
        ['tentacle_lash','guard','abyssal_call'],
        ['step_in','tentacle_lash','backstep'],
        ['guard','tentacle_lash','abyssal_call'],
        ['tentacle_lash','backstep','tentacle_lash'],
        ['abyssal_call','step_in','guard'],
      ],
    },
  ],
  ark: [
    {
      id: 'ark_sentinel',
      name: '성역의 집행기',
      title: '기계 천국 아크',
      maxHp: 198,
      maxAmmo: 5,
      styleTip: '잽·훅·어퍼 또는 풋워크를 섞으세요. 심판 광선은 선공으로 끊을 수 있습니다.',
      passiveDesc: '같은 턴 반복 기술은 무효·HP -5 · 3종 혼합 마지막 공격 +3·관통',
      hideOneBeat: true,
      feintChance: 0.34,
      patterns: [
        ['arc_blade', 'guard', 'judgment_ray'],
        ['step_in', 'arc_blade', 'backstep'],
        ['guard', 'arc_blade', 'judgment_ray'],
        ['arc_blade', 'backstep', 'arc_blade'],
        ['judgment_ray', 'step_in', 'guard'],
      ],
    },
  ],
  void: [
    {
      id: 'void_weaver',
      name: '성좌의 직조자',
      title: '공허의 성좌',
      maxHp: 213,
      maxAmmo: 5,
      styleTip: '한 방 대신 여러 타격을 연결하세요. 중력 이동 후 간격을 재고 느린 특수기는 선공으로 끊으세요.',
      passiveDesc: '턴 종료 시 중앙으로 1칸 견인 · 한 번의 타격은 적 최대 HP의 20%까지',
      hideOneBeat: true,
      feintChance: 0.34,
      patterns: [
        ['star_shard', 'guard', 'origin_pulse'],
        ['step_in', 'star_shard', 'backstep'],
        ['guard', 'star_shard', 'origin_pulse'],
        ['star_shard', 'backstep', 'star_shard'],
        ['origin_pulse', 'step_in', 'guard'],
      ],
    },
  ],
};

for (const id of Object.keys(REALM_NORMAL_ENEMIES) as RealmId[]) {
  const lineup = REALM_NORMAL_ENEMIES[id];
  lineup.push(...createAbyssSpecialists(id, lineup[0]));
}

const REALM_FLOOR_LINEUP = [0, 1, 2, 1, 2, 0, 2, 0, 1];

const ARK_ENTRY_FIGHTS: Partial<Record<number, { hpScale: number; mutator: MutatorId | null }>> = {
  181: { hpScale: 0.92, mutator: null },
  182: { hpScale: 0.92, mutator: null },
  183: { hpScale: 0.92, mutator: 'mut_shield' },
  184: { hpScale: 0.88, mutator: 'mut_ammo' },
};

const ARK_SENTINEL_INTRO = {
  alwaysRevealMove: 'judgment_ray',
  styleTip: '한 턴에 서로 다른 기술 3개를 섞으세요. 공개된 최후 심판은 1~2칸에서 먼저 맞혀 끊으세요.',
  patterns: [
    ['arc_blade', 'guard', 'backstep'],
    ['step_in', 'arc_blade', 'guard'],
    ['guard', 'judgment_ray', 'step_in'],
    ['arc_blade', 'backstep', 'arc_blade'],
  ],
} satisfies Pick<EnemyArchetype, 'alwaysRevealMove' | 'styleTip' | 'patterns'>;

const ARK_LANCER_INTRO_PATTERNS: EnemyArchetype['patterns'] = [
  ['ark_vanguard_strike', 'hook', 'guard'],
  ['step_in', 'ark_vanguard_strike', 'backstep'],
  ['guard', 'backstep', 'ark_vanguard_strike'],
];

export function getTowerBossRelic(floor: number): RelicId | null {
  if (floor === 50) return 'relic_emperor';
  if (floor === 70) return 'relic_asura';
  if (floor === 100) return 'relic_creator';
  if (floor === 120) return 'relic_volt';
  if (floor === 140) return 'relic_ramses';
  if (floor === 160) return 'relic_frost';
  if (floor === 180) return 'relic_dagon';
  if (floor === 200) return 'relic_origin';
  return null;
}

const ALL_CAMPAIGN_ENEMIES: EnemyArchetype[] = [
  ...ENEMIES,
  ...WESTERN_ENEMIES,
  ...BOXING_LEGENDS_ENEMIES,
  ...MARTIAL_ENEMIES,
  ...CYBER_ENEMIES,
  ...MYTHIC_ENEMIES,
];

export interface TowerFloorConfig {
  floor: number; // 31..MAX_PLAYABLE_TOWER_FLOOR
  archetype: EnemyArchetype;
  mutators: MutatorId[];
  realm: RealmDef | null;
  isSuperBoss: boolean;
  isAltarAfter: boolean; // True on X5 floors (35, 45, ..., 115)
}

/**
 * Generates a deterministic floor configuration. Resume an in-progress realm battle with its saved opponent.
 */
export function getTowerFloorConfig(
  floor: number,
  savedEnemyId?: FighterSpriteId,
  researchRun = false,
): TowerFloorConfig {
  const f = Math.max(31, Math.min(MAX_PLAYABLE_TOWER_FLOOR, Math.floor(floor)));
  const isSuperBoss = f in TOWER_BOSSES;
  const isAltarAfter = f % 10 === 5;
  const realm = getRealmForFloor(f);

  if (isSuperBoss) {
    const boss = TOWER_BOSSES[f];
    const gimmick = getAbyssGatekeeper(boss.id);
    return {
      floor: f,
      archetype: gimmick ? {
        ...boss, abyssFloor: f, passiveDesc: `${gimmick.name} · ${gimmick.rule}`, styleTip: gimmick.counter,
      } : boss,
      mutators: TOWER_BOSS_MUTATORS[f] ?? [],
      realm,
      isSuperBoss: true,
      isAltarAfter: false,
    };
  }

  if (realm) {
    const pool = REALM_NORMAL_ENEMIES[realm.id];
    const normalSlot = REALM_FLOOR_LINEUP[f - realm.floorStart];
    const resumeSlot = savedEnemyId ? pool.findIndex((enemy) => enemy.id === savedEnemyId) : -1;
    const slot = resumeSlot >= 0 ? resumeSlot : normalSlot;
    const base = pool[slot];
    const abyssFloor = slot === normalSlot ? f : realm.floorStart + slot;
    const scaledHp = f >= 191 ? Math.round(196 + (f - 191) * 1.05)
      : f >= 151 ? Math.round(170 + (f - 151) * 0.86) : Math.round(92 + (f - 101) * 1.6);
    const arkEntry = ARK_ENTRY_FIGHTS[f];
    const specialistHp = getAbyssSpecialistHp(scaledHp, base.id);
    const regularHp = arkEntry ? Math.round(specialistHp * arkEntry.hpScale) : specialistHp;
    const maxHp = researchRun && f >= RESEARCH_START_FLOOR ? Math.round(regularHp * 0.85) : regularHp;
    const m1 = ALL_MUTATOR_IDS[(f * 5 + 1) % ALL_MUTATOR_IDS.length];
    const m2 = ALL_MUTATOR_IDS[(f * 11 + 4) % ALL_MUTATOR_IDS.length];
    const mutators: MutatorId[] = arkEntry ? (arkEntry.mutator ? [arkEntry.mutator] : [])
      : realm.id === 'void' ? [m1 === 'mut_wind' ? 'mut_ammo' : m1]
      : m2 !== m1 ? [m1, m2] : [m1];
    return {
      floor: f,
      archetype: {
        ...base,
        ...(f === 181 && base.id === 'ark_sentinel' ? ARK_SENTINEL_INTRO : {}),
        ...(f === 182 && base.id === 'ark_vanguard' ? { patterns: ARK_LANCER_INTRO_PATTERNS } : {}),
        abyssFloor,
        name: getAbyssEncounter(abyssFloor)?.name ?? base.name,
        title: `${f}F · ${realm.icon} ${realm.name}`,
        maxHp,
      },
      mutators,
      realm,
      isSuperBoss: false,
      isAltarAfter,
    };
  }

  // 31F~99F: Pick a campaign boss deterministically across floors with uncapped floor-based HP scaling
  // Preserves each boss's relative tankiness (+/-4 around baseline) while scaling 31F (~30) -> 52F (~46) -> 99F (~83)!
  const idx = (f * 7 + 3) % ALL_CAMPAIGN_ENEMIES.length;
  const base = ALL_CAMPAIGN_ENEMIES[idx];
  const archetypeOffset = Math.round((base.maxHp - 24) * 0.5);
  const hpRelief = f === 88 || f === 89 ? 8 : 0;
  const scaledHp = Math.max(26, Math.round(30 + (f - 31) * 0.78 + archetypeOffset) - hpRelief);
  const maxHp = isLateAscensionRegularFloor(f) ? Math.round(scaledHp * 0.75) : scaledHp;

  // Assign 1 mutator on 31..50, 2 distinct mutators on 51..99!
  const m1 = ALL_MUTATOR_IDS[(f * 5 + 1) % ALL_MUTATOR_IDS.length];
  const m2 = ALL_MUTATOR_IDS[(f * 11 + 4) % ALL_MUTATOR_IDS.length];
  const mutators: MutatorId[] = f >= 51 && m2 !== m1 ? [m1, m2] : [m1];

  return {
    floor: f,
    archetype: {
      ...base,
      title: `${f}F · 초월 ${base.title.replace(/^R\d+\s*·\s*/, '')}`,
      maxHp,
      feintChance: Math.min(0.55, (base.feintChance ?? 0.2) + 0.1),
    },
    mutators,
    realm: null,
    isSuperBoss: false,
    isAltarAfter,
  };
}
