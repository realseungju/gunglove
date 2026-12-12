import { describe, expect, it } from 'vitest';
import { choosePlayerBotPlan, makeRng, PLAYER_BOT_KNOWLEDGE, PLAYER_BOT_STYLES, simulateStrategy, simulateTowerBosses, type BotStrategy } from './bot';
import { canAffordMoveAt, createEnemy, createPlayer } from './engine';
import { createZeroGymLevels } from './meta';
import { MOVES } from './moves';
import { getTowerFloorConfig } from './tower';
import type { MoveId, PlannedBeat } from './types';

describe('GUNGLOVE 5-round Arena of Legends autoplay balance bot', () => {
  it('prints 200-run 5-round balance table across 4 strategies + Leagues 4-6 + Tower Super-Bosses', () => {
    const strategies: BotStrategy[] = [
      'cross_slip_cheese',
      'jab_combo',
      'infighter',
      'smart_reader',
    ];
    const reports = strategies.map((s) => simulateStrategy(s, 200, 100));

    console.log('\n=== 5-ROUND ARENA AUTOPLAY REPORT (200 runs each) ===');
    for (const r of reports) {
      const rounds = r.roundWinRates
        .map((w, idx) => `R${idx + 1}:${String(w).padStart(5)}%`)
        .join(' ');
      console.log(
        `${r.strategy.padEnd(18)} | Clear:${String(r.clearRate).padStart(5)}% | ${rounds} | AvgTurns:${r.avgTurns}`,
      );
    }

    for (const r of reports) {
      expect(r.avgTurns).toBeGreaterThan(0);
      expect(r.avgTurns).toBeLessThan(120);
    }

    const westernReport = simulateStrategy('smart_reader', 200, 100, 'western');
    const legendReport = simulateStrategy('smart_reader', 200, 100, 'legends');

    const midGym = { jab: 2, cross: 1, upper: 1, hook: 2, step_in: 1, backstep: 1, slip: 1 };
    const maxGym = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 };
    const midArena = simulateStrategy('smart_reader', 200, 100, 'arena', midGym);
    const maxArena = simulateStrategy('smart_reader', 200, 100, 'arena', maxGym);
    const maxWestern = simulateStrategy('smart_reader', 200, 100, 'western', maxGym);
    const maxLegends = simulateStrategy('smart_reader', 200, 100, 'legends', maxGym);
    const maxMartial = simulateStrategy('smart_reader', 100, 100, 'martial', maxGym);
    const maxCyber = simulateStrategy('smart_reader', 100, 100, 'cyber', maxGym);
    const maxMythic = simulateStrategy('smart_reader', 100, 100, 'mythic', maxGym);
    const fmt = (label: string, rep: typeof midArena, prefix = 'R') =>
      `${label.padEnd(18)} | Clear:${String(rep.clearRate).padStart(5)}% | ${rep.roundWinRates
        .map((w, idx) => `${prefix}${idx + 1}:${String(w).padStart(5)}%`)
        .join(' ')} | AvgTurns:${rep.avgTurns}`;
    console.log(fmt('western/lv0', westernReport, 'W'));
    console.log(fmt('legends/lv0', legendReport, 'L'));
    console.log(fmt('arena/gym-mid', midArena, 'R'));
    console.log(fmt('arena/gym-max', maxArena, 'R'));
    console.log(fmt('western/gym-max', maxWestern, 'W'));
    console.log(fmt('legends/gym-max', maxLegends, 'L'));
    console.log(fmt('martial/gym-max', maxMartial, 'M'));
    console.log(fmt('cyber/gym-max', maxCyber, 'C'));
    console.log(fmt('mythic/gym-max', maxMythic, 'Y'));

    const towerBosses = simulateTowerBosses(80, maxGym);
    console.log('\n=== ASCENSION TOWER 7 SUPER-BOSSES (80 runs each, MaxGym + 5 Perks, Checkpoint HP) ===');
    for (const tb of towerBosses) {
      console.log(
        `${String(tb.floor + 'F').padEnd(5)} ${tb.name.padEnd(16)} | Win:${String(tb.winRate).padStart(5)}% | AvgTurns:${tb.avgTurns}`,
      );
      expect(tb.avgTurns).toBeGreaterThan(0);
    }

    const tankTowerBosses = simulateTowerBosses(
      80,
      maxGym,
      ['godslayer_rail', 'phase_step', 'railgun_cannon', 'phantom_counter', 'speed_demon'],
      ['relic_ali', 'relic_omega', 'relic_emperor'],
      80,
    );
    console.log('\n=== FULL MYTHIC RIGHT-STRAIGHT BUILD (80 HP + 3 Relics) TOWER SUPER-BOSSES ===');
    for (const tb of tankTowerBosses) {
      console.log(
        `${String(tb.floor + 'F').padEnd(5)} ${tb.name.padEnd(16)} | Win:${String(tb.winRate).padStart(5)}% | AvgTurns:${tb.avgTurns}`,
      );
      expect(tb.avgTurns).toBeGreaterThan(0);
    }

    const abyssLv0 = simulateTowerBosses(
      80,
      maxGym,
      ['godslayer_rail', 'phase_step', 'railgun_cannon', 'phantom_counter', 'speed_demon'],
      ['relic_ali', 'relic_omega', 'relic_emperor'],
      90,
      [110, 120, 130, 140, 150],
    );
    const abyssLv5 = simulateTowerBosses(
      80,
      maxGym,
      ['godslayer_rail', 'phase_step', 'railgun_cannon', 'phantom_counter', 'speed_demon'],
      ['relic_ali', 'relic_omega', 'relic_emperor'],
      110,
      [110, 120, 130, 140, 150],
      { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
    );
    console.log('\n=== ABYSS STAIRCASE 110F~150F GATEKEEPERS (Transcendent Gym Lv0 vs Lv5) ===');
    for (let i = 0; i < abyssLv0.length; i++) {
      console.log(
        `${String(abyssLv0[i].floor + 'F').padEnd(5)} ${abyssLv0[i].name.padEnd(16)} | Lv0:${String(abyssLv0[i].winRate).padStart(5)}% (${abyssLv0[i].avgTurns}t) | Lv5:${String(abyssLv5[i].winRate).padStart(5)}% (${abyssLv5[i].avgTurns}t)`,
      );
      expect(abyssLv0[i].avgTurns).toBeGreaterThan(0);
      expect(abyssLv5[i].avgTurns).toBeGreaterThan(0);
    }

    const abyssBrawler = simulateTowerBosses(
      80,
      maxGym,
      ['shield_eater', 'inferno_hammer', 'gunboxing_sonata', 'phantom_counter', 'iron_champ'],
      ['relic_ali', 'relic_lubu', 'relic_asura'],
      110,
      [130, 140, 150],
      { iron_heart: 5, power_break: 5, od_core: 5, lucky_gunslinger: 5, relic_resonance: 0 },
    );
    console.log('\n=== ABYSS 130F~150F COUNTER-BUILD (Hook/Brawler + Transcendent Lv5) ===');
    for (const tb of abyssBrawler) {
      console.log(
        `${String(tb.floor + 'F').padEnd(5)} ${tb.name.padEnd(16)} | Win:${String(tb.winRate).padStart(5)}% (${tb.avgTurns}t)`,
      );
      expect(tb.avgTurns).toBeGreaterThan(0);
    }

    expect(maxArena.clearRate).toBeGreaterThanOrEqual(midArena.clearRate);
    expect(westernReport.avgTurns).toBeGreaterThan(0);
    expect(legendReport.avgTurns).toBeGreaterThan(0);
  }, 20_000);
});

