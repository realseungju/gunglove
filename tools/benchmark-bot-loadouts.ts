import { parseArgs } from 'node:util';
import { PLAYER_BOT_KNOWLEDGE, PLAYER_BOT_STYLES, type PlayerBotKnowledge, type PlayerBotStyle } from '../src/game/bot';
import { PERKS } from '../src/game/perks';
import { RELICS } from '../src/game/relics';
import { getTowerBossRelic } from '../src/game/tower';
import { simulateTowerRun, type TowerRunOptions } from '../src/game/towerRun';
import type { MoveId } from '../src/game/types';
import { getBotLoadout, LOADOUT_CANDIDATES, type BotLoadout } from './bot-loadouts';

const fights = [
  { id: 'ramses', start: 140, end: 140, hp: 135 },
  { id: 'bahamut', start: 150, end: 150, hp: 135 },
  { id: 'metatron', start: 190, end: 190, hp: 104 },
  { id: 'origin', start: 200, end: 200, hp: 124 },
  { id: 'gauntlet', start: 181, end: 200, hp: 124 },
] as const;
type Fight = typeof fights[number];
const seedStride = 7_919;
const conditions = {
  gym: { jab: 4, cross: 4, upper: 4, hook: 4, step_in: 3, backstep: 3, slip: 3 },
  transcendence: { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 1 },
} satisfies Pick<TowerRunOptions, 'gym' | 'transcendence'>;

function check(fight: Fight, style: PlayerBotStyle, loadout: BotLoadout, knowledge: PlayerBotKnowledge, count: number, seed: number) {
  const [equippedRelic, ...absorbedRelics] = loadout.relics;
  const moves: Partial<Record<MoveId, number>> = {};
  const stops: Partial<Record<number, number>> = {};
  let openings = 0;
  let followUps = 0;
  let ramsesCuts = 0;
  let dragonBreaks = 0;
  let dragonUppercuts = 0;
  let dragonBreathHits = 0;
  let dragonTailHits = 0;
  let visits = 0;
  let allTurns = 0;
  let allHpLost = 0;
  const runs = Array.from({ length: count }, (_, index) => {
    const runSeed = seed + index * seedStride;
    const { arrivals } = simulateTowerRun({
      ...conditions, startFloor: fight.start, endFloor: fight.end, startHp: fight.hp,
      playerStyle: style, knowledge, perks: loadout.perks, equippedRelic, absorbedRelics,
      researchBalance: fight.id === 'gauntlet' ? 'relief' : undefined,
      allowOriginMercy: fight.end === 200,
      observeTurn: (_floor, plan, events) => {
        for (const move of plan) moves[move] = (moves[move] ?? 0) + 1;
        for (const event of events) {
          if (event.finaleOpening) openings++;
          if (event.finalePunish) followUps++;
          if (event.actor === 'enemy' && event.type === 'attack_hit') {
            if (event.move === 'dragon_breath') dragonBreathHits++;
            if (event.move === 'tail_whip') dragonTailHits++;
          }
          if (event.bonusTags.some(tag => tag.includes('붕대 견인 절단'))) ramsesCuts++;
          if (event.bonusTags.some(tag => tag.includes('용린 폭발 +6'))) dragonBreaks++;
          if (event.bonusTags.some(tag => tag.includes('용린 핵 직격'))) dragonUppercuts++;
        }
      },
    }, runSeed, 'situational-analysis');
    const finish = arrivals.get(fight.end);
    const lastFloor = [...arrivals.keys()].at(-1)!;
    if (!finish?.cleared) stops[lastFloor] = (stops[lastFloor] ?? 0) + 1;
    for (const arrival of arrivals.values()) {
      visits++;
      allTurns += arrival.turns;
      allHpLost += arrival.hpLost;
    }
    return {
      seed: runSeed, lastFloor, reached: Boolean(finish), won: Boolean(finish?.cleared),
      unassisted: Boolean(finish?.unassisted), arrivalHp: finish?.hp ?? null,
      turns: finish?.turns ?? null, hpLost: finish?.hpLost ?? null,
    };
  });
  const won = runs.filter(run => run.won);
  return {
    reached: runs.filter(run => run.reached).length, wins: won.length,
    unassisted: runs.filter(run => run.unassisted).length,
    winningTurns: won.reduce((total, run) => total + (run.turns ?? 0), 0),
    winningHpLost: won.reduce((total, run) => total + (run.hpLost ?? 0), 0),
    visits, allTurns, allHpLost, openings, followUps, ramsesCuts, dragonBreaks, dragonUppercuts, dragonBreathHits, dragonTailHits,
    stops, moves, runs,
  };
}

