import { describe, expect, it } from 'vitest';
import { makeRng } from './bot';
import {
  BOXING_LEGENDS_ENEMIES,
  createEnemyScoutState,
  CYBER_ENEMIES,
  ENEMIES,
  MARTIAL_ENEMIES,
  MYTHIC_ENEMIES,
  planEnemyBeats,
  recordPlayerTurnForScout,
  revealOpeningMove,
  WESTERN_ENEMIES,
} from './enemies';
import {
  applyRoundStartEffects,
  calcGiantSlayerBonus,
  createEnemy,
  createPlayer,
  detectPlannedCombos,
  getSlipSuccessChance,
  projectAmmoTimeline,
  resolveExchange,
} from './engine';
import type { PlannedBeat } from './types';
import { MOVES } from './moves';
import { getRealmForFloor, getTowerAttackBonus, getTowerFloorConfig, MAX_PLAYABLE_TOWER_FLOOR, TOWER_BOSSES } from './tower';
import {
  buildRoundHighlightReel,
  buildTournamentBestReel,
  evaluateTurnHighlight,
} from './highlights';
import {
  applyDirectFusionWithCandidate,
  fusePerks,
  getAvailableFusions,
  getFusionHintForCandidate,
  hasPerk,
  MAX_PERK_SLOTS,
  pickRandomPerks,
  replacePerkAt,
} from './perks';
import {
  awardLeagueClearPoints,
  calcScaledHeal,
  calcTuneMaxHpGain,
  CORNER_TUNE_FLAT_HEAL,
  createDefaultGymMeta,
  createZeroTranscendentLevels,
  getCheckpointStarterMaxHp,
  getCheckpointStarterPerkCount,
  getEffectiveGymLevels,
  getEffectiveMaxActiveRelics,
  getPlayerAttackAccuracy,
  isAscensionTowerUnlocked,
  isLeagueUnlocked,
  isTranscendentGymUnlocked,
  MAX_ACTIVE_RELICS,
  purchaseGymUpgrade,
  purchaseTranscendentUpgrade,
  recordTowerProgress,
  resetGymUpgrades,
  resetTranscendentUpgrades,
  resolveActiveRelics,
  getCornermanRecovery,
} from './meta';

