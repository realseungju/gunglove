import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEnemyScoutState, planEnemyBeats, recordPlayerTurnForScout } from './enemies';
import { createEnemy, createPlayer, resolveExchange } from './engine';
import {
  clearActiveRun, createDefaultGymMeta, createZeroTranscendentLevels, isTrueEndingUnlocked, loadActiveRun, loadGymMeta,
  recordOriginDuelClear, recordTowerProgress, resolveActiveRelics, saveActiveRun, saveGymMeta, TOWER_CHECKPOINTS, type SavedRunSnapshot,
} from './meta';
import { ORIGIN_UNASSISTED_PT } from './originDuel';
import { getTowerBossRelic, getTowerFloorConfig } from './tower';

afterEach(() => vi.unstubAllGlobals());

describe('Abyss Staircase 181–200F', () => {
  it('unlocks the final checkpoints and records the ending only after beating 200F', () => {
    let meta = createDefaultGymMeta();
    expect(TOWER_CHECKPOINTS.slice(-2)).toEqual([181, 191]);
    for (const floor of [180, 190, 199]) {
      meta = recordTowerProgress(meta, floor).nextMeta;
      expect(meta.highestTowerFloor).toBe(floor + 1);
      expect(isTrueEndingUnlocked(meta)).toBe(false);
    }
    expect(getTowerFloorConfig(181).realm?.id).toBe('ark');
    expect(getTowerFloorConfig(190).archetype.id).toBe('metatron');
    expect(getTowerFloorConfig(191).realm?.id).toBe('void');
    expect(getTowerFloorConfig(200).archetype.id).toBe('origin');
    expect(getTowerFloorConfig(201).floor).toBe(200);
    const result = recordTowerProgress(meta, 200, getTowerBossRelic(200));
    expect(result.earnedPt).toBe(5);
    expect(isTrueEndingUnlocked(result.nextMeta)).toBe(true);
    expect(result.nextMeta.unlockedRelics).toContain('relic_origin');
    expect(recordTowerProgress(result.nextMeta, 200, 'relic_origin').earnedPt).toBe(3);
  });

  it('cancels repeated moves in Ark and grants the three-action piercing bonus', () => {
    const player = { ...createPlayer(['drum_mag']), pos: 1, hp: 90, maxHp: 90 };
    const enemy = { ...createEnemy(getTowerFloorConfig(190).archetype), pos: 2 };
    const repeated = resolveExchange(player, enemy, ['jab', 'jab'], ['step_in', 'step_in'],
      [], undefined, () => 0.05, undefined, [], [], 190);
    expect(repeated.player.hp).toBe(85);
    expect(repeated.events.some((event) => event.type === 'move_locked' && event.damage === 5)).toBe(true);
    const varied = resolveExchange(player, enemy, ['step_in', 'jab', 'hook'], ['guard', 'guard', 'guard'],
      [], undefined, () => 0.05, undefined, [], [], 190);
    expect(varied.events.some((event) => event.bonusTags.includes('⚖️ 성역 돌파 +3 · 관통!'))).toBe(true);
  });

  it('requires a critical finish and guarantees one after two blocks even without relics', () => {
    const player = { ...createPlayer(['drum_mag']), pos: 1, hp: 90, maxHp: 90 };
    const enemy = { ...createEnemy(getTowerFloorConfig(190).archetype), pos: 2, hp: 2 };
    const jab = (e = enemy) => resolveExchange(player, e, ['jab'], ['step_in'],
      [], undefined, () => 0.05, undefined, [], [], 190);
    const first = jab();
    expect(first.winner).toBeNull();
    expect(first.enemy.hp).toBe(1);
    expect(first.enemy.metatronSealStrikes).toBe(1);
    const second = jab(first.enemy);
    expect(second.enemy.hp).toBe(1);
    expect(second.enemy.metatronSealStrikes).toBe(2);
    const third = jab(second.enemy);
    expect(third.winner).toBe('player');
    expect(third.events.some((event) => event.isLucky && event.targetHpAfter === 0)).toBe(true);
  });

  it('unlocks the seal immediately on a three-hit finisher with the Omega relic', () => {
    const player = { ...createPlayer(['drum_mag']), pos: 1 };
    const enemy = { ...createEnemy(getTowerFloorConfig(190).archetype), pos: 2, hp: 8 };
    const result = resolveExchange(player, enemy, ['jab', 'hook', 'upper'], ['step_in', 'step_in', 'step_in'],
      ['drum_mag'], undefined, () => 0.05, undefined, ['relic_omega'], [], 190);
    expect(result.winner).toBe('player');
    expect(result.events.some((event) => event.isLucky && event.bonusTags.some((tag) => tag.includes('오버클럭 확정 크리')))).toBe(true);
  });

  it('uses the void rules on regular floors and a pressure duel on the top floor', () => {
    const player = { ...createPlayer(['drum_mag']), pos: 1, hp: 180, maxHp: 180 };
    const weaver = createEnemy(getTowerFloorConfig(191).archetype);
    const origin = createEnemy(getTowerFloorConfig(200).archetype);
    const gravity = resolveExchange(player, { ...weaver, pos: 5 }, ['slip'], ['guard'], [],
      undefined, () => 0.05, undefined, [], [], 191);
    expect([gravity.player.pos, gravity.enemy.pos]).toEqual([2, 4]);
    const capped = resolveExchange(player, { ...weaver, pos: 2, hp: 12, maxHp: 20 }, ['upper'], ['step_in'],
      ['dragons_breath'], undefined, () => 0.05, undefined, [], [], 191);
    expect(capped.events.some((event) => event.bonusTags.includes('🕳️ 사건의 지평선 · 단일 피해 20% 제한'))).toBe(true);
    expect(capped.enemy.hp).toBe(8);
    const plan = planEnemyBeats(getTowerFloorConfig(200).archetype, origin, player, 1);
    expect(plan.map((beat) => beat.move)).toEqual(['origin_jab', 'origin_jab', 'origin_jab']);
    const rush = resolveExchange(player, { ...origin, pos: 6, ammo: 0 }, ['guard', 'guard', 'guard'],
      plan.map((beat) => beat.move), [], undefined, () => 0.05, undefined, [], [], 200);
    expect(rush.enemy.pos).toBe(3);
    expect(rush.enemy.ammo).toBe(origin.maxAmmo);
    expect(rush.events.some((event) => event.type === 'no_ammo' || event.bonusTags.some((tag) => tag.includes('중앙 견인')))).toBe(false);
    const counter = resolveExchange({ ...player, pos: 1 }, { ...origin, pos: 4 }, ['hook'], ['origin_counter'],
      [], undefined, () => 0.05, undefined, [], [], 200);
    const punish = resolveExchange({ ...player, pos: 1 }, { ...origin, pos: 5 }, ['hook', 'guard'], ['origin_counter', 'origin_jab'],
      [], undefined, () => 0.05, undefined, [], [], 200);
    expect(counter.events.some((event) => event.actor === 'enemy' && event.type === 'attack_hit')).toBe(true);
    expect(punish.events.some((event) => event.actor === 'enemy' && event.bonusTags.includes('COUNTER +5'))).toBe(true);
    expect(resolveActiveRelics('relic_origin', ['relic_origin', 'relic_omega'])).toEqual(['relic_omega']);
  });

  it('varies the tempo against repeated slips while always showing the incoming counter', () => {
    const { archetype } = getTowerFloorConfig(200);
    const player = { ...createPlayer(), pos: 1 };
    const enemy = { ...createEnemy(archetype), pos: 3 };
    const scout = createEnemyScoutState(1);
    expect(planEnemyBeats(archetype, enemy, player, 3, () => 0, scout).map(beat => beat.move))
      .toEqual(['origin_jab', 'origin_jab', 'origin_jab']);
    recordPlayerTurnForScout(scout, ['slip', 'jab', 'slip']);

    const earlyJab = planEnemyBeats(archetype, enemy, player, 3, () => 0, scout);
    const random = vi.fn().mockReturnValueOnce(0).mockReturnValue(0.75);
    const earlySlip = planEnemyBeats(archetype, enemy, player, 3, random, scout);
    expect(earlyJab.map(beat => beat.move)).toEqual(['origin_jab', 'slip', 'origin_counter']);
    expect(earlySlip.map(beat => beat.move)).toEqual(['slip', 'origin_jab', 'origin_counter']);
    for (const plan of [earlyJab, earlySlip]) {
      expect(plan.map(({ hidden, hintKind }) => [hidden, hintKind])).toEqual([
        [true, 'fast'], [true, 'fast'], [false, undefined],
      ]);
    }
  });

  it('discounts consecutive slip counters at high power and restores the first-counter bonus after a gap', () => {
    const initial = { ...createPlayer(), pos: 1 };
    const enemy = { ...createEnemy(getTowerFloorConfig(200).archetype), pos: 3 };
    const ordinary = createZeroTranscendentLevels();
    const upgraded = { ...ordinary, power_break: 5 };
    const slipCounter = (fighter = initial, level = upgraded) =>
      resolveExchange({ ...fighter, pos: 1 }, enemy, ['slip', 'jab'], ['origin_jab', 'guard'],
        [], undefined, () => 0, undefined, [], [], 200, level);
    const tagged = (result: ReturnType<typeof resolveExchange>, bonus: number) => result.events.some(event =>
      event.bonusTags.some(tag => tag.startsWith(`전진 압박 돌파 +${bonus}`)));

    const first = slipCounter();
    expect(first.player.originSlipCounteredLastTurn).toBe(true);
    expect(tagged(first, 6)).toBe(true);

    const repeat = slipCounter(first.player);
    expect(tagged(repeat, 4)).toBe(true);
    expect(tagged(slipCounter(first.player, ordinary), 6)).toBe(true);

    const otherSource = resolveExchange({ ...repeat.player, pos: 1, ammo: 4, counterReady: true },
      enemy, ['jab'], ['guard'], [], undefined, () => 0, undefined, [], [], 200, upgraded);
    expect(tagged(otherSource, 6)).toBe(true);
    expect(otherSource.player.originSlipCounteredLastTurn).toBe(false);
    expect(tagged(slipCounter(otherSource.player), 6)).toBe(true);
  });

  it('awards the unassisted trophy once, including after an assisted or old ending', () => {
    const assisted = recordOriginDuelClear(createDefaultGymMeta(), false);
    expect(assisted.earnedPt).toBe(5);
    expect(assisted.achievementPt).toBe(0);
    expect(assisted.nextMeta.originUnassistedClear).toBeFalsy();
    const clean = recordOriginDuelClear(assisted.nextMeta, true);
    expect(clean.earnedPt).toBe(3 + ORIGIN_UNASSISTED_PT);
    expect(clean.nextMeta.originUnassistedClear).toBe(true);
    expect(recordOriginDuelClear(clean.nextMeta, true).earnedPt).toBe(3);
    expect(recordOriginDuelClear(createDefaultGymMeta(), true).earnedPt).toBe(5 + ORIGIN_UNASSISTED_PT);
  });

  it('restores legacy combat saves, the ending unlock, and an unclaimed reward without paying it twice', () => {
    const storage = new Map<string, string>();
    const localStorage = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    };
    vi.stubGlobal('window', { localStorage });

    for (const floor of [180, 190, 200]) {
      const arch = getTowerFloorConfig(floor).archetype;
      const player = { ...createPlayer(['drum_mag']), hp: 44, maxHp: 100 };
      const enemy = { ...createEnemy(arch), hp: floor === 190 ? 1 : 100, metatronSealStrikes: floor === 190 ? 1 : undefined };
      const scout = createEnemyScoutState(4);
      const enemyPlan = planEnemyBeats(arch, enemy, player, 2, () => 0.05, scout);
      const oldCombat: SavedRunSnapshot = {
        version: 1, leagueId: 'mythic', towerFloor: floor, activeMutators: [], roundIndex: 0,
        turnNumber: 2, player, enemy, enemySeenMoves: [], enemyBonusReveals: 0,
        enemyRecentPlayerMoves: ['jab', 'hook', 'upper'], enemyPlan, perks: ['drum_mag'],
        runAbsorbedRelics: ['relic_dagon'], reviveUsedThisRun: false,
        stats: { turns: 1, whiffsInduced: 0, countersLanded: 0 },
      };
      saveActiveRun(oldCombat);
      expect(loadActiveRun()).toEqual(oldCombat);
      expect(getTowerFloorConfig(loadActiveRun()!.towerFloor!).archetype.id).toBe(arch.id);
      if (floor === 200) {
        const down = { ...oldCombat, player: { ...player, hp: 0 }, originDuel: 'offer' as const };
        saveActiveRun(down);
        expect(loadActiveRun()).toEqual(down);
        saveActiveRun({ ...down, originDuel: 'revived' });
        expect(loadActiveRun()).toBeNull();
      }
      if (floor === 190) {
        const meta = recordTowerProgress(createDefaultGymMeta(), 190).nextMeta;
        saveGymMeta(meta);
        const reward: SavedRunSnapshot = { ...oldCombat, enemy: { ...enemy, hp: 0 }, pendingReward: {
          perkChoices: ['vamp_rounds'], cornerChoice: 'scout', pendingSwapPerk: null,
          showAltar: false, starterDraftRemaining: 0, luckyJackpotText: null,
          perkRerolledThisRound: true, freeRerollsUsed: 1,
        } };
        saveActiveRun(reward);
        expect(loadActiveRun()).toEqual(reward);
        expect(loadGymMeta().points).toBe(meta.points);
      }
    }
    clearActiveRun();
    expect(loadActiveRun()).toBeNull();
    const ending = recordTowerProgress(createDefaultGymMeta(), 200, 'relic_origin').nextMeta;
    saveGymMeta(ending);
    expect(isTrueEndingUnlocked(loadGymMeta())).toBe(true);
  });
});
