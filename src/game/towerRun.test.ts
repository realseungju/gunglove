import { expect, it } from 'vitest';
import { simulateTowerRun, type TowerRunOptions } from './towerRun';

const profile: Omit<TowerRunOptions, 'startFloor' | 'endFloor'> = {
  startHp: 135,
  perks: ['godslayer_rail', 'phase_step', 'railgun_cannon', 'phantom_counter', 'speed_demon'],
  equippedRelic: 'relic_ali',
  absorbedRelics: ['relic_lubu', 'relic_creator'],
  gym: { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 },
  transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
};

const scenarios = [
  { ...profile, startFloor: 101, endFloor: 150 },
  { ...profile, startFloor: 131, endFloor: 140 },
  {
    ...profile,
    startFloor: 141,
    endFloor: 150,
    perks: ['inferno_hammer', 'shield_eater', 'phantom_counter', 'gunboxing_sonata', 'phase_step'],
  },
  {
    ...profile,
    startFloor: 139,
    endFloor: 140,
    perks: ['godslayer_rail', 'railgun_cannon', 'phantom_counter', 'aegis_reflector', 'phase_step'],
    equippedRelic: 'relic_chronos',
    absorbedRelics: ['relic_ali', 'relic_creator'],
  },
  {
    ...profile,
    startFloor: 149,
    endFloor: 150,
    perks: ['inferno_hammer', 'shield_eater', 'phantom_counter', 'gunboxing_sonata', 'aegis_reflector'],
    equippedRelic: 'relic_chronos',
    absorbedRelics: ['relic_lubu', 'relic_creator'],
  },
] satisfies TowerRunOptions[];

const policies = [
  'legacy', 'no-skip-heal', 'opponent-analysis', 'analysis-with-recovery', 'situational-analysis',
] as const;

function mean(values: number[]) {
  return values.length > 0 ? Math.round(values.reduce((sum, value) => sum + value, 0) * 10 / values.length) / 10 : null;
}

it('compares corner rewards across paired tower runs and tracks gatekeeper arrival HP', () => {
  const count = 240;
  const evaluationSeed = 26_152_140;
  for (const scenario of scenarios) {
    const samples = policies.map((policy) =>
      Array.from({ length: count }, (_, index) => simulateTowerRun(scenario, evaluationSeed + index * 7_919, policy)),
    );
    for (const [policyIndex, policy] of policies.entries()) {
      const runs = samples[policyIndex];
      expect(runs.every((run) => run.arrivals.get(scenario.startFloor)?.hp === profile.startHp)).toBe(true);
      if (policy === 'legacy' || policy === 'no-skip-heal') {
        expect(runs.every((run) => run.opponentAnalyses === 0)).toBe(true);
      }
      const stops = new Map<number, number>();
      for (const run of runs) {
        const lastFloor = Math.max(...run.arrivals.keys());
        stops.set(lastFloor, (stops.get(lastFloor) ?? 0) + 1);
      }
      for (const floor of [140, 150]) {
        if (floor < scenario.startFloor || floor > scenario.endFloor) continue;
        const arrivals = runs.flatMap((run) => run.arrivals.get(floor) ?? []);
        const analyses = runs.reduce((sum, run) => sum + run.opponentAnalyses, 0);
        const alwaysAnalyze = policy === 'opponent-analysis' || policy === 'analysis-with-recovery';
        if (alwaysAnalyze && scenario.startFloor === floor - 1) {
          expect(analyses).toBe(arrivals.length);
          expect(analyses).toBeGreaterThan(0);
        }
        const paired = runs.flatMap((run, index) => {
          const current = run.arrivals.get(floor);
          const legacy = samples[0][index].arrivals.get(floor);
          return current && legacy ? [current.hp - legacy.hp] : [];
        });
        const clearChanges = runs.map((run, index) =>
          Number(run.arrivals.get(floor)?.cleared ?? false) -
          Number(samples[0][index].arrivals.get(floor)?.cleared ?? false),
        );
        console.log(JSON.stringify({
          startFloor: scenario.startFloor, floor, policy, runs: count,
          reached: arrivals.length, won: arrivals.filter((arrival) => arrival.cleared).length,
          hp: mean(arrivals.map((arrival) => arrival.hp)),
          maxHp: mean(arrivals.map((arrival) => arrival.maxHp)),
          pairedArrivals: paired.length, pairedHpDelta: mean(paired),
          analyses,
          clearGains: clearChanges.filter((change) => change > 0).length,
          clearLosses: clearChanges.filter((change) => change < 0).length,
          stops: Object.fromEntries(stops),
        }));
      }
    }
  }
}, 20_000);
