import { parseArgs } from 'node:util';
import { PLAYER_BOT_KNOWLEDGE, PLAYER_BOT_STYLES } from '../src/game/bot';
import { getTowerFloorConfig } from '../src/game/tower';
import { simulateTowerRun } from '../src/game/towerRun';
import type { BeatEvent } from '../src/game/types';
import { BOT_LOADOUT_CHECK_LEVELS, BOT_LOADOUT_CHECK_SEED, BOT_LOADOUT_SEED_STRIDE, getBotLoadout } from './bot-loadouts';

const { values } = parseArgs({
  options: { runs: { type: 'string', default: '120' }, standard: { type: 'boolean' } },
});
const count = Number(values.runs);
if (!/^\d+$/.test(values.runs) || !Number.isSafeInteger(count) || count < 1) {
  throw new Error('--runs requires a positive integer.');
}
const researchBalance = values.standard ? undefined : 'relief';

function recordDamage(damage: Record<string, number>, events: readonly BeatEvent[]) {
  for (const event of events) {
    if (event.target !== 'player' || event.damage <= 0) continue;
    const key = event.type === 'move_locked' ? 'ark_repeat'
      : event.bonusTags.some(tag => tag.includes('5턴 서든데스')) ? 'sudden_death'
      : event.bonusTags.some(tag => tag.includes('용암 화상')) ? 'lava'
      : event.move;
    damage[key] = (damage[key] ?? 0) + event.damage;
  }
}

const scenarios = [
  { id: 'course', start: 181, end: 200 },
  { id: 'lancer182', start: 182, end: 182 },
  { id: 'lancer184', start: 184, end: 184 },
  { id: 'metatron', start: 190, end: 190 },
] as const;

const results = scenarios.map(scenario => {
  const floors = Array.from({ length: scenario.end - scenario.start + 1 }, (_, index) => {
    const { floor, archetype, mutators } = getTowerFloorConfig(scenario.start + index, undefined, researchBalance === 'relief');
    return { floor, name: archetype.name, enemyHp: archetype.maxHp, mutators };
  });
  const profiles = PLAYER_BOT_STYLES.flatMap(style => PLAYER_BOT_KNOWLEDGE.map(knowledge => {
    const { perks, relics: [equippedRelic, ...absorbedRelics] } = getBotLoadout(style);
    const runs = Array.from({ length: count }, (_, index) => {
      const seed = BOT_LOADOUT_CHECK_SEED + index * BOT_LOADOUT_SEED_STRIDE;
      const damage = new Map<number, Record<string, number>>();
      const { arrivals } = simulateTowerRun({
        ...BOT_LOADOUT_CHECK_LEVELS, startFloor: scenario.start, endFloor: scenario.end, startHp: 124,
        playerStyle: style, knowledge, perks, equippedRelic, absorbedRelics, researchBalance,
        allowOriginMercy: scenario.end === 200,
        observeTurn: (floor, _plan, events) => {
          const tally = damage.get(floor) ?? {};
          recordDamage(tally, events);
          damage.set(floor, tally);
        },
      }, seed, 'situational-analysis');
      return {
        seed,
        floors: [...arrivals.entries()].map(([floor, arrival]) => ({
          floor, startHp: arrival.hp, won: arrival.cleared, unassisted: arrival.unassisted,
          turns: arrival.turns, hpLost: arrival.hpLost, damage: damage.get(floor),
        })),
      };
    });
    return { style, knowledge, runs };
  }));
  return { ...scenario, floors, profiles };
});
console.log(JSON.stringify({
  count, seed: BOT_LOADOUT_CHECK_SEED, seedStride: BOT_LOADOUT_SEED_STRIDE,
  startHp: 124, standard: Boolean(values.standard), results,
}));
