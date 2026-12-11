import { expect, it } from 'vitest';
import { simulateTowerBosses } from './bot';
import { simulateTowerRun } from './towerRun';

const gym = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 } as const;
const perks = ['phase_step', 'gunboxing_sonata', 'shield_eater', 'phantom_counter', 'inferno_hammer'] as const;

it('compares the last two gatekeepers and Omega crit support with matched starts', () => {
  const runs = 240;
  for (const level of [0, 5]) {
    const upgrades = { iron_heart: level, power_break: level, od_core: level, lucky_gunslinger: level, relic_resonance: 0 };
    for (const set of ['frost', 'omega'] as const) {
      const relics = ['relic_ali', 'relic_creator', set === 'omega' ? 'relic_omega' : 'relic_frost'] as const;
      const results = simulateTowerBosses(runs, gym, [...perks], [...relics], 145, [190, 200], upgrades, {
        strategy: 'realm_counter', seedOffset: 26_122_003,
      });
      console.log(JSON.stringify({ level, set, runs, results: results.map(({ floor, wins, winRate, avgTurns, tactics }) => ({
        floor, wins, winRate, avgTurns, criticalFinishes: tactics.criticalFinishes, sealBlocks: tactics.sealBlocks,
      })) }));
      expect(results.map((result) => result.floor)).toEqual([190, 200]);
      expect(results[0].tactics.criticalFinishes).toBe(results[0].wins);
      for (const result of results) {
        expect(result.wins).toBeGreaterThan(0);
        expect(result.wins).toBeLessThan(runs);
      }
    }
  }
});

it('checks late checkpoint continuation and the full 181–200F climb', () => {
  const runs = 80;
  const profiles = [[181, 190], [191, 200], [181, 200]];
  for (const [startFloor, endFloor] of profiles) {
    const results = Array.from({ length: runs }, (_, index) => simulateTowerRun({
      startFloor, endFloor, startHp: 160, perks: ['aegis_reflector', ...perks.slice(0, 4)],
      equippedRelic: 'relic_chronos', absorbedRelics: ['relic_creator', 'relic_omega'], gym,
      transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
    }, 18_000_291 + index * 7919, 'no-skip-heal'));
    const arrivals = results.flatMap((result) => result.arrivals.get(endFloor) ?? []);
    expect(results.every((result) => result.arrivals.get(startFloor)?.hp === 160)).toBe(true);
    expect(arrivals.some((arrival) => arrival.cleared)).toBe(true);
    console.log(JSON.stringify({ startFloor, endFloor, runs, reached: arrivals.length,
      won: arrivals.filter((arrival) => arrival.cleared).length }));
  }
});
