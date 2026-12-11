import { describe, expect, it } from 'vitest';
import { getAbyssEncounter } from './abyssEncounters';
import { getAbyssGatekeeper } from './abyssGatekeepers';
import { createEnemyScoutState, planEnemyBeats } from './enemies';
import { createEnemy, createPlayer, resolveExchange } from './engine';
import { getTowerFloorConfig } from './tower';
import type { ExchangeResult, FighterState, MoveId } from './types';

function enemyAt(floor: number, pos = 3) {
  return { ...createEnemy(getTowerFloorConfig(floor).archetype), pos };
}

function exchange(floor: number, playerPlan: MoveId[], enemyPlan: MoveId[],
  player = { ...createPlayer(), pos: 1 }, enemy: FighterState = enemyAt(floor)) {
  return resolveExchange(player, enemy, playerPlan, enemyPlan, [], undefined, () => 0.05, undefined, [], [], floor);
}

function containsTag(result: ExchangeResult, text: string) {
  return result.events.some((event) => event.bonusTags.some(tag => tag.includes(text)));
}

describe('Abyss stage identities', () => {
  it('assigns a different silhouette to every floor in a realm and restores the correct legacy opponent', () => {
    const regularNames = new Set<string>();
    for (let first = 101; first <= 191; first += 10) {
      const bodies = new Set<string>();
      for (let floor = first; floor < first + 10; floor++) {
        const { archetype } = getTowerFloorConfig(floor);
        const encounter = getAbyssEncounter(floor)!;
        expect(archetype.abyssFloor).toBe(floor);
        expect(createEnemy(archetype).abyssFloor).toBe(floor);
        expect(bodies.has(encounter.body)).toBe(false);
        bodies.add(encounter.body);
        if (!encounter.boss) {
          expect(archetype.name).toBe(encounter.name);
          regularNames.add(archetype.name);
        } else {
          const gimmick = getAbyssGatekeeper(archetype.id)!;
          expect(archetype.passiveDesc).toContain(gimmick.name);
          expect(archetype.styleTip).toBe(gimmick.counter);
        }
      }
    }
    expect(regularNames.size).toBe(90);
    expect(getTowerFloorConfig(112, 'steam_golem').archetype).toMatchObject({
      name: '황동 증기 골렘', id: 'steam_golem', abyssFloor: 111,
    });
  });
});

describe('Abyss gatekeeper counterplay', () => {
  it('telegraphs Blackbeard cannon and allows an earlier hit to cut the fuse', () => {
    const config = getTowerFloorConfig(110);
    const player = { ...createPlayer(), pos: 1 };
    const enemy = enemyAt(110, 4);
    const beats = planEnemyBeats(config.archetype, enemy, player, 1, () => 0.05, createEnemyScoutState());
    expect(beats.some((beat) => beat.move === 'cannon_blast' && !beat.hidden)).toBe(true);
    const result = exchange(110, ['jab'], ['cannon_blast'], player, enemy);
    expect(containsTag(result, '심지 절단')).toBe(true);
    expect(result.player.hp).toBe(player.hp);
  });

  it('vents Count Volt after a hook, then consumes the vent on the next cannon', () => {
    const result = exchange(120, ['hook'], ['boiler_guard']);
    expect(result.enemy.abyssBossOpening).toBe('vent');
    const counter = exchange(120, ['step_in'], ['steam_cannon'], result.player, result.enemy);
    expect(containsTag(counter, '증기 캐논 불발')).toBe(true);
    expect(counter.enemy.abyssBossOpening).toBeUndefined();
  });

  it('marks Dracula on a dodge and cancels his next drain', () => {
    const dodged = exchange(130, ['slip'], ['blood_fang']);
    expect(dodged.enemy.abyssBossOpening).toBe('silver');
    const hit = exchange(130, ['step_in'], ['blood_fang'], dodged.player, dodged.enemy);
    expect(containsTag(hit, '흡혈 차단')).toBe(true);
    expect(hit.enemy.hp).toBe(dodged.enemy.hp);
    expect(hit.enemy.abyssBossOpening).toBeUndefined();
  });

  it('cuts Ramses pull only at the required range', () => {
    const far = exchange(140, ['jab'], ['mummy_bind'], undefined, enemyAt(140, 5));
    const near = exchange(140, ['jab'], ['mummy_bind']);
    expect(containsTag(far, '붕대 견인 절단')).toBe(true);
    expect(containsTag(near, '붕대 견인 절단')).toBe(false);
  });

  it('opens Bahamut armor with a hook and consumes the opening with an uppercut', () => {
    const opened = exchange(150, ['hook'], ['guard']);
    expect(opened.enemy.abyssBossOpening).toBe('core');
    const upper = exchange(150, ['upper'], ['guard'], opened.player, opened.enemy);
    expect(containsTag(upper, '용린 핵 직격 +4')).toBe(true);
    expect(upper.enemy.abyssBossOpening).toBeUndefined();
  });

  it('breaks Freyja crown and spends one of her rounds when thawing with an uppercut', () => {
    const player = { ...createPlayer(), pos: 1, frostStacks: 1 };
    const result = exchange(160, ['upper'], ['guard'], player);
    expect(containsTag(result, '얼음 왕관 파쇄')).toBe(true);
    expect(result.player.frostStacks).toBe(0);
    expect(result.enemy.ammo).toBe(5);
  });

  it('cancels the Dealer tax with a noncritical shield break', () => {
    const enemy = { ...enemyAt(170), casinoTax: true, shield: 2 };
    const result = exchange(170, ['hook'], ['guard'], undefined, enemy);
    expect(containsTag(result, '판돈 회수')).toBe(true);
    expect(result.enemy.casinoTax).toBe(false);
  });

  it('lifts Dagon lock only after a read and three distinct moves', () => {
    const enemy = { ...enemyAt(180, 5), abyssInsight: true };
    const distinct = exchange(180, ['step_in', 'slip', 'jab'], ['guard', 'guard', 'guard'], undefined, enemy);
    const repeated = exchange(180, ['step_in', 'slip', 'step_in'], ['guard', 'guard', 'guard'], undefined, enemy);
    expect(distinct.enemy.abyssLockedMove).toBeUndefined();
    expect(repeated.enemy.abyssLockedMove).toBe('step_in');
  });
});
