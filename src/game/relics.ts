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
    desc: '매 턴 1회, 적의 느린 공격(⚡ 속도 1)을 자동으로 회피(+카운터)!',
  },
  relic_lubu: {
    id: 'relic_lubu',
    leagueId: 'martial',
    bossName: '여포 무쌍',
    name: '무쌍의 방천화극',
    icon: '🐉',
    accent: '#ef4444',
    desc: '플레이어 어퍼컷·훅이 가드·실드 감쇄 관통 (+훅 실드 파쇄 유지)!',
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
};

export const RELIC_ORDER: RelicId[] = [
  'relic_king',
  'relic_ricochet',
  'relic_ali',
  'relic_lubu',
  'relic_omega',
  'relic_chronos',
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

export function hasRelic(relics: RelicId[] | undefined, id: RelicId): boolean {
  return Boolean(relics && relics.includes(id));
}
