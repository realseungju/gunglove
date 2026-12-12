import { expect, it } from 'vitest';
import { type PlayerBotStyle } from './bot';
import { getCheckpointStarterMaxHp } from './meta';
import { isResearchBossFloor } from './perkResearch';
import { simulateTowerRun, type TowerRunOptions } from './towerRun';
import type { PerkId, ResearchRunSetup } from './types';

const styles: PlayerBotStyle[] = ['pressure', 'outbox', 'counter'];
const variants = ['existing', 'relief', 'checkpoint'] as const;
const gym = { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 };
const transcendence = { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 };
const startHp = getCheckpointStarterMaxHp(181) + transcendence.iron_heart * 4;
const shared: PerkId[] = ['aegis_reflector', 'phase_step', 'pierce_scope'];
const loadouts: { perks: PerkId[]; researchRun: ResearchRunSetup }[] = [
  { perks: ['drum_mag', 'flash_breaker', ...shared], researchRun: { regular: 'drum_mag', fusion: 'flash_breaker' } },
  { perks: ['vamp_rounds', 'inferno_hammer', ...shared], researchRun: { regular: 'vamp_rounds', fusion: 'inferno_hammer' } },
];
// Keep the full comparison reproducible without running it on every Pages build.
const seedCount = process.env.GUNGLOVE_FULL_RESEARCH_BENCH === '1' ? 120 : 12;
const seeds = Array.from({ length: seedCount }, (_, index) => 26_122_550 + index * 7_919);
const budget = 200;

type Course = ReturnType<typeof simulateTowerRun>['arrivals'];

function average(values: number[]): number | null {
  return values.length ? Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)) : null;
}

function playWithinBudget(options: TowerRunOptions, seed: number) {
  let spent = 0;
  let attempt = 0;
  let first: Course | undefined;
  const firstClear: Partial<Record<190 | 200, number>> = {};
  while (spent < budget && !firstClear[200]) {
    const floors = simulateTowerRun(options, seed + attempt * 7_251_571, 'no-skip-heal').arrivals;
    first ??= floors;
    for (const [floor, arrival] of floors) {
      if (isResearchBossFloor(floor) && arrival.cleared && spent + arrival.turns <= budget) {
        firstClear[floor] ??= spent + arrival.turns;
      }
      spent += arrival.turns;
    }
    attempt++;
  }
  return { first: first!, firstClear };
}

for (const playerStyle of styles) {
  it(`compares three research-course policies with matching seeds for ${playerStyle}`, () => {
    const cases = loadouts.flatMap(({ perks, researchRun }) => seeds.map((seed) => variants.map((researchBalance) =>
      playWithinBudget({
        startFloor: 181, endFloor: 200, startHp, perks, researchRun, gym, transcendence, playerStyle, researchBalance,
        equippedRelic: 'relic_chronos', absorbedRelics: ['relic_creator', 'relic_omega'],
      }, seed),
    )));
    const commonRegular = cases.flatMap((pair) => Array.from(pair[0].first.keys())
      .filter((floor) => !isResearchBossFloor(floor) && pair.every((result) => result.first.has(floor)))
      .map((floor) => pair.map((result) => result.first.get(floor)!.turns)));
    const sharedWins = (boss: 190 | 200) => cases.filter((pair) => pair.every((result) => result.firstClear[boss] !== undefined));
    const summary = variants.map((variant, index) => ({
      variant,
      regularTurns: average(commonRegular.map((turns) => turns[index])),
      boss: ([190, 200] as const).map((floor) => {
        const firstVisits = cases.flatMap((group) => group[index].first.get(floor) ?? []);
        const firstWins = firstVisits.filter((visit) => visit.cleared);
        const deadlineWins = cases.flatMap((group) => group[index].firstClear[floor] ?? []);
        const commonWins = sharedWins(floor);
        return {
          floor, firstReached: firstVisits.length, firstCleared: firstWins.length,
          within200Turns: deadlineWins.length,
          timeAmongClears: average(deadlineWins),
          sharedClears: commonWins.length,
          sharedClearTime: average(commonWins.map((pair) => pair[index].firstClear[floor]!)),
          bossTurnsOnFirstVisit: average(firstWins.map((visit) => visit.turns)),
        };
      }),
    }));
    console.log(JSON.stringify({ playerStyle, runs: cases.length, commonRegular: commonRegular.length, budget, summary }));
    expect(summary[2].regularTurns).toBe(summary[1].regularTurns);
    expect(cases.every(([existing, relief]) => [existing, relief].every(({ first }) =>
      Array.from(first.values()).every((arrival) => arrival.attempts === 1),
    ))).toBe(true);
    expect(cases.every((pair) => Array.from(pair[2].first).every(([floor, arrival]) =>
      arrival.attempts <= (isResearchBossFloor(floor) ? 5 : 1),
    ))).toBe(true);
  }, 90_000);
}
