import { describe, expect, it } from 'vitest';
import { createEnemyScoutState, planEnemyBeats } from './enemies';
import { applyRoundStartEffects, createEnemy, createPlayer, resolveExchange } from './engine';
import { createDefaultGymMeta, recordTowerProgress, TOWER_CHECKPOINTS } from './meta';
import { getTowerBossRelic, getTowerFloorConfig } from './tower';

describe('Abyss Staircase 151–180F', () => {
  it('connects all three ten-floor runs to the existing 150F clear and tracks relic rewards', () => {
    const oldClear = recordTowerProgress(createDefaultGymMeta(), 150).nextMeta;
    expect(oldClear.highestTowerFloor).toBe(151);
    expect(TOWER_CHECKPOINTS.slice(-3)).toEqual([151, 161, 171]);
    const regions = [[151, 160, 'frost', 'freyja'], [161, 170, 'casino', 'royal_flush'],
      [171, 180, 'abyss', 'dagon']] as const;
    for (const [first, last, realm, boss] of regions) {
      for (let floor: number = first; floor <= last; floor++) {
        const config = getTowerFloorConfig(floor);
        expect(config.floor).toBe(floor);
        expect(config.realm?.id).toBe(realm);
        expect(config.isSuperBoss).toBe(floor === last);
      }
      expect(getTowerFloorConfig(last).archetype.id).toBe(boss);
    }
    expect(getTowerFloorConfig(181).floor).toBe(180);
    let meta = oldClear;
    for (const [floor, relic] of [[160, 'relic_frost'], [180, 'relic_dagon']] as const) {
      expect(getTowerBossRelic(floor)).toBe(relic);
      const clear = recordTowerProgress(meta, floor, relic);
      expect(clear.earnedPt).toBe(5);
      expect(clear.nextMeta.unlockedRelics).toContain(relic);
      expect(recordTowerProgress(clear.nextMeta, floor, relic).earnedPt).toBe(3);
      meta = clear.nextMeta;
    }
  });

  it('builds frost with defensive moves, spends ammo on freeze, and thaws on a landed uppercut', () => {
    const player = { ...createPlayer(), pos: 1, ammo: 2 };
    const enemy = { ...createEnemy(getTowerFloorConfig(160).archetype), pos: 2 };
    const cold = resolveExchange(player, enemy, ['slip', 'backstep'], ['guard', 'guard'], [], undefined, () => 0.05,
      undefined, [], [], 160);
    expect(cold.player.frostStacks).toBe(2);
    expect(cold.player.ammo).toBe(1);
    const dodge = (frostStacks: number) => resolveExchange(
      { ...cold.player, frostStacks, hp: 60, maxHp: 60 }, cold.enemy,
      ['slip'], ['ice_lance'], [], undefined, () => 0.65, undefined, [], [], 160,
    );
    expect(dodge(0).events.some((event) => event.type === 'attack_dodged')).toBe(true);
    expect(dodge(2).events.some((event) => event.type === 'attack_dodged')).toBe(false);
    const thaw = resolveExchange(cold.player, cold.enemy, ['step_in', 'upper'], ['guard', 'guard'], [], undefined, () => 0.05,
      undefined, ['relic_frost'], [], 160);
    expect(thaw.player.frostStacks).toBe(0);
    const upper = thaw.events.find((event) => event.actor === 'player' && event.move === 'upper');
    expect(upper?.bonusTags).toEqual(expect.arrayContaining(['🔥 해동 +2!', '❄️ 서리 심장 +2!']));
  });

  it('collects casino tax on a critical hit and rewards a noncritical guard break', () => {
    const player = { ...createPlayer(), pos: 1, hp: 60, maxHp: 60 };
    const enemy = { ...createEnemy(getTowerFloorConfig(170).archetype), pos: 3 };
    const crit = resolveExchange(player, enemy, ['jab'], ['backstep'], [], undefined, () => 0.35,
      undefined, [], [], 170);
    expect(crit.enemy.casinoTax).toBe(true);
    expect(crit.events.some((event) => event.bonusTags.includes('🎰 딜러 세금 · 적 실드 +1'))).toBe(true);
    const counter = resolveExchange(crit.player, crit.enemy, ['hook'], ['loaded_chip'], [], undefined, () => 0.05,
      undefined, [], [], 170);
    expect(counter.enemy.casinoTax).toBe(false);
    expect(counter.events.some((event) => event.bonusTags.includes('🎰 딜러 세금 +2!'))).toBe(true);
    expect(counter.events.some((event) => event.bonusTags.includes('🃏 정타 +2!'))).toBe(true);
  });

  it('hides two beats, reveals all beats after a true dodge, and rotates the one-turn move lock', () => {
    const arch = getTowerFloorConfig(180).archetype;
    const player = { ...createPlayer(), pos: 1 };
    const enemy = { ...createEnemy(arch), pos: 3 };
    const plan = (turn: number, p = player, e = enemy) =>
      planEnemyBeats(arch, e, p, turn, () => 0.05, createEnemyScoutState(4));
    expect(plan(1).filter((beat) => beat.hidden)).toHaveLength(2);
    applyRoundStartEffects(player, enemy, [], ['relic_dagon']);
    expect(plan(1).filter((beat) => beat.hidden)).toHaveLength(1);
    const read = resolveExchange(player, enemy, ['slip', 'hook'], ['tentacle_lash', 'guard'], [], undefined, () => 0.05,
      undefined, [], [], 180);
    expect(read.enemy.abyssLockedMove).toBe('slip');
    expect(read.enemy.abyssInsight).toBe(true);
    expect(read.events.some((event) => event.bonusTags.includes('👁️ 심연 간파 +3!'))).toBe(true);
    expect(plan(2, read.player, read.enemy).filter((beat) => beat.hidden)).toHaveLength(0);
    const rotated = resolveExchange(read.player, read.enemy, ['backstep', 'slip'], ['guard', 'guard'], [], undefined, () => 0.05,
      undefined, [], [], 180);
    expect(rotated.enemy.abyssLockedMove).toBe('backstep');
    expect(rotated.events.some((event) => event.move === 'slip' && event.type === 'move_locked')).toBe(true);
    expect(plan(3, rotated.player, rotated.enemy).filter((beat) => beat.hidden)).toHaveLength(2);
  });
});
