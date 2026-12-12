import { afterEach, expect, it, vi } from 'vitest';
import { LEAGUES } from './enemies';
import { cloneFighter, createEnemy, createPlayer, projectAmmoTimeline, resolveExchange } from './engine';
import {
  clearActiveRun, createDefaultGymMeta, GYM_STORAGE_KEY, loadActiveRun, loadGymMeta, prepareResearchRun,
  purchasePerkResearch, recordOriginDuelClear, RUN_STORAGE_KEY, saveActiveRun, saveGymMetaWithActiveRun,
  type SavedRunSnapshot,
} from './meta';
import { RING_MAX } from './moves';
import { getAvailablePerkResearch, getResearchBossRetryHp, isResearchBossFloor } from './perkResearch';
import { pickRandomPerks } from './perks';
import { getTowerFloorConfig } from './tower';
import type { FighterState, MoveId, PerkId, PerkResearchId } from './types';

const dummy = () => ({ ...createEnemy(LEAGUES.arena.enemies[0]), hp: 200, maxHp: 200, pos: RING_MAX });
const training = () => ({
  ...createDefaultGymMeta(), clearedTowerBossFloors: [200], highestTowerFloor: 200, points: 25,
});
const spar = (player: FighterState, moves: MoveId[], perks: PerkId[], research: PerkResearchId[]) =>
  resolveExchange(
    player, dummy(), moves, ['backstep', 'backstep', 'backstep'], perks, undefined, () => 0,
    undefined, [], [], null, undefined, research,
  );

afterEach(() => vi.unstubAllGlobals());

it('buys permanent research only after 200F and accepts eligible funded reservations', () => {
  const unlocked = training();
  const locked = { ...unlocked, clearedTowerBossFloors: [190] };
  expect(purchasePerkResearch(locked, 'drum_mag')).toBe(locked);
  expect(prepareResearchRun(locked, {})).toBeNull();
  const owned = purchasePerkResearch(purchasePerkResearch(unlocked, 'drum_mag'), 'flash_breaker');
  expect(owned.points).toBe(9);
  expect(owned.perkResearch).toEqual(['drum_mag', 'flash_breaker']);
  expect(purchasePerkResearch(owned, 'drum_mag')).toBe(owned);
  expect(prepareResearchRun(owned, { regular: 'vamp_rounds' })).toBeNull();
  expect(prepareResearchRun(owned, { reservedPerk: 'flash_breaker' })).toBeNull();
  expect(prepareResearchRun({ ...owned, pureMode: true }, {})).toBeNull();
  expect(prepareResearchRun({ ...owned, points: 0 }, { reservedPerk: 'speed_demon' })).toBeNull();
  expect(prepareResearchRun(owned, { regular: 'drum_mag', reservedPerk: 'speed_demon' })?.points).toBe(8);
});

it('pins one eligible offer in three slots and never pins an inherited ingredient', () => {
  const rand = () => 0.4;
  const offers = pickRandomPerks([], 3, rand, 'speed_demon');
  expect(offers[0]).toBe('speed_demon');
  expect(new Set(offers).size).toBe(3);
  expect(pickRandomPerks(['flash_breaker'], 3, rand, 'speed_demon')).not.toContain('speed_demon');
});

it('uses a directly owned perk and stops the extra effect when its ingredient is fused', () => {
  const setup = { regular: 'drum_mag', fusion: 'flash_breaker' } as const;
  expect(getAvailablePerkResearch(setup, ['reaper_pursuit', 'flash_breaker'])).toEqual(['flash_breaker']);
  expect(getAvailablePerkResearch(setup, ['drum_mag', 'flash_breaker'], { drum_mag: true })).toEqual(['flash_breaker']);
});