describe('Abyss gatekeepers with matched combat conditions', () => {
  it('measures the Ramses outboxing and Bahamut scale-shatter strategies on paired seeds', () => {
    const runs = 240;
    // Use a separate seed sequence from the existing 80-run balance sample.
    const seedOffset = 20_261_211;
    const floors = [140, 150];
    const gym = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 } as const;
    const perks = ['pierce_scope', 'shield_eater', 'inferno_hammer', 'phantom_counter', 'gunboxing_sonata'] as const;
    const relics = ['relic_ali', 'relic_lubu', 'relic_creator'] as const;
    const maxHp = 110;

    const comparisons = [0, 5].flatMap((level) => {
      const upgrades = {
        iron_heart: level,
        power_break: level,
        od_core: level,
        lucky_gunslinger: level,
        relic_resonance: 0,
      };
      const simulate = (strategy: 'smart_reader' | 'realm_counter') =>
        simulateTowerBosses(runs, gym, [...perks], [...relics], maxHp, floors, upgrades, { strategy, seedOffset });

      const baseline = simulate('smart_reader');
      const counter = simulate('realm_counter');
      expect(baseline.map((report) => report.floor)).toEqual(floors);
      expect(counter.map((report) => report.floor)).toEqual(floors);
      return counter.map((report, index) => ({
        floor: report.floor,
        level,
        baseline: baseline[index],
        counter: report,
      }));
    });

    for (const { floor, level, baseline, counter } of comparisons) {
      console.log(`Gatekeeper ${floor}F Lv${level} (${runs} paired seeds): ${JSON.stringify({ baseline, counter })}`);
      if (floor === 140) {
        expect(counter.tactics.desertAimHits).toBeGreaterThan(baseline.tactics.desertAimHits);
        expect(counter.tactics.sandErosions).toBeLessThan(baseline.tactics.sandErosions);
      } else {
        expect(counter.tactics.scaleShatters).toBeGreaterThan(baseline.tactics.scaleShatters);
        expect(counter.tactics.followUpUpperHits).toBeGreaterThan(baseline.tactics.followUpUpperHits);
      }
    }
  });
});

