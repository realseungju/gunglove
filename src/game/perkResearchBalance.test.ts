import { expect, it } from 'vitest';
import { makeRng, type PlayerBotStyle } from './bot';
import { getCheckpointStarterMaxHp } from './meta';
import { PERK_RESEARCH_IDS } from './perkResearch';
import { getAvailableFusions, PERKS, pickRandomPerks } from './perks';
import { simulateTowerRun, type TowerRunOptions } from './towerRun';
import type { PerkId, ResearchRunSetup } from './types';

const runs = 120;
const seeds = Array.from({ length: runs }, (_, index) => 26_122_550 + index * 7_919);
const styles: PlayerBotStyle[] = ['pressure', 'outbox', 'counter'];
const gym = { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 };
const transcendence = { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 };
const checkpointHp = getCheckpointStarterMaxHp(181) + transcendence.iron_heart * 4;
const shared: PerkId[] = ['aegis_reflector', 'phase_step', 'pierce_scope'];
const profiles: { perks: PerkId[]; research: ResearchRunSetup }[] = [
  { perks: ['drum_mag', 'flash_breaker', ...shared], research: { regular: 'drum_mag', fusion: 'flash_breaker' } },
  { perks: ['vamp_rounds', 'inferno_hammer', ...shared], research: { regular: 'vamp_rounds', fusion: 'inferno_hammer' } },
];
const average = (values: number[]) => values.length
  ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2))
  : null;

const scenarios = [
  { startFloor: 181, startHp: checkpointHp, name: 'checkpoint' },
  { startFloor: 181, startHp: 160, name: 'grown' },
  { startFloor: 200, startHp: 145, name: 'boss-control' },
] as const;

for (const { startFloor, startHp, name } of scenarios) {
  for (const playerStyle of styles) {
    it(`compares ${name} research with matched starts for ${playerStyle}`, () => {
      for (const { perks, research } of profiles) {
        const options: TowerRunOptions = {
          startFloor, endFloor: 200, startHp, perks, gym, transcendence, playerStyle,
          equippedRelic: 'relic_chronos', absorbedRelics: ['relic_creator', 'relic_omega'],
        };
        const run = (seed: number, researchRun?: ResearchRunSetup) =>
          simulateTowerRun({ ...options, researchRun }, seed, 'no-skip-heal').arrivals;
        const pairs = seeds.map((seed) => [run(seed), run(seed, research)] as const);
        const common = pairs.flatMap(([off, on]) => Array.from(off)
          .filter(([floor]) => on.has(floor))
          .map(([floor, arrival]) => [arrival, on.get(floor)!] as const));
        expect(pairs.every(([off, on]) => off.get(startFloor)?.hp === startHp && on.get(startFloor)?.hp === startHp)).toBe(true);
        expect(pairs.every(([off]) => Array.from(off.values()).every((floor) => floor.researchUsed.length === 0))).toBe(true);
        const summary = (variant: 0 | 1) => {
          const arrivals = pairs.flatMap((pair) => Array.from(pair[variant].values()));
          const finish = pairs.flatMap((pair) => pair[variant].get(200) ?? []);
          return {
            commonTurns: average(common.map((pair) => pair[variant].turns)),
            commonNetHpLost: average(common.map((pair) => pair[variant].hpLost)),
            arrivalHp200: average(finish.map((floor) => floor.hp)),
            reached190: pairs.filter((pair) => pair[variant].has(190)).length,
            cleared190: pairs.filter((pair) => pair[variant].get(190)?.cleared).length,
            reached200: finish.length,
            wins200WithRelic: finish.filter((floor) => floor.cleared).length,
            unassisted200: finish.filter((floor) => floor.unassisted).length,
            activations: Object.fromEntries(PERK_RESEARCH_IDS
              .filter((id) => perks.includes(id))
              .map((id) => [id, arrivals.filter((floor) => floor.researchUsed.includes(id)).length])),
          };
        };
        console.log(JSON.stringify({ name, playerStyle, research, startHp, runs, commonFloors: common.length, off: summary(0), on: summary(1) }));
      }
    }, 60_000);
  }
}

it('compares four starter picks with and without a reservation on the same draft seeds', () => {
  for (const fusion of ['flash_breaker', 'inferno_hammer'] as const) {
    const ingredients = PERKS[fusion].ingredients!;
    const reserved = ingredients[1];
    const draft = (seed: number, reservation?: PerkId) => {
      const owned: PerkId[] = [];
      for (let pick = 0; pick < 4; pick++) {
        const offered = pickRandomPerks(owned, 3, makeRng(seed + 223 * pick), !pick ? reservation : undefined);
        const chosen = offered.find((id) => ingredients.includes(id)) ?? offered[0];
        owned.push(chosen);
      }
      return { target: owned.includes(reserved), fusion: getAvailableFusions(owned).some((recipe) => recipe.result === fusion) };
    };
    const summary = (reservation?: PerkId) => {
      const results = seeds.map((seed) => draft(seed, reservation));
      return { target: results.filter((draft) => draft.target).length, fusionReady: results.filter((draft) => draft.fusion).length };
    };
    expect(summary(reserved).target).toBe(runs);
    console.log(JSON.stringify({ draft: fusion, reserved, runs, off: summary(), on: summary(reserved) }));
  }
});