it('adds one low-ammo backstep round and retains the usage flag in the next exchange', () => {
  const player = { ...createPlayer(['drum_mag']), ammo: 0 };
  const moves = ['backstep', 'backstep', 'backstep'] as const;
  expect(projectAmmoTimeline(0, 6, [...moves], undefined, undefined, false, ['drum_mag'])).toEqual([2, 3, 4]);
  const first = spar(player, [...moves], ['drum_mag'], ['drum_mag']);
  expect(first.player.ammo).toBe(4);
  expect(first.player.usedPerkResearch).toEqual({ drum_mag: true });
  expect(player.usedPerkResearch).toBeUndefined();
  const reloaded = { ...cloneFighter(first.player), ammo: 0 };
  expect(spar(reloaded, [...moves], ['drum_mag'], ['drum_mag']).player.ammo).toBe(3);
  const inherited = { ...createPlayer(['reaper_pursuit']), ammo: 0 };
  expect(spar(inherited, [...moves], ['reaper_pursuit'], ['drum_mag']).player.usedPerkResearch).toBeUndefined();
});

it('adds one round to the first landed Flash Breaker combo', () => {
  const perks: PerkId[] = ['flash_breaker'];
  const player = { ...createPlayer(perks), pos: RING_MAX - 1 };
  const moves: MoveId[] = ['jab', 'hook', 'slip'];
  const base = spar(player, moves, perks, []);
  const trained = spar(player, moves, perks, ['flash_breaker']);
  expect(trained.player.ammo).toBe(base.player.ammo + 1);
  expect(trained.enemy.hp).toBe(base.enemy.hp);
  expect(trained.player.usedPerkResearch).toEqual({ flash_breaker: true });
});

it('adds one damage to the first Inferno Hammer wall hit above the base combo', () => {
  const perks: PerkId[] = ['inferno_hammer'];
  const player = { ...createPlayer(perks), pos: RING_MAX - 1, lastHitMove: 'hook' as const };
  const moves: MoveId[] = ['upper', 'slip', 'slip'];
  const base = spar(player, moves, perks, []);
  const trained = spar(player, moves, perks, ['inferno_hammer']);
  expect(trained.enemy.hp).toBe(base.enemy.hp - 1);
  expect(trained.player.usedPerkResearch).toEqual({ inferno_hammer: true });
});

it('adds one HP to the first effective Vamp Rounds heal within the HP cap', () => {
  const perks: PerkId[] = ['vamp_rounds'];
  const full = { ...createPlayer(perks), pos: RING_MAX - 1 };
  const player = { ...full, hp: full.maxHp - 6 };
  const moves: MoveId[] = ['upper', 'slip', 'slip'];
  const base = spar(player, moves, perks, []);
  const trained = spar(player, moves, perks, ['vamp_rounds']);
  expect(trained.player.hp).toBe(base.player.hp + 1);
  expect(trained.player.usedPerkResearch).toEqual({ vamp_rounds: true });
  expect(spar(full, moves, perks, ['vamp_rounds']).player.usedPerkResearch).toBeUndefined();
});