describe('player-style tower bots', () => {
  const gym = createZeroGymLevels();
  const player = { ...createPlayer([]), pos: 1 };
  const enemy = { ...createEnemy(getTowerFloorConfig(200).archetype), pos: 4 };
  const styles = ['pressure', 'outbox', 'counter'] as const;

  it('does not change choices when hidden moves and unread feints change behind the same tells', () => {
    const display: PlannedBeat[] = [
      { move: 'jab', hidden: true, hintKind: 'fast' },
      { move: 'upper', displayMove: 'backstep', isFeint: true },
      { move: 'cross', hidden: true },
    ];
    const alternative: PlannedBeat[] = [
      { ...display[0], move: 'slip' },
      { ...display[1], move: 'jab' },
      { ...display[2], move: 'hook' },
    ];
    for (const style of PLAYER_BOT_STYLES) {
      for (const seed of [261211, 398132, 582932]) {
        for (const knowledge of [undefined, 'unfamiliar', 'adaptive'] as const) {
          const plan = (beats: PlannedBeat[]) =>
            choosePlayerBotPlan(style, player, enemy, beats, gym, [], [], makeRng(seed), [], knowledge);
          expect(plan(display)).toEqual(plan(alternative));
        }
      }
    }
  });

  it('only reveals the actual masked action to the oracle without changing the enemy plan', () => {
    const enemyPlan: PlannedBeat[] = [
      { move: 'origin_counter_jab', displayMove: 'guard', isFeint: true, hidden: true },
    ];
    const atTwoSpaces = { ...enemy, pos: player.pos + 2 };
    const plans = PLAYER_BOT_KNOWLEDGE.map(knowledge => choosePlayerBotPlan(
      'reader', player, atTwoSpaces, enemyPlan, gym, [], [], makeRng(261_211), [], knowledge,
    ));
    expect(plans[0]).toEqual(plans[1]);
    expect(plans[2]).toEqual(['backstep']);
    expect(enemyPlan[0]).toEqual({ move: 'origin_counter_jab', displayMove: 'guard', isFeint: true, hidden: true });
  });

  it('uses selectable moves that are affordable and unlocked on each planning beat', () => {
    const shortOnAmmo = { ...player, ammo: 0 };
    const locked = { ...enemy, hackedMove: 'jab' as const, abyssLockedMove: 'hook' as const };
    const enemyPlan: PlannedBeat[] = [{ move: 'jab' }, { move: 'hook', hidden: true }, { move: 'cross' }];
    for (const style of PLAYER_BOT_STYLES) {
      const plan = choosePlayerBotPlan(style, shortOnAmmo, locked, enemyPlan, gym, [], [], makeRng(261211));
      expect(plan).toHaveLength(3);
      const queued: MoveId[] = [];
      for (const move of plan) {
        expect(MOVES[move].playerSelectable).toBe(true);
        expect([locked.hackedMove, locked.abyssLockedMove]).not.toContain(move);
        expect(canAffordMoveAt(0, shortOnAmmo.maxAmmo, queued, move, enemyPlan, gym)).toBe(true);
        queued.push(move);
      }
    }
  });

  it('produces more than one opening per style and reads shown pressure differently', () => {
    const hidden: PlannedBeat[] = Array.from({ length: 3 }, () => ({ move: 'jab', hidden: true }));
    const shown: PlannedBeat[] = hidden.map(beat => ({ ...beat, hidden: false }));
    const plans = (style: typeof styles[number], enemyPlan: PlannedBeat[]) => Array.from(
      { length: 40 },
      (_, index) => choosePlayerBotPlan(style, player, enemy, enemyPlan, gym, [], [], makeRng(261211 + index * 7919)),
    );
    for (const style of styles) {
      expect(new Set(plans(style, shown).map(plan => plan.join(','))).size).toBeGreaterThan(1);
    }
    const opensWithSlip = (enemyPlan: PlannedBeat[]) => plans('counter', enemyPlan).filter(plan => plan[0] === 'slip').length;
    expect(opensWithSlip(shown)).toBeGreaterThan(opensWithSlip(hidden));
    expect(plans('pressure', shown).filter(plan => plan[0] === 'jab').length).toBeGreaterThan(
      plans('counter', shown).filter(plan => plan[0] === 'jab').length,
    );
  });

  it('conserves low ammo and picks planned combos according to play style', () => {
    const nearby = { ...enemy, pos: 3 };
    const safe: PlannedBeat[] = [{ move: 'guard' }, { move: 'guard' }, { move: 'guard' }];
    const seeds = Array.from({ length: 30 }, (_, index) => 261_211 + index * 7_919);
    const plans = (style: 'careful' | 'combo' | 'rookie', ammo: number) => seeds.map(seed =>
      choosePlayerBotPlan(style, { ...player, ammo }, nearby, safe, gym, [], [], makeRng(seed)));
    const retreats = (style: 'careful' | 'combo', ammo: number) => plans(style, ammo)
      .filter(plan => plan[0] === 'backstep').length;
    expect(retreats('careful', 2)).toBeGreaterThan(retreats('careful', 4));
    expect(retreats('careful', 2)).toBeGreaterThan(retreats('combo', 2));

    const chains = (style: 'combo' | 'rookie') => plans(style, 4).filter(plan =>
      plan.some((move, index) => (move === 'jab' && ['cross', 'upper', 'hook'].includes(plan[index + 1]))
        || (move === 'hook' && plan[index + 1] === 'upper'))).length;
    expect(chains('combo')).toBeGreaterThan(chains('rookie'));
  });

  it('reads the standing jab and uses Metatron’s displayed interruption and recovery windows', () => {
    const read = (at: typeof enemy, move: MoveId) => choosePlayerBotPlan(
      'reader', player, at, [{ move }], gym, [], [], makeRng(261_211),
    )[0];
    expect(read({ ...enemy, pos: 3 }, 'origin_counter_jab')).toBe('backstep');
    expect(read(enemy, 'origin_counter_jab')).toBe('cross');

    const metatron = { ...createEnemy(getTowerFloorConfig(190).archetype), pos: 4 };
    expect(read(metatron, 'judgment_ray')).toBe('jab');
    expect(read({ ...metatron, metatronAftershock: true, shield: 2 }, 'guard')).toBe('hook');
  });
});
