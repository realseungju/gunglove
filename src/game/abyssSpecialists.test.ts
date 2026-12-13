import { describe, expect, it } from 'vitest';
import { getAbyssSpecialist, isAbyssSpecialistMove } from './abyssSpecialists';
import { chooseTowerRunPlan, makeRng } from './bot';
import { createEnemyScoutState, planEnemyBeats } from './enemies';
import { createEnemy, createPlayer, resolveExchange } from './engine';
import { createZeroGymLevels } from './meta';
import { MOVES } from './moves';
import { getTowerFloorConfig, TOWER_BOSSES } from './tower';

describe('Abyss Staircase regular encounters', () => {
  it('rotates three distinct enemies across each realm without changing its gatekeeper', () => {
    const moves = new Set<string>();
    for (let start = 101; start < 200; start += 10) {
      const floors = Array.from({ length: 9 }, (_, index) => getTowerFloorConfig(start + index));
      const [regular, vanguard, artillery] = floors.map(({ archetype }) => archetype.id);
      expect(new Set([regular, vanguard, artillery]).size).toBe(3);
      expect(floors.map(({ archetype }) => archetype.id)).toEqual([
        regular, vanguard, artillery, vanguard, artillery, regular, artillery, regular, vanguard,
      ]);
      for (const [index, { archetype, realm, floor }] of floors.entries()) {
        expect(realm).toBe(floors[0].realm);
        expect(getTowerFloorConfig(floor, regular).archetype.id).toBe(regular);
        expect(getTowerFloorConfig(floor, regular).archetype.maxHp).toBeGreaterThanOrEqual(archetype.maxHp);
        if (index > 0) expect(archetype.id).not.toBe(floors[index - 1].archetype.id);
        if (archetype.id === regular) continue;
        const specialist = getAbyssSpecialist(archetype.id)!;
        const def = MOVES[specialist.strike];
        expect(def.playerSelectable).toBe(false);
        expect(archetype.patterns.every((pattern) => pattern.includes(def.id))).toBe(true);
        expect(archetype.patterns.flat().filter(isAbyssSpecialistMove).every((move) => move === def.id)).toBe(true);
        expect(getTowerFloorConfig(floor, specialist.id).archetype).toEqual(archetype);
        moves.add(def.id);
      }
      expect(getTowerFloorConfig(start + 9, regular).archetype.id).toBe(TOWER_BOSSES[start + 9].id);
    }
    expect(moves.size).toBe(20);
  });

  it('uses the signature attacks in normal play and preserves the realm counter and hidden beats', () => {
    const player = createPlayer();
    for (let first = 101; first < 200; first += 10) {
      for (const floor of [first + 1, first + 2]) {
        const { archetype, mutators } = getTowerFloorConfig(floor);
        const enemy = createEnemy(archetype);
        const specialist = getAbyssSpecialist(archetype.id)!;
        const plan = planEnemyBeats(archetype, enemy, player, 1, makeRng(108), createEnemyScoutState(4), mutators);
        expect(plan.some((beat) => beat.move === specialist.strike)).toBe(true);
        if (!mutators.includes('mut_fog')) {
          expect(plan.some((beat) => beat.move === specialist.strike && !beat.hidden)).toBe(true);
        }
        if (specialist.realm === 'abyss') {
          expect(plan.filter((beat) => beat.hidden)).toHaveLength(2);
          const revealed = planEnemyBeats(archetype, { ...enemy, abyssInsight: true }, player, 2, makeRng(108), createEnemyScoutState(4), mutators);
          expect(revealed.every((beat) => !beat.hidden)).toBe(true);
        }
        if (specialist.role === 'artillery') {
          const empty = planEnemyBeats(archetype, { ...enemy, ammo: 0 }, player, 1, makeRng(108), createEnemyScoutState(4), mutators);
          expect(empty[0].move).not.toBe('step_in');
        }
        if (specialist.realm === 'ark') {
          const counter = chooseTowerRunPlan(player, enemy, plan, createZeroGymLevels());
          expect(new Set(counter).size).toBe(3);
        }
      }
    }
  });

  it('eases only the first four Ark floors and stacks their HP relief with research', () => {
    const entries = [
      [181, 180, 153, null],
      [182, 178, 151, null],
      [183, 167, 142, 'mut_shield'],
      [184, 171, 145, 'mut_ammo'],
    ] as const;
    for (const [floor, hp, researchHp, mutator] of entries) {
      const standard = getTowerFloorConfig(floor);
      const research = getTowerFloorConfig(floor, undefined, true);
      expect(standard.archetype.maxHp).toBe(hp);
      expect(research.archetype.maxHp).toBe(researchHp);
      expect(standard.mutators).toEqual(mutator ? [mutator] : []);
      expect(research.mutators).toEqual(standard.mutators);
      expect(standard.realm?.id).toBe('ark');
    }
    expect(getTowerFloorConfig(185).archetype.maxHp).toBe(183);
    expect(getTowerFloorConfig(185).mutators).toEqual(['mut_giant_slayer', 'mut_blood']);
    expect(getTowerFloorConfig(190).archetype.maxHp).toBe(235);
    expect(getTowerFloorConfig(190, undefined, true)).toEqual(getTowerFloorConfig(190));
  });

  it('exposes each judgment ray at the Ark entrance only', () => {
    const intro = getTowerFloorConfig(181);
    expect(intro.archetype.patterns.filter(pattern => pattern.includes('judgment_ray'))).toHaveLength(1);
    expect(getTowerFloorConfig(182, 'ark_sentinel').archetype.alwaysRevealMove).toBeUndefined();
    expect(getTowerFloorConfig(186).archetype.alwaysRevealMove).toBeUndefined();
    const archetype = {
      ...intro.archetype,
      patterns: [['judgment_ray', 'guard', 'judgment_ray']],
    } satisfies typeof intro.archetype;
    const enemy = createEnemy(archetype);
    const beats = planEnemyBeats(archetype, enemy, createPlayer(), 1, makeRng(108), createEnemyScoutState(1));
    const rays = beats.filter(beat => beat.move === 'judgment_ray');
    expect(rays).toHaveLength(2);
    expect(rays.every(beat => !beat.hidden && (!beat.isFeint || beat.feintRevealed))).toBe(true);
  });

  it('gives the 182F lancer a short-range kit without changing later Ark lancers', () => {
    const intro = getTowerFloorConfig(182);
    expect(intro.archetype.id).toBe('ark_vanguard');
    expect(intro.archetype.patterns.every(pattern => pattern.includes('ark_vanguard_strike'))).toBe(true);
    expect(intro.archetype.patterns.flat()).not.toContain('arc_blade');
    expect(getTowerFloorConfig(184).archetype.patterns.flat()).toContain('arc_blade');

    const enemy = createEnemy(intro.archetype);
    const plan = planEnemyBeats(intro.archetype, enemy, createPlayer(), 1, makeRng(108), createEnemyScoutState(1), intro.mutators);
    expect(plan.some(beat => beat.move === 'ark_vanguard_strike' && !beat.hidden)).toBe(true);
  });

  it('allows the pressure cannon to be interrupted by an earlier hit from three tiles', () => {
    const player = { ...createPlayer(), pos: 1 };
    const enemy = { ...createEnemy(getTowerFloorConfig(113).archetype), pos: 5 };
    const result = resolveExchange(player, enemy, ['jab'], ['steampunk_artillery_strike'],
      [], undefined, () => 0.05, undefined, [], [], 113);
    expect(result.events.some((event) =>
      event.move === 'steampunk_artillery_strike' && event.type === 'barrage_broken',
    )).toBe(true);
  });

  it('moves the rivet press into range and breaks a shield', () => {
    const player = { ...createPlayer(), pos: 1, shield: 2 };
    const enemy = { ...createEnemy(getTowerFloorConfig(112).archetype), pos: 4 };
    const result = resolveExchange(player, enemy, ['guard'], ['steampunk_vanguard_strike'],
      [], undefined, () => 0.05, undefined, [], [], 112);
    expect(result.enemy.pos).toBe(3);
    expect(result.player.shield).toBe(0);
    expect(result.events.some((event) => event.move === 'steampunk_vanguard_strike' && event.type === 'guard_break')).toBe(true);
  });
});
