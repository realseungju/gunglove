import { parseArgs } from 'node:util';
import { PLAYER_BOT_STYLES, type PlayerBotStyle } from '../src/game/bot';
import { createZeroTranscendentLevels } from '../src/game/meta';
import { simulateTowerRun, type TowerRunOptions } from '../src/game/towerRun';
import type { MoveId } from '../src/game/types';

type Scenario = Omit<TowerRunOptions, 'playerStyle' | 'observeTurn'>;

const advanced: Scenario = {
  startFloor: 181, endFloor: 200, startHp: 124,
  perks: ['phase_step', 'gunboxing_sonata', 'shield_eater', 'phantom_counter', 'inferno_hammer'],
  equippedRelic: 'relic_ali', absorbedRelics: ['relic_creator', 'relic_omega'],
  gym: { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 },
  transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
};

const scenarios = {
  early: {
    startFloor: 31, endFloor: 40, startHp: 36, perks: ['drum_mag', 'vamp_rounds'],
    equippedRelic: 'relic_king', absorbedRelics: [],
    gym: { jab: 2, cross: 2, upper: 2, hook: 2, step_in: 2, backstep: 2, slip: 2 },
    transcendence: createZeroTranscendentLevels(),
  },
  ascension: {
    startFloor: 91, endFloor: 100, startHp: 88, perks: ['drum_mag', 'vamp_rounds', 'counter_gloves', 'iron_gloves'],
    equippedRelic: 'relic_chronos', absorbedRelics: [], gym: advanced.gym,
    transcendence: createZeroTranscendentLevels(),
  },
  gatekeepers: {
    ...advanced, startFloor: 131, endFloor: 150, startHp: 135,
    equippedRelic: 'relic_chronos', absorbedRelics: ['relic_creator', 'relic_omega'],
  },
  research: {
    ...advanced, startHp: 104, researchBalance: 'checkpoint',
    equippedRelic: 'relic_chronos', absorbedRelics: ['relic_creator', 'relic_omega'],
    perks: ['vamp_rounds', 'inferno_hammer', 'aegis_reflector', 'phase_step', 'pierce_scope'],
    researchRun: { regular: 'vamp_rounds', fusion: 'inferno_hammer' },
  },
  metatron: { ...advanced, startFloor: 190, endFloor: 190 },
  origin: {
    ...advanced, startFloor: 200, endFloor: 200, startHp: 145, allowOriginMercy: true,
    equippedRelic: 'relic_chronos', absorbedRelics: ['relic_creator', 'relic_omega'],
  },
} satisfies Record<string, Scenario>;

const scenarioNames = Object.keys(scenarios) as (keyof typeof scenarios)[];
const seedStride = 7_919;

function select<T extends string>(value: string | undefined, allowed: readonly T[], flag: string): T[] {
  if (value === undefined) return [...allowed];
  return [...new Set(value.split(',').map(name => {
    const match = allowed.find(candidate => candidate === name.trim());
    if (!match) throw new Error(`Unknown ${flag} entry "${name}". Choose from ${allowed.join(', ')}.`);
    return match;
  }))];
}

function integer(value: string | undefined, fallback: number, minimum: number, flag: string): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < minimum) {
    throw new Error(`${flag} requires an integer of at least ${minimum}.`);
  }
  return Number(value);
}

function check(scenario: Scenario, style: PlayerBotStyle, runs: number, seed: number) {
  const moves: Partial<Record<MoveId, number>> = {};
  const stops = new Map<number, number>();
  let reached = 0;
  let wins = 0;
  let unassisted = 0;
  let floorVisits = 0;
  let turns = 0;
  let hpLost = 0;
  let openings = 0;
  let followUps = 0;

  for (let i = 0; i < runs; i++) {
    const { arrivals } = simulateTowerRun({
      ...scenario,
      playerStyle: style,
      observeTurn: (_floor, plan, events) => {
        for (const move of plan) moves[move] = (moves[move] ?? 0) + 1;
        for (const event of events) {
          if (event.finaleOpening) openings++;
          if (event.finalePunish) followUps++;
        }
      },
    }, seed + i * seedStride, 'no-skip-heal');
    const lastFloor = [...arrivals.keys()].at(-1)!;
    const finish = arrivals.get(scenario.endFloor);
    if (finish) reached++;
    if (finish?.cleared) wins++;
    else stops.set(lastFloor, (stops.get(lastFloor) ?? 0) + 1);
    if (finish?.unassisted) unassisted++;
    for (const arrival of arrivals.values()) {
      floorVisits++;
      turns += arrival.turns;
      hpLost += arrival.hpLost;
    }
  }

  const mostStopped = [...stops].sort(([floorA, countA], [floorB, countB]) => countB - countA || floorA - floorB);
  return {
    style, reached, wins, unassisted: scenario.endFloor === 200 ? unassisted : null,
    floorVisits, avgTurns: Number((turns / floorVisits).toFixed(2)), avgHpLost: Number((hpLost / floorVisits).toFixed(2)),
    stops: mostStopped.map(([floor, count]) => ({ floor, count })),
    moves, openings, followUps,
  };
}

function main(): void {
  const { values } = parseArgs({
    options: {
      scenarios: { type: 'string' }, styles: { type: 'string' }, runs: { type: 'string' },
      seed: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log('node ./node_modules/vite-node/vite-node.mjs --script tools/check-bots.ts --scenarios origin,metatron --styles reader,combo --runs 120 --seed 261212 --json');
    console.log('Scenarios: ' + scenarioNames.join(', '));
    console.log('Styles: ' + PLAYER_BOT_STYLES.join(', '));
    return;
  }

  const selectedScenarios = select(values.scenarios, scenarioNames, '--scenarios');
  const styles = select(values.styles, PLAYER_BOT_STYLES, '--styles');
  const runs = integer(values.runs, 32, 1, '--runs');
  const seed = integer(values.seed, 261_212, 0, '--seed');
  const results = selectedScenarios.map(name => ({
    name, conditions: scenarios[name],
    bots: styles.map(style => check(scenarios[name], style, runs, seed)),
  }));
  if (values.json) {
    console.log(JSON.stringify({ runs, seed, seedStride, results }, null, 2));
    return;
  }

  for (const { name, conditions, bots } of results) {
    console.log(`\n${name} · ${conditions.startFloor}~${conditions.endFloor}F · HP ${conditions.startHp} · ${runs}판 · 시드 ${seed}`);
    console.table(bots.map(({ style, reached, wins, unassisted, avgTurns, avgHpLost, stops, moves, openings, followUps }) => ({
      style, reached, wins, unassisted, avgTurns, avgHpLost,
      stoppedAt: stops[0] ? `${stops[0].floor}F · ${stops[0].count}` : '—',
      mostUsed: Object.entries(moves).sort(([, a], [, b]) => b - a).slice(0, 2).map(([move]) => move).join(', '),
      followUp: openings ? `${followUps}/${openings}` : '—',
    })));
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
