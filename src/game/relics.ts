import type { LeagueId, RelicDef, RelicId } from './types';

export const RELICS: Record<RelicId, RelicDef> = {
  relic_king: {
    id: 'relic_king',
    leagueId: 'arena',
    bossName: '매그넘 킹',
    name: '왕의 각성 탄창',
    icon: '👑',
    accent: '#f5b82e',
    desc: 'HP 50% 이하 진입 시 라운드당 1회 풀탄창 + 각성(모든 공격 +1뎀)!',
  },
  relic_ricochet: {
    id: 'relic_ricochet',
    leagueId: 'western',
    bossName: '리볼버 리코셰',
    name: '도탄 리볼버',
    icon: '🤠',
    accent: '#fb923c',
    desc: '공격 빗나감·헛격발 시 50% 럭키 확률로 벽 도탄 반사(2뎀 적중)!',
  },
  relic_ali: {
    id: 'relic_ali',
    leagueId: 'legends',
    bossName: '무하마드 알리안',
    name: '나비 풋워크',
    icon: '🦋',
    accent: '#38bdf8',
    desc: '라운드 최대 2회(2턴 쿨타임), 적의 느린 공격(⚡ 속도 1) 자동 회피(+1탄)!',
  },
  relic_lubu: {
    id: 'relic_lubu',
    leagueId: 'martial',
    bossName: '여포 무쌍',
    name: '무쌍의 방천화극',
    icon: '🐉',
    accent: '#ef4444',
    desc: '어퍼컷·훅이 일반 가드 감쇄 관통 + 훅 실드/가드 파쇄 피해 +2! (지속 실드는 훅으로 파쇄)',
  },
  relic_omega: {
    id: 'relic_omega',
    leagueId: 'cyber',
    bossName: '오메가 MK-X',
    name: '오버클럭 코어',
    icon: '⚡',
    accent: '#a78bfa',
    desc: '3-HIT FINISHER 발동 시 확정 럭키 크리티컬(+2뎀·+1탄) 동시 발동!',
  },
  relic_chronos: {
    id: 'relic_chronos',
    leagueId: 'mythic',
    bossName: '크로노스',
    name: '크로노스의 모래시계',
    icon: '⏳',
    accent: '#2dd4bf',
    desc: '라운드당 1회 사망 시 시간 되감기로 HP 50% 자동 부활 & 풀탄창!',
  },
  relic_emperor: {
    id: 'relic_emperor',
    leagueId: 'mythic',
    bossName: '진·매그넘 엠퍼러 (50F)',
    name: '황금 실린더',
    icon: '🪙',
    accent: '#f5b82e',
    desc: '매 6번째 플레이어 공격마다 위빙 불가·가드 관통 황금탄(+4뎀) 발사!',
  },
  relic_asura: {
    id: 'relic_asura',
    leagueId: 'mythic',
    bossName: '아수라 (70F)',
    name: '아수라의 육완',
    icon: '🔥',
    accent: '#ef4444',
    desc: '3-HIT 피니셔 발동 시 적의 모든 지속 실드 파괴 + 다음 타 적 빈틈 부여!',
  },
  relic_creator: {
    id: 'relic_creator',
    leagueId: 'mythic',
    bossName: '알파 & 오메가 (100F)',
    name: '창조주의 건글러브',
    icon: '🌌',
    accent: '#c084fc',
    desc: '매 라운드 시작 시 오버드라이브 50% 충전 & 럭키 크리티컬 확률 +10%!',
  },
  relic_volt: {
    id: 'relic_volt',
    leagueId: 'mythic',
    bossName: '증기 황제 볼트 백작 (120F)',
    name: '증기 코어',
    icon: '⚙️',
    accent: '#f59e0b',
    desc: '스텝인·백스텝·위빙 직후 다음 공격 피해 +2 & 탄창 +1 즉시 회수!',
  },
  relic_ramses: {
    id: 'relic_ramses',
    leagueId: 'mythic',
    bossName: '불멸의 파라오 람세스 (140F)',
    name: '태양석 인장',
    icon: '🏜️',
    accent: '#eab308',
    desc: '3칸↑ 원거리 공격(잽·라이트) 피해 +2 & 끝사거리 감쇠 완전 면제!',
  },
  relic_frost: {
    id: 'relic_frost', leagueId: 'mythic', bossName: '빙결 여왕 프레이야 (160F)',
    name: '서리 심장', icon: '❄️', accent: '#67e8f9',
    desc: '매 턴 첫 어퍼컷 적중 시 피해 +2.',
  },
  relic_dagon: {
    id: 'relic_dagon', leagueId: 'mythic', bossName: '심연의 군주 다곤 (180F)',
    name: '심연의 눈', icon: '🐙', accent: '#2dd4bf',
    desc: '매 전투 첫 턴에 숨겨진 적 행동 1개를 공개.',
  },
  relic_origin: {
    id: 'relic_origin', leagueId: 'mythic', bossName: '진·건글러브 오리진 (200F)',
    name: '오리진 건틀릿', icon: '🌌', accent: '#c084fc',
    desc: '매 턴 처음으로 서로 다른 공격 두 종류를 적중시키면 두 번째 공격 피해 +3.',
  },
};

export const RELIC_ORDER: RelicId[] = [
  'relic_king',
  'relic_ricochet',
  'relic_ali',
  'relic_lubu',
  'relic_omega',
  'relic_chronos',
  'relic_emperor',
  'relic_asura',
  'relic_creator',
  'relic_volt',
  'relic_ramses',
  'relic_frost',
  'relic_dagon',
  'relic_origin',
];

export function getRelicForLeague(leagueId: LeagueId): RelicId {
  switch (leagueId) {
    case 'arena':
      return 'relic_king';
    case 'western':
      return 'relic_ricochet';
    case 'legends':
      return 'relic_ali';
    case 'martial':
      return 'relic_lubu';
    case 'cyber':
      return 'relic_omega';
    case 'mythic':
      return 'relic_chronos';
  }
}

export const MAX_ACTIVE_RELICS = 3;

export function hasRelic(relics: RelicId[] | undefined, id: RelicId): boolean {
  return Boolean(relics && relics.includes(id));
}
