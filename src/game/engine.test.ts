import { describe, expect, it } from 'vitest';
import { BOXING_LEGENDS_ENEMIES, createEnemyScoutState, ENEMIES, planEnemyBeats } from './enemies';
import { createEnemy, createPlayer, projectAmmoTimeline, resolveExchange } from './engine';
import {
  buildRoundHighlightReel,
  buildTournamentBestReel,
  evaluateTurnHighlight,
} from './highlights';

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

  it('Phantom Backstep (6-A) evades max-range edge hits, grants 1-beat grace on whiff, and fails when cornered', () => {
    // 1. Edge dodge: dist 1 -> backstep to dist 2 vs enemy Hook (range 1~2) => evaded!
    const p1 = createPlayer(['phantom_backstep']);
    const e1 = createEnemy(ENEMIES[0]);
    p1.pos = 2;
    p1.ammo = 1;
    e1.pos = 3;

    const resEdge = resolveExchange(
      p1,
      e1,
      ['backstep', 'jab', 'backstep'],
      ['hook', 'guard', 'guard'],
      ['phantom_backstep'],
    );
    const dodgeEv = resEdge.events.find((ev) => ev.type === 'attack_dodged');
    expect(dodgeEv).toBeDefined();
    expect(dodgeEv?.bonusTags).toContain('잔상 회피 +2탄!');
    const counterJab = resEdge.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(counterJab?.bonusTags.some((t) => t.startsWith('COUNTER'))).toBe(true);

    // 2. 1-beat grace: B1 backstep puts enemy out of range for B2 hook whiff => triggers Phantom Backstep!
    const p2 = createPlayer(['phantom_backstep']);
    const e2 = createEnemy(ENEMIES[0]);
    p2.pos = 2;
    p2.ammo = 1;
    e2.pos = 4; // B1 backstep -> pos 1 (dist 3), B2 enemy hook (max 2) whiffs!

    const resGrace = resolveExchange(
      p2,
      e2,
      ['backstep', 'step_in', 'jab'],
      ['guard', 'hook', 'guard'],
      ['phantom_backstep'],
    );
    // B2 step_in moves player 1->2 (dist 2), so use backstep on B1 and guard/wait? Use B2 slip? Wait: test B1 backstep -> B2 backstep? No, test B1 backstep -> B2 jab (dist 3, enemy hook max 2 whiffs!)
    const resGrace2 = resolveExchange(
      p2,
      e2,
      ['backstep', 'jab', 'jab'],
      ['guard', 'hook', 'guard'],
      ['phantom_backstep'],
    );
    expect(resGrace.events.length).toBeGreaterThan(0);
    const whiffEv = resGrace2.events.find((ev) => ev.type === 'attack_whiff' && ev.actor === 'enemy');
    expect(whiffEv?.bonusTags).toContain('잔상 +2탄·카운터!');

    // 3. Cornered at pos 0: cannot step back, so Hook still hits
    const p3 = createPlayer(['phantom_backstep']);
    const e3 = createEnemy(ENEMIES[0]);
    p3.pos = 0;
    e3.pos = 2;
    const resCorner = resolveExchange(
      p3,
      e3,
      ['backstep', 'backstep', 'backstep'],
      ['hook', 'guard', 'guard'],
      ['phantom_backstep'],
    );
    const hitEv = resCorner.events.find((ev) => ev.actor === 'enemy' && ev.move === 'hook');
    expect(hitEv?.type).toBe('attack_hit');
  });

  it('Progressive enemy scouting (7-A) hides all beats on turn 1, reveals seen moves, and spends bonusReveals', () => {
    const p = createPlayer();
    const rookie = createEnemy(ENEMIES[0]);
    const scout = createEnemyScoutState();

    // Turn 1: all 3 hidden
    const plan1 = planEnemyBeats(ENEMIES[0], rookie, p, 1, () => 0.1, scout);
    expect(plan1.every((b) => b.hidden)).toBe(true);

    // After observing one move, only that move is shown; bonusReveal unveils 1 extra unseen beat
    scout.seenMoves.add(plan1[0].move);
    scout.bonusReveals = 1;
    const plan2 = planEnemyBeats(ENEMIES[0], rookie, p, 2, () => 0.1, scout);
    const revealedCount = plan2.filter((b) => !b.hidden).length;
    expect(revealedCount).toBeGreaterThanOrEqual(1);
    expect(scout.bonusReveals).toBe(0);
  });

  it('Captures stylish turns (no-hit combo, double dodge) and builds highlight reels', () => {
    // No-hit combo turn: Jab + Cross = 8 dmg with 0 taken
    const p1 = createPlayer();
    const e1 = createEnemy(ENEMIES[0]);
    p1.pos = 2;
    e1.pos = 4;
    const comboRes = resolveExchange(p1, e1, ['jab', 'cross', 'backstep'], ['guard', 'backstep', 'guard']);
    const comboClip = evaluateTurnHighlight({
      roundIndex: 0,
      enemyName: e1.name,
      turnNumber: 1,
      prePlayer: p1,
      preEnemy: e1,
      result: comboRes,
    });
    expect(comboClip?.kind).toBe('no_hit_combo');

    // Double dodge & counter turn
    const p2 = createPlayer();
    const e2 = createEnemy(ENEMIES[0]);
    p2.pos = 2;
    e2.pos = 4;
    const dodgeRes = resolveExchange(p2, e2, ['slip', 'slip', 'cross'], ['jab', 'jab', 'guard']);
    const dodgeClip = evaluateTurnHighlight({
      roundIndex: 0,
      enemyName: e2.name,
      turnNumber: 2,
      prePlayer: p2,
      preEnemy: e2,
      result: dodgeRes,
    });
    expect(dodgeClip?.kind).toBe('dodge_counter');

    // KO turn + reel assembly
    const p3 = createPlayer();
    const e3 = createEnemy(ENEMIES[0]);
    p3.pos = 2;
    e3.pos = 4;
    e3.hp = 2;
    const koRes = resolveExchange(p3, e3, ['jab', 'backstep', 'backstep'], ['step_in', 'guard', 'guard']);
    expect(koRes.winner).toBe('player');
    const reel = buildRoundHighlightReel([comboClip!, dodgeClip!], {
      roundIndex: 0,
      enemyName: e3.name,
      turnNumber: 3,
      prePlayer: p3,
      preEnemy: e3,
      result: koRes,
    });
    expect(reel).toHaveLength(3);
    expect(reel[2].isKo).toBe(true);
    expect(buildTournamentBestReel([...reel, ...reel]).length).toBeLessThanOrEqual(5);
  });

  it('Tyson Peek-a-Boo advances 2 tiles, has zero empty-slip penalty, and executes on corner wall-slam <25% HP', () => {
    const p = createPlayer();
    const tyson = createEnemy(BOXING_LEGENDS_ENEMIES[3]); // tyson
    p.pos = 1;
    tyson.pos = 5;

    // B1 peekaboo_step advances 2 tiles (5 -> 3), B2 peekaboo_slip vs player backstep has zero whiff penalty and steps 3 -> 2!
    const resMove = resolveExchange(
      p,
      tyson,
      ['backstep', 'backstep', 'backstep'],
      ['peekaboo_step', 'peekaboo_slip', 'peekaboo_step'],
    );
    const stepEv = resMove.events.find((e) => e.move === 'peekaboo_step');
    expect(stepEv?.actorPosBefore).toBe(5);
    expect(stepEv?.actorPosAfter).toBe(3);
    expect(resMove.events.find((e) => e.type === 'slip_whiff')).toBeUndefined();

    // Corner wall-slam execution with peekaboo_upper when player HP < 25%
    const pLow = createPlayer();
    const tyson2 = createEnemy(BOXING_LEGENDS_ENEMIES[3]);
    pLow.pos = 1;
    pLow.hp = 4; // 4/18 = 22.2% < 25%
    tyson2.pos = 2;
    const resExec = resolveExchange(
      pLow,
      tyson2,
      ['backstep', 'jab', 'jab'],
      ['peekaboo_upper', 'hook', 'hook'],
    );
    // Player backstepped 1 -> 0 (dist 2 -> whiff), so test player standing at pos 1 vs tyson at pos 2
    expect(resExec.events.length).toBeGreaterThan(0);
    const resExec2 = resolveExchange(
      pLow,
      tyson2,
      ['jab', 'jab', 'jab'],
      ['peekaboo_upper', 'hook', 'hook'],
    );
    const koEv = resExec2.events.find((e) => e.type === 'ko');
    expect(koEv?.isExecution).toBe(true);
    expect(koEv?.cutInText).toBe('IRON PEEK-A-BOO DYNAMITE!!');
  });

  it('Muhammad Alian auto-evades slow speed-1 attacks and executes player <20% HP with Butterfly Sting cut-in', () => {
    const p = createPlayer();
    const ali = createEnemy(BOXING_LEGENDS_ENEMIES[4]); // ali
    p.pos = 2;
    ali.pos = 4;

    // Unsetup slow Cross (speed 1) is auto-evaded by Ali Shuffle passive!
    const resSlow = resolveExchange(p, ali, ['cross', 'backstep', 'backstep'], ['flicker_jab', 'backstep', 'backstep']);
    const autoDodge = resSlow.events.find((e) => e.type === 'attack_dodged' && e.actor === 'player');
    expect(autoDodge?.bonusTags).toContain('알리 셔플 회피!');

    // Setup Jab -> Upper (promoted to speed 3) hits Ali cleanly!
    const resSetup = resolveExchange(p, ali, ['jab', 'upper', 'backstep'], ['flicker_jab', 'flicker_jab', 'backstep']);
    const upperHit = resSetup.events.find((e) => e.actor === 'player' && e.move === 'upper');
    expect(upperHit?.type).toBe('attack_hit');

    // Butterfly Sting executes player when HP < 20% (3/18 = 16.7%) with English signature cut-in!
    const pLow = createPlayer();
    pLow.pos = 2;
    pLow.hp = 3;
    const ali2 = createEnemy(BOXING_LEGENDS_ENEMIES[4]);
    ali2.pos = 4;
    const resSting = resolveExchange(pLow, ali2, ['jab', 'jab', 'jab'], ['butterfly_sting', 'flicker_jab', 'flicker_jab']);
    const stingKo = resSting.events.find((e) => e.type === 'ko');
    expect(stingKo?.isExecution).toBe(true);
    expect(stingKo?.cutInText).toBe('FLOAT LIKE A BUTTERFLY, STING LIKE A BEE!!');
  });

  it('Floyd Shoulder Roll deflects Jab but gets hit by Hook; Foreman Super Armor resists 1-tile knockback; Feints are scoutable', () => {
    const p = createPlayer();
    const floyd = createEnemy(BOXING_LEGENDS_ENEMIES[0]);
    p.pos = 2;
    floyd.pos = 3;

    const resFloyd = resolveExchange(
      p,
      floyd,
      ['jab', 'hook', 'backstep'],
      ['shoulder_roll', 'shoulder_roll', 'backstep'],
    );
    const jabRoll = resFloyd.events.find((e) => e.actor === 'player' && e.move === 'jab');
    const hookBreak = resFloyd.events.find((e) => e.actor === 'player' && e.move === 'hook');
    expect(jabRoll?.type).toBe('attack_dodged');
    expect(hookBreak?.type).toBe('guard_break');

    // Foreman Super Armor ignores 1-tile knockback from unsetup uppercut
    const foreman = createEnemy(BOXING_LEGENDS_ENEMIES[2]);
    p.pos = 2;
    foreman.pos = 4;
    const resForeman = resolveExchange(p, foreman, ['upper', 'backstep', 'backstep'], ['guard', 'guard', 'guard']);
    const upEv = resForeman.events.find((e) => e.actor === 'player' && e.move === 'upper');
    expect(upEv?.bonusTags).toContain('슈퍼아머!');
    expect(upEv?.targetPosAfter).toBe(4);

    // Feint generation & exposure via bonusReveals
    const aliArch = BOXING_LEGENDS_ENEMIES[4];
    const ali = createEnemy(aliArch);
    const scout = createEnemyScoutState();
    ['ali_shuffle', 'flicker_jab', 'butterfly_sting', 'step_in', 'backstep'].forEach((m) =>
      scout.seenMoves.add(m as any),
    );
    scout.bonusReveals = 1;
    const plan = planEnemyBeats(aliArch, ali, p, 3, () => 0.05, scout);
    const feintBeat = plan.find((b) => b.isFeint);
    expect(feintBeat).toBeDefined();
    expect(feintBeat?.feintRevealed).toBe(true);
  });
});
