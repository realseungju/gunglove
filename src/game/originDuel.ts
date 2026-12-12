import type { FighterState, MoveId } from './types';

export const ORIGIN_DUEL_FLOOR = 200;
export const ORIGIN_DUEL_NAME = '초대의 플레이어';
export const ORIGIN_DUEL_ACCENT = '#38bdf8';
export const ORIGIN_DUEL_OFFER = '기회 한 번 줄까?';
export const ORIGIN_UNASSISTED_TITLE = '한 번의 링';
export const ORIGIN_UNASSISTED_PT = 5;
export const ORIGIN_DUEL_ATTACK_BONUS = 8;

export function getOriginClosingPressure(
  openingHp: Pick<FighterState, 'hp' | 'maxHp'>,
  player: Pick<FighterState, 'originMercyUsed' | 'relicChronosUsed'>,
): number {
  return openingHp.hp <= Math.ceil(openingHp.maxHp / 2) && !player.originMercyUsed && !player.relicChronosUsed
    ? 5
    : 0;
}
export const ORIGIN_DUEL_COUNTER_BONUS = 5;
export const ORIGIN_DISTANCE_PUNISH_BONUS = 6;
export const ORIGIN_COUNTER_JAB_COOLDOWN = 6;
export const ORIGIN_PLAYER_COUNTER_BONUS = 6;
export const ORIGIN_REPEAT_COUNTER_BONUS = 4;
export const ORIGIN_REPEAT_COUNTER_MIN_POWER = 3;

export const ORIGIN_ENDING = [
  '이제 나도 할 만큼 한 것 같다.',
  '너의 시간이다.',
  '초대의 플레이어가 오리진 건틀릿을 건넨다.',
] as const;

export const ORIGIN_DUEL_PATTERNS = [
  ['origin_jab', 'origin_jab', 'origin_jab'],
  ['slip', 'origin_jab', 'origin_counter'],
  ['origin_jab', 'slip', 'origin_counter'],
] as const satisfies readonly (readonly MoveId[])[];

export function getOriginDuelDialogue(turn: number): string | undefined {
  if (turn === 1) return '느린데?';
  if (turn === 2) return '그걸 누가 맞아';
  if (turn === 4) return '이런 조합은 못 봤지?';
  return undefined;
}
