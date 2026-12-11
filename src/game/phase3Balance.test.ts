import { expect, it } from 'vitest';
import { simulateTowerBosses } from './bot';
import { simulateTowerRun } from './towerRun';

it('measures the 160F, 170F, and 180F gatekeepers with matched equipment and seeds', () => {
  const floors = [160, 170, 180];
  const gym = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 } as const;
  const perks = ['phase_step', 'gunboxing_sonata', 'shield_eater', 'phantom_counter', 'inferno_hammer'] as const;
  const relics = ['relic_ali', 'relic_creator', 'relic_lubu'] as const;
  for (const level of [0, 5]) {
    const upgrades = { iron_heart: level, power_break: level, od_core: level, lucky_gunslinger: level, relic_resonance: 0 };
    for (const strategy of ['smart_reader', 'realm_counter'] as const) {
      const results = simulateTowerBosses(240, gym, [...perks], [...relics], 135, floors, upgrades, {
        strategy, seedOffset: 20_261_291,
      });
      expect(results.map((result) => result.floor)).toEqual(floors);
      for (const result of results) {
        expect(result.wins).toBeGreaterThan(0);
        expect(result.wins).toBeLessThan(240);
        expect(result.tactics.interrupts).toBeGreaterThan(0);
        if (strategy === 'realm_counter') expect(result.tactics.realmCounterHits).toBeGreaterThan(0);
      }
      console.log(JSON.stringify({ level, strategy, results: results.map(({ floor, wins, winRate, avgTurns, tactics }) => ({
        floor, wins, winRate, avgTurns, interrupts: tactics.interrupts, realmCounterHits: tactics.realmCounterHits,
      })) }));
    }
  }
});


it('checks sequential arrivals through the three new checkpoint routes', () => {
  const runs = 80;
  for (const [startFloor, endFloor] of [[151, 160], [161, 170], [171, 180], [151, 180]]) {
    const results = Array.from({ length: runs }, (_, index) => simulateTowerRun({
      startFloor, endFloor, startHp: 150,
      perks: ['aegis_reflector', 'phase_step', 'shield_eater', 'phantom_counter', 'gunboxing_sonata'],
      equippedRelic: 'relic_chronos',
      absorbedRelics: ['relic_creator', 'relic_lubu'],
      gym: { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 },
      transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
    }, 18_000_291 + index * 7_919, 'no-skip-heal'));
    const arrivals = results.flatMap((result) => result.arrivals.get(endFloor) ?? []);
    console.log(JSON.stringify({
      startFloor, endFloor, runs, reached: arrivals.length, won: arrivals.filter((arrival) => arrival.cleared).length,
      furthest: Math.max(...results.map((result) => Math.max(...result.arrivals.keys()))),
    }));
    expect(results.every((result) => result.arrivals.get(startFloor)?.hp === 150)).toBe(true);
    expect(arrivals.length).toBeGreaterThan(0);
  }
});