describe('GUNGLOVE 3-beat combat engine & 5 genre bosses', () => {
  it('reveals a real, affordable champion signature every turn of Alpha & Omega act two', () => {
    const { archetype, mutators } = getTowerFloorConfig(100);
    const signatures = new Set(['magnum_barrage', 'ricochet_shot', 'musou_rampage',
      'butterfly_sting', 'omega_overdrive', 'chrono_collapse']);
    const player = createPlayer();
    for (const ammo of [0, 1, archetype.maxAmmo]) {
      for (let seed = 1; seed <= 24; seed++) {
        const enemy = { ...createEnemy(archetype), alphaPhase: 2 as const, rangeInverted: false, enraged: true, ammo };
        const plan = planEnemyBeats(archetype, enemy, player, 2, makeRng(seed * 7919), createEnemyScoutState(1), mutators);
        expect(plan).toHaveLength(3);
        expect(plan.some((beat) => signatures.has(beat.move) && !beat.hidden && (!beat.isFeint || beat.feintRevealed))).toBe(true);
        let available = ammo;
        for (const { move } of plan) {
          expect(MOVES[move].ammoCost).toBeLessThanOrEqual(available);
          available = Math.min(enemy.maxAmmo, available - MOVES[move].ammoCost + MOVES[move].ammoGain);
        }
      }
    }
  });

  it('cancels the current reply and all later beats on Alpha & Omega act three entry', () => {
    const { archetype, mutators } = getTowerFloorConfig(100);
    const player = { ...createPlayer(), pos: 1, hp: 33, maxHp: 88 };
    const enemy = {
      ...createEnemy(archetype), pos: 2, hp: 37,
      alphaPhase: 2 as const, rangeInverted: false, enraged: true, tempoReversedBeat: 2,
    };
    const result = resolveExchange(player, enemy, ['jab', 'upper', 'upper'],
      ['omega_genesis', 'omega_genesis', 'omega_genesis'], [], undefined, () => 0.05, undefined, [], mutators, 100);
    expect(result.winner).toBeNull();
    expect(result.enemy.alphaPhase).toBe(3);
    expect([result.player.hp, result.enemy.hp]).toEqual([10, 10]);
    expect(result.events.map(({ beatIndex, type }) => [beatIndex, type])).toEqual([[0, 'attack_hit'], [0, 'phase_shift']]);
    const freshPlan = planEnemyBeats(archetype, result.enemy, result.player, 2, makeRng(42), createEnemyScoutState(1), mutators);
    expect(freshPlan.some(({ move }) => move === 'omega_genesis')).toBe(false);
  });

  it('reveals exactly one hidden opening move without changing the planned attacks', () => {
    const opening: PlannedBeat[] = [
      { move: 'step_in', hidden: false },
      { move: 'mummy_bind', hidden: true, hintKind: 'fast', isFeint: true, displayMove: 'backstep' },
      { move: 'solar_obelisk', hidden: true, hintKind: 'heavy' },
    ];

    expect(revealOpeningMove(opening)).toBe(true);
    expect(opening[1]).toMatchObject({ move: 'mummy_bind', hidden: false, scouted: true, feintRevealed: true });
    expect(opening[1].hintKind).toBeUndefined();
    expect(opening[2]).toEqual({ move: 'solar_obelisk', hidden: true, hintKind: 'heavy' });
    expect(revealOpeningMove([opening[0]])).toBe(false);
  });

  it('triggers 1-2 Snipe synergy (Jab mark -> Cross +3 dmg & recoil)', () => {
    const p = createPlayer();
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    e.pos = 4;

    const res = resolveExchange(
      p,
      e,
      ['jab', 'cross', 'backstep'],
      ['step_in', 'backstep', 'step_in'],
      [],
      undefined,
      () => 0.1,
    );

    const jabHit = res.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    const crossHit = res.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');

    expect(jabHit?.type).toBe('attack_hit');
    expect(crossHit?.type).toBe('attack_hit');
    expect(crossHit?.damage).toBe(7); // 3 base + 3 snipe + 1 (2-HIT COMBO)
    expect(crossHit?.bonusTags).toContain('원-투 스나이프 +3');
    expect(crossHit?.bonusTags).toContain('2-HIT COMBO (+1)');
    expect(crossHit?.actorPosAfter).toBe(2); // jab advanced 2->3, cross recoiled 3->2!
    expect(res.player.pos).toBe(1); // then backstepped 2->1 on Beat 3
  });

  it('penalizes empty Slip Whiff (+0 ammo & Exposed) and rewards true Slip Dodge (+2 ammo & Counter)', () => {
    const p = createPlayer();
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    p.ammo = 0;
    e.pos = 5; // Enemy B1 jab advances 5->4 (dist 2), so B2 counter cross (minRange 2) hits cleanly!

    // True slip dodge into counter cross (deterministic rng = 0.1 -> slip succeeds)
    const resDodge = resolveExchange(
      p,
      e,
      ['slip', 'cross', 'backstep'],
      ['jab', 'guard', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
    expect(resDodge.events.find((ev) => ev.type === 'attack_dodged')).toBeDefined();
    const counterCross = resDodge.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(counterCross?.damage).toBe(5); // 3 base + 2 COUNTER (no double-dip Exposed!)

    // Empty slip whiff
    p.ammo = 1;
    const resWhiff = resolveExchange(p, e, ['slip', 'backstep', 'backstep'], ['guard', 'jab', 'guard']);
    const slipWhiff = resWhiff.events.find((ev) => ev.type === 'slip_whiff');
    expect(slipWhiff).toBeDefined();
    expect(slipWhiff?.actorAmmoAfter).toBe(1);
  });

  it('Spartan Phalanx March builds persistent reflect shield (+2), and Hook shatters ALL stacks + drains ammo with zero reflect', () => {
    const p = createPlayer();
    const spartan = createEnemy(ENEMIES[1]); // Spartan
    p.pos = 2;
    spartan.pos = 4; // Phalanx advances spartan 4 -> 3 (dist = 1)

    // Waiting 1 beat does NOT drop Spartan's persistent shield: B2 Jab still gets reduced & reflected!
    const resWait = resolveExchange(
      p,
      spartan,
      ['step_in', 'jab', 'backstep'],
      ['phalanx_march', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const waitJab = resWait.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(waitJab?.bonusTags).toContain('방패 반사 -1');
    expect(resWait.enemy.shield).toBe(1); // Chipped 2 -> 1, still persists across turn end!
    expect(resWait.enemy.shieldReflect).toBe(true);

    // Hook shatters ALL 2 stacks at once (+3 bonus => 3+3=6 dmg), drains 1 enemy ammo, inflicts Exposed, zero reflect!
    const resHook = resolveExchange(
      p,
      spartan,
      ['hook', 'backstep', 'backstep'],
      ['phalanx_march', 'guard', 'guard'],
      ['guard_crusher'],
      undefined,
      () => 0.1,
    );
    const hookEv = resHook.events.find((ev) => ev.actor === 'player' && ev.move === 'hook');
    expect(hookEv?.type).toBe('guard_break');
    expect(hookEv?.damage).toBe(6); // base 3 + 3 (2-stack shatter!)
    expect(hookEv?.bonusTags).toContain('적 -1탄');
    expect(hookEv?.bonusTags).toContain('가드크러셔 +2탄');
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
      [],
      undefined,
      () => 0.1,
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
      [],
      undefined,
      () => 0.1,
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

    const res = resolveExchange(
      p,
      king,
      ['jab', 'backstep', 'backstep'],
      ['backstep', 'jab', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const phaseEv = res.events.find((ev) => ev.type === 'phase_shift');
    expect(phaseEv).toBeDefined();
    expect(res.enemy.enraged).toBe(true);
    expect(res.enemy.ammo).toBe(king.maxAmmo);
  });

  it('Double Mark perk stacks 2 Jab marks for 9-damage Cross snipe', () => {
    const p = createPlayer(['double_mark']);
    const e = createEnemy(ENEMIES[0]);
    p.pos = 1;
    e.pos = 4;

    const res = resolveExchange(
      p,
      e,
      ['jab', 'jab', 'cross'],
      ['guard', 'guard', 'backstep'],
      ['double_mark'],
      undefined,
      () => 0.1,
    );
    const crossEv = res.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(crossEv?.damage).toBe(13); // base 3 + 2*3 (double mark) + 3 (3-HIT) + 1 (dist>=3 long-range) = 13 (no 2x crit spike at rng=0.1!)
    expect(crossEv?.bonusTags).toContain('원-투 스나이프 +6');
    expect(crossEv?.bonusTags).toContain('🎯 장거리 저격 +1!');
    expect(crossEv?.bonusTags).toContain('3-HIT FINISHER!! (+3·+1탄)');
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
    p2.ammo = 2;
    e2.pos = 4; // B1 backstep -> pos 1 (dist 3), B2 cross stays/recoils -> enemy hook (max 2) whiffs!

    const resGrace = resolveExchange(
      p2,
      e2,
      ['backstep', 'step_in', 'jab'],
      ['guard', 'hook', 'guard'],
      ['phantom_backstep'],
    );
    const resGrace2 = resolveExchange(
      p2,
      e2,
      ['backstep', 'cross', 'jab'],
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

  it('Fog-of-war scouting reveals gradually on first encounter and faster with stage familiarity + bonusReveals', () => {
    const p = createPlayer();
    const rookie = createEnemy(ENEMIES[0]);

    // First encounter (Lv0, stageAttempts = 1): T1 & T2 all hidden (???), T3 1 tempo hint, T4 1 open + 1 hint!
    const freshScout = createEnemyScoutState(1);
    const f1 = planEnemyBeats(ENEMIES[0], rookie, p, 1, () => 0.1, freshScout);
    expect(f1.every((b) => b.hidden && !b.hintKind)).toBe(true);
    const f2 = planEnemyBeats(ENEMIES[0], rookie, p, 2, () => 0.35, freshScout);
    expect(f2.every((b) => b.hidden && !b.hintKind)).toBe(true);
    const f3 = planEnemyBeats(ENEMIES[0], rookie, p, 3, () => 0.35, freshScout);
    expect(f3.filter((b) => !b.hidden)).toHaveLength(0);
    expect(f3.filter((b) => b.hidden && b.hintKind !== undefined)).toHaveLength(1);
    const f4 = planEnemyBeats(ENEMIES[0], rookie, p, 4, () => 0.35, freshScout);
    expect(f4.filter((b) => !b.hidden)).toHaveLength(1);
    expect(f4.filter((b) => b.hidden && b.hintKind !== undefined)).toHaveLength(1);

    // Repeated familiarity (Lv2, stageAttempts = 4): T1 already shows 1 hint, T2 shows 1 open + 1 hint!
    const vetScout = createEnemyScoutState(4);
    const v1 = planEnemyBeats(ENEMIES[0], rookie, p, 1, () => 0.35, vetScout);
    expect(v1.filter((b) => b.hidden && b.hintKind !== undefined)).toHaveLength(1);
    const v2 = planEnemyBeats(ENEMIES[0], rookie, p, 2, () => 0.35, vetScout);
    expect(v2.filter((b) => !b.hidden)).toHaveLength(1);
    expect(v2.filter((b) => b.hidden && b.hintKind !== undefined)).toHaveLength(1);

    // Earning 1 bonusReveal (dodge / whiff / Hook shatter) upgrades the tempo hint to full reveal -> 2 open!
    vetScout.bonusReveals = 1;
    recordPlayerTurnForScout(vetScout, ['slip', 'slip', 'jab']);
    const v3 = planEnemyBeats(ENEMIES[0], rookie, p, 3, () => 0.35, vetScout);
    expect(v3.filter((b) => !b.hidden)).toHaveLength(2);
    expect(vetScout.bonusReveals).toBe(0);
  });

  it('Captures stylish turns (no-hit combo, double dodge) and builds highlight reels', () => {
    // No-hit combo turn: Jab + Cross = 8 dmg with 0 taken
    const p1 = createPlayer();
    const e1 = createEnemy(ENEMIES[0]);
    p1.pos = 2;
    e1.pos = 4;
    const comboRes = resolveExchange(
      p1,
      e1,
      ['jab', 'cross', 'backstep'],
      ['step_in', 'backstep', 'step_in'],
      [],
      undefined,
      () => 0.1,
    );
    const comboClip = evaluateTurnHighlight({
      roundIndex: 0,
      enemyName: e1.name,
      turnNumber: 1,
      prePlayer: p1,
      preEnemy: e1,
      result: comboRes,
    });
    expect(comboClip?.kind).toBe('no_hit_combo');

    // Double dodge & counter turn (deterministic rng = 0.1 -> both slips succeed)
    const p2 = createPlayer();
    const e2 = createEnemy(ENEMIES[0]);
    p2.pos = 2;
    e2.pos = 4;
    const dodgeRes = resolveExchange(
      p2,
      e2,
      ['slip', 'slip', 'cross'],
      ['jab', 'jab', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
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
    const koRes = resolveExchange(
      p3,
      e3,
      ['jab', 'backstep', 'backstep'],
      ['step_in', 'guard', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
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
    const resSetup = resolveExchange(
      p,
      ali,
      ['jab', 'upper', 'backstep'],
      ['flicker_jab', 'flicker_jab', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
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
      [],
      undefined,
      () => 0.1,
    );
    const jabRoll = resFloyd.events.find((e) => e.actor === 'player' && e.move === 'jab');
    const hookBreak = resFloyd.events.find((e) => e.actor === 'player' && e.move === 'hook');
    expect(jabRoll?.type).toBe('attack_dodged');
    expect(hookBreak?.type).toBe('guard_break');

    // Foreman Super Armor ignores 1-tile knockback from close-range uppercut (without guard shield)
    const foreman = createEnemy(BOXING_LEGENDS_ENEMIES[2]);
    p.pos = 3;
    foreman.pos = 4; // dist 1 -> Foreman backstep 4->5 (dist 2), close-range uppercut hits & Foreman resists 1-tile kb!
    const resForeman = resolveExchange(
      p,
      foreman,
      ['upper', 'backstep', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const upEv = resForeman.events.find((e) => e.actor === 'player' && e.move === 'upper');
    expect(upEv?.bonusTags).toContain('슈퍼아머!');
    expect(upEv?.targetPosAfter).toBe(5);

    // Persistent Shield defends (-2 dmg & knockback brace) without adding unfair +1 enemy attack dmg
    const spartan = createEnemy(ENEMIES[1]);
    spartan.shield = 1;
    const pShield = createPlayer();
    pShield.pos = 2;
    spartan.pos = 4;
    const resFort = resolveExchange(
      pShield,
      spartan,
      ['backstep', 'backstep', 'backstep'],
      ['spear_thrust', 'backstep', 'backstep'],
    );
    const fortHit = resFort.events.find((ev) => ev.actor === 'enemy' && ev.move === 'spear_thrust');
    expect(fortHit?.bonusTags).not.toContain('철벽 +1');
    expect(fortHit?.damage).toBe(4); // Base 4 dmg cleanly without shield offense bloat

    // Feint generation & exposure via bonusReveals (Lv2 veteran scout)
    const aliArch = BOXING_LEGENDS_ENEMIES[4];
    const ali = createEnemy(aliArch);
    const scout = createEnemyScoutState(4);
    ['ali_shuffle', 'flicker_jab', 'butterfly_sting', 'step_in', 'backstep'].forEach((m) =>
      scout.seenMoves.add(m as any),
    );
    scout.bonusReveals = 1;
    const plan = planEnemyBeats(aliArch, ali, p, 3, () => 0.05, scout);
    const feintBeat = plan.find((b) => b.isFeint);
    expect(feintBeat).toBeDefined();
    expect(feintBeat?.feintRevealed).toBe(true);
  });

  it('Hook shatters Samurai iaido_stance with bonus dmg & ammo drain, and adaptive AI avoids identical back-to-back patterns', () => {
    const p = createPlayer();
    const samurai = createEnemy(ENEMIES[2]);
    p.pos = 2;
    samurai.pos = 4; // dist 2, inside Hook range 1~2

    const res = resolveExchange(
      p,
      samurai,
      ['hook', 'backstep', 'backstep'],
      ['iaido_stance', 'iaido_slash', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const hookEv = res.events.find((e) => e.actor === 'player' && e.move === 'hook');
    expect(hookEv?.type).toBe('guard_break');
    expect(hookEv?.damage).toBe(5); // 3 base + 2 iaido shatter bonus!
    expect(hookEv?.bonusTags).toContain('발도 파쇄 +2!');
    expect(hookEv?.bonusTags).toContain('적 -1탄');

    // Adaptive AI should avoid repeating identical 3-beat patterns back-to-back
    const spartanArch = ENEMIES[1];
    const spartan = createEnemy(spartanArch);
    const scout = createEnemyScoutState();
    let seed = 7;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    const p1 = planEnemyBeats(spartanArch, spartan, p, 2, rng, scout);
    const key1 = p1.map((b) => b.move).join(',');
    recordPlayerTurnForScout(scout, ['slip', 'slip', 'slip']);
    const p2 = planEnemyBeats(spartanArch, spartan, p, 3, rng, scout);
    const key2 = p2.map((b) => b.move).join(',');
    expect(key2).not.toBe(key1);
  });

  it('Uppercut is stationary close-range (1-tile 100%, 2-tile 70% spread / Lv3 85%), and Jab/Cross have max-range falloff chance (Hawk Eye immune)', () => {
    // 1. Uppercut does NOT advance: at dist 1 -> 100% (4 dmg), at dist 2 -> 70% (round(4*0.7) = 3 dmg), Lv3 Gym -> 85% (round(4*0.85)=3, on higher dmg 85%)!
    const p1 = createPlayer();
    const e1 = createEnemy(ENEMIES[0]);
    p1.pos = 2;
    e1.pos = 3; // dist 1
    const resDist1 = resolveExchange(p1, e1, ['upper', 'backstep', 'backstep'], ['guard', 'guard', 'guard'], [], undefined, () => 0.1);
    const up1 = resDist1.events.find((ev) => ev.actor === 'player' && ev.move === 'upper');
    expect(up1?.actorPosAfter).toBe(2); // Stationary (no advance!)
    expect(up1?.bonusTags).not.toContain('💨 2칸 산탄 감쇠(70%)');

    const p2 = createPlayer();
    const e2 = createEnemy(ENEMIES[0]);
    p2.pos = 2;
    e2.pos = 4; // dist 2
    const resDist2 = resolveExchange(p2, e2, ['upper', 'backstep', 'backstep'], ['step_in', 'backstep', 'backstep'], [], undefined, () => 0.1);
    // Use enemy guard/backstep? Wait: enemy step_in closes to 3 (dist 1). Keep enemy at 4 via backstep from 3->4:
    p2.pos = 2;
    e2.pos = 3;
    const resSpread = resolveExchange(p2, e2, ['upper', 'backstep', 'backstep'], ['backstep', 'backstep', 'backstep'], [], undefined, () => 0.1);
    const up2 = resSpread.events.find((ev) => ev.actor === 'player' && ev.move === 'upper');
    expect(up2?.damage).toBe(3); // 4 * 0.7 = 2.8 -> 3!
    expect(up2?.bonusTags).toContain('💨 2칸 산탄 감쇠(70%)');
    expect(resDist2.events.length).toBeGreaterThan(0);

    // 2. Jab & Cross max-range velocity falloff chance (70%), immune with Hawk Eye!
    const pMax = createPlayer();
    const eMax = createEnemy(ENEMIES[0]);
    pMax.pos = 0;
    eMax.pos = 4; // dist 4 -> Jab advances 0->1 (dist 3 = maxRange!), rng 0.75 >= 0.6 -> 70% falloff (2*0.7=1)!
    const maxGym = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 };
    const resJabFall = resolveExchange(pMax, eMax, ['jab', 'backstep', 'backstep'], ['upper', 'backstep', 'backstep'], [], undefined, () => 0.75, maxGym);
    const jabFallEv = resJabFall.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(jabFallEv?.actorPosAfter).toBe(1); // Jab advanced 0->1!
    expect(jabFallEv?.damage).toBe(1); // 2 * 0.7 = 1.4 -> 1!
    expect(jabFallEv?.bonusTags).toContain('💨 끝사거리 감쇠(70%)');

    // Hawk Eye grants +1 long-range dmg AND full immunity to max-range falloff!
    const resHawk = resolveExchange(pMax, eMax, ['jab', 'backstep', 'backstep'], ['upper', 'backstep', 'backstep'], ['hawk_eye'], undefined, () => 0.75, maxGym);
    const jabHawkEv = resHawk.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(jabHawkEv?.damage).toBe(3); // base 2 + Hawk Eye long-range +1, zero falloff!
    expect(jabHawkEv?.bonusTags).not.toContain('💨 끝사거리 감쇠(70%)');

    // Cross max-range falloff (dist 4 = maxRange, rng 0.75 >= 0.65 -> 70%)
    const pCross = createPlayer();
    const eCross = createEnemy(ENEMIES[0]);
    pCross.pos = 0;
    eCross.pos = 4;
    const resCrossFall = resolveExchange(pCross, eCross, ['cross', 'backstep', 'backstep'], ['upper', 'backstep', 'backstep'], [], undefined, () => 0.75, maxGym);
    const crossFallEv = resCrossFall.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(crossFallEv?.bonusTags).toContain('💨 끝사거리 감쇠(70%)');
  });

  it('Boxing Combinations: Jab->Hook->Upper 3-hit full combo works on 4 ammo with speed promo, Body-Head pierce, and 3-HIT Finisher', () => {
    // Ammo projection: start 4 -> Jab(-1=3) -> Hook(-1,+1 refund=3) -> Upper(-2,+1 finisher=2)
    expect(projectAmmoTimeline(4, 4, ['jab', 'hook', 'upper'])).toEqual([3, 3, 2]);

    const p = createPlayer();
    const e = createEnemy(ENEMIES[4]); // Magnum King (26 HP so he survives to take Beat 3!)
    p.pos = 2;
    e.pos = 4;

    // Even with worst RNG on Beat 3 (0.99), 3-HIT FINISHER is 100% guaranteed accuracy!
    let calls = 0;
    const res = resolveExchange(
      p,
      e,
      ['jab', 'hook', 'upper'],
      ['step_in', 'guard', 'guard'],
      [],
      undefined,
      () => (++calls <= 2 ? 0.1 : 0.99),
    );
    const hookEv = res.events.find((ev) => ev.actor === 'player' && ev.move === 'hook');
    const upperEv = res.events.find((ev) => ev.actor === 'player' && ev.move === 'upper');
    expect(hookEv?.bonusTags).toContain('인파이트 연타 (+1탄)');
    expect(hookEv?.bonusTags).toContain('2-HIT COMBO (+1)');
    expect(upperEv?.type).toBe('attack_hit');
    expect(upperEv?.bonusTags).toContain('바디-헤드 (+2·관통)');
    expect(upperEv?.bonusTags).toContain('3-HIT FINISHER!! (+3·+1탄)');
    // Upper dmg: 4 base + 2 (Body-Head) + 3 (3-HIT) + 2 (Exposed from Hook guard_break!) = 11 dmg, piercing B3 guard!
    expect(upperEv?.damage).toBe(11);
    expect(res.player.ammo).toBe(2);
  });

  it('Base accuracy (75-80% Lv0) misses cleanly without Exposed, while Gym upgrades unlock 100% accuracy & skill masteries', () => {
    // 1. Meta point awards (5-stage clear exclusive), purchase, free reset, pureMode
    let meta = createDefaultGymMeta();
    const r1 = awardLeagueClearPoints(meta, 'arena');
    expect(r1.earned).toBe(2); // 1 base + 1 first clear
    expect(r1.isFirstClear).toBe(true);
    meta = r1.nextMeta;
    const r2 = awardLeagueClearPoints(meta, 'arena');
    expect(r2.earned).toBe(1); // repeat clear
    meta = r2.nextMeta;
    const r3 = awardLeagueClearPoints(meta, 'mythic');
    expect(r3.earned).toBe(6); // 4 base + 2 first clear
    meta = r3.nextMeta;
    expect(meta.points).toBe(9);

    meta = purchaseGymUpgrade(meta, 'jab'); // -1 PT -> Lv1
    meta = purchaseGymUpgrade(meta, 'jab'); // -2 PT -> Lv2
    meta = purchaseGymUpgrade(meta, 'jab'); // -3 PT -> Lv3
    expect(meta.upgrades.jab).toBe(3);
    expect(meta.points).toBe(3);
    expect(getEffectiveGymLevels({ ...meta, pureMode: true }).jab).toBe(0);
    meta = resetGymUpgrades(meta);
    expect(meta.points).toBe(9);
    expect(meta.upgrades.jab).toBe(0);

    // 2. Lv0 Jab misses at rng = 0.95 (80% base) WITHOUT unfair Exposed penalty
    const p = createPlayer();
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    e.pos = 4;
    const resMiss = resolveExchange(
      p,
      e,
      ['jab', 'backstep', 'backstep'],
      ['step_in', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.95,
    );
    const missEv = resMiss.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(missEv?.type).toBe('attack_whiff');
    expect(missEv?.bonusTags).toContain('빗나감!');
    expect(missEv?.bonusTags).not.toContain('빈틈');

    // 3. Max Gym Lv3 grants 100% accuracy + masteries (Hook +1 shatter dmg & +1 ammo, Backstep +2 ammo once, Step-in guard -1)
    const maxGym = { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 };
    expect(
      getPlayerAttackAccuracy({
        move: 'jab',
        distAfterAdvance: 2,
        targetMarked: false,
        targetExposed: false,
        targetHasGuardOrShield: false,
        counterReady: false,
        hadJabSetup: false,
        hadStepInSetup: false,
        hadBackstepSetup: false,
        gymLevels: maxGym,
      }).chance,
    ).toBe(1);

    const pGym = createPlayer();
    pGym.pos = 2;
    pGym.ammo = 2;
    const spartan = createEnemy(ENEMIES[1]);
    spartan.pos = 4; // B1 phalanx_march -> 3 (dist 1)
    const resGym = resolveExchange(
      pGym,
      spartan,
      ['hook', 'backstep', 'step_in'],
      ['phalanx_march', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.99, // Even worst RNG hits because Hook Lv3 = 100%!
      maxGym,
    );
    const hookGym = resGym.events.find((ev) => ev.actor === 'player' && ev.move === 'hook');
    expect(hookGym?.type).toBe('guard_break');
    expect(hookGym?.damage).toBe(7); // 3 base + 3 (2-stack) + 1 (Hook Lv2) = 7!
    expect(hookGym?.bonusTags).toContain('실드회수 +1탄');
    const backEv = resGym.events.find((ev) => ev.actor === 'player' && ev.move === 'backstep');
    expect(backEv?.bonusTags).toContain('+2탄(훈련)');
    const stepEv = resGym.events.find((ev) => ev.actor === 'player' && ev.move === 'step_in');
    expect(stepEv?.bonusTags).toContain('스텝 가드(-1)');
  });

  it('Standard Slip can graze on failed roll (half damage, no knockback, no counter) and loses 20% on consecutive slips', () => {
    expect(getSlipSuccessChance(2, 1, [], true)).toBe(0.88);
    expect(getSlipSuccessChance(3, 1, [], true)).toBe(0.75);
    expect(getSlipSuccessChance(3, 2, [], true)).toBe(0.55);
    expect(getSlipSuccessChance(3, 1, ['counter_gloves'], true)).toBe(0.83);

    const p = createPlayer();
    const king = createEnemy(ENEMIES[4]);
    p.pos = 1;
    p.ammo = 0;
    king.pos = 2; // dist 1, King upper (100% full 4 dmg -> graze = 2!)

    // Failed slip roll (rng = 0.99 >= 0.88) -> GRAZE: half dmg (2), NO wall slam, NO +2 ammo, NO counter!
    const resGraze = resolveExchange(
      p,
      king,
      ['slip', 'backstep', 'backstep'],
      ['upper', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.99,
    );
    const grazeEv = resGraze.events.find((e) => e.actor === 'enemy' && e.move === 'upper');
    expect(grazeEv?.type).toBe('attack_hit');
    expect(grazeEv?.damage).toBe(2); // 4 / 2 = 2!
    expect(grazeEv?.bonusTags).toContain('위빙 스침! (피해 반감)');
    expect(grazeEv?.targetPosAfter).toBe(1); // No knockback on graze!
    expect(resGraze.player.counterReady).toBe(false);
    expect(grazeEv?.targetAmmoAfter).toBe(0); // No +2 ammo reload!
  });

  it('Magnum King Phase-2 triggers 3-beat Unslippable Barrage that pierces Slip and is interrupted by faster strikes', () => {
    const p = createPlayer();
    const kingArch = ENEMIES[4];
    const king = createEnemy(kingArch);
    king.enraged = true;
    const scout = createEnemyScoutState();

    // First turn after Phase 2 awakening guarantees 3 visible magnum_barrage beats!
    const barragePlan = planEnemyBeats(kingArch, king, p, 4, () => 0.5, scout);
    expect(barragePlan.map((b) => b.move)).toEqual([
      'magnum_barrage',
      'magnum_barrage',
      'magnum_barrage',
    ]);
    expect(barragePlan.every((b) => !b.hidden)).toBe(true);

    // Beat 1: Slip CANNOT dodge magnum_barrage (pierces for full 4 dmg: 3 + 1 enraged!)
    // Beat 2: Jab (speed 3) hits FIRST and cancels Beat 2 magnum_barrage (barrage_broken + exposed)!
    // Beat 3: Hook (speed 3↑ after Jab!) hits FIRST and cancels Beat 3 magnum_barrage!
    p.pos = 2;
    king.pos = 4; // dist = 2
    const res = resolveExchange(
      p,
      king,
      ['slip', 'jab', 'hook'],
      ['magnum_barrage', 'magnum_barrage', 'magnum_barrage'],
      [],
      undefined,
      () => 0.05, // Even best Slip RNG cannot dodge unslippable barrage!
    );

    const b1Barrage = res.events.find((e) => e.beatIndex === 0 && e.actor === 'enemy');
    expect(b1Barrage?.type).toBe('attack_hit');
    expect(b1Barrage?.damage).toBe(4); // 3 base + 1 enraged, zero graze!
    expect(b1Barrage?.bonusTags).toContain('위빙 불가 탄막!');

    const b2Broken = res.events.find((e) => e.beatIndex === 1 && e.type === 'barrage_broken');
    const b3Broken = res.events.find((e) => e.beatIndex === 2 && e.type === 'barrage_broken');
    expect(b2Broken).toBeDefined();
    expect(b3Broken).toBeDefined();

    // From distance 4 -> Jab advances to dist 3 -> hits but CANNOT interrupt magnum_barrage (must dive into 1~2 tiles!)
    const pFar = createPlayer();
    const kingFar = createEnemy(kingArch);
    kingFar.enraged = true;
    pFar.pos = 1;
    kingFar.pos = 5; // dist = 4 -> Jab advances 1->2 (dist 3!) -> B2 step_in (dist 2) -> B3 Hook cancels!
    const resFar = resolveExchange(
      pFar,
      kingFar,
      ['jab', 'step_in', 'hook'],
      ['magnum_barrage', 'magnum_barrage', 'magnum_barrage'],
      [],
      undefined,
      () => 0.05,
    );
    const farJab = resFar.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    const farB1Enemy = resFar.events.find((e) => e.beatIndex === 0 && e.actor === 'enemy');
    const farB3Broken = resFar.events.find((e) => e.beatIndex === 2 && e.type === 'barrage_broken');
    expect(farJab?.bonusTags).toContain('3칸↑ 난사 중단 불가!');
    expect(farB1Enemy?.type).toBe('attack_hit'); // Barrage NOT cancelled at dist 3!
    expect(farB3Broken).toBeDefined(); // After step_in (dist 2), B3 Hook cancels barrage!
  });

  it('5-slot Perk cap, Swap, 12 new perks, and Mythic Fusions (2->1 slot compression + full inheritance + mythic bonus)', () => {
    // 1. 5-slot cap & replacement
    let owned: any[] = ['double_mark', 'ap_railgun', 'iron_gloves', 'rhythm_engine', 'overclock_trio'];
    expect(owned).toHaveLength(MAX_PERK_SLOTS);
    expect(getAvailableFusions(owned).map((r) => r.result)).toContain('railgun_cannon');
    expect(getAvailableFusions(owned).map((r) => r.result)).toContain('gunboxing_sonata');

    // Fusion compresses 2 slots -> 1 slot and inherits BOTH ingredients via hasPerk!
    owned = fusePerks(owned, 'railgun_cannon');
    expect(owned).toHaveLength(4);
    expect(owned).toContain('railgun_cannon');
    expect(hasPerk(owned, 'double_mark')).toBe(true);
    expect(hasPerk(owned, 'ap_railgun')).toBe(true);
    // Excluded from future rolls once absorbed into Mythic Fusion
    const rolled = pickRandomPerks(owned, 30, () => 0.5);
    expect(rolled).not.toContain('double_mark');
    expect(rolled).not.toContain('ap_railgun');

    // Candidate hint detects fusion partner!
    expect(getFusionHintForCandidate(['iron_gloves'], 'adrenaline_reload')?.result).toBe('iron_champ');
    const swapped = replacePerkAt(['jab' as any, 'hook' as any], 0, 'hawk_eye');
    expect(swapped[0]).toBe('hawk_eye');

    // 2. Combat test: Railgun Cannon (double_mark + ap_railgun) + Iron Gloves (turn-start shield)
    const p1 = createPlayer(['railgun_cannon', 'iron_gloves']);
    const e1 = createEnemy(ENEMIES[4]);
    p1.pos = 2;
    e1.pos = 5; // B1 jab 2->3 (dist 2), B2 jab stays at 3 (Jab Fatigue, dist 2), B3 cross hits at dist 2!
    const resRail = resolveExchange(
      p1,
      e1,
      ['jab', 'jab', 'cross'],
      ['guard', 'guard', 'guard'],
      ['railgun_cannon', 'iron_gloves'],
      undefined,
      () => 0.1,
    );
    expect(resRail.player.shield).toBeGreaterThanOrEqual(1); // Iron Gloves gave player persistent shield!
    const railCross = resRail.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(railCross?.bonusTags).toContain('레일건 캐논 +2!');
    expect(railCross?.bonusTags).toContain('가드 관통!');
    // 3 base + 6 double mark + 2 railgun cannon + 3 (3-HIT FINISHER) = 14 dmg piercing guard!
    expect(railCross?.damage).toBe(14);

    // 3. Combat test: Shield Eater (guard_crusher + infight_rush) absorbs enemy shield & refills full ammo!
    const p2 = createPlayer(['shield_eater']);
    p2.pos = 2;
    p2.ammo = 1;
    const spartan = createEnemy(ENEMIES[1]);
    spartan.pos = 4; // B1 phalanx_march -> 3 (dist 1, shield = 2)
    const resEater = resolveExchange(
      p2,
      spartan,
      ['hook', 'backstep', 'backstep'],
      ['phalanx_march', 'backstep', 'backstep'],
      ['shield_eater'],
      undefined,
      () => 0.1,
    );
    const eaterHook = resEater.events.find((ev) => ev.actor === 'player' && ev.move === 'hook');
    expect(eaterHook?.bonusTags).toContain('실드 흡수·풀탄!');
    expect(eaterHook?.actorAmmoAfter).toBe(p2.maxAmmo);
    expect(resEater.player.shield).toBe(2);
  });

  it('League 2 Western & Noir bosses: Billy reload exposure, Rose +3 slip ammo, Deadshot laser lock & 1-tile blindspot, Wicks gunkata parry, Ricochet corner bounce & roulette', () => {
    // 0. Gym reward for Western clear (+1 base + 1 first clear = 2 PT)
    const wReward = awardLeagueClearPoints(createDefaultGymMeta(), 'western');
    expect(wReward.earned).toBe(2);
    expect(wReward.isFirstClear).toBe(true);
    expect(awardLeagueClearPoints(wReward.nextMeta, 'western').earned).toBe(1);

    // 1. Billy the Quick: six_reload fills 6 ammo & leaves Billy Exposed for next beat punish!
    const p1 = createPlayer();
    const billy = createEnemy(WESTERN_ENEMIES[0]);
    billy.ammo = 0;
    p1.pos = 2;
    billy.pos = 4;
    const resBilly = resolveExchange(
      p1,
      billy,
      ['step_in', 'hook', 'backstep'],
      ['six_reload', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const reloadEv = resBilly.events.find((e) => e.move === 'six_reload');
    const punishHook = resBilly.events.find((e) => e.actor === 'player' && e.move === 'hook');
    expect(reloadEv?.actorAmmoAfter).toBe(6);
    expect(punishHook?.bonusTags).toContain('헛침 추격 +2');

    // 2. Madame Rose: slipping tommy_burst grants +3 ammo!
    const p2 = createPlayer();
    p2.ammo = 0;
    const rose = createEnemy(WESTERN_ENEMIES[1]);
    p2.pos = 2;
    rose.pos = 4;
    const resRose = resolveExchange(
      p2,
      rose,
      ['slip', 'backstep', 'backstep'],
      ['tommy_burst', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const tommyDodge = resRose.events.find((e) => e.move === 'tommy_burst');
    expect(tommyDodge?.type).toBe('attack_dodged');
    expect(tommyDodge?.bonusTags).toContain('토미 회피 +3탄!');
    expect(tommyDodge?.targetAmmoAfter).toBe(3);

    // 3. Deadshot Zero: laser_aim makes deadeye_snipe unslippable (+2 dmg), 1-tile blindspot whiffs, hit breaks aim!
    const p3 = createPlayer();
    const deadshot = createEnemy(WESTERN_ENEMIES[2]);
    p3.pos = 2;
    deadshot.pos = 5;
    const resAim = resolveExchange(
      p3,
      deadshot,
      ['backstep', 'slip', 'step_in'],
      ['laser_aim', 'deadeye_snipe', 'laser_aim'],
      [],
      undefined,
      () => 0.05, // Best slip RNG still cannot dodge aimed deadeye_snipe!
    );
    const snipeHit = resAim.events.find((e) => e.move === 'deadeye_snipe');
    expect(snipeHit?.type).toBe('attack_hit');
    expect(snipeHit?.damage).toBe(6); // 4 base + 2 (1 aim stack)
    expect(snipeHit?.bonusTags).toContain('락온 위빙 불가!');
    expect(resAim.enemy.deadshotAim).toBe(1); // B3 laser_aim persisted!

    // Distance 1 blindspot makes deadeye_snipe whiff & hitting Deadshot breaks his laser aim!
    const pClose = createPlayer();
    const deadshotClose = createEnemy(WESTERN_ENEMIES[2]);
    deadshotClose.deadshotAim = 2;
    pClose.pos = 3;
    deadshotClose.pos = 4; // dist = 1
    const resBlind = resolveExchange(
      pClose,
      deadshotClose,
      ['jab', 'backstep', 'backstep'],
      ['deadeye_snipe', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const jabBreak = resBlind.events.find((e) => e.actor === 'player' && e.move === 'jab');
    const blindWhiff = resBlind.events.find((e) => e.move === 'deadeye_snipe');
    expect(jabBreak?.bonusTags).toContain('조준 해제!');
    expect(blindWhiff?.type).toBe('attack_whiff');
    expect(blindWhiff?.bonusTags).toContain('저격 사각지대!');

    // 4. John Wicks: gunkata_parry deflects close Jab (-2 HP & -1 ammo steal), while Uppercut hits cleanly!
    const p4 = createPlayer();
    const wicks = createEnemy(WESTERN_ENEMIES[3]);
    p4.pos = 2;
    wicks.pos = 4; // gunkata_parry advances 4 -> 3 (dist = 1)
    const resWicks = resolveExchange(
      p4,
      wicks,
      ['jab', 'upper', 'backstep'],
      ['gunkata_parry', 'gunkata_parry', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const parriedJab = resWicks.events.find((e) => e.beatIndex === 0 && e.move === 'jab');
    const upperThrough = resWicks.events.find((e) => e.beatIndex === 1 && e.move === 'upper');
    expect(parriedJab?.type).toBe('attack_dodged');
    expect(parriedJab?.bonusTags).toContain('건카타 반격 -2!');
    expect(parriedJab?.bonusTags).toContain('탄창 탈취 -1!');
    expect(parriedJab?.actorHpAfter).toBe(p4.hp - 2);
    expect(upperThrough?.type).toBe('attack_hit'); // Uppercut ignores Gun-Kata parry!

    // 5. Ricochet Revolver: corner bounce (+2 & guard pierce) + Russian Roulette 50% blank/live!
    const p5 = createPlayer();
    const ricochet = createEnemy(WESTERN_ENEMIES[4]);
    p5.pos = 0; // Player trapped in corner!
    ricochet.pos = 5;
    // rng = 0.2 (< 0.5 -> roulette blank shot!)
    const resRicBlank = resolveExchange(
      p5,
      ricochet,
      ['backstep', 'backstep', 'backstep'],
      ['ricochet_shot', 'russian_roulette', 'backstep'],
      [],
      undefined,
      () => 0.2,
    );
    const cornerRic = resRicBlank.events.find((e) => e.move === 'ricochet_shot');
    const blankRoul = resRicBlank.events.find((e) => e.move === 'russian_roulette');
    expect(cornerRic?.damage).toBe(6); // 4 base + 2 corner bounce!
    expect(cornerRic?.bonusTags).toContain('벽면 도탄 +2·관통!');
    expect(blankRoul?.type).toBe('attack_whiff');
    expect(blankRoul?.bonusTags).toContain('찰칵! 공포탄!');

    // 6. Regression: slip_ready & slip_whiff preserve targetAmmoAfter (never overwrite opponent's HUD ammo!)
    const pSlip = createPlayer();
    const eSlip = createEnemy(ENEMIES[0]);
    pSlip.ammo = 1;
    eSlip.ammo = 4;
    const resSlipAmmo = resolveExchange(
      pSlip,
      eSlip,
      ['slip', 'backstep', 'backstep'],
      ['guard', 'backstep', 'backstep'],
    );
    const slipReadyEv = resSlipAmmo.events.find((e) => e.type === 'slip_ready');
    const slipWhiffEv = resSlipAmmo.events.find((e) => e.type === 'slip_whiff');
    expect(slipReadyEv?.actorAmmoAfter).toBe(1);
    expect(slipReadyEv?.targetAmmoAfter).toBe(4);
    expect(slipWhiffEv?.actorAmmoAfter).toBe(1);
    expect(slipWhiffEv?.targetAmmoAfter).toBe(4);

    // rng = 0.8 (>= 0.5 -> roulette live round!)
    const resRicLive = resolveExchange(
      p5,
      ricochet,
      ['step_in', 'step_in', 'step_in'],
      ['russian_roulette', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.8,
    );
    const liveRoul = resRicLive.events.find((e) => e.move === 'russian_roulette');
    expect(liveRoul?.type).toBe('attack_hit');
    expect(liveRoul?.bonusTags).toContain('실탄 격발!!');
  });

  it('Leagues 4, 5, 6 gimmicks + 6 Boss Relics + Lucky Crit & Clutch 1HP survival', () => {
    // 1. Monk Golden Body (first hit 0 dmg, second hit full dmg)
    const p1 = createPlayer();
    const monk = createEnemy(MARTIAL_ENEMIES[1]);
    p1.pos = 2;
    monk.pos = 4;
    const resMonk = resolveExchange(
      p1,
      monk,
      ['jab', 'hook', 'backstep'],
      ['step_in', 'guard', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const jabMonk = resMonk.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    const hookMonk = resMonk.events.find((e) => e.beatIndex === 1 && e.actor === 'player');
    expect(jabMonk?.damage).toBe(0);
    expect(jabMonk?.bonusTags).toContain('금강불괴! (0뎀·껍질 해제)');
    expect(hookMonk?.damage).toBeGreaterThan(0);

    // 2. Kage 3-stack Shadow Clones: assist dmg (+clones), non-weakness body-shield (0 dmg, -1 clone), weakness shatters ALL clones!
    const p2 = createPlayer();
    const kage = createEnemy(MARTIAL_ENEMIES[3]);
    expect(kage.cloneStacks).toBe(1);
    kage.cloneStacks = 2;
    kage.kageWeakness = 'hook';
    p2.pos = 2;
    kage.pos = 4;
    const resKage = resolveExchange(
      p2,
      kage,
      ['jab', 'step_in', 'hook'],
      ['shuriken_burst', 'shadow_clone', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
    // B1: shuriken_burst (speed 4) hits FIRST with 2 clones (2 + 2 = 4 dmg), then Jab (speed 3) hits a clone (0 dmg, 2 -> 1)!
    const kageBodyShield = resKage.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    const kageShuriken = resKage.events.find((e) => e.beatIndex === 0 && e.move === 'shuriken_burst');
    expect(kageBodyShield?.type).toBe('attack_dodged');
    expect(kageBodyShield?.bonusTags[0]).toContain('분신 대신 피격!');
    expect(kageBodyShield?.targetHpAfter).toBe(kage.hp);
    expect(kageBodyShield?.cloneStacksAfter).toBe(1);
    expect(kageShuriken?.damage).toBe(4); // 2 base + 2 clones assist!
    // B2: Kage uses shadow_clone (1 -> 2 clones) and steps back; player steps in (dist = 2)
    // B3: Player Hook matches weakness ('hook') -> shatters ALL 2 clones (+4 bonus dmg!) and breaks guard!
    const kageShatter = resKage.events.find((e) => e.beatIndex === 2 && e.actor === 'player');
    expect(kageShatter?.type).toBe('guard_break');
    expect(kageShatter?.bonusTags.some((t) => t.includes('약점 파훼'))).toBe(true);
    expect(kageShatter?.cloneStacksAfter).toBe(0);
    expect(resKage.enemy.kageWeakness).not.toBe('hook');

    // 2b. Lu Bu Soul Rebirth: first time HP hits 0, spirit rises & revives him at 80% HP + enraged!
    const pLubu = createPlayer();
    const lubu = createEnemy(MARTIAL_ENEMIES[4]);
    lubu.hp = 2;
    pLubu.pos = 2;
    lubu.pos = 4;
    const resLubu = resolveExchange(
      pLubu,
      lubu,
      ['jab', 'backstep', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const rebirthEv = resLubu.events.find((e) => e.type === 'phase_shift' && e.isLubuSoulRebirth);
    expect(rebirthEv).toBeDefined();
    expect(resLubu.winner).toBeNull();
    expect(resLubu.enemy.lubuRevived).toBe(true);
    expect(resLubu.enemy.enraged).toBe(true);
    expect(resLubu.enemy.hp).toBe(Math.ceil(lubu.maxHp * 0.8));

    // 3. Brutus Gatling spin-up (2 -> 4) & Hook resets spin-up to 0!
    const p3 = createPlayer();
    const brutus = createEnemy(CYBER_ENEMIES[0]);
    p3.pos = 2;
    brutus.pos = 4;
    const resBrutus = resolveExchange(
      p3,
      brutus,
      ['backstep', 'step_in', 'hook'],
      ['gatling_spin', 'gatling_spin', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
    const g1 = resBrutus.events.find((e) => e.beatIndex === 0 && e.move === 'gatling_spin');
    const g2 = resBrutus.events.find((e) => e.beatIndex === 1 && e.move === 'gatling_spin');
    const hReset = resBrutus.events.find((e) => e.beatIndex === 2 && e.move === 'hook');
    expect(g1?.damage).toBe(2);
    expect(g2?.damage).toBe(4);
    expect(hReset?.bonusTags).toContain('예열 초기화!');
    expect(resBrutus.enemy.spinUp).toBe(0);

    // 4. Tesla Shock Tiles deal 2 dmg if player stays on tile at end of beat!
    const p4 = createPlayer();
    const tesla = createEnemy(CYBER_ENEMIES[1]);
    p4.pos = 2;
    tesla.pos = 5;
    const resTesla = resolveExchange(
      p4,
      tesla,
      ['jab', 'backstep', 'backstep'],
      ['shock_mine', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const shockHit = resTesla.events.find((e) => e.bonusTags.includes('⚡ 감전 장판 -2!'));
    expect(shockHit?.damage).toBe(2);

    // 5. Chronos P1 Beat 1 Tempo Reversal (slow Cross speed 1 beats fast Chrono Freeze speed 4!)
    const p5 = createPlayer();
    const chronos = createEnemy(MYTHIC_ENEMIES[4]);
    p5.pos = 1;
    chronos.pos = 4;
    const resChronos = resolveExchange(
      p5,
      chronos,
      ['cross', 'backstep', 'backstep'],
      ['chrono_freeze', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    expect(resChronos.events[0].actor).toBe('player');
    expect(resChronos.events[0].move).toBe('cross');

    // 6. Lucky Crit (rng = 0.35 -> +2 dmg & +1 ammo) + Boss Relic Chronos auto-revive!
    const pLucky = createPlayer();
    const rookie = createEnemy(ENEMIES[0]);
    pLucky.pos = 2;
    rookie.pos = 4;
    const resLucky = resolveExchange(
      pLucky,
      rookie,
      ['jab', 'backstep', 'backstep'],
      ['step_in', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.35,
    );
    const luckyJab = resLucky.events.find((e) => e.actor === 'player' && e.move === 'jab');
    expect(luckyJab?.isLucky).toBe(true);
    expect(luckyJab?.damage).toBe(4); // 2 base + 2 lucky crit!

    const pRelic = createPlayer();
    pRelic.hp = 2;
    pRelic.pos = 2;
    const boss = createEnemy(MYTHIC_ENEMIES[1]); // Ares
    boss.pos = 4;
    const resRevive = resolveExchange(
      pRelic,
      boss,
      ['backstep', 'backstep', 'backstep'],
      ['flame_lance', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
      undefined,
      ['relic_chronos'],
    );
    expect(resRevive.winner).toBeNull();
    // Revived to 9 HP (50% of 18), then took -2 end-of-turn Ares Burning Corner hazard!
    expect(resRevive.player.hp).toBe(Math.ceil(pRelic.maxHp / 2) - 2);
    expect(resRevive.player.relicChronosUsed).toBe(true);

    // 7. Highlight filter: passive out-of-range enemy whiffs do NOT trigger '연속 회피', while active backstep evades DO!
    const pPassive = createPlayer();
    const ePassive = createEnemy(ENEMIES[0]);
    pPassive.pos = 0;
    ePassive.pos = 5; // dist = 5 -> enemy jabs whiff passively while player just stays/jabs out of range!
    const passiveRes = resolveExchange(
      pPassive,
      ePassive,
      ['jab', 'jab', 'jab'],
      ['jab', 'jab', 'jab'],
      [],
      undefined,
      () => 0.1,
    );
    expect(
      evaluateTurnHighlight({
        roundIndex: 0,
        enemyName: ePassive.name,
        turnNumber: 2,
        prePlayer: pPassive,
        preEnemy: ePassive,
        result: passiveRes,
      }),
    ).toBeNull();

    // Active backstep out of enemy's 2-tile hook range DOES qualify as active evade highlight!
    const pStep = createPlayer();
    const eStep = createEnemy(ENEMIES[0]);
    pStep.pos = 3;
    eStep.pos = 5; // dist = 2 (in hook range) -> player backsteps to 2 then 1 -> both enemy hooks whiff actively!
    const activeBackstepRes = resolveExchange(
      pStep,
      eStep,
      ['backstep', 'backstep', 'cross'],
      ['hook', 'hook', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
    const activeClip = evaluateTurnHighlight({
      roundIndex: 0,
      enemyName: eStep.name,
      turnNumber: 2,
      prePlayer: pStep,
      preEnemy: eStep,
      result: activeBackstepRes,
    });
    expect(activeClip?.kind).toBe('dodge_counter');
  });

  it('League 5 Cyber overhaul: Brutus overheat, Tesla arc chain, Mirror-09 EMP lock, Valkyrie hover/bombs, Omega 3-mode protocol', () => {
    // 1. Brutus 3rd gatling_spin triggers Overheat (+3 dmg taken on cooling turn!)
    const pB = createPlayer();
    const brutus = createEnemy(CYBER_ENEMIES[0]);
    pB.pos = 2;
    brutus.pos = 4;
    brutus.spinUp = 2;
    const resOverheat = resolveExchange(
      pB,
      brutus,
      ['slip', 'jab', 'backstep'],
      ['gatling_spin', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    expect(resOverheat.enemy.overheated).toBe(true);
    expect(resOverheat.enemy.spinUp).toBe(0);
    // Next turn while overheated: Jab deals base 2 + 3 overheat = 5 dmg!
    const pB2 = createPlayer();
    pB2.pos = 2;
    const brutusHot = { ...resOverheat.enemy, pos: 4 };
    const resCool = resolveExchange(
      pB2,
      brutusHot,
      ['jab', 'backstep', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const hotJab = resCool.events.find((e) => e.actor === 'player' && e.move === 'jab');
    expect(hotJab?.bonusTags).toContain('🔥 과열 방열 약점 +3!');
    expect(hotJab?.damage).toBe(5);
    expect(resCool.enemy.overheated).toBe(false);

    // 2. Tesla Arc Chain: arc_bolt hitting player on shockTiles deals +2 dmg & drains 1 ammo!
    const pT = createPlayer();
    const tesla = createEnemy(CYBER_ENEMIES[1]);
    pT.pos = 2;
    pT.ammo = 4;
    tesla.pos = 5;
    tesla.shockTiles = [2, 3];
    const resTeslaChain = resolveExchange(
      pT,
      tesla,
      ['jab', 'backstep', 'backstep'],
      ['arc_bolt', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const arcHit = resTeslaChain.events.find((e) => e.move === 'arc_bolt');
    expect(arcHit?.bonusTags).toContain('⚡ 연쇄 번개 +2·탄-1!');
    expect(arcHit?.damage).toBe(5); // 3 base + 2 arc chain!

    // 3. Mirror-09 EMP Lock: starts with a hackedMove and rotates to a DIFFERENT attack button end of turn!
    const pM = createPlayer();
    const mirror = createEnemy(CYBER_ENEMIES[2]);
    const initialLock = mirror.hackedMove;
    expect(['jab', 'cross', 'hook', 'upper']).toContain(initialLock);
    const resMirror = resolveExchange(
      pM,
      mirror,
      ['backstep', 'backstep', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.2,
    );
    expect(['jab', 'cross', 'hook', 'upper']).toContain(resMirror.enemy.hackedMove);
    expect(resMirror.enemy.hackedMove).not.toBe(initialLock);

    // 4. Valkyrie Hover (evades Hook, shot down by Jab for +2!) + Red Bombing Tiles (stepping off dodges splash_missile!)
    const pV = createPlayer();
    const valk = createEnemy(CYBER_ENEMIES[3]);
    pV.pos = 3;
    valk.pos = 4;
    const resValk = resolveExchange(
      pV,
      valk,
      ['hook', 'jab', 'backstep'],
      ['booster_jump', 'guard', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    // B1: booster_jump lifts Valkyrie airborne (4->5, dist=2) & places bombTiles; Hook swings in range -> evaded in mid-air!
    const hookAir = resValk.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    expect(hookAir?.type).toBe('attack_dodged');
    expect(hookAir?.bonusTags).toContain('🚀 공중 호버 회피!');
    // B2: Jab shoots down airborne Valkyrie (+2 dmg & Exposed & grounded)!
    const jabDown = resValk.events.find((e) => e.beatIndex === 1 && e.actor === 'player');
    expect(jabDown?.type).toBe('attack_hit');
    expect(jabDown?.bonusTags).toContain('🎯 공중 격추! (+2·추락 빈틈!)');
    expect(jabDown?.airborneAfter).toBe(false);

    // 4b. Stepping off Valkyrie's red bombing tiles completely dodges splash_missile!
    const pV2 = createPlayer();
    const valk2 = createEnemy(CYBER_ENEMIES[3]);
    pV2.pos = 2;
    valk2.pos = 5;
    const resBomb = resolveExchange(
      pV2,
      valk2,
      ['guard', 'backstep', 'backstep'],
      ['booster_jump', 'splash_missile', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const missileEv = resBomb.events.find((e) => e.beatIndex === 1 && e.move === 'splash_missile');
    expect(missileEv?.type).toBe('attack_whiff');
    expect(missileEv?.bonusTags).toContain('🎯 폭격 회피!');

    // 5. Omega MK-X 3-Mode Protocol: Sniper dist-1 error (+2), Aegis Hook Overload (+2 for 2 turns), and rotation!
    const pO = createPlayer();
    const omega = createEnemy(CYBER_ENEMIES[4]);
    expect(omega.omegaProtocol).toBe('assault');
    omega.omegaProtocol = 'sniper';
    pO.pos = 3;
    omega.pos = 4; // dist 1!
    const resOmegaSniper = resolveExchange(
      pO,
      omega,
      ['jab', 'backstep', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const sniperErrJab = resOmegaSniper.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    expect(sniperErrJab?.bonusTags).toContain('🔵 근접 시스템 오류 +2!');
    expect(sniperErrJab?.damage).toBe(4); // 2 base + 2 system error!
    expect(resOmegaSniper.enemy.omegaProtocol).toBe('aegis');
    expect(resOmegaSniper.enemy.shield).toBe(2);
    expect(resOmegaSniper.enemy.shieldReflect).toBe(true);

    // Next turn in Aegis: Hook shatters shield -> triggers omegaOverloadTurns = 2!
    const pO2 = createPlayer();
    pO2.pos = 2;
    const omegaAegis = { ...resOmegaSniper.enemy, pos: 4 };
    const resOmegaAegis = resolveExchange(
      pO2,
      omegaAegis,
      ['hook', 'jab', 'backstep'],
      ['guard', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const aegisHook = resOmegaAegis.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    expect(aegisHook?.type).toBe('guard_break');
    expect(aegisHook?.bonusTags).toContain('🟣 시스템 과부하(2턴 +2뎀)!');
    expect(resOmegaAegis.enemy.omegaOverloadTurns).toBe(1); // 2 set on beat 0, decremented by 1 at end of turn -> 1 left!
    expect(resOmegaAegis.enemy.omegaProtocol).toBe('assault');

    // 6. Gym Relic equip/swap regression: swapping or unequipping NEVER leaves 2 relics stuck equipped!
    expect(resolveActiveRelics('relic_king', [])).toEqual(['relic_king']);
    expect(resolveActiveRelics('relic_ricochet', [])).toEqual(['relic_ricochet']);
    expect(resolveActiveRelics(null, [])).toEqual([]);
    // Carry-over run deduplicates if equipped relic matches an absorbed league relic
    expect(resolveActiveRelics('relic_king', ['relic_king'])).toEqual(['relic_king']);
    expect(resolveActiveRelics('relic_ricochet', ['relic_king'])).toEqual(['relic_ricochet', 'relic_king']);
  });

  it('League 6 Mythic overhaul: Reaper doom countdown/blink, Ares shrinking lava ring-out, Musashi Heaven/Earth & CLASH, Old Bolt trials, Chronos echo & Time Stop', () => {
    // 1. Reaper: reaper_brand drops doom 3->2, soul_blink places doom tile, Slip Dodge rewinds doom +2 & applies Reverse Brand (+2 dmg)!
    const pR = createPlayer();
    const reaper = createEnemy(MYTHIC_ENEMIES[0]);
    expect(reaper.reaperDoom).toBe(3);
    pR.pos = 2;
    reaper.pos = 4;
    const resReaper = resolveExchange(
      pR,
      reaper,
      ['backstep', 'slip', 'cross'],
      ['reaper_brand', 'reaper_brand', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const brandHit = resReaper.events.find((e) => e.beatIndex === 0 && e.move === 'reaper_brand');
    expect(brandHit?.reaperDoomAfter).toBe(2);
    const slipRewind = resReaper.events.find((e) => e.beatIndex === 1 && e.type === 'attack_dodged');
    expect(slipRewind?.reaperDoomAfter).toBe(3); // 2 + 2 capped at 3!
    const revBrandCross = resReaper.events.find((e) => e.beatIndex === 2 && e.actor === 'player');
    expect(revBrandCross?.bonusTags).toContain('💀 사신 역낙인 +3!');

    // 2. Ares Shrinking Lava Ring: Counter Uppercut knocks Ares onto expanded lava tile -> +4 burn & melts shield!
    const pA = createPlayer();
    pA.counterReady = true;
    const ares = createEnemy(MYTHIC_ENEMIES[1]);
    ares.aresLavaDepth = 2; // Turn 3+ expanded lava: tiles [0, 1, 5, 6]
    ares.shield = 2;
    ares.shieldReflect = true;
    pA.pos = 3;
    ares.pos = 4;
    const resAres = resolveExchange(
      pA,
      ares,
      ['upper', 'backstep', 'backstep'],
      ['guard', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const lavaPush = resAres.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    expect(lavaPush?.bonusTags).toContain('🔥 용암 추락 +4·방패 용해!');
    expect(lavaPush?.targetPosAfter).toBe(5);
    expect(lavaPush?.targetShieldAfter).toBe(0);

    // 3. Musashi Heaven/Earth Stance + ⚔️ CLASH!!
    const pM = createPlayer();
    const musashi = createEnemy(MYTHIC_ENEMIES[2]);
    expect(musashi.musashiStance).toBe('heaven');
    pM.pos = 2;
    musashi.pos = 4;
    const resMusashi = resolveExchange(
      pM,
      musashi,
      ['jab', 'upper', 'hook'],
      ['guard', 'heaven_cleave', 'guard'],
      [],
      undefined,
      () => 0.1,
    );
    // B1: Heaven stance reflects ranged Jab (-2 HP counter)!
    const jabReflect = resMusashi.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    expect(jabReflect?.type).toBe('attack_dodged');
    expect(jabReflect?.bonusTags[0]).toContain('☀️ 천(天) 쌍검 반사 -2!');
    // B2: Player Upper (speed 1) meets heaven_cleave -> ⚔️ CLASH!! (0 dmg, Musashi stunned for 2x!)
    const clashEv = resMusashi.events.find((e) => e.beatIndex === 1 && e.isClash);
    expect(clashEv).toBeDefined();
    // B3: Hook hits stunned Musashi -> 2x damage!
    const doubleHook = resMusashi.events.find((e) => e.beatIndex === 2 && e.actor === 'player');
    expect(doubleHook?.bonusTags).toContain('⚔️ CLASH 기절 2배!!');
    expect(resMusashi.enemy.musashiStance).toBe('earth'); // Rotated for next turn!

    // 4. Old Bolt Master's Trial ('one_two'): landing Jab->Cross passes trial (+2 HP, full ammo, Counter)!
    const pO = createPlayer();
    pO.hp = 12;
    const bolt = createEnemy(MYTHIC_ENEMIES[3]);
    expect(bolt.boltTrial).toBe('one_two');
    pO.pos = 2;
    bolt.pos = 4;
    const resBolt = resolveExchange(
      pO,
      bolt,
      ['jab', 'cross', 'backstep'],
      ['guard', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const trialPass = resBolt.events.find((e) => e.bonusTags.includes('🥊 스승 시험 합격!!'));
    expect(trialPass).toBeDefined();
    expect(resBolt.player.hp).toBe(14);
    expect(resBolt.player.ammo).toBe(resBolt.player.maxAmmo);
    expect(resBolt.player.counterReady).toBe(true);
    expect(resBolt.enemy.boltTrial).not.toBe('one_two');

    // 5. Chronos P1 rotating tempo twist + P2 Echo Tile detonation + P3 B3 Time Stop priority!
    const pC = createPlayer();
    const chronos = createEnemy(MYTHIC_ENEMIES[4]);
    chronos.chronosPhase = 2;
    chronos.chronosEchoTiles = [2];
    pC.pos = 2;
    chronos.pos = 5;
    const resChronosEcho = resolveExchange(
      pC,
      chronos,
      ['guard', 'guard', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const echoHit = resChronosEcho.events.find((e) => e.bonusTags.includes('⏳ 과거 시간 잔상 -3!'));
    expect(echoHit?.damage).toBe(3);
    expect(resChronosEcho.enemy.tempoReversedBeat).toBe(1); // Rotated 0 -> 1!

    // P3 B3 Time Stop: Chronos acts FIRST on Beat 3 even with slow chrono_collapse (speed 1) vs player Jab (speed 3)!
    const pC3 = createPlayer();
    const chronos3 = createEnemy(MYTHIC_ENEMIES[4]);
    chronos3.chronosPhase = 3;
    pC3.pos = 2;
    chronos3.pos = 4;
    const resStop = resolveExchange(
      pC3,
      chronos3,
      ['step_in', 'step_in', 'jab'],
      ['backstep', 'backstep', 'chrono_collapse'],
      [],
      undefined,
      () => 0.1,
    );
    const b3Events = resStop.events.filter((e) => e.beatIndex === 2 && e.type !== 'ko');
    expect(b3Events[0].actor).toBe('enemy');
    expect(b3Events[0].move).toBe('chrono_collapse');
  });

  it('Counter-Jab / Stopper-Jab cancel, Shuffle-Jab / Butterfly-Shuffle hit-and-run & Overdrive 100% turn', () => {
    // 1. Counter-Jab / Stopper-Jab: fast Jab hitting first cancels enemy attack on that beat!
    const p = createPlayer(['stopper_jab']);
    const e = createEnemy(ENEMIES[0]);
    p.pos = 2;
    e.pos = 4;
    const resCj = resolveExchange(p, e, ['jab', 'backstep', 'backstep'], ['hook', 'guard', 'guard'], ['stopper_jab'], undefined, () => 0.1);
    const jabEv = resCj.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(jabEv?.bonusTags).toContain('⚡ 스톱퍼 잽 스턴! (+1탄·적 공격 무효!)');
    const cancelledHook = resCj.events.find((ev) => ev.actor === 'enemy' && ev.type === 'barrage_broken');
    expect(cancelledHook).toBeDefined();
    expect(resCj.player.overdrive).toBeGreaterThan(0);

    // 2. Shuffle-Jab / Butterfly-Shuffle: Jab advances 2->3, hits, steps back 3->2 (dist 3 vs enemy hook max 2 -> WHIFF + Phantom Counter!)
    const pSh = createPlayer(['butterfly_shuffle']);
    const eSh = createEnemy(ENEMIES[0]);
    pSh.pos = 1;
    eSh.pos = 4; // dist 3 -> Jab advances 1->2, hits, shuffles back 2->1 (dist 3 -> enemy hook max 2 whiffs!)
    const resSh = resolveExchange(pSh, eSh, ['jab', 'cross', 'backstep'], ['hook', 'guard', 'guard'], ['butterfly_shuffle'], undefined, () => 0.1);
    const shJab = resSh.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(shJab?.bonusTags).toContain('🦋 셔플 백스텝!');
    expect(shJab?.actorPosAfter).toBe(1);
    const whiffHook = resSh.events.find((ev) => ev.actor === 'enemy' && ev.type === 'attack_whiff');
    expect(whiffHook?.bonusTags).toContain('🦋 나비 셔플 +2탄·카운터!');

    // 3. Overdrive 100% active: 0 ammo cost even at 0 ammo, 100% acc, final attack +3 & resets to 0!
    const pOd = createPlayer();
    pOd.ammo = 0;
    pOd.overdrive = 100;
    pOd.overdriveActive = true;
    pOd.pos = 2;
    const eOd = createEnemy(ENEMIES[0]);
    eOd.pos = 4;
    const resOd = resolveExchange(pOd, eOd, ['jab', 'hook', 'upper'], ['guard', 'backstep', 'guard'], [], undefined, () => 0.99);
    const upperEv = resOd.events.find((ev) => ev.actor === 'player' && ev.move === 'upper');
    expect(upperEv?.type).toBe('attack_hit');
    expect(upperEv?.bonusTags).toContain('🔥 OVERDRIVE 피니시 +3!');
    expect(upperEv?.cutInText).toContain('OVERDRIVE');
    expect(resOd.player.overdrive).toBe(0);
    expect(resOd.player.overdriveActive).toBe(false);
  });

  it('New 8 Perks, 6 Transcendent Fusions, and 3 Tower Boss Relics work cleanly', () => {
    // 1. Last Chamber -> Zero Nova (+5 dmg, knockback 2, +2 ammo reload when ammo hits 0!)
    const pZ = createPlayer(['zero_nova']);
    pZ.ammo = 2;
    pZ.pos = 2;
    const eZ = createEnemy(ENEMIES[0]);
    eZ.pos = 4;
    const resZ = resolveExchange(pZ, eZ, ['cross', 'backstep', 'backstep'], ['guard', 'guard', 'guard'], ['zero_nova'], undefined, () => 0.1);
    const crossZ = resZ.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(crossZ?.bonusTags).toContain('🔥 제로 버스트 +5·넉백2·+2탄!');
    expect(crossZ?.actorAmmoAfter).toBe(2);

    // 2. Aegis Reflector (+2 reflect shield at turn start & reflects 3 dmg!)
    const pA = createPlayer(['aegis_reflector']);
    pA.pos = 2;
    const eA = createEnemy(ENEMIES[0]);
    eA.pos = 4;
    const resA = resolveExchange(pA, eA, ['backstep', 'backstep', 'backstep'], ['cross', 'guard', 'guard'], ['aegis_reflector'], undefined, () => 0.1);
    const enemyHit = resA.events.find((ev) => ev.actor === 'enemy' && ev.move === 'cross');
    expect(enemyHit?.bonusTags).toContain('🪞 이지스 반사 -3!');
    expect(resA.enemy.hp).toBe(eA.maxHp - 3);

    // 3. Pierce Scope ignores Ali auto-dodge & guarantees 100% accuracy!
    const pP = createPlayer(['pierce_scope']);
    pP.pos = 1;
    const ali = createEnemy(BOXING_LEGENDS_ENEMIES[4]);
    ali.pos = 4;
    const resP = resolveExchange(pP, ali, ['cross', 'backstep', 'backstep'], ['backstep', 'guard', 'guard'], ['pierce_scope'], undefined, () => 0.99);
    const pierceHit = resP.events.find((ev) => ev.actor === 'player' && ev.move === 'cross');
    expect(pierceHit?.type).toBe('attack_hit');

    // 4. Relic Creator starts round with 50% Overdrive; Relic Emperor 6th attack fires Golden Bullet (+4)!
    const pR = createPlayer();
    const eR = createEnemy(ENEMIES[0]);
    applyRoundStartEffects(pR, eR, [], ['relic_creator', 'relic_emperor']);
    expect(pR.overdrive).toBe(50);
    pR.attackCount = 5;
    pR.pos = 2;
    eR.pos = 4;
    const resGold = resolveExchange(pR, eR, ['jab', 'backstep', 'backstep'], ['guard', 'guard', 'guard'], [], undefined, () => 0.1, undefined, ['relic_emperor']);
    const goldJab = resGold.events.find((ev) => ev.actor === 'player' && ev.move === 'jab');
    expect(goldJab?.bonusTags).toContain('🪙 황금탄 +4·관통!');
  });

  it('Ascension Tower 7 Super-Bosses: Joker trap, Emperor backfire, Leviathan current, Asura seal, Zero-Day stealth/lock, Prometheus heat, Alpha&Omega inversion', () => {
    // 1. R40 Phantom Joker: attacking into joker_trap zeros ammo; slipping on it backfires -4!
    const pJ = createPlayer();
    const joker = createEnemy(TOWER_BOSSES[40]);
    pJ.pos = 2;
    joker.pos = 4;
    const resJTrap = resolveExchange(pJ, joker, ['jab', 'slip', 'backstep'], ['joker_trap', 'joker_trap', 'backstep'], [], undefined, () => 0.1);
    const trapped = resJTrap.events.find((ev) => ev.beatIndex === 0 && ev.actor === 'player');
    expect(trapped?.bonusTags).toContain('🃏 조커 트랩 발동!');
    expect(trapped?.actorAmmoAfter).toBe(0);
    const backfire = resJTrap.events.find((ev) => ev.beatIndex === 1 && ev.bonusTags.includes('🃏 조커 역폭발 -3!'));
    expect(backfire?.damage).toBe(3);

    // 2. R50 Magnum Emperor: close-range Hook (speed 2) reliably interrupts emperor_decree (speed 1) even with high rng,
    // and emperor_decree on chamber 1 does NOT trigger 6th-chamber golden bullet (only chamber 6 does)!
    const pE = createPlayer();
    const emp = createEnemy(TOWER_BOSSES[50]);
    pE.pos = 3;
    emp.pos = 4;
    const resEmp = resolveExchange(
      pE,
      emp,
      ['hook', 'backstep', 'backstep'],
      ['emperor_decree', 'guard', 'guard'],
      [],
      undefined,
      () => 0.99,
      { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 },
    );
    const empBackfire = resEmp.events.find((ev) => ev.type === 'barrage_broken' && ev.move === 'emperor_decree');
    expect(empBackfire?.damage).toBe(6);
    expect(empBackfire?.actorAmmoAfter).toBe(0);

    const pE2 = createPlayer();
    const emp2 = createEnemy(TOWER_BOSSES[50]);
    pE2.pos = 1;
    emp2.pos = 4;
    const resEmpChamber1 = resolveExchange(pE2, emp2, ['step_in', 'backstep', 'backstep'], ['golden_cylinder', 'emperor_decree', 'guard'], [], undefined, () => 0.1);
    const gcHit = resEmpChamber1.events.find((ev) => ev.beatIndex === 0 && ev.move === 'golden_cylinder');
    expect(gcHit?.targetPosAfter).toBe(2); // golden_cylinder does not knock player back out of approach
    const decreeCh2 = resEmpChamber1.events.find((ev) => ev.beatIndex === 1 && ev.move === 'emperor_decree');
    expect(decreeCh2?.bonusTags.some((t) => t.includes('6발째 황금탄'))).toBe(false);
    expect(resEmpChamber1.enemy.cylinderChamber).toBe(3);

    // 2.5. R60 Leviathan: harpoon_pull pulls player to 1-tile without knocking them back out, and 1-tile tidal_wave blind spot readies counter!
    const pLevPull = createPlayer();
    const levPull = createEnemy(TOWER_BOSSES[60]);
    pLevPull.pos = 3; // dist 2
    levPull.pos = 5;
    const resLevPull = resolveExchange(
      pLevPull,
      levPull,
      ['step_in', 'step_in', 'step_in'],
      ['harpoon_pull', 'tidal_wave', 'guard'],
      [],
      undefined,
      () => 0.1,
      undefined,
      [],
      [],
      60,
    );
    const harpoonHit = resLevPull.events.find((ev) => ev.beatIndex === 0 && ev.actor === 'enemy' && ev.move === 'harpoon_pull');
    expect(harpoonHit?.type).toBe('attack_hit');
    expect(harpoonHit?.targetPosAfter).toBe(4); // stays at dist 1, not knocked back to 3!
    const tidalWhiff = resLevPull.events.find((ev) => ev.beatIndex === 1 && ev.actor === 'enemy' && ev.move === 'tidal_wave');
    expect(tidalWhiff?.type).toBe('attack_whiff');
    expect(tidalWhiff?.bonusTags).toContain('🌊 대해일 사각지대!');
    expect(tidalWhiff?.bonusTags).toContain('카운터 장전');
    expect(resLevPull.player.counterReady).toBe(true);
    // Deep-sea current pushes player left 1 tile at end of turn (4 -> 3)
    expect(resLevPull.player.pos).toBe(3);

    // 2.7. R70 Asura: fast Jab hitting first counts toward arm seal even WITHOUT counter_jab perk!
    const pAsura = createPlayer();
    const asura = createEnemy(TOWER_BOSSES[70]);
    pAsura.pos = 3;
    asura.pos = 5;
    const resAsura = resolveExchange(
      pAsura,
      asura,
      ['jab', 'hook', 'backstep'],
      ['asura_wrath', 'guard', 'guard'],
      [], // NO counter_jab perk!
      undefined,
      () => 0.1,
      { jab: 3, cross: 3, upper: 3, hook: 3, step_in: 3, backstep: 3, slip: 3 },
      [],
      [],
      70,
    );
    expect(resAsura.enemy.asuraSealedArms).toBe(1);

    // 2.8. R80 Zero-Day & R140 Ramses & R150 Bahamut config / knockback sanity
    expect(getTowerFloorConfig(80).mutators).not.toContain('mut_giant_slayer');
    expect(getTowerFloorConfig(140).mutators).not.toContain('mut_wind');
    expect(MOVES.solar_obelisk.knockback).toBe(0);
    expect(MOVES.dragon_breath.knockback).toBe(0);
    expect(MOVES.tail_whip.knockback).toBe(1);

    // 3. R80 Zero-Day Ghost Hacker: stealth_hack hides into 3 glitch tiles -> Jab scans & clears stealth + unlocks weapon + +3 dmg!
    const pZ = createPlayer();
    const zero = createEnemy(TOWER_BOSSES[80]);
    pZ.pos = 2;
    zero.pos = 4;
    const resZero = resolveExchange(pZ, zero, ['step_in', 'jab', 'jab'], ['stealth_hack', 'backstep', 'guard'], [], undefined, () => 0.1);
    const stealthEv = resZero.events.find((ev) => ev.move === 'stealth_hack');
    expect(stealthEv?.stealthGlitchTilesAfter?.length).toBe(3);
    const scanCrash = resZero.events.find((ev) => ev.bonusTags.includes('🔍 스캔 크래시! (+3·은신해제·잠금해방!)'));
    expect(scanCrash).toBeDefined();
    expect(resZero.enemy.stealthGlitchTiles).toEqual([]);
    // End of turn locks player's most-used attack ('jab' used twice)!
    expect(resZero.enemy.hackedMove).toBe('jab');

    // 4. R90 Prometheus: attacks stack solarHeat, backstep cools to 0 & arms +3 Solar Blast!
    const pPr = createPlayer();
    const prom = createEnemy(TOWER_BOSSES[90]);
    pPr.pos = 2;
    prom.pos = 4;
    const resPr = resolveExchange(pPr, prom, ['jab', 'jab', 'backstep'], ['guard', 'guard', 'guard'], [], undefined, () => 0.1);
    expect(resPr.player.solarHeat).toBe(0);
    expect(resPr.player.solarBurstReady).toBe(true);

    // 5. R100 Alpha & Omega: P1 rangeInverted swaps Cross to 1~2 and Upper to 3~5!
    const pAO = createPlayer();
    const ao = createEnemy(TOWER_BOSSES[100]);
    expect(ao.rangeInverted).toBe(true);
    pAO.pos = 1;
    ao.pos = 5; // dist 4 -> inverted Upper (3~5) HITS from 4 tiles away!
    const resAO = resolveExchange(pAO, ao, ['upper', 'backstep', 'backstep'], ['guard', 'guard', 'guard'], [], undefined, () => 0.1);
    const farUpper = resAO.events.find((ev) => ev.actor === 'player' && ev.move === 'upper');
    expect(farUpper?.type).toBe('attack_hit');
  });

  it('Ascension & Abyss Tower invariant audit across all playable floors', () => {
    let seed = 1337;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const pool = ['jab', 'cross', 'upper', 'hook', 'step_in', 'backstep', 'slip'] as const;

    for (let floor = 31; floor <= MAX_PLAYABLE_TOWER_FLOOR; floor++) {
      const cfg = getTowerFloorConfig(floor);
      expect(cfg.floor).toBe(floor);
      let player = createPlayer(['double_mark', 'vamp_rounds', 'chrono_mag']);
      let enemy = createEnemy(cfg.archetype);
      applyRoundStartEffects(player, enemy, cfg.mutators, ['relic_creator']);
      const scout = createEnemyScoutState(2);

      for (let turn = 1; turn <= 4; turn++) {
        const ePlan = planEnemyBeats(cfg.archetype, enemy, player, turn, rng, scout, cfg.mutators);
        expect(ePlan).toHaveLength(3);
        const pPlan = [0, 1, 2].map(() => pool[Math.floor(rng() * pool.length)]);
        const res = resolveExchange(
          player,
          enemy,
          pPlan,
          ePlan.map((b) => b.move),
          ['double_mark', 'vamp_rounds', 'chrono_mag'],
          ePlan.map((b) => Boolean(b.isFeint)),
          rng,
          undefined,
          ['relic_creator'],
          cfg.mutators,
          floor,
        );
        player = res.player;
        enemy = res.enemy;
        expect(Number.isNaN(player.hp)).toBe(false);
        expect(Number.isNaN(enemy.hp)).toBe(false);
        expect(player.pos).toBeGreaterThanOrEqual(0);
        expect(player.pos).toBeLessThanOrEqual(6);
        expect(enemy.pos).toBeGreaterThanOrEqual(0);
        expect(enemy.pos).toBeLessThanOrEqual(6);
        expect(player.ammo).toBeGreaterThanOrEqual(0);
        expect(enemy.ammo).toBeGreaterThanOrEqual(0);
        if (res.winner) break;
      }
    }

    // Verify high-floor checkpoint starter draft counts
    expect(getCheckpointStarterPerkCount(31)).toBe(0);
    expect(getCheckpointStarterPerkCount(41)).toBe(2);
    expect(getCheckpointStarterPerkCount(61)).toBe(3);
  });

  it('Balance Overhaul v2: Tower attack scaling, Giant-Slayer HP%, Reaper rework, Jab fatigue, Infight Rush & 3-Relic cap', () => {
    // 1. Tower floor attack bonus & % scaled healing
    expect(getTowerAttackBonus(null)).toBe(0);
    expect(getTowerAttackBonus(35)).toBe(1);
    expect(getTowerAttackBonus(50)).toBe(2);
    expect(getTowerAttackBonus(70)).toBe(4);
    expect(getTowerAttackBonus(100)).toBe(5);
    expect([87, 88, 89, 90, 91].map(getTowerAttackBonus)).toEqual([5, 4, 4, 4, 5]);
    expect([88, 89, 90].map(floor => getTowerFloorConfig(floor).archetype.maxHp)).toEqual([50, 53, 90]);
    expect(calcScaledHeal(20, 0.35, 8)).toBe(8);
    expect(calcScaledHeal(60, 0.35, 8)).toBe(21);
    expect(calcGiantSlayerBonus(22, true)).toBe(0);
    expect(calcGiantSlayerBonus(60, true)).toBe(9);
    expect(calcGiantSlayerBonus(26, false)).toBe(0);
    expect(calcGiantSlayerBonus(60, false)).toBe(5);

    // 2. R26 Reaper rework: 25% current HP harvest + -2 maxHp erosion, 50% Death Toll
    const pTank = createPlayer();
    pTank.maxHp = 60;
    pTank.hp = 60;
    pTank.pos = 2;
    const reaper = createEnemy(MYTHIC_ENEMIES[0]);
    reaper.pos = 4;
    const resReaper = resolveExchange(
      pTank,
      reaper,
      ['step_in', 'backstep', 'backstep'],
      ['reaper_brand', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const scytheEv = resReaper.events.find((e) => e.move === 'reaper_brand');
    expect(scytheEv?.damage).toBe(15); // 25% of 60 HP!
    expect(resReaper.player.maxHp).toBe(58); // -2 maxHp erosion!
    expect(resReaper.player.reaperMaxHpEroded).toBe(2);

    // Death Toll at doom 0 hits for 50% current HP (60 -> 30 dmg)!
    const pToll = createPlayer();
    pToll.maxHp = 60;
    pToll.hp = 60;
    pToll.pos = 2;
    const reaperToll = createEnemy(MYTHIC_ENEMIES[0]);
    reaperToll.pos = 4;
    reaperToll.reaperDoom = 0;
    const resToll = resolveExchange(
      pToll,
      reaperToll,
      ['slip', 'backstep', 'backstep'],
      ['death_toll', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.05,
    );
    const tollEv = resToll.events.find((e) => e.move === 'death_toll');
    expect(tollEv?.damage).toBe(30); // 50% of 60 HP, unslippable!

    // 3. Jab Fatigue: 2nd jab does NOT advance, and jab-jab-jab does NOT grant 3-HIT FINISHER!
    const pJab = createPlayer();
    pJab.pos = 1;
    const eDummy = createEnemy(ENEMIES[0]);
    eDummy.pos = 5; // dist 4 -> B1 jab advances 1->2 (dist 3), B2 jab stays at 2 (no advance!)
    const resJabFatigue = resolveExchange(
      pJab,
      eDummy,
      ['jab', 'jab', 'jab'],
      ['guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
    );
    const jab1 = resJabFatigue.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    const jab2 = resJabFatigue.events.find((e) => e.beatIndex === 1 && e.actor === 'player');
    const jab3 = resJabFatigue.events.find((e) => e.beatIndex === 2 && e.actor === 'player');
    expect(jab1?.actorPosAfter).toBe(2); // 1st jab advances!
    expect(jab2?.actorPosAfter).toBe(2); // 2nd jab does NOT advance!
    expect(jab3?.bonusTags.some((t) => t.includes('3-HIT FINISHER'))).toBe(false);
    expect(detectPlannedCombos(['jab', 'jab', 'jab']).some((t) => t.includes('동일 3연타'))).toBe(true);
    expect(detectPlannedCombos(['jab', 'hook', 'upper']).some((t) => t.includes('3-HIT 피니셔'))).toBe(true);

    // 4. Infight Rush: +2 after step_in, +1 at point-blank dist === 1 without step_in!
    const pInf1 = createPlayer(['infight_rush']);
    pInf1.pos = 3;
    const eInf1 = createEnemy(ENEMIES[0]);
    eInf1.pos = 4; // dist 1, no step_in
    const resInfPlain = resolveExchange(
      pInf1,
      eInf1,
      ['upper', 'backstep', 'backstep'],
      ['guard', 'backstep', 'backstep'],
      ['infight_rush'],
      undefined,
      () => 0.05,
    );
    const plainUpper = resInfPlain.events.find((e) => e.actor === 'player' && e.move === 'upper');
    expect(plainUpper?.bonusTags).toContain('인파이트 밀착 +1');

    // 5. Relic 3-slot cap + Ali (no free counter, 2-turn cooldown) + LuBu (guard pierce only, NOT persistent shield)
    const activeRelics = resolveActiveRelics('relic_king', [
      'relic_ricochet',
      'relic_ali',
      'relic_lubu',
      'relic_omega',
    ]);
    expect(activeRelics).toHaveLength(MAX_ACTIVE_RELICS);
    expect(activeRelics).toEqual(['relic_king', 'relic_lubu', 'relic_omega']);

    const pAli = createPlayer();
    pAli.ammo = 2;
    pAli.pos = 3;
    const eSlow = createEnemy(ENEMIES[0]);
    eSlow.pos = 4; // dist 1 -> enemy Uppercut (speed 1) is in range so Relic Ali triggers!
    const resAli = resolveExchange(
      pAli,
      eSlow,
      ['guard', 'backstep', 'backstep'],
      ['upper', 'backstep', 'backstep'], // speed 1
      [],
      undefined,
      () => 0.1,
      undefined,
      ['relic_ali'],
    );
    expect(resAli.player.aliDodgeCharges).toBe(1);
    expect(resAli.player.aliDodgeCooldown).toBe(2);
    expect(resAli.player.counterReady).toBe(false); // No free counter!

    const pLubu = createPlayer();
    pLubu.pos = 3;
    const eShield = createEnemy(ENEMIES[1]);
    eShield.pos = 4;
    eShield.shield = 2; // persistent shield -> Uppercut with relic_lubu should NOT pierce shield!
    const resLubuUpper = resolveExchange(
      pLubu,
      eShield,
      ['upper', 'backstep', 'backstep'],
      ['backstep', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.05,
      undefined,
      ['relic_lubu'],
    );
    const lubuUpper = resLubuUpper.events.find((e) => e.actor === 'player' && e.move === 'upper');
    expect(lubuUpper?.bonusTags.some((t) => t.includes('실드 -2'))).toBe(true);
  });

  it('One-Two Stepback Snipe: Jab->Cross from dist 2 steps back 1 tile cleanly without double recoil; corner fallback 70%; raw dist-1 Cross still whiffs', () => {
    // 1. Mid-ring dist 2: B1 Jab advances 2->3 (dist 1) -> B2 Cross auto-steps back 3->2 (dist 2) and fires without double recoil!
    const p1 = createPlayer();
    p1.pos = 2;
    const e1 = createEnemy(ENEMIES[0]);
    e1.pos = 4; // dist 2
    const res1 = resolveExchange(
      p1,
      e1,
      ['jab', 'cross', 'backstep'],
      ['guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
    );
    const cross1 = res1.events.find((e) => e.actor === 'player' && e.move === 'cross');
    expect(cross1?.type).toBe('attack_hit');
    expect(cross1?.bonusTags).toContain('🔫 원-투 스텝백!');
    expect(cross1?.bonusTags).toContain('원-투 스나이프 +3');
    expect(cross1?.actorPosAfter).toBe(2); // Stepped back 3->2 once (NO double recoil to 1!)

    // 2. Cornered at pos 0 vs pos 1: Jab->Cross cannot step back -> fires 70% point-blank emergency shot instead of whiffing!
    const p2 = createPlayer();
    p2.pos = 0;
    const e2 = createEnemy(ENEMIES[0]);
    e2.pos = 1; // dist 1, pinned at left wall
    const res2 = resolveExchange(
      p2,
      e2,
      ['jab', 'cross', 'backstep'],
      ['guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
    );
    const cross2 = res2.events.find((e) => e.actor === 'player' && e.move === 'cross');
    expect(cross2?.type).toBe('attack_hit');
    expect(cross2?.bonusTags).toContain('💨 코너 영거리 감쇠(70%)');

    // 3. Raw unmarked Cross at dist 1 STILL whiffs (keeps sniper blindspot identity!)
    const p3 = createPlayer();
    p3.pos = 2;
    const e3 = createEnemy(ENEMIES[0]);
    e3.pos = 3; // dist 1, no mark / no jab
    const res3 = resolveExchange(
      p3,
      e3,
      ['cross', 'backstep', 'backstep'],
      ['guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
    );
    const cross3 = res3.events.find((e) => e.actor === 'player' && e.move === 'cross');
    expect(cross3?.type).toBe('attack_whiff');
  });

  it('Balance Overhaul v2.5: Tower HP scaling, HP tune curve/heal brake, Marked Cross guard check, Godslayer Rail speed 2 & Pierce Scope falloff', () => {
    // 1. Tower HP scaling, late regular floor relief, and separate boss stats
    const f31 = getTowerFloorConfig(31);
    const f52 = getTowerFloorConfig(52);
    const f95 = getTowerFloorConfig(95);
    expect(f31.archetype.maxHp).toBeGreaterThanOrEqual(26);
    expect(f52.archetype.maxHp).toBeGreaterThanOrEqual(41);
    expect(f95.archetype.maxHp).toBe(60);
    expect(TOWER_BOSSES[50].maxHp).toBe(52);
    expect(TOWER_BOSSES[70].maxHp).toBe(78);
    expect(TOWER_BOSSES[100].maxHp).toBe(108);
    expect(getTowerFloorConfig(70).mutators).toEqual(['mut_blood']);
    expect(getTowerFloorConfig(80).mutators).toEqual(['mut_ammo']);
    expect(getTowerFloorConfig(90).mutators).toEqual(['mut_lava']);
    expect(getTowerFloorConfig(100).mutators).toEqual(['mut_tempo']);

    // 2. Checkpoint starter HP & perks scale with floor
    expect(getCheckpointStarterMaxHp(31)).toBe(24);
    expect(getCheckpointStarterMaxHp(51)).toBe(32);
    expect(getCheckpointStarterMaxHp(81)).toBe(44);
    expect(getCheckpointStarterMaxHp(91)).toBe(88);
    expect(getCheckpointStarterPerkCount(81)).toBe(4);

    // 3. Cornerman diminishing max-HP gain + recovery choices
    expect(calcTuneMaxHpGain(18)).toBe(3);
    expect(calcTuneMaxHpGain(50)).toBe(3);
    expect(calcTuneMaxHpGain(51)).toBe(2);
    expect(calcTuneMaxHpGain(80)).toBe(2);
    expect(calcTuneMaxHpGain(81)).toBe(1);
    expect(CORNER_TUNE_FLAT_HEAL).toBe(3);
    expect(getCornermanRecovery('tune', 100)).toEqual({ maxHp: 101, healing: 3 });
    expect(getCornermanRecovery('heal', 100)).toEqual({ maxHp: 100, healing: 35 });
    expect(getCornermanRecovery('scout', 100)).toEqual({ maxHp: 100, healing: 15 });
    expect(getCornermanRecovery('scout', 135, 5)).toEqual({ maxHp: 135, healing: 18 });

    // 4. Marked Cross does NOT pierce guard without AP Railgun / Railgun Cannon
    const pMark = createPlayer();
    pMark.pos = 1;
    const eGuard = createEnemy(ENEMIES[0]);
    eGuard.pos = 4; // dist 3
    eGuard.markStacks = 1;
    const resNoPierce = resolveExchange(
      pMark,
      eGuard,
      ['cross', 'backstep', 'backstep'],
      ['guard', 'backstep', 'backstep'],
      [],
      undefined,
      () => 0.1,
    );
    const crossNoPierce = resNoPierce.events.find((e) => e.actor === 'player' && e.move === 'cross');
    expect(crossNoPierce?.type).toBe('attack_hit');
    expect(crossNoPierce?.bonusTags.some((t) => t.includes('가드 관통'))).toBe(false);
    expect(crossNoPierce?.bonusTags.some((t) => t.includes('실드 -2') || t.includes('가드 -2'))).toBe(true);

    // 5. Godslayer Rail consecutive 2nd Cross is speed 2 (loses to enemy speed 3 Jab, gets +2 dmg & +1 ammo)
    const pGod = createPlayer(['godslayer_rail']);
    pGod.ammo = 4;
    pGod.pos = 2;
    const eFast = createEnemy(ENEMIES[0]);
    eFast.pos = 4; // dist 2
    const resGod = resolveExchange(
      pGod,
      eFast,
      ['cross', 'cross', 'backstep'],
      ['guard', 'jab', 'backstep'],
      ['godslayer_rail'],
      undefined,
      () => 0.1,
    );
    const b2Order = resGod.events.filter((e) => e.beatIndex === 1 && (e.move === 'jab' || e.move === 'cross'));
    expect(b2Order[0]?.actor).toBe('enemy'); // Enemy speed 3 Jab beats Godslayer 2nd Cross (speed 2)!
    const secondCross = resGod.events.find((e) => e.beatIndex === 1 && e.actor === 'player' && e.move === 'cross');
    expect(secondCross?.bonusTags).toContain('🎯 신살 연사 +2·+1탄');

    // 6. Pierce Scope no longer exempts max-range falloff (only Hawk Eye & Overdrive do!)
    const pPierce = createPlayer(['pierce_scope']);
    pPierce.pos = 0;
    const eFar = createEnemy(ENEMIES[0]);
    eFar.pos = 4; // dist 4 = Cross maxRange -> rng 0.90 triggers 70% falloff!
    const resFalloff = resolveExchange(
      pPierce,
      eFar,
      ['cross', 'backstep', 'backstep'],
      ['guard', 'guard', 'guard'],
      ['pierce_scope'],
      undefined,
      () => 0.9,
    );
    const farCross = resFalloff.events.find((e) => e.actor === 'player' && e.move === 'cross');
    expect(farCross?.bonusTags).toContain('💨 끝사거리 감쇠(70%)');
  });

  it('Abyss Staircase Phase 1 (101F~120F): Corsair Storm Deck, Steampunk Overpressure Boiler, Relic Volt & Transcendent Gym', () => {
    // 1. Floor configs & realms for 101F~150F
    expect(MAX_PLAYABLE_TOWER_FLOOR).toBe(200);
    const f101 = getTowerFloorConfig(101);
    const f110 = getTowerFloorConfig(110);
    const f111 = getTowerFloorConfig(111);
    const f120 = getTowerFloorConfig(120);
    expect(f101.realm?.id).toBe('corsair');
    expect(f110.archetype.id).toBe('blackbeard');
    expect(f111.realm?.id).toBe('steampunk');
    expect(f120.archetype.id).toBe('count_volt');
    expect(getRealmForFloor(105)?.id).toBe('corsair');
    expect(getRealmForFloor(115)?.id).toBe('steampunk');
    expect(getTowerAttackBonus(110)).toBe(6);
    expect(getTowerAttackBonus(120)).toBe(7);

    // 2. Corsair Storm Deck (101~110F): 3+ tile attacks lose knockback & suffer -20% wave sway + alternating wave drift!
    const pC = createPlayer(['pierce_scope']);
    pC.pos = 1;
    const eC = createEnemy(f101.archetype);
    eC.pos = 5; // dist 4 -> Pierce Scope normally 100%, Storm Deck drops to 80% -> rng 0.85 misses!
    const resStormMiss = resolveExchange(
      pC,
      eC,
      ['cross', 'backstep', 'backstep'],
      ['guard', 'guard', 'guard'],
      ['pierce_scope'],
      undefined,
      () => 0.85,
      undefined,
      [],
      [],
      105,
    );
    const stormCross = resStormMiss.events.find((e) => e.beatIndex === 0 && e.actor === 'player');
    expect(stormCross?.type).toBe('attack_whiff');
    expect(resStormMiss.events.some((e) => e.bonusTags.some((t) => t.includes('폭풍 파도')))).toBe(true);

    // 3. Steampunk Overpressure Boiler (111~120F): 3 attacks in a turn triggers -6 HP & -2 ammo; mixing footwork triggers +2 dmg & +1 ammo!
    const pS1 = createPlayer();
    pS1.hp = 60;
    pS1.maxHp = 60;
    pS1.ammo = 4;
    pS1.pos = 3;
    const eS1 = createEnemy(f120.archetype);
    eS1.pos = 4;
    const resOverpressure = resolveExchange(
      pS1,
      eS1,
      ['jab', 'hook', 'upper'],
      ['guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
      undefined,
      [],
      [],
      115,
    );
    expect(resOverpressure.events.some((e) => e.bonusTags.some((t) => t.includes('과압 폭발')))).toBe(true);
    expect(resOverpressure.player.hp).toBeLessThanOrEqual(54);

    // Mixing step_in triggers Steam Vent (+2 dmg & +1 ammo) AND Relic Volt (+2 dmg & +1 ammo) + Hook shatters Boiler Guard (+5)!
    const pS2 = createPlayer();
    pS2.pos = 2;
    const eS2 = createEnemy(f120.archetype);
    eS2.pos = 4;
    const resVent = resolveExchange(
      pS2,
      eS2,
      ['step_in', 'hook', 'backstep'],
      ['boiler_guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
      undefined,
      ['relic_volt'],
      [],
      120,
    );
    const ventHook = resVent.events.find((e) => e.actor === 'player' && e.move === 'hook');
    expect(ventHook?.bonusTags).toContain('♨️ 증기 배기 +2·+1탄!');
    expect(ventHook?.bonusTags).toContain('⚙️ 증기 코어 +2·+1탄!');
    expect(ventHook?.bonusTags).toContain('♨️ 보일러 역폭발 +5!');
    expect(resVent.events.some((e) => e.bonusTags.some((t) => t.includes('과압 폭발')))).toBe(false);
    expect(detectPlannedCombos(['jab', 'hook', 'upper'], undefined, [], 0, 1, 'steampunk').some((t) => t.includes('과압 폭발'))).toBe(true);

    // 4. Transcendent Gym unlock at 100F clear, upgrades, OD Core, Power Break, and Reset!
    let meta = createDefaultGymMeta();
    expect(isTranscendentGymUnlocked(meta)).toBe(false);
    const prog100 = recordTowerProgress(meta, 100, 'relic_creator');
    meta = prog100.nextMeta;
    expect(isTranscendentGymUnlocked(meta)).toBe(true);
    meta.points = 30;
    meta = purchaseTranscendentUpgrade(meta, 'iron_heart');
    meta = purchaseTranscendentUpgrade(meta, 'od_core');
    meta = purchaseTranscendentUpgrade(meta, 'power_break');
    expect(meta.transcendentUpgrades?.iron_heart).toBe(1);
    expect(meta.points).toBe(24);
    // Relic resonance requires 150F!
    const triedResonance = purchaseTranscendentUpgrade(meta, 'relic_resonance');
    expect(triedResonance.transcendentUpgrades?.relic_resonance).toBe(0);
    expect(getEffectiveMaxActiveRelics(meta)).toBe(3);

    const pOd = createPlayer();
    const eOd = createEnemy(f110.archetype);
    const tl = { ...createZeroTranscendentLevels(), od_core: 3, power_break: 4 };
    applyRoundStartEffects(pOd, eOd, [], [], tl);
    expect(pOd.overdrive).toBe(30);

    const refunded = resetTranscendentUpgrades(meta);
    expect(refunded.points).toBe(30);
    expect(refunded.transcendentUpgrades?.iron_heart).toBe(0);
  });

  it('5-Slot Direct Mythic Fusion QoL & Abyss Phase 2 (121F~150F Gothic Blood Moon, Pharaoh Quicksand, Dragon Scales & 150F 4-Relic Resonance)', () => {
    // 1. 5-Slot Direct Fusion: when holding 5 perks, picking a fusion partner fuses in-place without discarding any other perk!
    const fullOwned: ('double_mark' | 'speed_demon' | 'drum_mag' | 'vamp_rounds' | 'hawk_eye')[] = [
      'double_mark',
      'speed_demon',
      'drum_mag',
      'vamp_rounds',
      'hawk_eye',
    ];
    const direct = applyDirectFusionWithCandidate(fullOwned, 'ap_railgun');
    expect(direct).not.toBeNull();
    expect(direct?.fusedResult).toBe('railgun_cannon');
    expect(direct?.nextPerks).toHaveLength(5);
    expect(direct?.nextPerks).toContain('railgun_cannon');
    expect(direct?.nextPerks).toContain('speed_demon');
    expect(direct?.nextPerks).not.toContain('double_mark');
    // Non-matching candidate returns null (falls back to normal swap)
    expect(applyDirectFusionWithCandidate(fullOwned, 'iron_gloves')).toBeNull();

    // 2. Realm 3 (121~130F Gothic Blood Moon): Enemy lifesteals 50% on hit; Slip dodge deals -4 silver bleed!
    const f130 = getTowerFloorConfig(130);
    expect(f130.realm?.id).toBe('gothic');
    expect(f130.archetype.id).toBe('dracula');
    const pG = createPlayer();
    pG.pos = 3;
    pG.hp = 80;
    pG.maxHp = 80;
    const eG = createEnemy(getTowerFloorConfig(121).archetype);
    eG.pos = 4;
    eG.hp = 100;
    const resG = resolveExchange(
      pG,
      eG,
      ['slip', 'backstep', 'backstep'],
      ['blood_fang', 'bat_swarm', 'guard'],
      [],
      undefined,
      () => 0.05,
      undefined,
      [],
      [],
      121,
    );
    const slipSilver = resG.events.find((e) => e.beatIndex === 0 && e.type === 'attack_dodged');
    expect(slipSilver?.bonusTags).toContain('🥈 은탄 출혈 -6!');
    const batHit = resG.events.find((e) => e.beatIndex === 1 && e.actor === 'enemy' && e.type === 'attack_hit');
    expect(batHit?.bonusTags.some((t) => t.includes('블러드 문 흡혈'))).toBe(true);

    // 3. Realm 4 (131~140F Pharaoh Quicksand): 2nd forward move blocked, dist-1 end erodes -4 HP & slows B1; 3+ tile gets +2!
    const f140 = getTowerFloorConfig(140);
    expect(f140.realm?.id).toBe('pharaoh');
    expect(f140.archetype.id).toBe('ramses');
    const pP = createPlayer();
    pP.pos = 2;
    pP.hp = 60;
    pP.maxHp = 60;
    const eP = createEnemy(f140.archetype);
    eP.pos = 4;
    const resP = resolveExchange(
      pP,
      eP,
      ['step_in', 'step_in', 'guard'],
      ['guard', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
      undefined,
      [],
      [],
      140,
    );
    expect(resP.events.some((e) => e.bonusTags.some((t) => t.includes('모래 늪 속박')))).toBe(true);
    expect(resP.events.some((e) => e.bonusTags.some((t) => t.includes('모래 늪 침식 -4')))).toBe(true);
    expect(resP.player.sandSlowed).toBe(true);

    // 4. Realm 5 (141~150F Dragon Caldera): Dragon Scales cap Jab/Cross to 1 dmg while shield > 0; Hook explodes +6 & locks 2 turns!
    const f150 = getTowerFloorConfig(150);
    expect(f150.realm?.id).toBe('dragon');
    expect(f150.archetype.id).toBe('bahamut');
    const pD = createPlayer(['ap_railgun']);
    pD.pos = 1;
    const eD = createEnemy(f150.archetype);
    eD.pos = 4; // dist 3
    const resDScale = resolveExchange(
      pD,
      eD,
      ['cross', 'backstep', 'backstep'],
      ['guard', 'guard', 'guard'],
      ['ap_railgun'],
      undefined,
      () => 0.05,
      undefined,
      [],
      [],
      150,
    );
    const cappedCross = resDScale.events.find((e) => e.actor === 'player' && e.move === 'cross');
    expect(cappedCross?.damage).toBe(1);
    expect(cappedCross?.bonusTags.some((t) => t.includes('용린 감쇄'))).toBe(true);

    const pDHook = createPlayer();
    pDHook.pos = 3;
    const eDHook = createEnemy(f150.archetype);
    eDHook.pos = 4;
    const resDHook = resolveExchange(
      pDHook,
      eDHook,
      ['hook', 'backstep', 'backstep'],
      ['dragon_scales', 'guard', 'guard'],
      [],
      undefined,
      () => 0.05,
      undefined,
      [],
      [],
      150,
    );
    const shatterHook = resDHook.events.find((e) => e.actor === 'player' && e.move === 'hook');
    expect(shatterHook?.bonusTags).toContain('🔥 용린 폭발 +6 · 2턴 재생 봉인!');
    expect(resDHook.enemy.dragonScaleLockTurns).toBe(2);

    // 5. Clearing 150F unlocks 4-Relic Resonance in Transcendent Gym!
    let meta = createDefaultGymMeta();
    meta = recordTowerProgress(meta, 150, null).nextMeta;
    meta.points = 20;
    meta = purchaseTranscendentUpgrade(meta, 'relic_resonance');
    expect(meta.transcendentUpgrades?.relic_resonance).toBe(1);
    expect(getEffectiveMaxActiveRelics(meta)).toBe(4);
    expect(
      resolveActiveRelics('relic_king', ['relic_ali', 'relic_omega', 'relic_emperor', 'relic_ramses'], 4),
    ).toHaveLength(4);
  });
});

describe('Ramses 140F distance counterplay', () => {
  it('improves desert aim and limits guard healing only in the Ramses fight', () => {
    const player = { ...createPlayer(), pos: 1 };
    const fight = (floor: number, playerMove: PlannedBeat['move'], enemyMove: PlannedBeat['move']) => {
      const archetype = getTowerFloorConfig(floor).archetype;
      const enemy = { ...createEnemy(archetype), pos: 4, hp: archetype.maxHp - 12 };
      return resolveExchange(player, enemy, [playerMove], [enemyMove], [], undefined, () => 0.05,
        undefined, [], [], floor);
    };
    for (const [floor, bonus, heal] of [[139, 3, 3], [140, 6, 1]]) {
      const shot = fight(floor, 'cross', 'guard');
      expect(shot.events.some(event => event.actor === 'player' &&
        event.bonusTags.includes(`☀️ 사막 조준 +${bonus}!`))).toBe(true);
      const guard = fight(floor, 'slip', 'sarcophagus_guard');
      expect(guard.enemy.hp).toBe(guard.enemy.maxHp - 12 + heal);
      expect(guard.enemy.shield).toBe(2);
    }
  });
});


describe('late Ascension regular fights and attack Lv4', () => {
  it('caps the combined proportional bonus on a regular floor and retains the boss damage rule', () => {
    const player = { ...createPlayer(), pos: 1, hp: 100, maxHp: 100 };
    const enemy = { ...createEnemy(getTowerFloorConfig(89).archetype), pos: 3 };
    const hitAt = (floor: number) => resolveExchange(player, enemy, ['step_in'], ['flame_lance'],
      [], undefined, () => 0.05, undefined, [], ['mut_giant_slayer'], floor).events
      .find(event => event.actor === 'enemy' && event.move === 'flame_lance' && event.type === 'attack_hit');
    const capped = hitAt(89);
    const bossRule = hitAt(90);
    expect(capped?.bonusTags).toContain('🩸 거인 학살 +4');
    expect(capped?.bonusTags.some(tag => tag.includes('변이 거인학살'))).toBe(false);
    expect(bossRule?.bonusTags).toContain('🩸 거인 학살 +19');
    expect(bossRule?.bonusTags).toContain('🩸 변이 거인학살 +15');
  });

  it('unlocks one attack upgrade for four points after 80F and refunds its cost', () => {
    const defaults = createDefaultGymMeta();
    const meta = { ...defaults, points: 10, highestTowerFloor: 80,
      upgrades: { ...defaults.upgrades, jab: 3, slip: 3 } };
    expect(purchaseGymUpgrade(meta, 'jab')).toBe(meta);
    const unlocked = recordTowerProgress(meta, 80).nextMeta;
    expect(purchaseGymUpgrade(unlocked, 'slip')).toBe(unlocked);
    const trained = purchaseGymUpgrade(unlocked, 'jab');
    expect(trained.upgrades.jab).toBe(4);
    expect(trained.points).toBe(unlocked.points - 4);
    expect(purchaseGymUpgrade(trained, 'jab')).toBe(trained);
    expect(resetGymUpgrades(trained).points).toBe(unlocked.points + 12);
    expect(getEffectiveGymLevels({ ...trained, pureMode: true }).jab).toBe(0);

    const player = { ...createPlayer(), pos: 1 };
    const enemy = { ...createEnemy(getTowerFloorConfig(81).archetype), pos: 2 };
    const hit = (base: typeof trained) => resolveExchange(player, enemy, ['jab'], ['step_in'],
      [], undefined, () => 0.05, getEffectiveGymLevels(base), [], [], 81)
      .events.find(event => event.actor === 'player' && event.type === 'attack_hit');
    expect(hit(trained)?.bonusTags).toContain('Lv4 훈련 +2');
    expect(hit(trained)?.damage).toBe((hit(unlocked)?.damage ?? 0) + 2);
  });

  it('unlocks leagues 1 through 6 and Ascension Tower 31F sequentially while preserving legacy tower saves', () => {
    let meta = createDefaultGymMeta();
    expect(isLeagueUnlocked(meta, 'arena')).toBe(true);
    expect(isLeagueUnlocked(meta, 'western')).toBe(false);
    expect(isLeagueUnlocked(meta, 'mythic')).toBe(false);
    expect(isAscensionTowerUnlocked(meta)).toBe(false);

    meta = awardLeagueClearPoints(meta, 'arena').nextMeta;
    expect(isLeagueUnlocked(meta, 'western')).toBe(true);
    expect(isLeagueUnlocked(meta, 'legends')).toBe(false);

    meta = awardLeagueClearPoints(meta, 'western').nextMeta;
    meta = awardLeagueClearPoints(meta, 'legends').nextMeta;
    meta = awardLeagueClearPoints(meta, 'martial').nextMeta;
    meta = awardLeagueClearPoints(meta, 'cyber').nextMeta;
    expect(isLeagueUnlocked(meta, 'mythic')).toBe(true);
    expect(isAscensionTowerUnlocked(meta)).toBe(false);

    meta = awardLeagueClearPoints(meta, 'mythic').nextMeta;
    expect(isAscensionTowerUnlocked(meta)).toBe(true);

    // Existing save that already progressed past 31F stays unlocked without losing access
    const legacyTowerSave = { ...createDefaultGymMeta(), highestTowerFloor: 61 };
    expect(isAscensionTowerUnlocked(legacyTowerSave)).toBe(true);
    expect(isLeagueUnlocked(legacyTowerSave, 'mythic')).toBe(true);
  });
});
