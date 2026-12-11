import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEnemyScoutState, planEnemyBeats } from './enemies';
import { createEnemy, createPlayer, resolveExchange } from './engine';
import {
  clearActiveRun, createDefaultGymMeta, isTrueEndingUnlocked, loadActiveRun, loadGymMeta,
  recordTowerProgress, saveActiveRun, saveGymMeta, TOWER_CHECKPOINTS, type SavedRunSnapshot,
} from './meta';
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

  it('clamps single hits, pulls toward the center, and transitions Origin to its final phase', () => {
    const player = { ...createPlayer(['drum_mag']), pos: 1, hp: 180, maxHp: 180 };
    const origin = createEnemy(getTowerFloorConfig(200).archetype);
    const gravity = resolveExchange(player, { ...origin, pos: 5 }, ['slip'], ['guard'], [],
      undefined, () => 0.05, undefined, [], [], 200);
    expect([gravity.player.pos, gravity.enemy.pos]).toEqual([2, 4]);
    const capped = resolveExchange(player, { ...origin, pos: 2, hp: 12, maxHp: 20 }, ['upper'], ['step_in'],
      ['dragons_breath'], undefined, () => 0.05, undefined, [], [], 200);
    expect(capped.events.some((event) => event.bonusTags.includes('🕳️ 사건의 지평선 · 단일 피해 20% 제한'))).toBe(true);
    expect(capped.enemy.hp).toBe(8);
    expect(capped.enemy.originPhase).toBe(2);
    expect(capped.enemy.ammo).toBe(capped.enemy.maxAmmo);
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
      const enemy = { ...createEnemy(arch), hp: floor === 190 ? 1 : 100, metatronSealStrikes: floor === 190 ? 1 : undefined,
        originPhase: floor === 200 ? 2 as const : undefined };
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