function rankLoadouts(style: PlayerBotStyle, count: number, seed: number) {
  const candidates = LOADOUT_CANDIDATES[style];
  return candidates.perks.flatMap((perks, perkIndex) => candidates.relics.map((relics, relicIndex) => {
    const materials = perks.flatMap(perk => PERKS[perk].ingredients ?? [perk]);
    if (new Set(materials).size !== materials.length) throw new Error('Conflicting reward picks for ' + style);
    const available = [50, 70, 100, 120].map(getTowerBossRelic);
    if (new Set(relics).size !== relics.length || !relics.slice(1).every(relic => available.includes(relic))) {
      throw new Error('Invalid absorbed relics for ' + style);
    }
    const loadout = { perks, relics };
    const results = fights.slice(0, 4).map(fight => check(fight, style, loadout, 'adaptive', count, seed));
    return {
      id: (perkIndex + 1) + '.' + (relicIndex + 1), loadout,
      wins: results.reduce((total, result) => total + result.wins, 0),
      originUnassisted: results[3].unassisted,
      hpLost: results.reduce((total, result) => total + result.allHpLost, 0),
      turns: results.reduce((total, result) => total + result.allTurns, 0),
    };
  })).sort((a, b) => b.wins - a.wins || b.originUnassisted - a.originUnassisted || a.hpLost - b.hpLost || a.turns - b.turns);
}

type Result = ReturnType<typeof check>;
function compare(before: Result, after: Result, key: 'won' | 'unassisted') {
  return after.runs.reduce((counts, run, index) => {
    if (run[key] && !before.runs[index][key]) counts.gained++;
    if (!run[key] && before.runs[index][key]) counts.lost++;
    return counts;
  }, { gained: 0, lost: 0 });
}

const { values } = parseArgs({
  options: {
    runs: { type: 'string', default: '120' },
    tune: { type: 'boolean' },
    'tune-runs': { type: 'string', default: '32' },
    seed: { type: 'string', default: '391213' },
    'tune-seed': { type: 'string', default: '261212' },
    json: { type: 'boolean' },
    'per-seed': { type: 'boolean' },
  },
});
function readInteger(value: string, min: number, flag: string) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < min) {
    throw new Error(flag + ' must be an integer of at least ' + min);
  }
  return Number(value);
}
const count = readInteger(values.runs, 1, '--runs');
const tuneCount = readInteger(values['tune-runs'], 1, '--tune-runs');
const seed = readInteger(values.seed, 0, '--seed');
const tuneSeed = readInteger(values['tune-seed'], 0, '--tune-seed');
if (values.tune && (seed - tuneSeed) % seedStride === 0 &&
    seed <= tuneSeed + (tuneCount - 1) * seedStride &&
    tuneSeed <= seed + (count - 1) * seedStride) throw new Error('Tuning and evaluation seeds overlap.');

const profiles = PLAYER_BOT_STYLES.map(style => {
  const ranking = values.tune ? rankLoadouts(style, tuneCount, tuneSeed) : undefined;
  const winner = ranking?.[0];
  const loadout = winner?.loadout ?? getBotLoadout(style);
  if (!values.json) {
    const label = winner ? winner.id + ' (' + winner.wins + '/' + (4 * tuneCount) + ' calibration wins)' : 'fixed preset';
    console.log('\n' + style + ' | ' + label);
    console.log(loadout.relics.map(id => RELICS[id].name).join(', '));
    console.log(loadout.perks.map(id => PERKS[id].name).join(', '));
  }
  const results = fights.map(fight => {
    const [unfamiliar, adaptive, oracle] = PLAYER_BOT_KNOWLEDGE.map(knowledge =>
      check(fight, style, loadout, knowledge, count, seed));
    if (!values.json) {
      console.table(Object.fromEntries([unfamiliar, adaptive, oracle].map((result, index) => [
        fight.id + ' ' + PLAYER_BOT_KNOWLEDGE[index],
        { reach: result.reached, wins: result.wins, unassisted: result.unassisted,
          turns: (result.allTurns / result.visits).toFixed(1), hpLost: (result.allHpLost / result.visits).toFixed(1),
          openings: result.openings, followUps: result.followUps },
      ])));
    }
    const paired = {
      adaptiveVsUnfamiliar: compare(unfamiliar, adaptive, 'won'),
      oracleVsAdaptive: compare(adaptive, oracle, 'won'),
      adaptiveUnassisted: compare(unfamiliar, adaptive, 'unassisted'),
      oracleUnassisted: compare(adaptive, oracle, 'unassisted'),
    };
    const summaries = Object.fromEntries([unfamiliar, adaptive, oracle].map(({ runs, ...totals }, index) => [
      PLAYER_BOT_KNOWLEDGE[index], values['per-seed'] ? { ...totals, runs } : totals,
    ]));
    return { fight: fight.id, paired, summaries };
  });
  return { style, loadout, ranking, results };
});
if (values.json) console.log(JSON.stringify({
  seed, seedStride, count, calibration: values.tune ? { seed: tuneSeed, count: tuneCount } : null,
  conditions, fights, profiles,
}, null, 2));
