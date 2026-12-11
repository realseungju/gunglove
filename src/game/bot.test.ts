import { describe, expect, it } from 'vitest';
import { simulateStrategy, simulateTowerBosses, type BotStrategy } from './bot';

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
  });
});