it('migrates legacy saves and reloads the paid draft and revival without duplicate charges or flags', () => {
  let throwOnWrite = false;
  const stored = new Map<string, string>();
  vi.stubGlobal('window', { localStorage: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (throwOnWrite) throw new Error('storage unavailable');
      stored.set(key, value);
    },
    removeItem: (key: string) => stored.delete(key),
  } });
  const legacy = training();
  delete legacy.perkResearch;
  stored.set(GYM_STORAGE_KEY, JSON.stringify(legacy));
  const previous: SavedRunSnapshot = {
    version: 1, leagueId: 'mythic', towerFloor: 191, activeMutators: [], roundIndex: 0, turnNumber: 2,
    player: createPlayer(), enemy: dummy(), enemySeenMoves: [], enemyBonusReveals: 0, enemyRecentPlayerMoves: [],
    enemyPlan: [], perks: [], runAbsorbedRelics: [], reviveUsedThisRun: false,
    stats: { turns: 0, whiffsInduced: 0, countersLanded: 0 },
  };
  stored.set(RUN_STORAGE_KEY, JSON.stringify(previous));
  expect(loadActiveRun()).toEqual(previous);
  expect(loadGymMeta()).toMatchObject({ points: 25, perkResearch: [], clearedTowerBossFloors: [200] });
  const bought = purchasePerkResearch(loadGymMeta(), 'drum_mag');
  const setup = { regular: 'drum_mag', reservedPerk: 'speed_demon' } as const;
  const paid = prepareResearchRun(bought, setup)!;
  const start: SavedRunSnapshot = {
    ...previous, towerFloor: 181, turnNumber: 1, researchRun: setup,
    pendingReward: {
      perkChoices: ['speed_demon', 'drum_mag', 'vamp_rounds'],
      starterDraftRemaining: 4, cornerChoice: 'heal', pendingSwapPerk: null, showAltar: false,
      luckyJackpotText: null, perkRerolledThisRound: false, freeRerollsUsed: 0,
    },
  };
  throwOnWrite = true;
  expect(saveGymMetaWithActiveRun(paid, start)).toBe(false);
  expect(loadActiveRun()).toEqual(previous);
  expect(loadGymMeta().points).toBe(25);
  throwOnWrite = false;
  expect(saveGymMetaWithActiveRun(paid, start)).toBe(true);
  expect(loadActiveRun()).toEqual(start);
  expect(loadGymMeta().points).toBe(18);

  const { pendingReward: _draft, ...inCombat } = start;
  const player = { ...createPlayer(['drum_mag']), hp: 0, usedPerkResearch: { drum_mag: true } } as const;
  saveActiveRun({ ...inCombat, towerFloor: 200, player, originDuel: 'offer' });
  expect(loadActiveRun()?.originDuel).toBe('offer');
  const checkpoint = {
    floor: 190 as const, player: createPlayer(['drum_mag']), enemy: dummy(),
    perks: ['drum_mag' as const], relics: ['relic_chronos' as const], scoutOpening: true,
  };
  const defeated = { ...inCombat, towerFloor: 190, player, researchBossCheckpoint: checkpoint };
  saveActiveRun(defeated);
  expect(loadActiveRun()?.researchBossCheckpoint).toEqual(JSON.parse(JSON.stringify(checkpoint)));
  saveActiveRun({ ...defeated, towerFloor: 189 });
  expect(loadActiveRun()).toBeNull();
  saveActiveRun({ ...defeated, researchRun: undefined });
  expect(loadActiveRun()).toBeNull();
  saveActiveRun({ ...inCombat, towerFloor: 200, player, originDuel: 'offer' });
  saveActiveRun({ ...loadActiveRun()!, player: { ...player, hp: 45 }, originDuel: 'revived' });
  expect(loadActiveRun()?.player.usedPerkResearch).toEqual({ drum_mag: true });
  expect(loadGymMeta().points).toBe(18);
  const reward = recordOriginDuelClear(loadGymMeta(), false);
  expect(reward.achievementPt).toBe(0);
  expect(reward.earnedPt).toBe(3);
  expect(saveGymMetaWithActiveRun(reward.nextMeta, null)).toBe(true);
  expect(loadActiveRun()).toBeNull();
  expect(loadGymMeta().points).toBe(21);
  expect(recordOriginDuelClear(loadGymMeta(), true).achievementPt).toBe(5);
  clearActiveRun();
  expect(loadGymMeta().points).toBe(21);
});

it('scales only 181–199F regular enemies in the research course', () => {
  for (let floor = 171; floor <= 200; floor++) {
    const base = getTowerFloorConfig(floor);
    const research = getTowerFloorConfig(floor, undefined, true);
    const expected = floor >= 181 && !base.isSuperBoss ? Math.round(base.archetype.maxHp * 0.85) : base.archetype.maxHp;
    expect(research).toEqual({ ...base, archetype: { ...base.archetype, maxHp: expected } });
  }
});

it('uses at least 75 percent HP on each research boss restart while keeping a higher arrival HP', () => {
  expect([189, 190, 191, 199, 200].filter(isResearchBossFloor)).toEqual([190, 200]);
  expect(getResearchBossRetryHp({ hp: 20, maxHp: 104 })).toBe(78);
  expect(getResearchBossRetryHp({ hp: 80, maxHp: 104 })).toBe(80);
  expect(getResearchBossRetryHp({ hp: 20, maxHp: 105 })).toBe(79);
});
