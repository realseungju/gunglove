import {
  BOXING_LEGENDS_ENEMIES,
  CYBER_ENEMIES,
  ENEMIES,
  MARTIAL_ENEMIES,
  MYTHIC_ENEMIES,
  WESTERN_ENEMIES,
} from './enemies';
import type { EnemyArchetype, MutatorId, RelicId } from './types';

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

export function getTowerAttackBonus(floor: number | null | undefined): number {
  if (floor === null || floor === undefined || floor < 31) return 0;
  if (floor <= 45) return 1;
  if (floor <= 65) return 2;
  if (floor <= 85) return 4;
  return 5;
}

export const TOWER_BOSS_MUTATORS: Partial<Record<number, MutatorId[]>> = {
  70: ['mut_blood'],
  80: ['mut_giant_slayer'],
  90: ['mut_lava'],
  100: ['mut_tempo'],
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
    styleTip: '매 턴 심해 해류로 왼쪽 1칸 밀림! 위빙불가 대해일(2~5칸)은 1칸 초근접 잠수(스텝인)로 사각지대 회피!',
    passiveDesc: '🌊 심해 해류(매 턴 왼쪽 1칸 밀림) + 위빙불가 대해일(2~5칸 · 1칸 초근접 완전 회피!) · 페인트 45%',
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
    maxHp: 96,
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
    styleTip: 'P1 원거리↔근접 사거리 반전 → P2 6리그 보스 필살기 소환 → P3 HP 10 vs 10 순수 라스트 라운드!',
    passiveDesc: '👁️ 3막 법칙 개변: P1 사거리 반전 · P2 6챔피언 필살기 소환 · P3 10 vs 10 순수 결투!! · 페인트 55%',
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
};

export function getTowerBossRelic(floor: number): RelicId | null {
  if (floor === 50) return 'relic_emperor';
  if (floor === 70) return 'relic_asura';
  if (floor === 100) return 'relic_creator';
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
  floor: number; // 31..100
  archetype: EnemyArchetype;
  mutators: MutatorId[];
  isSuperBoss: boolean;
  isAltarAfter: boolean; // True on X5 floors (35, 45, 55, 65, 75, 85, 95)
}

/**
 * Generates deterministic, varied configuration for any Ascension Tower floor 31..100.
 */
export function getTowerFloorConfig(floor: number): TowerFloorConfig {
  const f = Math.max(31, Math.min(100, Math.floor(floor)));
  const isSuperBoss = f in TOWER_BOSSES;
  const isAltarAfter = f % 10 === 5;

  if (isSuperBoss) {
    const boss = TOWER_BOSSES[f];
    return {
      floor: f,
      archetype: boss,
      mutators: TOWER_BOSS_MUTATORS[f] ?? [],
      isSuperBoss: true,
      isAltarAfter: false,
    };
  }

  // Pick a campaign boss deterministically across floors with uncapped floor-based HP scaling
  // Preserves each boss's relative tankiness (+/-4 around baseline) while scaling 31F (~30) -> 52F (~46) -> 99F (~83)!
  const idx = (f * 7 + 3) % ALL_CAMPAIGN_ENEMIES.length;
  const base = ALL_CAMPAIGN_ENEMIES[idx];
  const archetypeOffset = Math.round((base.maxHp - 24) * 0.5);
  const scaledHp = Math.max(26, Math.round(30 + (f - 31) * 0.78 + archetypeOffset));

  // Assign 1 mutator on 31..50, 2 distinct mutators on 51..99!
  const m1 = ALL_MUTATOR_IDS[(f * 5 + 1) % ALL_MUTATOR_IDS.length];
  const m2 = ALL_MUTATOR_IDS[(f * 11 + 4) % ALL_MUTATOR_IDS.length];
  const mutators: MutatorId[] = f >= 51 && m2 !== m1 ? [m1, m2] : [m1];

  return {
    floor: f,
    archetype: {
      ...base,
      title: `${f}F · 초월 ${base.title.replace(/^R\d+\s*·\s*/, '')}`,
      maxHp: scaledHp,
      feintChance: Math.min(0.55, (base.feintChance ?? 0.2) + 0.1),
    },
    mutators,
    isSuperBoss: false,
    isAltarAfter,
  };
}
