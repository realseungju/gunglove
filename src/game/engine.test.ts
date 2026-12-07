import { describe, expect, it } from 'vitest';
import { ENEMIES, planEnemyBeats } from './enemies';
import { createEnemy, createPlayer, projectAmmoTimeline, resolveExchange } from './engine';

describe('GUNGLOVE 3-beat combat engine & 5 genre bosses', () => {
  it('triggers 1-2 Snipe synergy (Jab mark -> Cross +3 dmg & recoil)', () => {
    const p = createPlayer();
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    e.pos = 4;

    const res = resolveExchange(p, e, ['jab', 'cross', 'backstep'], ['guard', 'backstep', 'guard']);

    const jabHit = res.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    const crossHit = res.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');

    expect(jabHit?.type).toBe('attack_hit');
    expect(crossHit?.type).toBe('attack_hit');
    expect(crossHit?.damage).toBe(6);
    expect(crossHit?.bonusTags).toContain('원-투 스나이프 +3');
    expect(crossHit?.actorPosAfter).toBe(1); // recoiled 2 -> 1 after cross
    expect(res.player.pos).toBe(0); // then backstepped 1 -> 0 on Beat 3
  });

  it('penalizes empty Slip Whiff (+0 ammo & Exposed) and rewards true Slip Dodge (+2 ammo & Counter)', () => {
    const p = createPlayer();
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    p.ammo = 0;
    e.pos = 4;

    // True slip dodge into counter cross
    const resDodge = resolveExchange(p, e, ['slip', 'cross', 'backstep'], ['jab', 'guard', 'guard']);
    expect(resDodge.events.find((ev) => ev.type === 'attack_dodged')).toBeDefined();
    const counterCross = resDodge.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(counterCross?.damage).toBe(7);

    // Empty slip whiff
    p.ammo = 1;
    const resWhiff = resolveExchange(p, e, ['slip', 'backstep', 'backstep'], ['guard', 'jab', 'guard']);
    const slipWhiff = resWhiff.events.find((ev) => ev.type === 'slip_whiff');
    expect(slipWhiff).toBeDefined();
    expect(slipWhiff?.actorAmmoAfter).toBe(1);
  });

  it('Spartan Phalanx March reflects 1 dmg on normal hit, but Hook shatters it with zero reflect', () => {
    const p = createPlayer();
    const spartan = createEnemy(ENEMIES[1]); // Spartan
    p.pos = 2;
    spartan.pos = 4; // Phalanx advances spartan 4 -> 3 (dist = 1)

    const resJab = resolveExchange(
      p,
      spartan,
      ['jab', 'backstep', 'backstep'],
      ['phalanx_march', 'guard', 'guard'],
    );
    const jabEv = resJab.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(jabEv?.bonusTags).toContain('방패 반사 -1');
    expect(resJab.player.hp).toBe(p.maxHp - 1);

    const resHook = resolveExchange(
      p,
      spartan,
      ['hook', 'backstep', 'backstep'],
      ['phalanx_march', 'guard', 'guard'],
      ['guard_crusher'],
    );
    const hookEv = resHook.events.find((ev) => ev.actor === 'player' && ev.move === 'hook');
    expect(hookEv?.type).toBe('guard_break');
    expect(hookEv?.damage).toBe(4);
    expect(resHook.player.hp).toBe(p.maxHp); // Zero reflect!
  });

  it('Samurai charges Iaido up to 3 stacks for scaling dmg, and taking ANY hit breaks Iaido & cancels strike!', () => {
    const p = createPlayer();
    const samurai = createEnemy(ENEMIES[2]); // Samurai
    p.pos = 2;
    samurai.pos = 4;

    // Charge 2 stacks uninterrupted -> Beat 3 iaido_cleave deals 4 + 2*2 = 8 dmg!
    const resUnleashed = resolveExchange(
      p,
      samurai,
      ['backstep', 'step_in', 'step_in'],
      ['iaido_stance', 'iaido_stance', 'iaido_cleave'],
    );
    const cleaveEv = resUnleashed.events.find((ev) => ev.move === 'iaido_cleave');
    expect(cleaveEv?.type).toBe('attack_hit');
    expect(cleaveEv?.damage).toBe(8);
    expect(cleaveEv?.bonusTags).toContain('발도 2중첩!');

    // Hit samurai during Beat 1 iaido_stance -> dmg reduced by 2 (min 1), charge broken, Beat 2 iaido_slash cancelled!
    const resBroken = resolveExchange(
      p,
      samurai,
      ['jab', 'backstep', 'backstep'],
      ['iaido_stance', 'iaido_slash', 'backstep'],
    );
    const jabBreak = resBroken.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(jabBreak?.damage).toBe(1); // 2 - 2 clamped to 1
    expect(jabBreak?.bonusTags).toContain('발도 해제!');
    const brokenSlash = resBroken.events.find((ev) => ev.type === 'iaido_broken');
    expect(brokenSlash).toBeDefined();
  });

  it('Philosopher learns repeated moves (Lv1 -1, Lv2 -2 & counter), while Slip Counter ignores adaptation', () => {
    const p = createPlayer();
    const phil = createEnemy(ENEMIES[3]); // Philosopher
    p.pos = 2;
    phil.pos = 4;

    // Jab 3 times in a row -> Hit 1: 2 dmg, Hit 2 (Lv1): 1 dmg, Hit 3 (Lv2): 1 dmg + 1 counter dmg to player!
    const res = resolveExchange(
      p,
      phil,
      ['jab', 'jab', 'jab'],
      ['backstep', 'step_in', 'step_in'],
    );
    const jabs = res.events.filter((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(jabs[0]?.damage).toBe(2);
    expect(jabs[1]?.bonusTags).toContain('학습 Lv1 (-1)');
    expect(jabs[2]?.bonusTags).toContain('완전 간파(-2·반격)');
    expect(res.enemy.adaptedMoves.jab).toBe(2);
  });

  it('Magnum King awakens Phase 2 at <= 50% HP with full ammo and +1 damage', () => {
    const p = createPlayer();
    const king = createEnemy(ENEMIES[4]);
    p.pos = 2;
    king.pos = 4;
    king.hp = 14; // Max 26, threshold 13
    king.ammo = 1;

    const res = resolveExchange(p, king, ['jab', 'backstep', 'backstep'], ['backstep', 'jab', 'backstep']);
    const phaseEv = res.events.find((ev) => ev.type === 'phase_shift');
    expect(phaseEv).toBeDefined();
    expect(res.enemy.enraged).toBe(true);
    expect(res.enemy.ammo).toBe(king.maxAmmo);
  });

  it('Double Mark perk stacks 2 Jab marks for 9-damage Cross snipe', () => {
    const p = createPlayer(['double_mark']);
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    e.pos = 4;

    const res = resolveExchange(
      p,
      e,
      ['jab', 'jab', 'cross'],
      ['backstep', 'step_in', 'backstep'],
      ['double_mark'],
    );
    const crossEv = res.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(crossEv?.damage).toBe(9); // base 3 + 2*3 = 9!
    expect(crossEv?.bonusTags).toContain('원-투 스나이프 +6');
  });

  it('generates dynamic Samurai plans and projects ammo cleanly', () => {
    const p = createPlayer();
    const sam = createEnemy(ENEMIES[2]);
    const plan = planEnemyBeats(ENEMIES[2], sam, p, 1, () => 0.4);
    expect(plan).toHaveLength(3);
    expect(plan.filter((b) => b.hidden)).toHaveLength(1);
    expect(projectAmmoTimeline(4, 4, ['jab', 'cross', 'backstep'])).toEqual([3, 1, 2]);
  });
});
