import { ORIGIN_DUEL_FLOOR } from './originDuel';
import type { FighterState, PerkId, PerkResearchId, ResearchRunSetup } from './types';

export const RESEARCH_START_FLOOR = 181;
export const DRAFT_RESERVATION_COST = 1;

export function isResearchBossFloor(floor: number | null | undefined): floor is 190 | 200 {
  return floor === 190 || floor === ORIGIN_DUEL_FLOOR;
}

export function getResearchBossRetryHp(player: Pick<FighterState, 'hp' | 'maxHp'>): number {
  return Math.min(player.maxHp, Math.max(player.hp, Math.ceil(player.maxHp * 0.75)));
}

export const PERK_RESEARCH: Record<PerkResearchId, { cost: number; desc: string }> = {
  drum_mag: { cost: 6, desc: '탄약 2발 이하에서 첫 백스텝 장전 시 탄약 +1' },
  vamp_rounds: { cost: 6, desc: '전투 첫 유효 흡혈 시 HP 2 회복' },
  flash_breaker: { cost: 10, desc: '첫 잽→훅 연타 발동 시 내 탄약 +1' },
  inferno_hammer: { cost: 10, desc: '첫 훅→어퍼 벽꿍 발동 시 피해 +1' },
};

export const REGULAR_RESEARCH_IDS = ['drum_mag', 'vamp_rounds'] as const;
export const FUSION_RESEARCH_IDS = ['flash_breaker', 'inferno_hammer'] as const;
export const PERK_RESEARCH_IDS = [...REGULAR_RESEARCH_IDS, ...FUSION_RESEARCH_IDS];

export function isPerkResearchId(id: unknown): id is PerkResearchId {
  return PERK_RESEARCH_IDS.some((candidate) => candidate === id);
}

export function getAvailablePerkResearch(
  setup: ResearchRunSetup | undefined,
  owned: PerkId[],
  used?: Partial<Record<PerkResearchId, true>>,
): PerkResearchId[] {
  if (!setup) return [];
  return PERK_RESEARCH_IDS.filter(
    (id) => (id === setup.regular || id === setup.fusion) && owned.includes(id) && !used?.[id],
  );
}
