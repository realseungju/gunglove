import { sfx } from '../audio/sfx';
import { isAbyssSpecialistMove } from '../game/abyssSpecialists';
import { isAresLavaTile, kageWeaknessLabel } from '../game/engine';
import { MOVES, RING_TILES } from '../game/moves';
import { ORIGIN_DUEL_ACCENT, ORIGIN_DUEL_NAME } from '../game/originDuel';
import { englishEffect, ENGLISH_MOVE_NAMES } from '../ui/englishCombat';
import type { GameLanguage } from '../ui/language';
import { hasPerk as hasPerkEffect } from '../game/perks';
import type { BeatEvent, FighterState, MoveId, PerkId, Side } from '../game/types';
import {
  drawFighterSprite,
  drawKoProp,
  type FighterPose,
  type FighterSpriteId,
  type KoPropKind,
} from './sprites';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
  bounce: number;
  kind: 'shell' | 'spark' | 'smoke' | 'shard';
  heroShell?: boolean;
}

interface FloorShell {
  x: number;
  y: number;
  w: number;
  color: string;
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  coreColor: string;
  width: number;
  life: number;
  maxLife: number;
  delay: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Afterimage {
  spriteId: FighterSpriteId;
  pose: FighterPose;
  x: number;
  y: number;
  facingLeft: boolean;
  life: number;
  maxLife: number;
  delay?: number;
  vx?: number;
  tint?: string;
  maxAlpha?: number;
}

interface SlashArc {
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  color: string;
  coreColor: string;
  width: number;
  life: number;
  maxLife: number;
}

interface WindStreak {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  vy: number;
}

interface LaserSight {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color: string;
}

interface CameraFlash {
  x: number;
  y: number;
  life: number;
}

interface ReloadGlint {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

interface CutInBanner {
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface MegaCutIn {
  text: string;
  subText: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RangePreview {
  side: Side;
  minRange: number;
  maxRange: number;
  advanceBefore: number;
  accent: string;
  label?: string;
  farRiskRange?: number; // Highlights far-edge tile with dashed warning & '50%?'
}

export interface BeatPlaybackOptions {
  isFatalBlow?: boolean;
  highlightSlowMo?: boolean;
  playerPerks?: PerkId[];
}

interface KoChoreo {
  move: 'upper' | 'cross' | 'hook' | 'jab';
  attacker: Side;
  victim: Side;
  elapsed: number;
  phase: number;
  attackerStartPos: number;
  victimStartPos: number;
  victimHeadgearOff: boolean;
  dizzyActive: boolean;
  dizzyStanding: boolean;
  victimScaleX: number;
  lastGhostT: number;
}

interface KoProp {
  kind: KoPropKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotVel: number;
  gravity: number;
  flutter: boolean;
  settled: boolean;
}

export class RingCanvas {
  private language: GameLanguage = 'ko';

  setLanguage(language: GameLanguage): void {
    this.language = language;
  }
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 396;
  private height = 228;

  private playerVisualPos = 1;
  private enemyVisualPos = 5;
  private playerAirY = 0;
  private enemyAirY = 0;
  private playerVelY = 0;
  private enemyVelY = 0;
  private playerPose: FighterPose = 'idle_a';
  private enemyPose: FighterPose = 'idle_a';
  private playerFlash = 0;
  private enemyFlash = 0;
  private poseTimer = 0;
  private koSide: Side | null = null;
  private koChoreo: KoChoreo | null = null;
  private koProps: KoProp[] = [];
  private pendingFatalEv: BeatEvent | null = null;

  private playerState: FighterState | null = null;
  private enemyState: FighterState | null = null;
  private playerPerks: PerkId[] = [];
  private preview: RangePreview | null = null;

  // Dynamic Footwork / Evasion Motion Offsets
  private playerSlideX = 0;
  private enemySlideX = 0;
  private playerTiltRad = 0;
  private enemyTiltRad = 0;
  private phantomAuraTimer = 0;
  private lubuSoulTimer = 0;

  // Cinematic Juice & Slow-Mo State
  private hitstop = 0;
  private slowMoTimer = 0;
  private slowMoScale = 1;
  private impactFrameTimer = 0;
  private speedLinesTimer = 0;
  private speedLinesHorizontal = false;
  private crosshairLockTimer = 0;
  private camZoom = 1;
  private camZoomTarget = 1;
  private camFocusX = 198;
  private camFocusY = 140;
  private shake = 0;
  private camKickX = 0;
  private camKickY = 0;
  private impactFlash = 0;
  private dramaticDim = 0;
  private ropeWobble = 0;
  private time = 0;

  private particles: Particle[] = [];
  private floorShells: FloorShell[] = [];
  private beams: BeamEffect[] = [];
  private rings: ShockRing[] = [];
  private ghosts: Afterimage[] = [];
  private slashArcs: SlashArc[] = [];
  private windStreaks: WindStreak[] = [];
  private popups: FloatingText[] = [];
  private laser: LaserSight | null = null;
  private crowdFlashes: CameraFlash[] = [];
  private glints: ReloadGlint[] = [];
  private banner: CutInBanner | null = null;
  private megaCutIn: MegaCutIn | null = null;
  private replayBadge: string | null = null;
  private replayRightTag = 'SLOW-MO';

  private rafId = 0;
  private lastTs = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.resize();
    this.startLoop();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  public clearRoundFloor(): void {
    this.floorShells = [];
    this.particles = [];
    this.beams = [];
    this.rings = [];
    this.ghosts = [];
    this.slashArcs = [];
    this.windStreaks = [];
    this.playerSlideX = 0;
    this.enemySlideX = 0;
    this.playerTiltRad = 0;
    this.enemyTiltRad = 0;
    this.phantomAuraTimer = 0;
    this.lubuSoulTimer = 0;
    this.banner = null;
    this.megaCutIn = null;
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.camZoom = 1;
    this.camZoomTarget = 1;
    this.koChoreo = null;
    this.koProps = [];
  }

  public syncFighters(player: FighterState, enemy: FighterState, snap = false): void {
    this.playerState = { ...player };
    this.enemyState = { ...enemy };
    if (player.hp > 0 && enemy.hp > 0) {
      this.koSide = null;
      this.koChoreo = null;
      this.koProps = [];
    }
    if (snap) {
      this.playerVisualPos = player.pos;
      this.enemyVisualPos = enemy.pos;
      this.playerAirY = 0;
      this.enemyAirY = 0;
      this.playerVelY = 0;
      this.enemyVelY = 0;
      this.playerPose = 'idle_a';
      this.enemyPose = 'idle_a';
      this.koSide = null;
    }
  }

  public setRangePreview(preview: RangePreview | null): void {
    this.preview = preview;
  }

  public setPlayerPerks(perks: PerkId[]): void {
    this.playerPerks = [...perks];
  }

  public setReplayBadge(label: string | null, rightTag = 'SLOW-MO'): void {
    this.replayBadge = label;
    this.replayRightTag = rightTag;
  }

  /**
   * Resets fighters to the exact pre-KO snapshot so Instant Replay can loop cleanly.
   */
  public resetForReplay(prePlayer: FighterState, preEnemy: FighterState): void {
    this.particles = [];
    this.beams = [];
    this.rings = [];
    this.ghosts = [];
    this.slashArcs = [];
    this.windStreaks = [];
    this.playerSlideX = 0;
    this.enemySlideX = 0;
    this.playerTiltRad = 0;
    this.enemyTiltRad = 0;
    this.phantomAuraTimer = 0;
    this.lubuSoulTimer = 0;
    this.popups = [];
    this.banner = null;
    this.megaCutIn = null;
    this.laser = null;
    this.hitstop = 0;
    this.slowMoTimer = 0;
    this.slowMoScale = 1;
    this.camZoom = 1;
    this.camZoomTarget = 1;
    this.shake = 0;
    this.camKickX = 0;
    this.camKickY = 0;
    this.dramaticDim = 0;
    this.ropeWobble = 0;
    this.koChoreo = null;
    this.koProps = [];
    this.pendingFatalEv = null;
    this.syncFighters(prePlayer, preEnemy, true);
  }

  public playWindup(actor: Side, move: MoveId, targetMarked = false): void {
    const isPlayer = actor === 'player';
    if (isPlayer) this.playerPose = 'windup';
    else this.enemyPose = 'windup';
    this.poseTimer = 0.24;

    const actorState = isPlayer ? this.playerState : this.enemyState;
    const targetState = isPlayer ? this.enemyState : this.playerState;
    if (!actorState) return;
    const ax = this.tileCenterX(actorState.pos);
    const chestY = this.floorY() - 36;
    const dir = isPlayer ? 1 : -1;

    if (move === 'cross') {
      const hasRail = isPlayer && hasPerkEffect(this.playerPerks, 'ap_railgun');
      const hasQuickDraw = isPlayer && targetMarked && hasPerkEffect(this.playerPerks, 'quick_draw');
      this.laser = {
        x1: ax + dir * 20,
        y1: chestY,
        x2: isPlayer ? this.width - 16 : 16,
        y2: chestY,
        life: hasQuickDraw ? 0.12 : 0.19,
        color: hasRail ? '#38bdf8' : targetMarked ? '#f5b82e' : '#ef4444',
      };
      if (hasQuickDraw) {
        // Quick Draw horizontal flash streak + cyan afterimage!
        this.spawnWindStreak(ax - 12, chestY, isPlayer ? this.width - 12 : 12, chestY, '#38bdf8', 3, 0.22);
        this.spawnGhost(actorState.spriteId, 'cross', ax - dir * 10, this.floorY() + 4, !isPlayer, '#38bdf8', 0.24, 0, -25, 0.55);
        this.spawnPopup(ax, chestY - 40, 'QUICK DRAW!', '#38bdf8', 1.1);
      }
      if (targetMarked && targetState) {
        this.crosshairLockTimer = 0.24;
        this.punchZoom(this.tileCenterX(targetState.pos), chestY, targetState.markStacks >= 2 ? 1.13 : 1.09);
        this.spawnPopup(
          this.tileCenterX(targetState.pos),
          chestY - 34,
          targetState.markStacks >= 2 ? '2× LOCK!!' : 'LOCK!',
          '#f5b82e',
          targetState.markStacks >= 2 ? 1.3 : 1.15,
        );
      }
    } else if (move === 'upper') {
      this.spawnDust(ax, this.floorY(), -dir, 6);
      if (isPlayer && hasPerkEffect(this.playerPerks, 'dragons_breath')) {
        this.spawnParticles(ax + dir * 10, chestY + 6, dir, 6, '#f97316', 'spark');
      }
    } else if (move === 'hook' && isPlayer && hasPerkEffect(this.playerPerks, 'hammer_hook')) {
      // Gravity charge ring around gauntlet before Hammer Hook!
      this.spawnRing(ax + dir * 14, chestY - 2, 26, '#a78bfa');
    }
  }

  public playBeatEvent(
    ev: BeatEvent,
    playerAfter: FighterState,
    enemyAfter: FighterState,
    options?: BeatPlaybackOptions,
  ): void {
    this.laser = null;
    const actorIsPlayer = ev.actor === 'player';
    if (options?.playerPerks) {
      this.playerPerks = [...options.playerPerks];
    }
    const perks = this.playerPerks;
    const hasPerk = (p: PerkId) => actorIsPlayer && hasPerkEffect(perks, p);

    const prevActorX = this.tileCenterX(ev.actorPosBefore);
    const prevTargetX = this.tileCenterX(ev.targetPosBefore);

    if (!options?.isFatalBlow && ev.actorPosBefore !== ev.actorPosAfter && this.playerState && this.enemyState) {
      const spriteId = actorIsPlayer ? this.playerState.spriteId : this.enemyState.spriteId;
      const moveAfterX = this.tileCenterX(ev.actorPosAfter);
      const isPhantomStep =
        actorIsPlayer && ev.move === 'backstep' && hasPerkEffect(perks, 'phantom_backstep');
      const isPeekabooRush = ev.move === 'peekaboo_step';
      const isAliShuffle = ev.move === 'ali_shuffle';
      const trailTint = isPhantomStep
        ? '#2dd4bf'
        : isPeekabooRush
          ? '#ef4444'
          : isAliShuffle
            ? '#fef08a'
            : undefined;
      const trailPose: FighterPose = isPhantomStep
        ? 'slip'
        : isPeekabooRush
          ? 'guard'
          : isAliShuffle
            ? 'slip'
            : ev.move === 'upper'
              ? 'upper'
              : ev.move === 'cross'
                ? 'cross'
                : 'idle_a';
      const steps = isPhantomStep || isPeekabooRush || isAliShuffle ? 5 : 2;
      this.spawnGhostTrail(
        spriteId,
        trailPose,
        prevActorX,
        moveAfterX,
        this.floorY() + 4,
        !actorIsPlayer,
        steps,
        trailTint,
      );
      this.spawnDust(prevActorX, this.floorY(), actorIsPlayer ? -1 : 1, isPhantomStep || isPeekabooRush ? 10 : 6);
    }

    this.playerState = { ...playerAfter };
    this.enemyState = { ...enemyAfter };

    const actorX = this.tileCenterX(ev.actorPosAfter);
    const targetX = this.tileCenterX(ev.targetPosAfter);
    const chestY = this.floorY() - 36;
    const dir = actorIsPlayer ? 1 : -1;

    this.poseTimer = 0.44;

    if (ev.type === 'iaido_charge') {
      if (actorIsPlayer) this.playerPose = 'guard';
      else this.enemyPose = 'guard';
      if (ev.move === 'laser_aim') {
        this.spawnRing(actorX, chestY, 36, '#ef4444');
        this.spawnWindStreak(actorX, chestY, targetX, chestY, '#ef4444', 2, 0.34);
        this.spawnPopup(
          actorX,
          chestY - 32,
          `레이저 락온 x${ev.deadshotAimAfter ?? 1}/2`,
          '#ef4444',
          1.12,
        );
      } else {
        this.spawnRing(actorX, chestY, 34, '#f43f5e');
        this.spawnParticles(actorX, chestY, 0, 8, '#fda4af', 'spark');
        this.spawnPopup(actorX, chestY - 30, `발도 기 ${ev.iaidoChargeAfter ?? 1}/3`, '#f43f5e', 1.1);
      }
      return;
    }

    if (ev.type === 'iaido_broken') {
      this.spawnParticles(actorX, chestY, 0, 10, '#f43f5e', 'shard');
      this.spawnPopup(actorX, chestY - 32, '발도 해제! 헛동작', '#f87171', 1.15);
      return;
    }

    if (ev.type === 'barrage_broken') {
      if (actorIsPlayer) this.playerPose = 'hit';
      else this.enemyPose = 'hit';
      this.spawnParticles(actorX, chestY, -dir, 14, '#38bdf8', 'spark');
      this.spawnRing(actorX, chestY, 44, '#38bdf8');
      this.spawnBanner('BARRAGE INTERRUPTED!', '#38bdf8');
      this.spawnPopup(actorX, chestY - 34, '난사 중단! 빈틈!', '#7dd3fc', 1.25);
      return;
    }

    if (ev.wasFeint) {
      this.spawnPopup(actorX, chestY - 46, 'FEINT!!', '#c084fc', 1.3);
    }
    if (ev.cutInText) {
      this.spawnMegaCutIn(
        this.language === 'en' ? englishEffect(ev.cutInText) || ENGLISH_MOVE_NAMES[ev.move] : ev.cutInText,
        ev.isExecution ? 'EXECUTION K.O.!!' : 'SIGNATURE SKILL',
        ev.cutInColor ?? '#f5b82e',
      );
    }

    if (ev.type === 'phase_shift') {
      if (ev.isLubuSoulRebirth) {
        this.lubuSoulTimer = 1.85;
        this.hitstop = 0.08;
        this.shake = 14;
        this.dramaticDim = 0.85;
        this.impactFlash = 0.14;
        this.punchZoom(actorX, chestY - 22, 1.18);
        this.spawnRing(actorX, chestY, 70, '#ef4444');
        this.spawnParticles(actorX, chestY, 0, 26, '#ef4444', 'spark');
        this.spawnParticles(actorX, chestY, 0, 16, '#fef08a', 'spark');
        this.spawnCrowdFlashes(8);
        this.spawnBanner('🔥 천하무쌍: 영혼 강림!!', '#ef4444');
        this.spawnPopup(actorX, chestY - 46, '영혼 이탈!!', '#fde047', 1.25);
        return;
      }
      this.hitstop = 0.14;
      this.shake = 12;
      this.dramaticDim = 0.55;
      this.impactFlash = 0.18;
      this.punchZoom(actorX, chestY, 1.15);
      this.spawnRing(actorX, chestY, 64, '#f5b82e');
      this.spawnParticles(actorX, chestY, 0, 22, '#f5b82e', 'spark');
      this.spawnCrowdFlashes(6);
      this.spawnBanner('PHASE 2: 각성!!', '#f5b82e');
      return;
    }

    if (ev.type === 'slip_ready') {
      const sp = actorIsPlayer ? playerAfter.spriteId : enemyAfter.spriteId;
      if (actorIsPlayer) {
        this.playerPose = 'slip';
        this.playerTiltRad = 0.14;
      } else {
        this.enemyPose = 'slip';
        this.enemyTiltRad = -0.14;
      }
      if (ev.move === 'ali_shuffle') {
        // Golden & Sky butterfly double shuffle afterimages!
        this.spawnGhost(sp, 'slip', actorX - 18, this.floorY() + 4, !actorIsPlayer, '#fef08a', 0.36, 0, -28, 0.58);
        this.spawnGhost(sp, 'idle_a', actorX + 14, this.floorY() + 4, !actorIsPlayer, '#38bdf8', 0.36, 0.05, 24, 0.52);
        this.spawnWindStreak(actorX - 24, this.floorY() - 10, actorX + 24, this.floorY() - 10, '#fef08a', 2, 0.28);
        this.spawnParticles(actorX, chestY, 0, 8, '#fef08a', 'spark');
        this.spawnPopup(actorX, chestY - 28, '나비 셔플!', '#fef08a', 1.05);
      } else if (ev.move === 'peekaboo_slip') {
        this.spawnGhost(sp, 'slip', actorX - 10, this.floorY() + 4, !actorIsPlayer, '#fb923c', 0.3, 0, -18, 0.5);
        this.spawnGhost(sp, 'slip', actorX + 10, this.floorY() + 4, !actorIsPlayer, '#ef4444', 0.3, 0.04, 18, 0.45);
        this.spawnPopup(actorX, chestY - 28, '피카부 위빙', '#fb923c', 1.0);
      } else if (ev.move === 'gunkata_parry') {
        this.spawnGhost(sp, 'guard', actorX - 10, this.floorY() + 4, !actorIsPlayer, '#38bdf8', 0.32, 0, -16, 0.55);
        this.spawnRing(actorX + dir * 10, chestY, 30, '#38bdf8');
        this.spawnPopup(actorX, chestY - 28, '건카타 흘리기', '#38bdf8', 1.02);
      } else if (ev.move === 'shadow_clone') {
        this.spawnParticles(actorX, chestY, 0, 14, '#818cf8', 'smoke');
        this.spawnGhost(sp, 'slip', actorX - 16, this.floorY() + 4, !actorIsPlayer, '#6366f1', 0.38, 0, -18, 0.55);
        this.spawnGhost(sp, 'idle_a', actorX + 16, this.floorY() + 4, !actorIsPlayer, '#a855f7', 0.38, 0.04, 18, 0.55);
        this.spawnPopup(
          actorX,
          chestY - 30,
          `분신술 x${ev.cloneStacksAfter ?? 1}/3!`,
          '#a5b4fc',
          1.12,
        );
      } else {
        this.spawnGhost(sp, 'idle_a', actorX - dir * 8, this.floorY() + 4, !actorIsPlayer, '#4ade80', 0.32, 0, -dir * 16, 0.5);
        this.spawnGhost(sp, 'slip', actorX + dir * 4, this.floorY() + 4, !actorIsPlayer, '#4ade80', 0.28, 0.04, dir * 12, 0.42);
        this.spawnPopup(actorX, chestY - 26, '위빙 대기', '#4ade80', 0.95);
      }
      return;
    }

    if (ev.type === 'slip_whiff') {
      this.spawnPopup(actorX, chestY - 30, '헛위빙! 빈틈', '#f87171', 1.1);
      this.spawnDust(actorX, this.floorY(), -dir, 4);
      return;
    }

    if (ev.type === 'guard_up') {
      if (ev.move === 'booster_jump') {
        if (actorIsPlayer) this.playerPose = 'upper_jump';
        else this.enemyPose = 'upper_jump';
        this.spawnParticles(actorX, this.floorY() - 4, 0, 16, '#f97316', 'spark');
        this.spawnParticles(actorX, this.floorY() - 2, 0, 10, '#fef08a', 'smoke');
        this.spawnRing(actorX, chestY, 40, '#ef4444');
        this.spawnPopup(actorX, chestY - 40, '🚀 공중 호버! 폭격 예고!', '#fb923c', 1.15);
        return;
      }
      if (ev.move === 'soul_blink') {
        this.enemyPose = 'slip';
        this.spawnGhostTrail('reaper', 'slip', prevActorX, actorX, this.floorY() + 4, true, 5, '#c084fc');
        this.spawnParticles(prevActorX, chestY, 0, 18, '#a855f7', 'smoke');
        this.spawnRing(targetX, this.floorY() - 6, 38, '#c084fc');
        this.spawnPopup(actorX, chestY - 38, '👻 망령 도약! 💀사선 설치!', '#c084fc', 1.15);
        return;
      }
      if (actorIsPlayer) this.playerPose = 'guard';
      else this.enemyPose = 'guard';
      this.spawnRing(actorX + dir * 14, chestY, 26, '#94a3b8');
      this.spawnPopup(actorX, chestY - 26, '철벽 가드', '#cbd5e1', 0.95);
      return;
    }

    if (ev.type === 'move_step') {
      const isPhantomBack =
        actorIsPlayer && ev.move === 'backstep' && hasPerkEffect(perks, 'phantom_backstep');
      const isPeekabooRush = ev.move === 'peekaboo_step';
      this.spawnDust(prevActorX, this.floorY(), ev.move === 'step_in' ? -dir : dir, isPhantomBack || isPeekabooRush ? 10 : 6);
      if (isPhantomBack) {
        // Dynamic gliding Phantom Backstep slide + wind streaks + lingering mint aura!
        this.playerPose = 'slip';
        this.playerSlideX = -12;
        this.playerTiltRad = -0.16;
        this.phantomAuraTimer = 1.65;
        for (let i = 0; i < 4; i++) {
          const sy = this.floorY() - 8 - i * 14;
          this.spawnWindStreak(prevActorX + 6, sy, actorX - 10, sy, '#2dd4bf', 2, 0.32);
        }
        this.spawnRing(prevActorX, chestY, 30, '#2dd4bf');
        this.spawnPopup(actorX, chestY - 28, '잔상 백스텝 +1탄', '#2dd4bf', 1.02);
      } else if (isPeekabooRush) {
        this.enemyPose = 'guard';
        this.enemySlideX = -10;
        this.enemyTiltRad = -0.18;
        for (let i = 0; i < 3; i++) {
          const sy = this.floorY() - 10 - i * 16;
          this.spawnWindStreak(prevActorX, sy, actorX - 8, sy, '#ef4444', 2.4, 0.3);
        }
        this.spawnPopup(actorX, chestY - 28, '피카부 돌진!', '#ef4444', 1.05);
      } else if (ev.move === 'six_reload') {
        this.glints.push({ x: actorX - 12, y: chestY, life: 0.36, maxLife: 0.36 });
        this.spawnParticles(actorX, chestY, 0, 6, '#f59e0b', 'shell');
        this.spawnPopup(actorX, chestY - 28, '6발 풀장전! (빈틈!)', '#fbbf24', 1.12);
      } else {
        this.spawnPopup(
          actorX,
          chestY - 24,
          ev.move === 'step_in' ? '스텝인 +1탄' : '백스텝 +1탄',
          '#60a5fa',
          0.9,
        );
      }
      return;
    }

    if (ev.type === 'no_ammo') {
      this.spawnPopup(actorX, chestY - 28, '찰칵! 탄 없음', '#f87171', 1.05);
      return;
    }

    // 4 SIGNATURE K.O. FINISHERS!
    if (ev.type === 'ko') {
      this.triggerKoFinisher(ev, targetX, chestY, dir);
      return;
    }

    // Fatal blow right before KO: hold VFX & damage popup so the 4-act KO choreography
    // fires them cleanly ONCE at the exact impact moment (no awkward firing-in-place before diving in!).
    if (options?.isFatalBlow) {
      this.pendingFatalEv = ev;
      return;
    }

    // Attack pose & muzzle/weapon VFX
    const attackPose: FighterPose =
      ev.move === 'upper' ||
      ev.move === 'iaido_cleave' ||
      ev.move === 'peekaboo_upper' ||
      ev.move === 'wrecking_upper'
        ? 'upper'
        : ev.move === 'cross' ||
            ev.move === 'iaido_slash' ||
            ev.move === 'spear_thrust' ||
            ev.move === 'heavy_cross' ||
            ev.move === 'pull_counter' ||
            ev.move === 'butterfly_sting' ||
            ev.move === 'deadeye_snipe' ||
            ev.move === 'ricochet_shot' ||
            ev.move === 'russian_roulette'
          ? 'cross'
          : ev.move === 'hook' ||
              ev.move === 'dialectic_flurry' ||
              ev.move === 'magnum_rush' ||
              ev.move === 'magnum_barrage' ||
              ev.move === 'blitz_flurry' ||
              ev.move === 'tommy_burst' ||
              ev.move === 'fan_hammer' ||
              ev.move === 'pencil_counter'
            ? 'hook'
            : 'jab';
    if (actorIsPlayer) this.playerPose = attackPose;
    else this.enemyPose = attackPose;

    const standingJab = ev.move === 'origin_counter_jab';
    const effectMove = ev.move === 'origin_jab' || standingJab ? 'jab' : ev.move === 'origin_counter' ? 'hook' : ev.move;
    const advances = (effectMove === 'jab' && !standingJab) || ev.move === 'magnum_rush';
    const muzzleTile = ev.actorPosBefore + (advances ? dir : 0);
    const muzzleX = this.tileCenterX(muzzleTile) + dir * 24;
    const muzzleY = ev.move === 'upper' || ev.move === 'iaido_cleave' ? chestY - 12 : chestY;

    // Bullet-Time Slip: bullet/blade whizzes right above the ducking head!
    const targetHitX =
      ev.type === 'attack_dodged'
        ? ev.move === 'iaido_cleave'
          ? prevTargetX
          : muzzleX + dir * (ev.move === 'cross' || ev.move === 'iaido_slash' ? 270 : 120)
        : ev.type === 'attack_whiff'
          ? ev.move === 'iaido_cleave'
            ? muzzleX + dir * 24
            : muzzleX + dir * (ev.move === 'cross' || ev.move === 'iaido_slash' ? 270 : 120)
          : prevTargetX;
    const targetHitY = ev.type === 'attack_dodged' ? chestY - 22 : chestY;

    this.spawnGunVfx(effectMove, muzzleX, muzzleY, targetHitX, targetHitY, dir, actorIsPlayer ? perks : []);
    const isGunMove =
      effectMove === 'jab' || ev.move === 'origin_counter' ||
      ev.move === 'cross' ||
      ev.move === 'upper' ||
      ev.move === 'hook' ||
      ev.move === 'magnum_rush' ||
      ev.move === 'magnum_barrage' ||
      ev.move === 'quick_six' ||
      ev.move === 'fan_hammer' ||
      ev.move === 'tommy_burst' ||
      ev.move === 'deadeye_snipe' ||
      ev.move === 'gunkata_shot' ||
      ev.move === 'pencil_counter' ||
      ev.move === 'ricochet_shot' ||
      ev.move === 'russian_roulette';
    if (isGunMove) {
      const extraDrumShells = hasPerk('drum_mag') ? 3 : 0;
      this.spawnParticles(
        muzzleX - dir * 10,
        muzzleY - 4,
        -dir,
        (ev.move === 'upper' || ev.move === 'magnum_rush' || ev.move === 'magnum_barrage' ? 6 : 3) + extraDrumShells,
        '#f5b82e',
        'shell',
      );
      this.spawnParticles(muzzleX + dir * 4, muzzleY, dir, 4, '#cbd5e1', 'smoke');
    } else {
      this.spawnParticles(muzzleX + dir * 6, muzzleY, dir, 6, '#e2e8f0', 'spark');
    }

    if (ev.move === 'cross' || ev.move === 'upper') {
      this.camKickX = -dir * 6;
    }

    if (ev.type === 'attack_whiff') {
      const hasPhantomReward = ev.bonusTags.some((t) => t.includes('잔상'));
      if (hasPhantomReward && !actorIsPlayer) {
        // Phantom Backstep whiff grace triggered -> shimmer mint decoy + reload glint!
        this.spawnGhostTrail(playerAfter.spriteId, 'slip', targetX + 26, targetX, this.floorY() + 4, false, 4, '#2dd4bf');
        this.glints.push({ x: targetX + 12, y: chestY + 4, life: 0.36, maxLife: 0.36 });
        this.spawnRing(targetX, chestY - 6, 36, '#2dd4bf');
        this.spawnPopup(targetX, chestY - 40, '잔상 간파! +2탄·카운터!', '#2dd4bf', 1.18);
      }
      const isAccuracyMiss = ev.bonusTags.includes('빗나감!');
      const isBlankRoulette = ev.bonusTags.includes('찰칵! 공포탄!');
      const isSniperBlind = ev.bonusTags.includes('저격 사각지대!') || ev.bonusTags.includes('미사일 사각지대!');
      const isBombDodged = ev.bonusTags.includes('🎯 폭격 회피!');
      this.spawnPopup(
        actorX,
        chestY - 32,
        isBombDodged
          ? '🎯 폭격 안전 회피!'
          : isBlankRoulette
            ? '찰칵! 공포탄! (빈틈!)'
            : isSniperBlind
              ? '사각지대! 발사 불가!'
              : isAccuracyMiss
                ? 'MISS! 빗나감'
                : 'WHIFF! 헛격발',
        isBombDodged ? '#38bdf8' : isBlankRoulette ? '#f5b82e' : isSniperBlind ? '#38bdf8' : '#94a3b8',
        isBombDodged || isBlankRoulette ? 1.25 : 1.15,
      );
      return;
    }

    // MICRO-CLIMAX 1: Bullet-Time Slip OR Phantom Backstep Dodge OR Ali/Floyd/Far-Upper Evasion!
    if (ev.type === 'attack_dodged') {
      const dodgerSprite = actorIsPlayer ? enemyAfter.spriteId : playerAfter.spriteId;
      const isPhantom = ev.bonusTags.some((t) => t.includes('잔상'));
      const isAliDodge = ev.bonusTags.some((t) => t.includes('알리 셔플'));
      const isShoulderRoll = ev.bonusTags.some((t) => t.includes('숄더 롤'));
      const isGunkataParry = ev.bonusTags.some((t) => t.includes('건카타 반격'));
      const isKageBomb = ev.bonusTags.some((t) => t.includes('연막 폭파'));
      const isKageBodyShield = ev.bonusTags.some((t) => t.includes('분신 대신 피격'));
      const isValkyrieHover = ev.bonusTags.some((t) => t.includes('공중 호버 회피'));
      const isMusashiReflect = ev.bonusTags.some((t) => t.includes('쌍검 반사'));
      const isClash = Boolean(ev.isClash);
      const isTommySlip = ev.bonusTags.some((t) => t.includes('토미 회피'));
      const isFarUpperDodge = ev.bonusTags.some((t) => t.startsWith('끝사거리 ') && t.includes('회피!'));
      const farTaunt = isFarUpperDodge ? (ev.bonusTags[1] ?? '이걸 맞아줘?') : '';
      const hasCounterHeal = !actorIsPlayer && ev.bonusTags.some((t) => t.includes('HP +2'));
      const dodgeColor = isClash
        ? '#fef08a'
        : isMusashiReflect
          ? '#f43f5e'
          : isPhantom
            ? '#2dd4bf'
            : isKageBomb || isKageBodyShield
              ? '#a855f7'
              : isValkyrieHover
                ? '#fb923c'
                : isGunkataParry
                  ? '#38bdf8'
                  : isFarUpperDodge
                    ? '#fde047'
                    : isAliDodge || isShoulderRoll
                      ? '#f5b82e'
                      : '#4ade80';
      if (actorIsPlayer) {
        this.enemyPose = isShoulderRoll ? 'guard' : 'slip';
        this.enemySlideX = isAliDodge ? 14 : 9;
        this.enemyTiltRad = isShoulderRoll ? 0.22 : -0.22;
      } else {
        this.playerPose = 'slip';
        this.playerSlideX = isPhantom ? -18 : -10;
        this.playerTiltRad = isPhantom ? -0.18 : 0.24;
      }

      if (isPhantom) {
        // Shattering cyan decoy where the player used to stand + gliding afterimage ribbon!
        const decoyX = targetX + 34;
        this.spawnGhost(dodgerSprite, 'idle_a', decoyX, this.floorY() + 4, actorIsPlayer, '#2dd4bf', 0.44, 0, 12, 0.78);
        this.spawnParticles(decoyX, chestY, -dir, 18, '#2dd4bf', 'shard');
        this.spawnRing(decoyX, chestY, 38, '#5eead4');
        this.spawnGhostTrail(dodgerSprite, 'slip', decoyX, targetX - 10, this.floorY() + 4, actorIsPlayer, 5, '#2dd4bf');
        for (let i = 0; i < 4; i++) {
          this.spawnWindStreak(decoyX + 8, chestY - 14 + i * 12, targetX - 18, chestY - 14 + i * 12, '#5eead4', 2.2, 0.36);
        }
        this.phantomAuraTimer = 1.1;
      } else if (isKageBomb || isKageBodyShield) {
        // Kage Shadow Clone shatter puff!
        this.spawnParticles(prevTargetX, chestY, 0, 18, '#a855f7', 'smoke');
        this.spawnParticles(prevTargetX, chestY, -dir, 14, '#818cf8', 'spark');
        this.spawnRing(prevTargetX, chestY, 46, '#a855f7');
        this.spawnGhostTrail('kage', 'slip', prevTargetX, targetX, this.floorY() + 4, true, 3, '#6366f1');
      } else if (isClash) {
        // Dramatic B&W manga-invert sword CLASH!
        const midX = (actorX + targetX) / 2;
        this.impactFrameTimer = 0.09;
        this.speedLinesTimer = 0.36;
        this.speedLinesHorizontal = false;
        this.shake = 16;
        this.spawnSlashArc(midX, chestY, 44, -Math.PI * 0.8, Math.PI * 0.25, '#fef08a', '#ffffff', 9, 0.34);
        this.spawnSlashArc(midX, chestY, 44, Math.PI * 0.2, Math.PI * 1.25, '#f43f5e', '#ffffff', 9, 0.34);
        this.spawnParticles(midX, chestY, 0, 28, '#fef08a', 'spark');
        this.spawnRing(midX, chestY, 68, '#ffffff');
      } else if (isMusashiReflect) {
        this.spawnSlashArc(targetX - 10, chestY, 34, -Math.PI * 0.75, Math.PI * 0.45, '#f43f5e', '#ffffff', 7, 0.28);
        this.spawnParticles(targetX, chestY, -dir, 16, '#fda4af', 'spark');
        this.spawnRing(targetX, chestY, 40, '#f43f5e');
      } else if (isValkyrieHover) {
        // Valkyrie hovers high above melee swings!
        this.spawnParticles(targetX, chestY + 12, 0, 14, '#f97316', 'spark');
        this.spawnRing(targetX, chestY - 18, 38, '#fb923c');
      } else if (isAliDodge) {
        // Ali butterfly double-step blur!
        this.spawnGhost(dodgerSprite, 'slip', targetX - 20, this.floorY() + 4, actorIsPlayer, '#fef08a', 0.42, 0, -34, 0.62);
        this.spawnGhost(dodgerSprite, 'idle_a', targetX + 16, this.floorY() + 4, actorIsPlayer, '#38bdf8', 0.42, 0.05, 30, 0.56);
        this.spawnParticles(targetX, chestY, 0, 14, '#fef08a', 'spark');
      } else {
        // Bullet-time ducking sway + emerald 4-layer ghost ribbon + overhead bullet wind streak!
        this.spawnGhostTrail(
          dodgerSprite,
          'slip',
          targetX + (actorIsPlayer ? -16 : 16),
          targetX + (actorIsPlayer ? 8 : -8),
          this.floorY() + 4,
          actorIsPlayer,
          4,
          dodgeColor,
        );
        this.spawnWindStreak(muzzleX, chestY - 22, targetX + dir * 40, chestY - 24, '#e2e8f0', 2.4, 0.34);
      }

      if (hasCounterHeal) {
        // Counter Gloves perk: emerald healing sparks + HP +2 popup!
        for (let i = 0; i < 10; i++) {
          this.particles.push({
            x: targetX + (Math.random() - 0.5) * 26,
            y: this.floorY() - Math.random() * 24,
            vx: (Math.random() - 0.5) * 18,
            vy: -45 - Math.random() * 55,
            life: 0.65,
            maxLife: 0.65,
            color: i % 2 === 0 ? '#4ade80' : '#bbf7d0',
            size: 4,
            gravity: -25,
            bounce: 0,
            kind: 'spark',
          });
        }
        this.spawnPopup(targetX, chestY - 58, '카운터 글러브 HP +2!', '#4ade80', 1.05);
      }

      this.hitstop = options?.highlightSlowMo ? 0.08 : 0.055;
      this.slowMoTimer = options?.highlightSlowMo ? 0.55 : 0.34;
      this.slowMoScale = options?.highlightSlowMo ? 0.35 : 0.28;
      this.dramaticDim = 0.35;
      this.punchZoom(targetX, chestY, 1.11);
      this.glints.push({ x: targetX + (actorIsPlayer ? -12 : 12), y: chestY + 6, life: 0.36, maxLife: 0.36 });
      this.spawnRing(targetX, chestY - 8, 42, dodgeColor);
      this.spawnBanner(
        isClash
          ? '⚔️ CLASH!! 찰나의 합 승리!!'
          : isMusashiReflect
            ? '⚔️ 이도류 태세 반사! (-2 HP)'
            : isFarUpperDodge
              ? `"${farTaunt}"`
              : isKageBodyShield
                ? 'CLONE SHIELD! (0 DMG)'
                : isValkyrieHover
                  ? 'AIRBORNE EVADE! (잽·라이트 격추)'
                  : isKageBomb
                    ? 'SHADOW BOMB! -2 HP'
                    : isGunkataParry
                      ? 'GUN-KATA PARRY! -2'
                      : isTommySlip
                        ? 'TOMMY SLIP! +3탄!!'
                        : isPhantom
                          ? 'PHANTOM STEP! +2탄'
                          : isAliDodge
                            ? 'BUTTERFLY DODGE!'
                            : isShoulderRoll
                              ? 'SHOULDER ROLL!'
                              : 'BULLET SLIP! +2탄',
        dodgeColor,
      );
      this.spawnPopup(
        targetX,
        chestY - 40,
        isClash
          ? '⚔️ CLASH!! 무사시 기절(2배!)'
          : isMusashiReflect
            ? `${ev.bonusTags[0] ?? '쌍검 반사 -2!'} (${ev.bonusTags[1] ?? ''})`
            : isFarUpperDodge
              ? `"${farTaunt}"`
              : isKageBodyShield
                ? `분신 대신 피격! (${ev.bonusTags[1] ?? '약점 노려라!'})`
                : isValkyrieHover
                  ? '🚀 공중 회피! 잽·라이트로 격추!'
                  : isKageBomb
                    ? '분신 연막 폭파! (-2·카운터)'
                    : isGunkataParry
                      ? '건카타 반격! (-2·탄-1)'
                      : isTommySlip
                        ? '토미 회피! +3탄·카운터!'
                        : isPhantom
                          ? '잔상 회피! 카운터!'
                          : isAliDodge
                            ? '나비 자동 회피!'
                            : isShoulderRoll
                              ? '숄더 롤 흘리기!'
                              : 'SLIP! 카운터 장전!',
        dodgeColor,
        isClash || isFarUpperDodge ? 1.35 : 1.25,
      );
      if (isFarUpperDodge) {
        this.spawnPopup(actorX, chestY - 26, '끝사거리 회피 · 빈틈!', '#fb923c', 1.02);
      }
      return;
    }

    // HIT / WALL SLAM / GUARD BREAK / SLIP GRAZE!
    const isGraze = ev.bonusTags.some((t) => t.includes('위빙 스침'));
    const is3HitFinisher = ev.bonusTags.some((t) => t.includes('3-HIT FINISHER'));
    const isBodyHead = ev.bonusTags.some((t) => t.includes('바디-헤드'));
    const is2Hit = ev.bonusTags.some((t) => t.includes('2-HIT COMBO'));
    const isFatal = Boolean(options?.isFatalBlow);
    const isMega =
      !isGraze &&
      (isFatal || is3HitFinisher || ev.damage >= 6 || ev.type === 'wall_slam' || ev.type === 'guard_break');
    const isHeavy = !isGraze && (ev.damage >= 4 || isMega);
    if (ev.bonusTags.includes('위빙 불가 탄막!')) {
      this.spawnPopup(targetX, chestY - 56, '위빙 불가 탄막!', '#ef4444', 1.22);
    }
    if (isGraze) {
      if (actorIsPlayer) {
        this.enemySlideX = 7;
        this.enemyTiltRad = -0.18;
      } else {
        this.playerSlideX = -7;
        this.playerTiltRad = 0.18;
      }
      this.spawnParticles(targetX, chestY - 6, dir, 10, '#fde047', 'spark');
      this.spawnPopup(targetX, chestY - 56, 'GRAZE! 스침 (피해 반감)', '#fde047', 1.12);
    }
    if (actorIsPlayer) {
      this.enemyPose = 'hit';
      this.enemyFlash = isFatal ? 0.34 : 0.22;
      if (ev.move === 'upper' || ev.type === 'wall_slam') this.enemyVelY = -140;
    } else {
      this.playerPose = 'hit';
      this.playerFlash = isFatal ? 0.34 : 0.22;
      if (ev.move === 'upper' || ev.type === 'wall_slam') this.playerVelY = -140;
    }

    this.hitstop = isFatal
      ? 0.22
      : ev.type === 'wall_slam'
        ? 0.13
        : isMega
          ? 0.11
          : isHeavy
            ? 0.07
            : 0.045;
    this.shake = isFatal ? 15 : ev.type === 'wall_slam' ? 13 : isMega ? 10 : isHeavy ? 6 : 3.5;
    this.camKickX = dir * (isFatal ? 15 : isMega ? 12 : isHeavy ? 8 : 4);
    this.camKickY = ev.move === 'upper' ? -8 : 2;

    // Trigger dramatic slow-motion IMMEDIATELY on the fatal blow impact!
    if (isFatal) {
      this.slowMoTimer = 2.4;
      this.slowMoScale = 0.14;
      this.dramaticDim = 0.65;
      this.impactFrameTimer = 0.11;
      this.impactFlash = 0.24;
      this.punchZoom(targetX, chestY, 1.2);
      this.spawnCrowdFlashes(8);
    } else if (options?.highlightSlowMo && (isMega || isHeavy)) {
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.55);
      this.slowMoScale = Math.min(this.slowMoScale, 0.42);
    }

    if (isMega) {
      // Manga 1-frame impact flash + radial speed lines + punch zoom!
      this.impactFrameTimer = 0.055;
      this.speedLinesTimer = 0.24;
      this.speedLinesHorizontal = ev.move === 'cross';
      this.impactFlash = 0.12;
      this.dramaticDim = 0.38;
      this.punchZoom(targetX, chestY, 1.1);
      this.spawnCrowdFlashes(4);

      if (is3HitFinisher) this.spawnBanner('3-HIT FINISHER!!', '#f5b82e');
      else if (ev.type === 'wall_slam') this.spawnBanner('WALL SLAM!!', '#f97316');
      else if (ev.type === 'guard_break') {
        const isShieldShatter = ev.bonusTags.some((t) => t.includes('실드 파쇄'));
        this.spawnBanner(isShieldShatter ? 'SHIELD SHATTER!!' : 'GUARD BREAK!', '#c084fc');
      }
      else if (isBodyHead) this.spawnBanner('BODY-HEAD BREAK!!', '#c084fc');
      else if (ev.bonusTags.some((t) => t.includes('COUNTER'))) this.spawnBanner('COUNTER SHOT!!', '#4ade80');
      else if (ev.bonusTags.some((t) => t.includes('원-투'))) this.spawnBanner('1-2 SNIPE!!', '#38bdf8');
    }

    if (is3HitFinisher) {
      this.spawnRing(targetX, chestY, 64, '#fde047');
      this.spawnParticles(targetX, chestY, dir, 18, '#fde047', 'spark');
      this.spawnPopup(actorX, chestY - 46, '3-HIT FINISHER! +1탄', '#fde047', 1.2);
    } else if (is2Hit) {
      this.spawnPopup(actorX, chestY - 44, '2-HIT COMBO!', '#38bdf8', 1.05);
    }

    // Mythic Fusion & Lucky golden starburst accents!
    if (ev.isLucky) {
      this.spawnRing(targetX, chestY, 62, '#4ade80');
      this.spawnParticles(targetX, chestY, dir, 16, '#fde047', 'spark');
      const luckyTxt = ev.bonusTags.find((t) => t.includes('🍀') || t.includes('오버클럭')) ?? '🍀 LUCKY!!';
      this.spawnBanner(luckyTxt.includes('1HP') ? '🍀 LUCKY GUTS!! 1HP' : '🍀 LUCKY CRIT!!', '#4ade80');
      this.spawnPopup(targetX, chestY - 78, luckyTxt, '#4ade80', 1.24);
    }
    const mythicTag = ev.bonusTags.find(
      (t) =>
        t.includes('레일건 캐논') ||
        t.includes('실드 흡수') ||
        t.includes('아이언챔프') ||
        t.includes('소나타') ||
        t.includes('플래시') ||
        t.includes('데드아이') ||
        t.includes('사신의 추격'),
    );
    if (mythicTag) {
      this.spawnRing(targetX, chestY, 58, '#fde047');
      this.spawnParticles(targetX, chestY, dir, 14, '#fde047', 'spark');
      this.spawnPopup(targetX, chestY - 72, `✨ ${mythicTag}`, '#fde047', 1.18);
    }

    if (ev.type === 'wall_slam') {
      this.ropeWobble = 1.2;
      const wallX = ev.targetPosAfter === 0 ? 18 : this.width - 18;
      this.spawnRing(wallX, chestY, 56, '#f97316');
      this.spawnParticles(wallX, chestY, -dir, 16, '#f5b82e', 'spark');
      if (hasPerk('dragons_breath') && ev.move === 'upper') {
        // Dragon's Breath corner flame pillar explosion!
        this.beams.push({
          x1: wallX - dir * 6,
          y1: this.floorY() + 8,
          x2: wallX - dir * 6,
          y2: chestY - 58,
          color: '#f97316',
          coreColor: '#fef08a',
          width: 16,
          life: 0.36,
          maxLife: 0.36,
          delay: 0,
        });
        this.spawnParticles(wallX - dir * 6, chestY, -dir, 16, '#ef4444', 'spark');
      }
    }

    if (ev.type === 'guard_break') {
      const isShieldShatter = ev.bonusTags.some((t) => t.includes('실드 파쇄'));
      this.spawnParticles(targetX, chestY, dir, isShieldShatter ? 22 : 14, '#c084fc', 'shard');
      this.spawnParticles(targetX, chestY, dir, 10, '#60a5fa', 'shard');
      this.spawnRing(targetX, chestY, isShieldShatter ? 58 : 46, '#c084fc');
      if (ev.bonusTags.some((t) => t.includes('적 -1탄'))) {
        this.spawnPopup(targetX, chestY - 12, '-1 탄!', '#fb7185', 1.15);
      }
    }

    // === PERK-UPGRADED IMPACT ACTIONS (ALL 12 PERKS!) ===
    if (actorIsPlayer) {
      // 1. Hammer Hook: massive violet gravity smash arc + floor skid dust + extra impact punch!
      if (ev.move === 'hook' && hasPerk('hammer_hook')) {
        this.spawnSlashArc(targetX - dir * 8, chestY, 34, -Math.PI * 0.72, Math.PI * 0.42, '#a78bfa', '#fef08a', 8, 0.28);
        this.spawnRing(targetX, chestY, 52, '#a78bfa');
        this.spawnDust(prevTargetX, this.floorY(), dir, 12);
        this.hitstop = Math.max(this.hitstop, 0.11);
        this.camKickX = dir * 13;
        this.spawnPopup(targetX, chestY - 64, 'HAMMER HOOK!', '#c084fc', 1.15);
      }

      // 2. Guard Crusher: violet shard shatter + ammo siphon streak back to player glove!
      if (ev.bonusTags.some((t) => t.includes('가드크러셔'))) {
        this.spawnParticles(targetX, chestY, dir, 18, '#d8b4fe', 'shard');
        this.spawnWindStreak(targetX, chestY, actorX + 12, chestY, '#f5b82e', 3, 0.3);
        this.glints.push({ x: actorX + 14, y: chestY, life: 0.38, maxLife: 0.38 });
        this.glints.push({ x: actorX + 4, y: chestY - 8, life: 0.32, maxLife: 0.32 });
        this.spawnPopup(actorX, chestY - 38, '+2 AMMO!', '#f5b82e', 1.15);
      }

      // 3. Infight Rush: orange dash afterimage ribbon + rush wind streaks!
      if (ev.bonusTags.some((t) => t.includes('인파이트'))) {
        this.spawnGhostTrail(playerAfter.spriteId, attackPose, actorX - 30, actorX, this.floorY() + 4, false, 4, '#fb923c');
        for (let i = 0; i < 3; i++) {
          this.spawnWindStreak(actorX - 36, chestY - 10 + i * 10, targetX, chestY - 10 + i * 10, '#fb923c', 2.4, 0.28);
        }
        this.spawnPopup(actorX, chestY - 44, 'RUSH +2!', '#fb923c', 1.1);
      }

      // 4. Ricochet: bullet bounces off right corner wall and strikes target from behind!
      if (ev.bonusTags.some((t) => t.includes('도탄'))) {
        const wallX = this.width - 14;
        const bounceY = chestY - 34;
        this.beams.push({
          x1: prevTargetX,
          y1: chestY,
          x2: wallX,
          y2: bounceY,
          color: '#60a5fa',
          coreColor: '#ffffff',
          width: 4,
          life: 0.2,
          maxLife: 0.2,
          delay: 0.04,
        });
        this.beams.push({
          x1: wallX,
          y1: bounceY,
          x2: targetX,
          y2: chestY + 4,
          color: '#38bdf8',
          coreColor: '#fef08a',
          width: 5.5,
          life: 0.24,
          maxLife: 0.24,
          delay: 0.09,
        });
        this.spawnRing(wallX, bounceY, 22, '#60a5fa');
        this.spawnParticles(wallX, bounceY, -1, 10, '#93c5fd', 'spark');
        this.spawnPopup(wallX - 24, bounceY - 10, 'RICOCHET!', '#60a5fa', 1.1);
      }

      // 5. Double Mark 2-stack Snipe: golden cross-flare burst!
      if (ev.bonusTags.some((t) => t.includes('원-투 스나이프 +6'))) {
        this.spawnWindStreak(targetX - 38, chestY, targetX + 38, chestY, '#fef08a', 5, 0.34);
        this.spawnWindStreak(targetX, chestY - 38, targetX, chestY + 38, '#f5b82e', 5, 0.34);
        this.spawnRing(targetX, chestY, 58, '#fbbf24');
        this.spawnBanner('DOUBLE SNIPE!!', '#fbbf24');
      }

      // 6. AP Railgun guard pierce callout
      if (ev.move === 'cross' && hasPerk('ap_railgun') && ev.bonusTags.some((t) => t.includes('가드 관통'))) {
        this.spawnPopup(targetX, chestY - 64, 'RAIL PIERCE!', '#38bdf8', 1.15);
      }

      // 7. Counter Gloves: emerald electric cross-slash on counter hit!
      if (ev.bonusTags.some((t) => t.includes('COUNTER +4'))) {
        this.spawnSlashArc(targetX, chestY, 34, -Math.PI * 0.85, Math.PI * 0.25, '#4ade80', '#ffffff', 6, 0.3);
        this.spawnSlashArc(targetX, chestY, 30, Math.PI * 0.15, Math.PI * 1.15, '#22c55e', '#bbf7d0', 5, 0.3);
        this.spawnParticles(targetX, chestY, dir, 14, '#4ade80', 'spark');
      }

      // 8. Clinch Punish: crimson X-critical shatter + punch zoom on exposed enemy!
      if (ev.bonusTags.some((t) => t.includes('헛침 추격 +4'))) {
        this.spawnWindStreak(targetX - 24, chestY - 24, targetX + 24, chestY + 24, '#f43f5e', 4.5, 0.3);
        this.spawnWindStreak(targetX + 24, chestY - 24, targetX - 24, chestY + 24, '#fb7185', 4.5, 0.3);
        this.spawnRing(targetX, chestY, 48, '#f43f5e');
        this.punchZoom(targetX, chestY, 1.12);
        this.spawnPopup(targetX, chestY - 64, 'PUNISH +4!', '#f43f5e', 1.15);
      }
    }

    this.spawnRing(targetX, chestY, isMega ? 44 : 24, ev.damage >= 6 ? '#f5b82e' : '#f87171');
    this.spawnParticles(targetX, chestY, dir, Math.min(18, ev.damage * 2 + 4), '#fbbf24', 'spark');

    this.spawnPopup(
      targetX,
      chestY - 26,
      `-${ev.damage}`,
      ev.damage >= 6 ? '#f5b82e' : '#ff4d4f',
      ev.damage >= 6 ? 1.7 : 1.25,
    );

    ev.bonusTags.slice(0, 2).forEach((tag, i) => {
      const col =
        tag.includes('벽꿍') || tag.includes('COUNTER') || tag.includes('원-투')
          ? '#f5b82e'
          : tag.includes('가드 파괴')
            ? '#c084fc'
            : '#38bdf8';
      this.spawnPopup(targetX, chestY - 50 - i * 17, tag, col, 0.95);
    });
  }

  private spawnBossKoProp(victimState: FighterState | null, x: number, y: number, dir: number): void {
    if (!victimState) return;
    if (victimState.spriteId === 'spartan') {
      this.koProps.push({
        kind: 'spartan_helm',
        x,
        y: y - 16,
        vx: dir * 68,
        vy: -175,
        rot: 0,
        rotVel: dir * 6.5,
        gravity: 340,
        flutter: false,
        settled: false,
      });
    } else if (victimState.spriteId === 'samurai') {
      this.koProps.push({
        kind: 'samurai_kasa',
        x,
        y: y - 18,
        vx: dir * 24,
        vy: -150,
        rot: 0,
        rotVel: dir * 1.4,
        gravity: 115,
        flutter: true,
        settled: false,
      });
    } else if (victimState.spriteId === 'king') {
      this.koProps.push({
        kind: 'king_crown',
        x,
        y: y - 18,
        vx: dir * 56,
        vy: -165,
        rot: 0,
        rotVel: dir * 5.2,
        gravity: 320,
        flutter: false,
        settled: false,
      });
    } else if (victimState.spriteId === 'philosopher') {
      this.spawnParticles(x, y - 10, 0, 18, '#2dd4bf', 'spark');
    }
  }

  private spawnHandSmokeBurst(x: number, y: number, dir: number, intensity = 1): void {
    const count = Math.round(14 * intensity);
    const palette = ['#ffffff', '#e2e8f0', '#cbd5e1', '#fed7aa'];
    for (let i = 0; i < count; i++) {
      const spreadAngle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.9;
      const spd = (24 + Math.random() * 64) * intensity;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: dir * Math.abs(Math.cos(spreadAngle)) * spd * 0.75 + (Math.random() - 0.5) * 42,
        vy: Math.sin(spreadAngle) * spd - 20,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 8 : 6,
        gravity: -28,
        bounce: 0.1,
        kind: 'smoke',
      });
    }
    this.spawnRing(x, y, Math.round(34 * intensity), '#ffffff');
    this.spawnRing(x, y, Math.round(52 * intensity), '#f97316');
  }

  private flushPendingFatalPopup(targetX: number, chestY: number): void {
    const ev = this.pendingFatalEv;
    this.pendingFatalEv = null;
    if (!ev) return;
    sfx.playEvent(ev);
    if (ev.damage > 0) {
      this.spawnPopup(targetX, chestY - 30, `-${ev.damage}`, '#f5b82e', 1.85);
    }
    ev.bonusTags.slice(0, 2).forEach((tag, i) => {
      this.spawnPopup(targetX, chestY - 54 - i * 17, tag, '#f5b82e', 1.0);
    });
  }

  private triggerKoFinisher(ev: BeatEvent, targetX: number, chestY: number, dir: number): void {
    this.koSide = ev.target;
    this.playerVelY = 0;
    this.enemyVelY = 0;
    this.koProps = [];

    const style: KoChoreo['move'] =
      ev.move === 'upper' ||
      ev.move === 'iaido_cleave' ||
      ev.move === 'peekaboo_upper' ||
      ev.move === 'wrecking_upper'
        ? 'upper'
        : ev.move === 'cross' ||
            ev.move === 'iaido_slash' ||
            ev.move === 'heavy_cross' ||
            ev.move === 'butterfly_sting' ||
            ev.move === 'pull_counter'
          ? 'cross'
          : ev.move === 'hook' ||
              ev.move === 'magnum_rush' ||
              ev.move === 'dialectic_flurry' ||
              ev.move === 'blitz_flurry'
            ? 'hook'
            : 'jab';

    const attackerPos = ev.actor === 'player' ? this.playerVisualPos : this.enemyVisualPos;
    const victimPos = ev.target === 'player' ? this.playerVisualPos : this.enemyVisualPos;

    this.koChoreo = {
      move: style,
      attacker: ev.actor,
      victim: ev.target,
      elapsed: 0,
      phase: 0,
      attackerStartPos: attackerPos,
      victimStartPos: victimPos,
      victimHeadgearOff: false,
      dizzyActive: false,
      dizzyStanding: false,
      victimScaleX: 1,
      lastGhostT: 0,
    };

    this.dramaticDim = 0.65;
    this.spawnCrowdFlashes(9);
    this.punchZoom(targetX, chestY, 1.15);

    // Act 1 initial pose setup for each weapon choreography!
    const setPose = (side: Side, p: FighterPose) => {
      if (side === 'player') this.playerPose = p;
      else this.enemyPose = p;
    };

    if (style === 'upper') {
      this.slowMoTimer = 2.6;
      this.slowMoScale = 0.16;
      setPose(ev.actor, 'upper_crouch');
      setPose(ev.target, 'hit');
      this.spawnDust(this.tileCenterX(attackerPos), this.floorY(), -dir, 8);
    } else if (style === 'cross') {
      this.slowMoTimer = 2.3;
      this.slowMoScale = 0.16;
      setPose(ev.actor, 'sniper_kneel');
      setPose(ev.target, 'hit');
      const ax = this.tileCenterX(attackerPos);
      this.laser = {
        x1: ax + dir * 20,
        y1: chestY,
        x2: ev.actor === 'player' ? this.width - 14 : 14,
        y2: chestY,
        life: 0.24,
        color: '#f5b82e',
      };
    } else if (style === 'hook') {
      this.slowMoTimer = 2.25;
      this.slowMoScale = 0.18;
      setPose(ev.actor, 'hook_left');
      setPose(ev.target, 'ko_stagger_l');
      this.spawnParticles(targetX, chestY, dir, 10, '#c084fc', 'spark');
      this.shake = 7;
    } else {
      // Jab chin-snap standing KO: lightning step-in snap + chin snapped skyward!
      this.slowMoTimer = 2.3;
      this.slowMoScale = 0.17;
      this.hitstop = 0.2;
      this.impactFrameTimer = 0.09;
      this.impactFlash = 0.22;
      setPose(ev.actor, 'jab');
      setPose(ev.target, 'ko_chin_snap');
      this.shake = 12;
      this.punchZoom(targetX, chestY - 12, 1.26);
      this.spawnHandSmokeBurst(this.tileCenterX(attackerPos) + dir * 24, chestY - 6, dir, 0.78);
      this.spawnParticles(targetX, chestY - 16, dir, 14, '#f5b82e', 'spark');
      this.spawnParticles(targetX, chestY - 18, dir, 5, '#ffffff', 'shard');
      this.particles.push({
        x: this.tileCenterX(attackerPos),
        y: chestY - 12,
        vx: -dir * 38,
        vy: -145,
        life: 2.0,
        maxLife: 2.0,
        color: '#fef08a',
        size: 6,
        gravity: 250,
        bounce: 0.65,
        kind: 'shell',
        heroShell: true,
      });
      this.spawnRing(targetX, chestY - 12, 58, '#f5b82e');
      this.spawnBanner('CHIN SNAP K.O.!!', '#f5b82e');
      this.flushPendingFatalPopup(targetX, chestY);
    }

    this.spawnPopup(this.width / 2, 68, 'K.O.!!', '#f5b82e', 2.0);
  }

  private stepKoChoreo(rawDt: number): void {
    const c = this.koChoreo;
    if (!c) return;
    c.elapsed += rawDt;
    const t = c.elapsed;
    const dir = c.attacker === 'player' ? 1 : -1;
    const fy = this.floorY();
    const chestY = fy - 36;
    const victimState = c.victim === 'player' ? this.playerState : this.enemyState;

    const setPose = (side: Side, p: FighterPose) => {
      if (side === 'player') this.playerPose = p;
      else this.enemyPose = p;
    };
    const setPos = (side: Side, pos: number) => {
      if (side === 'player') this.playerVisualPos = pos;
      else this.enemyVisualPos = pos;
    };
    const setAirY = (side: Side, y: number) => {
      if (side === 'player') this.playerAirY = y;
      else this.enemyAirY = y;
    };
    const getPos = (side: Side) => (side === 'player' ? this.playerVisualPos : this.enemyVisualPos);

    const triggerMatSlam = (x: number) => {
      c.dizzyActive = true;
      c.dizzyStanding = false;
      c.victimScaleX = 1;
      this.shake = 14;
      this.ropeWobble = 1.4;
      this.spawnDust(x, fy, 0, 14);
      this.spawnRing(x, fy, 56, '#f5b82e');
      sfx.playMatSlam();
    };

    if (c.move === 'upper') {
      // ACT 1 (0..0.16s): Attacker dives in low right under the opponent's chin!
      const closePos = Math.max(0, Math.min(6, c.victimStartPos - dir * 0.85));
      if (t < 0.16) {
        const u = t / 0.16;
        setPos(c.attacker, c.attackerStartPos + (closePos - c.attackerStartPos) * u);
        setPose(c.attacker, 'upper_crouch');
        setPose(c.victim, 'hit');
        this.punchZoom(this.tileCenterX(c.victimStartPos), chestY, 1.15);
      } else if (t < 0.38) {
        // ACT 2 (0.16..0.38s): JUMP UPPERCUT CHIN IMPACT!
        setPos(c.attacker, closePos);
        setPose(c.attacker, 'upper_jump');
        setAirY(c.attacker, -34 * Math.sin(((t - 0.16) / 0.22) * (Math.PI / 2)));
        setPose(c.victim, 'ko_chin_snap');
        setAirY(c.victim, -10 * ((t - 0.16) / 0.22));
        if (c.phase < 1) {
          c.phase = 1;
          c.victimHeadgearOff = true;
          const vx = this.tileCenterX(c.victimStartPos);
          const handX = this.tileCenterX(closePos) + dir * 20;
          const handY = chestY - 24;
          this.hitstop = 0.2;
          this.impactFrameTimer = 0.1;
          this.impactFlash = 0.24;
          this.speedLinesTimer = 0.55;
          this.speedLinesHorizontal = false;
          this.shake = 16;
          this.punchZoom(vx, chestY - 26, 1.28);
          this.spawnBossKoProp(victimState, vx, chestY - 12, dir);
          // Concussive shotgun-glove smoke & muzzle blast right from the rising fist!
          this.spawnHandSmokeBurst(handX, handY, dir, 1.5);
          this.spawnParticles(handX, handY, dir, 18, '#f97316', 'spark');
          this.spawnParticles(vx, chestY - 18, dir, 6, '#ffffff', 'shard'); // chin sparks!
          this.spawnParticles(this.tileCenterX(closePos), chestY, -dir, 7, '#f5b82e', 'shell');
          this.spawnBanner('SKY UPPERCUT K.O.!!', '#f97316');
          this.flushPendingFatalPopup(vx, chestY);
        }
      } else if (t < 1.78) {
        // ACT 3 (0.38..1.78s): SLOW-MO SKY LAUNCH -> ZERO-G APEX -> HEAVY DROP!
        const u = (t - 0.38) / 1.4;
        // Attacker lands smoothly around t=0.78s with smoking shotgun pose
        if (t < 0.78) {
          const au = (t - 0.38) / 0.4;
          setAirY(c.attacker, -34 * (1 - au * au));
          setPose(c.attacker, 'upper_jump');
        } else {
          setAirY(c.attacker, 0);
          setPose(c.attacker, 'upper_land');
          if (Math.random() < 0.25) {
            this.spawnParticles(this.tileCenterX(closePos) + dir * 14, chestY - 18, 0, 1, '#cbd5e1', 'smoke');
          }
        }

        // Victim arcs high up in slow-mo, hangs weightlessly at apex, then drops hard!
        const driftEnd = Math.max(0.3, Math.min(5.7, c.victimStartPos + dir * 0.45));
        setPos(c.victim, c.victimStartPos + (driftEnd - c.victimStartPos) * Math.min(1, u * 1.1));
        const arc = Math.sin(u * Math.PI);
        const airY = -84 * Math.pow(arc, 0.78);
        setAirY(c.victim, airY);
        setPose(c.victim, u < 0.44 ? 'ko_air_up' : 'ko_air_apex');
        this.punchZoom(this.tileCenterX(getPos(c.victim)), fy + airY - 26, 1.2);
      } else {
        // ACT 4 (1.78s+): HEAVY MAT SLAM + BOUNCE + DIZZY STARS!
        setAirY(c.attacker, 0);
        setPose(c.attacker, 'upper_land');
        setPose(c.victim, 'ko_down');
        const vx = this.tileCenterX(getPos(c.victim));
        if (c.phase < 2) {
          c.phase = 2;
          triggerMatSlam(vx);
          this.punchZoom(vx, fy - 14, 1.14);
        }
        const bt = t - 1.78;
        if (bt < 0.28) {
          setAirY(c.victim, -13 * Math.sin((bt / 0.28) * Math.PI));
        } else {
          setAirY(c.victim, 0);
        }
      }
      return;
    }

    if (c.move === 'cross') {
      const cornerPos = c.victim === 'enemy' ? 6 : 0;
      if (t < 0.2) {
        setPose(c.attacker, 'sniper_kneel');
        setPose(c.victim, 'hit');
      } else if (t < 1.38) {
        setPose(c.attacker, 'cross');
        setPose(c.victim, 'ko_crumple');
        if (c.phase < 1) {
          c.phase = 1;
          c.victimHeadgearOff = true;
          const vx = this.tileCenterX(c.victimStartPos);
          this.hitstop = 0.2;
          this.impactFrameTimer = 0.1;
          this.impactFlash = 0.24;
          this.speedLinesTimer = 0.6;
          this.speedLinesHorizontal = true;
          this.shake = 15;
          this.punchZoom(vx, chestY, 1.24);
          this.spawnBossKoProp(victimState, vx, chestY - 10, dir);
          this.beams.push({
            x1: c.attacker === 'player' ? 16 : this.width - 16,
            y1: chestY,
            x2: c.attacker === 'player' ? this.width - 16 : 16,
            y2: chestY,
            color: '#38bdf8',
            coreColor: '#ffffff',
            width: 14,
            life: 0.55,
            maxLife: 0.55,
            delay: 0,
          });
          this.particles.push({
            x: this.tileCenterX(c.attackerStartPos),
            y: chestY - 8,
            vx: -dir * 42,
            vy: -135,
            life: 1.8,
            maxLife: 1.8,
            color: '#fef08a',
            size: 6,
            gravity: 250,
            bounce: 0.6,
            kind: 'shell',
            heroShell: true,
          });
          this.spawnRing(vx, chestY, 68, '#38bdf8');
          this.spawnParticles(vx, chestY, dir, 22, '#38bdf8', 'spark');
          this.spawnBanner('DEADEYE ROPE K.O.!!', '#38bdf8');
          this.flushPendingFatalPopup(vx, chestY);
        }
        // Horizontal launch straight into the corner ropes!
        const u = Math.min(1, (t - 0.2) / 0.65);
        const eased = 1 - Math.pow(1 - u, 2.5);
        setPos(c.victim, c.victimStartPos + (cornerPos - c.victimStartPos) * eased);
        setAirY(c.victim, -10 * Math.sin(u * Math.PI));
        if (t >= 0.85 && c.phase < 2) {
          c.phase = 2;
          this.ropeWobble = 2.1;
          this.shake = 12;
          const wallX = this.tileCenterX(cornerPos);
          this.spawnRing(wallX, chestY, 54, '#38bdf8');
          this.spawnParticles(wallX, chestY, -dir, 14, '#f5b82e', 'spark');
        }
        this.punchZoom(this.tileCenterX(getPos(c.victim)), chestY, 1.18);
      } else if (t < 1.72) {
        // Rebound off the ropes onto knees!
        const u = (t - 1.38) / 0.34;
        const dropPos = cornerPos - dir * 0.45;
        setPos(c.victim, cornerPos + (dropPos - cornerPos) * u);
        setAirY(c.victim, 0);
        setPose(c.victim, 'ko_kneel');
      } else {
        setPose(c.victim, 'ko_down');
        setAirY(c.victim, 0);
        if (c.phase < 3) {
          c.phase = 3;
          triggerMatSlam(this.tileCenterX(getPos(c.victim)));
        }
      }
      return;
    }

    if (c.move === 'hook') {
      const vx = this.tileCenterX(getPos(c.victim));
      if (t < 0.14) {
        setPose(c.attacker, 'hook_left');
        setPose(c.victim, 'ko_stagger_l');
        this.punchZoom(vx, chestY, 1.12);
      } else if (t < 0.28) {
        setPose(c.attacker, 'hook_right');
        setPose(c.victim, 'ko_stagger_r');
        if (c.phase < 1) {
          c.phase = 1;
          this.shake = 10;
          this.punchZoom(vx, chestY, 1.2);
          this.spawnParticles(vx, chestY, dir, 14, '#c084fc', 'spark');
          this.spawnRing(vx, chestY, 42, '#c084fc');
        }
      } else if (t < 0.46) {
        setPose(c.attacker, 'hook');
        setPose(c.victim, 'ko_chin_snap');
        if (c.phase < 2) {
          c.phase = 2;
          c.victimHeadgearOff = true;
          this.hitstop = 0.22;
          this.impactFrameTimer = 0.1;
          this.impactFlash = 0.24;
          this.speedLinesTimer = 0.55;
          this.speedLinesHorizontal = true;
          this.shake = 16;
          this.punchZoom(vx, chestY, 1.28);
          this.spawnBossKoProp(victimState, vx, chestY - 12, dir * 1.35);
          this.spawnHandSmokeBurst(vx - dir * 10, chestY - 6, dir, 1.25);
          this.spawnParticles(vx, chestY, dir, 22, '#c084fc', 'shard');
          this.spawnRing(vx, chestY, 68, '#c084fc');
          this.spawnBanner('WHIRLWIND HOOK K.O.!!', '#c084fc');
          this.flushPendingFatalPopup(vx, chestY);
        }
      } else if (t < 1.52) {
        // SIDEWAYS WHIRLWIND SPIN LAUNCH: Victim whips around 1.5 vertical-axis turns through the air!
        const u = (t - 0.46) / 1.06;
        const spinTarget = Math.max(0.3, Math.min(5.7, c.victimStartPos + dir * 1.35));
        const eased = 1 - Math.pow(1 - u, 1.8);
        setPos(c.victim, c.victimStartPos + (spinTarget - c.victimStartPos) * eased);
        const airY = -38 * Math.sin(u * Math.PI);
        setAirY(c.victim, airY);
        setPose(c.attacker, 'idle_a');

        // Smooth 3D-like vertical-axis body spin (front -> edge -> back -> edge -> front)
        const spinAngle = u * Math.PI * 3.0;
        const cosA = Math.cos(spinAngle);
        c.victimScaleX = Math.max(0.26, Math.abs(cosA));
        const spinPose: FighterPose = cosA < -0.15 ? 'ko_spin_back' : u < 0.55 ? 'ko_chin_snap' : 'ko_stagger_r';
        setPose(c.victim, spinPose);

        // Leave crisp afterimages as they whip around!
        if (t - c.lastGhostT > 0.16 && victimState) {
          c.lastGhostT = t;
          this.spawnGhost(
            victimState.spriteId,
            spinPose,
            this.tileCenterX(getPos(c.victim)),
            fy + 4 + airY,
            c.victim === 'enemy',
          );
        }
        this.punchZoom(this.tileCenterX(getPos(c.victim)), fy + airY - 22, 1.2);
      } else {
        // Crash onto mat & slide slightly!
        c.victimScaleX = 1;
        setPose(c.victim, 'ko_down');
        const bt = t - 1.52;
        if (bt < 0.24) {
          setAirY(c.victim, -9 * Math.sin((bt / 0.24) * Math.PI));
        } else {
          setAirY(c.victim, 0);
        }
        if (c.phase < 3) {
          c.phase = 3;
          triggerMatSlam(this.tileCenterX(getPos(c.victim)));
        }
      }
      return;
    }

    // JAB / CHIN-SNAP STANDING K.O.: Chin snaps skyward -> stands knocked out cold -> drops like timber!
    if (t < 0.22) {
      setPose(c.attacker, 'jab');
      setPose(c.victim, 'ko_chin_snap');
      setAirY(c.victim, -6 * Math.sin((t / 0.22) * Math.PI));
    } else if (t < 1.26) {
      setPose(c.attacker, 'cool_turn');
      setPose(c.victim, 'ko_standing_ko');
      setAirY(c.victim, 0);
      // Subtle swaying on wobbly legs while standing unconscious!
      const sway = Math.sin((t - 0.22) * 14) * 0.05;
      setPos(c.victim, c.victimStartPos + sway);
      if (c.phase < 1) {
        c.phase = 1;
        c.dizzyActive = true;
        c.dizzyStanding = true;
        this.punchZoom(this.tileCenterX(c.victimStartPos), chestY - 14, 1.22);
      }
    } else if (t < 1.48) {
      setPose(c.attacker, 'cool_turn');
      setPose(c.victim, 'ko_kneel');
      setPos(c.victim, c.victimStartPos);
      if (c.phase < 2) {
        c.phase = 2;
        c.victimHeadgearOff = true;
        this.spawnBossKoProp(victimState, this.tileCenterX(c.victimStartPos), chestY - 12, dir * 0.45);
      }
    } else {
      setPose(c.attacker, 'cool_turn');
      setPose(c.victim, 'ko_down');
      if (c.phase < 3) {
        c.phase = 3;
        triggerMatSlam(this.tileCenterX(getPos(c.victim)));
      }
    }
  }

  private punchZoom(focusX: number, focusY: number, zoom: number): void {
    this.camFocusX = focusX;
    this.camFocusY = focusY;
    this.camZoomTarget = zoom;
  }

  private spawnBanner(text: string, color: string): void {
    const label = this.language === 'en' ? englishEffect(text) : text;
    if (label) this.banner = { text: label, color, life: 0.72, maxLife: 0.72 };
  }

  public showOriginDialogue(line: string): void {
    this.spawnMegaCutIn(line, this.language === 'en' ? 'The First Player' : ORIGIN_DUEL_NAME, ORIGIN_DUEL_ACCENT);
  }

  private spawnMegaCutIn(text: string, subText: string, color: string): void {
    this.megaCutIn = { text, subText, color, life: 1.45, maxLife: 1.45 };
  }

  private spawnGunVfx(
    move: MoveId,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dir: number,
    activePerks: PerkId[] = [],
  ): void {
    if (move === 'iaido_slash') {
      // Wide silver-white katana horizontal flash!
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: '#f43f5e',
        coreColor: '#ffffff',
        width: 11,
        life: 0.3,
        maxLife: 0.3,
        delay: 0,
      });
      this.spawnRing(x2, y2, 38, '#fda4af');
    } else if (move === 'iaido_cleave') {
      // Diagonal-to-vertical upward blade cleave from samurai's hilt right through the target's torso!
      const slashStartX = (x1 + x2) / 2 - dir * 14;
      this.beams.push({
        x1: slashStartX,
        y1: y2 + 24,
        x2,
        y2,
        color: '#f43f5e',
        coreColor: '#ffffff',
        width: 10,
        life: 0.28,
        maxLife: 0.28,
        delay: 0,
      });
      this.beams.push({
        x1: x2,
        y1: y2 + 2,
        x2: x2 + dir * 12,
        y2: y2 - 46,
        color: '#f43f5e',
        coreColor: '#ffffff',
        width: 12,
        life: 0.34,
        maxLife: 0.34,
        delay: 0.03,
      });
      this.spawnRing(x2, y2, 42, '#f43f5e');
    } else if (move === 'spear_thrust') {
      // Gleaming bronze spear lance!
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: '#f59e0b',
        coreColor: '#fef3c7',
        width: 7,
        life: 0.24,
        maxLife: 0.24,
        delay: 0,
      });
      this.spawnRing(x2, y2, 26, '#fbbf24');
    } else if (
      move === 'palm_strike' ||
      move === 'dialectic_flurry' ||
      move === 'butterfly_sting' ||
      move === 'flicker_jab' ||
      move === 'pull_counter' ||
      move === 'blitz_flurry' ||
      move === 'heavy_cross' ||
      move === 'peekaboo_upper' ||
      move === 'wrecking_upper'
    ) {
      // Pure boxing / martial shockwave burst (no gun bullets!)
      const col =
        move === 'butterfly_sting'
          ? '#f5b82e'
          : move === 'peekaboo_upper' || move === 'wrecking_upper' || move === 'heavy_cross'
            ? '#f97316'
            : move === 'blitz_flurry'
              ? '#38bdf8'
              : '#fde047';
      this.spawnRing(x2, y2, move === 'butterfly_sting' || move === 'peekaboo_upper' ? 52 : 34, col);
      this.spawnRing(x2, y2, 22, '#ffffff');
      this.spawnParticles(x2, y2, dir, move === 'butterfly_sting' ? 16 : 10, col, 'spark');
    } else if (move === 'magnum_barrage') {
      // Triple crimson-gold bullet storm that fills the corridor (unslippable!)
      [-10, 0, 10].forEach((off, idx) => {
        this.beams.push({
          x1,
          y1: y1 + off,
          x2,
          y2: y2 + off * 0.7,
          color: idx === 1 ? '#f5b82e' : '#ef4444',
          coreColor: '#ffffff',
          width: 6,
          life: 0.26,
          maxLife: 0.26,
          delay: idx * 0.04,
        });
      });
      this.spawnRing(x2, y2, 38, '#ef4444');
      this.spawnParticles(x2, y2, dir, 12, '#f5b82e', 'spark');
    } else if (move === 'magnum_rush') {
      // Twin golden magnum blast!
      [-7, 7].forEach((off) => {
        this.beams.push({
          x1,
          y1: y1 + off,
          x2,
          y2: y2 + off,
          color: '#f5b82e',
          coreColor: '#ffffff',
          width: 7,
          life: 0.28,
          maxLife: 0.28,
          delay: 0,
        });
      });
      this.spawnRing(x2, y2, 40, '#f5b82e');
    } else if (move === 'deadeye_snipe') {
      // Piercing crimson sniper rail beam!
      this.beams.push({
        x1,
        y1,
        x2: dir > 0 ? this.width - 6 : 6,
        y2,
        color: '#ef4444',
        coreColor: '#ffffff',
        width: 11,
        life: 0.34,
        maxLife: 0.34,
        delay: 0,
      });
      this.spawnRing(x1 + dir * 12, y1, 28, '#ef4444');
      this.spawnRing(x2, y2, 42, '#fca5a5');
    } else if (move === 'tommy_burst' || move === 'fan_hammer') {
      // Rapid multi-shot bursts!
      const col = move === 'tommy_burst' ? '#f43f5e' : '#fb923c';
      [-6, 0, 6].forEach((off, idx) => {
        this.beams.push({
          x1,
          y1: y1 + off,
          x2,
          y2: y2 + off * 0.8,
          color: col,
          coreColor: '#fef08a',
          width: 4.5,
          life: 0.2,
          maxLife: 0.2,
          delay: idx * 0.045,
        });
      });
      this.spawnRing(x2, y2, 30, col);
    } else if (move === 'ricochet_shot') {
      // Iconic 2-segment corner wall-bounce golden ricochet beam!
      const bounceX = dir < 0 ? 18 : this.width - 18;
      const bounceY = Math.max(44, y1 - 54);
      this.beams.push({
        x1,
        y1,
        x2: bounceX,
        y2: bounceY,
        color: '#f5b82e',
        coreColor: '#ffffff',
        width: 5.5,
        life: 0.28,
        maxLife: 0.28,
        delay: 0,
      });
      this.beams.push({
        x1: bounceX,
        y1: bounceY,
        x2,
        y2,
        color: '#ef4444',
        coreColor: '#fef08a',
        width: 6.5,
        life: 0.32,
        maxLife: 0.32,
        delay: 0.06,
      });
      this.spawnRing(bounceX, bounceY, 24, '#f5b82e');
      this.spawnParticles(bounceX, bounceY, -dir, 8, '#fef08a', 'spark');
    } else if (move === 'parthian_shot' || move === 'horse_volley') {
      // Steppe Mongol Golden Feathered Arrows!
      const count = move === 'horse_volley' ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 7;
        this.beams.push({
          x1,
          y1: y1 + off,
          x2,
          y2: y2 + off * 0.6,
          color: '#eab308',
          coreColor: '#ffffff',
          width: 3.5,
          life: 0.24,
          maxLife: 0.24,
          delay: i * 0.04,
        });
        this.spawnWindStreak(x1, y1 + off, x2, y2 + off * 0.6, '#fef08a', 1.6, 0.28);
      }
      this.spawnParticles(x2, y2, dir, 10, '#facc15', 'spark');
    } else if (move === 'arhat_palm' || move === 'vajra_smash') {
      // Shaolin Golden Buddhist Palm Shockwave!
      const big = move === 'vajra_smash';
      this.spawnRing(x2, y2, big ? 60 : 38, '#f59e0b');
      this.spawnRing(x2, y2, big ? 40 : 24, '#fef08a');
      this.spawnRing(x2, y2, 16, '#ffffff');
      this.spawnParticles(x2, y2, dir, big ? 20 : 12, '#fde047', 'spark');
    } else if (move === 'axe_throw' || move === 'berserk_charge') {
      // Viking Blood-Crimson Spinning Battle-Axe Cleave!
      this.spawnSlashArc(x2, y2, 38, -Math.PI * 0.9, Math.PI * 0.5, '#dc2626', '#f8fafc', 9, 0.3);
      this.spawnRing(x2, y2, 42, '#ef4444');
      this.spawnParticles(x2, y2, dir, 16, '#fca5a5', 'spark');
    } else if (move === 'shuriken_burst') {
      // Kage 3-Fan Indigo Shadow Shurikens!
      [-10, 0, 10].forEach((off, idx) => {
        this.beams.push({
          x1,
          y1: y1 + off * 0.5,
          x2,
          y2: y2 + off,
          color: '#6366f1',
          coreColor: '#e0e7ff',
          width: 3.8,
          life: 0.2,
          maxLife: 0.2,
          delay: idx * 0.035,
        });
      });
      this.spawnParticles(x2, y2, dir, 10, '#a5b4fc', 'spark');
    } else if (move === 'assassinate') {
      // Kage Shadow Cross-Blade Assassination X-Slash!
      this.spawnSlashArc(x2, y2, 42, -Math.PI * 0.85, Math.PI * 0.2, '#6366f1', '#ffffff', 9, 0.34);
      this.spawnSlashArc(x2, y2, 42, Math.PI * 0.15, Math.PI * 1.15, '#f43f5e', '#ffffff', 8, 0.34);
      this.spawnRing(x2, y2, 48, '#a855f7');
    } else if (move === 'halberd_sweep' || move === 'musou_rampage') {
      // Lu Bu Towering Crimson-Gold Sky Piercer Halberd Arc!
      const isMusou = move === 'musou_rampage';
      this.spawnSlashArc(x2, y2 - 4, isMusou ? 54 : 42, -Math.PI * 0.95, Math.PI * 0.35, '#ef4444', '#fef08a', isMusou ? 12 : 9, 0.36);
      if (isMusou) {
        this.spawnSlashArc(x2, y2, 46, Math.PI * 0.1, Math.PI * 1.25, '#f5b82e', '#ffffff', 9, 0.34);
      }
      this.spawnRing(x2, y2, isMusou ? 58 : 40, '#f5b82e');
      this.spawnParticles(x2, y2, dir, isMusou ? 24 : 14, '#ef4444', 'spark');
    } else if (move === 'gatling_spin') {
      // Brutus 5-Stream Rotary Minigun Bullet Storm!
      [-10, -5, 0, 5, 10].forEach((off, idx) => {
        this.beams.push({
          x1,
          y1: y1 + off * 0.6,
          x2,
          y2: y2 + off,
          color: idx % 2 === 0 ? '#f97316' : '#f59e0b',
          coreColor: '#fef08a',
          width: 4,
          life: 0.22,
          maxLife: 0.22,
          delay: idx * 0.03,
        });
      });
      this.spawnParticles(x1, y1, -dir, 8, '#f5b82e', 'shell');
      this.spawnRing(x2, y2, 34, '#f97316');
    } else if (move === 'arc_bolt') {
      // Tesla Jagged High-Voltage Cyan Chain Lightning!
      const mid1X = x1 + (x2 - x1) * 0.33;
      const mid2X = x1 + (x2 - x1) * 0.67;
      const segs: [number, number, number, number][] = [
        [x1, y1, mid1X, y1 - 14],
        [mid1X, y1 - 14, mid2X, y2 + 12],
        [mid2X, y2 + 12, x2, y2],
      ];
      segs.forEach(([sx, sy, ex2, ey2], i) => {
        this.beams.push({
          x1: sx,
          y1: sy,
          x2: ex2,
          y2: ey2,
          color: '#38bdf8',
          coreColor: '#fef08a',
          width: 6.5,
          life: 0.3,
          maxLife: 0.3,
          delay: i * 0.025,
        });
      });
      this.spawnRing(x2, y2, 46, '#38bdf8');
      this.spawnParticles(x2, y2, 0, 18, '#fef08a', 'spark');
    } else if (move === 'splash_missile') {
      // Valkyrie High-Arcing Carpet-Bomb Rocket & Sky Pillar Explosion!
      const apexX = (x1 + x2) / 2;
      const apexY = Math.min(y1, y2) - 58;
      this.beams.push({
        x1,
        y1: y1 - 14,
        x2: apexX,
        y2: apexY,
        color: '#ef4444',
        coreColor: '#fef08a',
        width: 7,
        life: 0.26,
        maxLife: 0.26,
        delay: 0,
      });
      this.beams.push({
        x1: apexX,
        y1: apexY,
        x2,
        y2: y2 + 12,
        color: '#f97316',
        coreColor: '#ffffff',
        width: 9,
        life: 0.32,
        maxLife: 0.32,
        delay: 0.05,
      });
      this.spawnRing(x2, y2, 58, '#ef4444');
      this.spawnRing(x2, y2, 36, '#fef08a');
      this.spawnParticles(x2, y2, 0, 24, '#f97316', 'spark');
    } else if (move === 'jet_kick') {
      // Valkyrie Flaming Jet-Boost Dive Kick!
      this.spawnWindStreak(x1, y1 - 12, x2, y2, '#f97316', 5, 0.28);
      this.spawnRing(x2, y2, 38, '#fb923c');
      this.spawnParticles(x2, y2, dir, 14, '#fef08a', 'spark');
    } else if (move === 'omega_overdrive') {
      // Omega MK-X Apex Dual-Rail Violet-Gold Plasma Beam!
      this.beams.push({
        x1,
        y1,
        x2: dir > 0 ? this.width - 6 : 6,
        y2,
        color: '#a855f7',
        coreColor: '#fef08a',
        width: 15,
        life: 0.38,
        maxLife: 0.38,
        delay: 0,
      });
      for (let i = 1; i <= 4; i++) {
        this.spawnRing(x1 + (x2 - x1) * (i / 4), y1, 20 + i * 7, i % 2 === 0 ? '#f5b82e' : '#c084fc');
      }
      this.spawnParticles(x2, y2, dir, 22, '#e9d5ff', 'spark');
    } else if (move === 'reaper_brand' || move === 'death_toll') {
      // Reaper Giant Violet Crescent Death Scythe Slash (+ Judgment Pillar on Death Toll!)
      const isToll = move === 'death_toll';
      this.spawnSlashArc(x2, y2 - 6, isToll ? 56 : 42, -Math.PI * 0.95, Math.PI * 0.45, '#9333ea', '#f5d0fe', isToll ? 12 : 8, 0.36);
      if (isToll) {
        this.beams.push({
          x1: x2,
          y1: 12,
          x2,
          y2: this.floorY() + 6,
          color: '#9333ea',
          coreColor: '#ffffff',
          width: 16,
          life: 0.4,
          maxLife: 0.4,
          delay: 0,
        });
      }
      this.spawnRing(x2, y2, isToll ? 62 : 40, '#c084fc');
      this.spawnParticles(x2, y2, 0, isToll ? 26 : 14, '#c084fc', 'spark');
    } else if (move === 'flame_lance' || move === 'war_stomp') {
      // Ares Molten Flame Lance & Volcanic Eruption Pillar!
      const isStomp = move === 'war_stomp';
      this.beams.push({
        x1: isStomp ? x2 : x1,
        y1: isStomp ? this.floorY() + 8 : y1,
        x2,
        y2: isStomp ? 24 : y2,
        color: '#dc2626',
        coreColor: '#fef08a',
        width: isStomp ? 16 : 10,
        life: 0.34,
        maxLife: 0.34,
        delay: 0,
      });
      this.spawnRing(x2, y2, isStomp ? 62 : 44, '#f97316');
      this.spawnRing(x2, y2, 30, '#fef08a');
      this.spawnParticles(x2, y2, dir, isStomp ? 26 : 16, '#f97316', 'spark');
    } else if (move === 'dual_iaido' || move === 'cross_slash' || move === 'heaven_cleave') {
      // Musashi True Dual-Blade X-Cross Crimson-Gold Slash Arcs!
      const isHeaven = move === 'heaven_cleave';
      const r = isHeaven ? 56 : move === 'cross_slash' ? 44 : 34;
      this.spawnSlashArc(x2, y2, r, -Math.PI * 0.85, Math.PI * 0.25, '#e11d48', '#ffffff', isHeaven ? 11 : 8, 0.34);
      this.spawnSlashArc(x2, y2, r, Math.PI * 0.15, Math.PI * 1.2, '#f5b82e', '#ffffff', isHeaven ? 10 : 7, 0.34);
      this.spawnRing(x2, y2, r + 6, '#fda4af');
      this.spawnParticles(x2, y2, dir, isHeaven ? 24 : 14, '#fef08a', 'spark');
    } else if (move === 'chrono_pulse' || move === 'time_rift' || move === 'chrono_collapse') {
      // Chronos Astral Teal-Gold Dimensional Space-Time Tear & Clock Pulse!
      const isCollapse = move === 'chrono_collapse';
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: '#0d9488',
        coreColor: '#fef08a',
        width: isCollapse ? 14 : move === 'time_rift' ? 10 : 7,
        life: 0.36,
        maxLife: 0.36,
        delay: 0,
      });
      this.spawnRing(x2, y2, isCollapse ? 68 : 46, '#2dd4bf');
      this.spawnRing(x2, y2, isCollapse ? 46 : 28, '#f5b82e');
      this.spawnRing(x1, y1, 28, '#99f6e4');
      this.spawnParticles(x2, y2, 0, isCollapse ? 28 : 16, '#5eead4', 'spark');
    } else if (move === 'card_trick' || move === 'joker_trap') {
      // Phantom Joker Fan of Razor Playing Cards!
      [-12, 0, 12].forEach((off, idx) => {
        this.beams.push({
          x1,
          y1: y1 + off * 0.5,
          x2,
          y2: y2 + off,
          color: idx === 1 ? '#e11d48' : '#e879f9',
          coreColor: '#ffffff',
          width: 4.5,
          life: 0.24,
          maxLife: 0.24,
          delay: idx * 0.035,
        });
      });
      this.spawnRing(x2, y2, 40, '#e879f9');
      this.spawnParticles(x2, y2, dir, 14, '#f0abfc', 'spark');
    } else if (move === 'golden_cylinder' || move === 'emperor_decree') {
      // Magnum Emperor Solid-Gold Imperial Cylinder Blast!
      const isDecree = move === 'emperor_decree';
      this.beams.push({
        x1,
        y1,
        x2: isDecree ? (dir > 0 ? this.width - 6 : 6) : x2,
        y2,
        color: '#f5b82e',
        coreColor: '#ffffff',
        width: isDecree ? 16 : 9,
        life: isDecree ? 0.42 : 0.28,
        maxLife: isDecree ? 0.42 : 0.28,
        delay: 0,
      });
      this.spawnRing(x2, y2, isDecree ? 66 : 38, '#fde047');
      this.spawnParticles(x2, y2, dir, isDecree ? 28 : 14, '#fef08a', 'spark');
    } else if (move === 'harpoon_pull' || move === 'tidal_wave') {
      // Leviathan Abyssal Harpoon Chain & Towering Tsunami Wave!
      const isWave = move === 'tidal_wave';
      this.beams.push({
        x1,
        y1: isWave ? y1 + 8 : y1,
        x2,
        y2: isWave ? y2 + 8 : y2,
        color: isWave ? '#0284c7' : '#38bdf8',
        coreColor: '#e0f2fe',
        width: isWave ? 18 : 6,
        life: isWave ? 0.4 : 0.26,
        maxLife: isWave ? 0.4 : 0.26,
        delay: 0,
      });
      this.spawnRing(x2, y2, isWave ? 62 : 34, '#38bdf8');
      this.spawnParticles(x2, y2, dir, isWave ? 26 : 12, '#7dd3fc', 'spark');
    } else if (move === 'asura_wrath' || move === 'asura_palm') {
      // Asura Six-Armed Crimson-Gold Mandala Barrage!
      const isWrath = move === 'asura_wrath';
      this.spawnSlashArc(x2, y2, isWrath ? 54 : 38, -Math.PI * 0.9, Math.PI * 0.35, '#ef4444', '#fef08a', isWrath ? 11 : 8, 0.34);
      this.spawnSlashArc(x2, y2, isWrath ? 46 : 32, Math.PI * 0.1, Math.PI * 1.25, '#f59e0b', '#ffffff', isWrath ? 10 : 7, 0.34);
      this.spawnRing(x2, y2, isWrath ? 58 : 40, '#f97316');
      this.spawnParticles(x2, y2, dir, isWrath ? 24 : 14, '#fde047', 'spark');
    } else if (move === 'stealth_hack' || move === 'malware_spike') {
      // Zero-Day Neon-Green Matrix Data Spike!
      [-8, 0, 8].forEach((off, idx) => {
        this.beams.push({
          x1,
          y1: y1 + off,
          x2,
          y2: y2 - off * 0.6,
          color: '#22c55e',
          coreColor: '#bbf7d0',
          width: 4.5,
          life: 0.26,
          maxLife: 0.26,
          delay: idx * 0.03,
        });
      });
      this.spawnRing(x2, y2, 42, '#4ade80');
      this.spawnParticles(x2, y2, dir, 16, '#4ade80', 'spark');
    } else if (move === 'solar_flare' || move === 'phoenix_dive') {
      // Prometheus Blazing Sun Pillar & Phoenix Meteor Dive!
      const isDive = move === 'phoenix_dive';
      this.beams.push({
        x1: isDive ? x2 : x1,
        y1: isDive ? 10 : y1,
        x2,
        y2: isDive ? this.floorY() + 4 : y2,
        color: '#f97316',
        coreColor: '#ffffff',
        width: isDive ? 16 : 12,
        life: 0.36,
        maxLife: 0.36,
        delay: 0,
      });
      this.spawnRing(x2, y2, isDive ? 64 : 48, '#fde047');
      this.spawnParticles(x2, y2, 0, 24, '#f97316', 'spark');
    } else if (move === 'rule_rewrite' || move === 'omega_genesis') {
      // Alpha & Omega Cosmic Genesis Ray!
      this.beams.push({
        x1,
        y1,
        x2: dir > 0 ? this.width - 6 : 6,
        y2,
        color: '#a855f7',
        coreColor: '#fde047',
        width: 16,
        life: 0.42,
        maxLife: 0.42,
        delay: 0,
      });
      this.spawnRing(x2, y2, 68, '#fde047');
      this.spawnRing(x2, y2, 46, '#c084fc');
      this.spawnParticles(x2, y2, 0, 28, '#fef08a', 'spark');
    } else if (move === 'musket_volley' || move === 'cannon_blast') {
      // Corsair Storm Deck Flintlock Volley / Heavy Cannonball Blast!
      const isCannon = move === 'cannon_blast';
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: isCannon ? '#f97316' : '#38bdf8',
        coreColor: '#fef08a',
        width: isCannon ? 14 : 6,
        life: isCannon ? 0.36 : 0.24,
        maxLife: isCannon ? 0.36 : 0.24,
        delay: 0,
      });
      this.spawnRing(x2, y2, isCannon ? 62 : 34, isCannon ? '#fb923c' : '#7dd3fc');
      this.spawnParticles(x2, y2, dir, isCannon ? 26 : 14, isCannon ? '#fde047' : '#e2e8f0', 'spark');
    } else if (move === 'piston_smash' || move === 'steam_cannon') {
      // Steampunk Hydraulic Piston Shockwave / High-Pressure Steam Cannon!
      const isSteam = move === 'steam_cannon';
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: isSteam ? '#ea580c' : '#f59e0b',
        coreColor: '#f8fafc',
        width: isSteam ? 15 : 10,
        life: 0.34,
        maxLife: 0.34,
        delay: 0,
      });
      this.spawnRing(x2, y2, isSteam ? 60 : 44, '#fbbf24');
      this.spawnParticles(x2, y2, dir, 22, '#e2e8f0', 'smoke');
    } else if (move === 'blood_fang' || move === 'bat_swarm') {
      // Gothic Crimson Fang Slash / Bat Swarm Volley!
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: '#e11d48',
        coreColor: '#fecdd3',
        width: move === 'bat_swarm' ? 10 : 7,
        life: 0.3,
        maxLife: 0.3,
        delay: 0,
      });
      this.spawnRing(x2, y2, 44, '#f43f5e');
      this.spawnParticles(x2, y2, dir, 18, '#fb7185', 'spark');
    } else if (move === 'mummy_bind' || move === 'solar_obelisk') {
      // Pharaoh Golden Bandage Lash / Blinding Solar Obelisk Ray!
      const isSolar = move === 'solar_obelisk';
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: isSolar ? '#facc15' : '#ca8a04',
        coreColor: '#ffffff',
        width: isSolar ? 16 : 6,
        life: isSolar ? 0.38 : 0.25,
        maxLife: isSolar ? 0.38 : 0.25,
        delay: 0,
      });
      this.spawnRing(x2, y2, isSolar ? 66 : 36, '#fde047');
      this.spawnParticles(x2, y2, dir, isSolar ? 26 : 14, '#fef08a', 'spark');
    } else if (move === 'dragon_breath' || move === 'tail_whip') {
      // Dragon Caldera Mega Flare Breath / Obsidian Tail Shockwave!
      const isBreath = move === 'dragon_breath';
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: isBreath ? '#dc2626' : '#f97316',
        coreColor: '#fde047',
        width: isBreath ? 18 : 10,
        life: 0.38,
        maxLife: 0.38,
        delay: 0,
      });
      this.spawnRing(x2, y2, isBreath ? 70 : 48, '#ef4444');
      this.spawnParticles(x2, y2, dir, 28, '#fde047', 'spark');
    } else if (isAbyssSpecialistMove(move) && MOVES[move].minRange === 1) {
      const color = MOVES[move].accent;
      this.spawnRing(x2, y2, 36, color);
      this.spawnParticles(x2, y2, dir, 15, color, 'spark');
    } else if (isAbyssSpecialistMove(move) || move === 'ice_lance' || move === 'whiteout' || move === 'loaded_chip' ||
               move === 'royal_showdown' || move === 'tentacle_lash' || move === 'abyssal_call' ||
               move === 'arc_blade' || move === 'judgment_ray' || move === 'star_shard' || move === 'origin_pulse') {
      const color = MOVES[move].accent;
      const heavy = Boolean(MOVES[move].interruptible);
      this.beams.push({ x1, y1, x2, y2, color, coreColor: '#f0fbff',
        width: heavy ? 16 : 6, life: 0.34, maxLife: 0.34, delay: 0 });
      this.spawnRing(x2, y2, heavy ? 58 : 31, color);
      this.spawnParticles(x2, y2, dir, heavy ? 24 : 10, color, 'spark');
    } else if (move === 'russian_roulette') {
      // High-caliber golden-crimson fateful round!
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: '#dc2626',
        coreColor: '#fef08a',
        width: 10,
        life: 0.32,
        maxLife: 0.32,
        delay: 0,
      });
      this.spawnRing(x2, y2, 46, '#f5b82e');
    } else if (move === 'cross') {
      const isRailgun = hasPerkEffect(activePerks, 'ap_railgun');
      const beamEndX = isRailgun ? (dir > 0 ? this.width - 6 : 6) : x2;
      this.beams.push({
        x1,
        y1,
        x2: beamEndX,
        y2,
        color: isRailgun ? '#0ea5e9' : '#38bdf8',
        coreColor: '#ffffff',
        width: isRailgun ? 14 : 9,
        life: isRailgun ? 0.38 : 0.3,
        maxLife: isRailgun ? 0.38 : 0.3,
        delay: 0,
      });
      if (isRailgun) {
        // Electromagnetic railgun coil rings down the firing path!
        for (let i = 1; i <= 4; i++) {
          const t = i / 5;
          const rx = x1 + (beamEndX - x1) * t;
          this.spawnRing(rx, y1, 20 + i * 5, i % 2 === 0 ? '#e0f2fe' : '#38bdf8');
        }
        this.spawnWindStreak(x1, y1 - 8, beamEndX, y2 - 8, '#7dd3fc', 1.8, 0.28);
        this.spawnWindStreak(x1, y1 + 8, beamEndX, y2 + 8, '#7dd3fc', 1.8, 0.28);
      } else {
        this.spawnRing(x1 + dir * 12, y1, 24, '#38bdf8');
        this.spawnRing((x1 + x2) / 2, y1, 22, '#e0f2fe');
      }
    } else if (move === 'upper') {
      // Close-range shotgun-glove smoke & concussive blast right out of the fist!
      const isDragon = hasPerkEffect(activePerks, 'dragons_breath');
      this.spawnHandSmokeBurst(x1 + dir * 4, y1 - 4, dir, isDragon ? 1.25 : 1.0);
      this.spawnParticles(x1 + dir * 6, y1 - 4, dir, isDragon ? 16 : 10, '#f97316', 'spark');
      if (isDragon) {
        // Dragon's Breath incendiary flame cone & embers!
        this.spawnSlashArc(x1 + dir * 8, y1 - 6, 36, -Math.PI * 0.9, -Math.PI * 0.1, '#ef4444', '#fef08a', 9, 0.32);
        this.spawnParticles(x1 + dir * 10, y1 - 10, dir, 14, '#ef4444', 'spark');
        this.spawnParticles(x1 + dir * 12, y1 - 12, dir, 10, '#fef08a', 'spark');
      }
    } else if (move === 'hook') {
      const isHammer = hasPerkEffect(activePerks, 'hammer_hook');
      [-5, 0, 5].forEach((offY, idx) => {
        this.beams.push({
          x1,
          y1: y1 + offY,
          x2,
          y2: y2 + offY * 1.4,
          color: isHammer ? '#c084fc' : '#a78bfa',
          coreColor: isHammer ? '#fef08a' : '#ffffff',
          width: isHammer ? 5.2 : 3.2,
          life: isHammer ? 0.22 : 0.15,
          maxLife: isHammer ? 0.22 : 0.15,
          delay: idx * 0.04,
        });
      });
      if (isHammer) {
        this.spawnSlashArc(x1 + dir * 14, y1 - 4, 30, -Math.PI * 0.85, Math.PI * 0.35, '#a78bfa', '#ffffff', 7, 0.26);
      }
    } else {
      this.beams.push({
        x1,
        y1,
        x2,
        y2,
        color: '#f5b82e',
        coreColor: '#ffffff',
        width: 4.2,
        life: 0.17,
        maxLife: 0.17,
        delay: 0,
      });
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    dir: number,
    count: number,
    color: string,
    kind: Particle['kind'],
  ): void {
    for (let i = 0; i < count; i++) {
      const speed = kind === 'smoke' ? 18 + Math.random() * 28 : 48 + Math.random() * 135;
      this.particles.push({
        x,
        y,
        vx: dir * speed + (Math.random() - 0.5) * 70,
        vy: kind === 'smoke' ? -25 - Math.random() * 30 : -65 - Math.random() * 120,
        life: kind === 'smoke' ? 0.35 + Math.random() * 0.2 : 0.55 + Math.random() * 0.4,
        maxLife: 0.85,
        color,
        size: kind === 'smoke' ? 5 : kind === 'shard' ? 4 : 3,
        gravity: kind === 'smoke' ? -20 : 340,
        bounce: kind === 'shell' ? 0.55 : 0.25,
        kind,
      });
    }
  }

  private spawnDust(x: number, y: number, dir: number, count: number): void {
    this.spawnParticles(x, y - 2, dir, count, '#a699a8', 'smoke');
  }

  private spawnRing(x: number, y: number, maxR: number, color: string): void {
    this.rings.push({ x, y, r: 4, maxR, color, life: 0.24, maxLife: 0.24 });
  }

  private spawnGhost(
    spriteId: FighterSpriteId,
    pose: FighterPose,
    x: number,
    y: number,
    facingLeft: boolean,
    tint?: string,
    duration = 0.28,
    delay = 0,
    vx = 0,
    maxAlpha = 0.52,
  ): void {
    this.ghosts.push({
      spriteId,
      pose,
      x,
      y,
      facingLeft,
      life: duration,
      maxLife: duration,
      delay,
      vx,
      tint,
      maxAlpha,
    });
  }

  private spawnGhostTrail(
    spriteId: FighterSpriteId,
    pose: FighterPose,
    startX: number,
    endX: number,
    y: number,
    facingLeft: boolean,
    count: number,
    tint?: string,
  ): void {
    const driftDir = endX >= startX ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0 : i / count;
      const gx = startX + (endX - startX) * t;
      this.spawnGhost(
        spriteId,
        pose,
        gx,
        y,
        facingLeft,
        tint,
        0.3 + i * 0.045,
        i * 0.022,
        -driftDir * (14 + i * 4),
        0.58 - i * 0.06,
      );
    }
  }

  private spawnSlashArc(
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
    color: string,
    coreColor: string,
    width: number,
    duration = 0.26,
  ): void {
    this.slashArcs.push({
      x,
      y,
      radius,
      startAngle,
      endAngle,
      color,
      coreColor,
      width,
      life: duration,
      maxLife: duration,
    });
  }

  private spawnWindStreak(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width = 2,
    duration = 0.28,
  ): void {
    this.windStreaks.push({ x1, y1, x2, y2, color, width, life: duration, maxLife: duration });
  }

  private spawnCrowdFlashes(count: number): void {
    for (let i = 0; i < count; i++) {
      this.crowdFlashes.push({
        x: 24 + Math.random() * (this.width - 48),
        y: 22 + Math.random() * 62,
        life: 0.14 + Math.random() * 0.18,
      });
    }
  }

  private spawnPopup(x: number, y: number, text: string, color: string, scale: number): void {
    const label = this.language === 'en' ? englishEffect(text) : text;
    if (!label) return;
    const clampedX = Math.max(66, Math.min(this.width - 66, x));
    this.popups.push({ x: clampedX, y, text: label, color, life: 1.05, maxLife: 1.05, scale, vy: -26 });
  }

  private tileWidth(): number {
    return (this.width - 44) / RING_TILES;
  }

  private tileCenterX(tile: number): number {
    return 22 + tile * this.tileWidth() + this.tileWidth() / 2;
  }

  private floorY(): number {
    return this.height - 42;
  }

  private startLoop(): void {
    const tick = (ts: number) => {
      const rawDt = Math.min(0.05, this.lastTs ? (ts - this.lastTs) / 1000 : 0.016);
      this.lastTs = ts;
      this.update(rawDt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
  }

  private update(rawDt: number): void {
    this.time += rawDt;

    // Real-time visual timers (always progress smoothly)
    if (this.impactFrameTimer > 0) this.impactFrameTimer = Math.max(0, this.impactFrameTimer - rawDt);
    if (this.speedLinesTimer > 0) this.speedLinesTimer = Math.max(0, this.speedLinesTimer - rawDt);
    if (this.crosshairLockTimer > 0) this.crosshairLockTimer = Math.max(0, this.crosshairLockTimer - rawDt);
    if (this.impactFlash > 0) this.impactFlash = Math.max(0, this.impactFlash - rawDt);
    if (this.dramaticDim > 0) this.dramaticDim = Math.max(0, this.dramaticDim - rawDt * 0.85);
    if (this.ropeWobble > 0) this.ropeWobble = Math.max(0, this.ropeWobble - rawDt * 2.1);

    if (this.banner) {
      this.banner.life -= rawDt;
      if (this.banner.life <= 0) this.banner = null;
    }
    if (this.megaCutIn) {
      this.megaCutIn.life -= rawDt;
      if (this.megaCutIn.life <= 0) this.megaCutIn = null;
    }

    // Camera zoom elastic recovery
    this.camZoom += (this.camZoomTarget - this.camZoom) * Math.min(1, rawDt * 12);
    if (this.slowMoTimer <= 0 && this.crosshairLockTimer <= 0) {
      this.camZoomTarget += (1 - this.camZoomTarget) * Math.min(1, rawDt * 5);
    }

    this.camKickX *= Math.pow(0.001, rawDt);
    this.camKickY *= Math.pow(0.001, rawDt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - rawDt * 34);

    // Smooth elastic spring return for footwork slides & evasion tilts!
    const decay = Math.pow(0.0008, rawDt);
    this.playerSlideX *= decay;
    this.enemySlideX *= decay;
    this.playerTiltRad *= decay;
    this.enemyTiltRad *= decay;
    if (this.phantomAuraTimer > 0) {
      this.phantomAuraTimer = Math.max(0, this.phantomAuraTimer - rawDt);
    }
    if (this.lubuSoulTimer > 0) {
      const prevSoul = this.lubuSoulTimer;
      this.lubuSoulTimer = Math.max(0, this.lubuSoulTimer - rawDt);
      const exSoul = this.tileCenterX(this.enemyVisualPos);
      const fySoul = this.floorY();
      // Act 2 Peak: Spirit ROARS high above Lu Bu's fallen body!
      if (prevSoul > 1.05 && this.lubuSoulTimer <= 1.05) {
        this.shake = 16;
        this.spawnRing(exSoul, fySoul - 62, 74, '#ef4444');
        this.spawnRing(exSoul, fySoul - 62, 52, '#fef08a');
        this.spawnParticles(exSoul, fySoul - 62, 0, 22, '#ef4444', 'spark');
        this.spawnPopup(exSoul, fySoul - 98, '크아아아악!! 무쌍!!', '#fef08a', 1.35);
      }
      // Act 3 Slam: Spirit plunges straight back into Lu Bu's body -> 80% HP Rebirth!
      if (prevSoul > 0.45 && this.lubuSoulTimer <= 0.45) {
        this.impactFrameTimer = 0.08;
        this.impactFlash = 0.28;
        this.shake = 18;
        this.enemyFlash = 0.36;
        this.enemyPose = 'upper';
        this.poseTimer = 0.5;
        this.spawnRing(exSoul, fySoul - 32, 92, '#ef4444');
        this.spawnRing(exSoul, fySoul - 32, 60, '#f5b82e');
        this.spawnParticles(exSoul, fySoul - 26, 0, 32, '#ef4444', 'spark');
        this.spawnParticles(exSoul, fySoul - 26, 0, 18, '#fef08a', 'spark');
        this.spawnPopup(exSoul, fySoul - 74, '🔥 HP 80% 영혼 부활!!', '#ef4444', 1.32);
      }
    }

    for (const cf of this.crowdFlashes) cf.life -= rawDt;
    this.crowdFlashes = this.crowdFlashes.filter((cf) => cf.life > 0);
    for (const g of this.glints) g.life -= rawDt;
    this.glints = this.glints.filter((g) => g.life > 0);

    // Hitstop freezes simulation completely for punch impact weight!
    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - rawDt);
      return;
    }

    // Slow-motion time scale!
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      if (this.slowMoTimer === 0) this.slowMoScale = 1;
    }
    const dt = rawDt * (this.slowMoTimer > 0 ? this.slowMoScale : 1);

    if (this.laser) {
      this.laser.life -= rawDt;
      if (this.laser.life <= 0) this.laser = null;
    }

    if (this.koChoreo) {
      this.stepKoChoreo(rawDt);
    } else {
      if (this.playerState) {
        this.playerVisualPos += (this.playerState.pos - this.playerVisualPos) * Math.min(1, dt * 18);
      }
      if (this.enemyState) {
        this.enemyVisualPos += (this.enemyState.pos - this.enemyVisualPos) * Math.min(1, dt * 18);
      }
    }

    // Detached boss KO props (Spartan helm, Samurai kasa, King crown)
    for (const prop of this.koProps) {
      if (prop.settled) continue;
      const stepDt = prop.flutter ? rawDt * 0.65 : dt * 1.4;
      prop.x += prop.vx * stepDt;
      if (prop.flutter && prop.vy > 0) {
        prop.x += Math.sin(this.time * 7) * 24 * stepDt;
        prop.vy = Math.min(48, prop.vy + prop.gravity * stepDt);
      } else {
        prop.vy += prop.gravity * stepDt;
      }
      prop.y += prop.vy * stepDt;
      prop.rot += prop.rotVel * stepDt;

      const floorLim = this.floorY() + 10;
      if (prop.y >= floorLim) {
        prop.y = floorLim;
        if (!prop.flutter && Math.abs(prop.vy) > 45) {
          prop.vy = -Math.abs(prop.vy) * 0.42;
          prop.vx *= 0.65;
          prop.rotVel *= 0.55;
        } else {
          prop.vy = 0;
          prop.vx = 0;
          prop.rotVel = 0;
          prop.rot = prop.flutter ? 0.12 : prop.rot;
          prop.settled = true;
        }
      }
    }

    if (!this.koChoreo) {
      // Non-KO brief knock-up physics (e.g. normal uppercut / wall slam)
      const stepAir = (side: Side) => {
        const isP = side === 'player';
        let airY = isP ? this.playerAirY : this.enemyAirY;
        let velY = isP ? this.playerVelY : this.enemyVelY;
        if (airY < 0 || velY !== 0) {
          airY += velY * dt;
          velY += 580 * dt;
          if (airY >= 0) {
            airY = 0;
            velY = 0;
          }
        }
        if (isP) {
          this.playerAirY = airY;
          this.playerVelY = velY;
        } else {
          this.enemyAirY = airY;
          this.enemyVelY = velY;
        }
      };
      stepAir('player');
      stepAir('enemy');
    }

    if (this.poseTimer > 0 && !this.koChoreo) {
      this.poseTimer -= dt;
      if (this.poseTimer <= 0) {
        if (this.koSide !== 'player') this.playerPose = 'idle_a';
        if (this.koSide !== 'enemy') this.enemyPose = 'idle_a';
      }
    }
    if (this.playerFlash > 0) this.playerFlash -= rawDt;
    if (this.enemyFlash > 0) this.enemyFlash -= rawDt;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      if (p.kind !== 'smoke' && p.y > this.floorY() + 14) {
        p.y = this.floorY() + 14;
        p.vy *= -p.bounce;
        p.vx *= 0.72;
      }
      p.life -= dt;
      // Settle spent brass casings permanently onto the ring canvas for this round!
      if (p.life <= 0 && p.kind === 'shell') {
        const clampedX = Math.max(24, Math.min(this.width - 24, p.x));
        this.floorShells.push({
          x: clampedX,
          y: this.floorY() + 16 + Math.random() * 5,
          w: p.heroShell ? 5 : 4,
          color: p.color,
        });
        if (this.floorShells.length > 65) this.floorShells.shift();
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const b of this.beams) {
      if (b.delay > 0) b.delay -= dt;
      else b.life -= dt;
    }
    this.beams = this.beams.filter((b) => b.life > 0);

    for (const r of this.rings) {
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.r = 4 + (r.maxR - 4) * t;
    }
    this.rings = this.rings.filter((r) => r.life > 0);

    for (const g of this.ghosts) {
      if (g.delay && g.delay > 0) {
        g.delay -= rawDt;
      } else {
        if (g.vx) g.x += g.vx * dt;
        g.life -= dt;
      }
    }
    this.ghosts = this.ghosts.filter((g) => g.life > 0);

    for (const sa of this.slashArcs) sa.life -= dt;
    this.slashArcs = this.slashArcs.filter((sa) => sa.life > 0);

    for (const ws of this.windStreaks) ws.life -= dt;
    this.windStreaks = this.windStreaks.filter((ws) => ws.life > 0);

    for (const pop of this.popups) {
      pop.y += pop.vy * rawDt;
      pop.vy *= 0.94;
      pop.life -= rawDt;
    }
    this.popups = this.popups.filter((pop) => pop.life > 0);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Camera zoom centered on focus point + directional punch + micro-shake
    let ox = this.camKickX;
    let oy = this.camKickY;
    if (this.shake > 0.2) {
      ox += (Math.random() - 0.5) * this.shake;
      oy += (Math.random() - 0.5) * this.shake;
    }
    if (this.camZoom > 1.002) {
      ctx.translate(this.camFocusX, this.camFocusY);
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(-this.camFocusX, -this.camFocusY);
    }
    ctx.translate(Math.round(ox), Math.round(oy));

    const fy = this.floorY();

    // 1. Gritty Underground Arena OR 101F+ New Worldview Realm Backdrops!
    const eSprite = this.enemyState?.spriteId;
    const isCorsairRealm = eSprite === 'corsair_gunner' || eSprite === 'blackbeard';
    const isSteampunkRealm = eSprite === 'steam_golem' || eSprite === 'count_volt';
    const isGothicRealm = eSprite === 'crimson_thrall' || eSprite === 'dracula';
    const isPharaohRealm = eSprite === 'anubis_guard' || eSprite === 'ramses';
    const isDragonRealm = eSprite === 'drake_knight' || eSprite === 'bahamut';
    const isFrostRealm = eSprite === 'frost_sentinel' || eSprite === 'freyja';
    const isCasinoRealm = eSprite === 'neon_dealer' || eSprite === 'royal_flush';
    const isAbyssRealm = eSprite === 'deep_acolyte' || eSprite === 'dagon';
    const isArkRealm = eSprite === 'ark_sentinel' || eSprite === 'metatron';
    const isVoidRealm = eSprite === 'void_weaver' || eSprite === 'origin';

    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    if (isCorsairRealm) {
      bg.addColorStop(0, '#04101f');
      bg.addColorStop(0.58, '#0c2540');
      bg.addColorStop(1, '#071324');
    } else if (isSteampunkRealm) {
      bg.addColorStop(0, '#1c1108');
      bg.addColorStop(0.58, '#2e1b0b');
      bg.addColorStop(1, '#140c06');
    } else if (isGothicRealm) {
      bg.addColorStop(0, '#14040c');
      bg.addColorStop(0.58, '#2b0917');
      bg.addColorStop(1, '#0f0308');
    } else if (isPharaohRealm) {
      bg.addColorStop(0, '#1c1505');
      bg.addColorStop(0.58, '#38280c');
      bg.addColorStop(1, '#1a1204');
    } else if (isDragonRealm) {
      bg.addColorStop(0, '#1a0504');
      bg.addColorStop(0.58, '#3b0d09');
      bg.addColorStop(1, '#140302');
    } else if (isFrostRealm) {
      bg.addColorStop(0, '#091a36');
      bg.addColorStop(0.58, '#244773');
      bg.addColorStop(1, '#102342');
    } else if (isCasinoRealm) {
      bg.addColorStop(0, '#220821');
      bg.addColorStop(0.58, '#4e1148');
      bg.addColorStop(1, '#1a061c');
    } else if (isAbyssRealm) {
      bg.addColorStop(0, '#041d23');
      bg.addColorStop(0.58, '#103d43');
      bg.addColorStop(1, '#03151a');
    } else if (isArkRealm) {
      bg.addColorStop(0, '#161829');
      bg.addColorStop(0.58, '#61526c');
      bg.addColorStop(1, '#212035');
    } else if (isVoidRealm) {
      bg.addColorStop(0, '#09051a');
      bg.addColorStop(0.58, '#22184b');
      bg.addColorStop(1, '#100923');
    } else {
      bg.addColorStop(0, '#140c14');
      bg.addColorStop(0.58, '#211520');
      bg.addColorStop(1, '#120d14');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(-30, -30, this.width + 60, this.height + 60);

    if (isCorsairRealm) {
      // Stormy Ocean Waves + Diagonal Rain Streaks on the Ghost Galleon Deck!
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 18; i++) {
        const rx = ((i * 27 + this.time * 90) % (this.width + 40)) - 20;
        const ry = ((i * 19 + this.time * 180) % (fy + 10)) - 10;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 14);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      for (let i = 0; i < 12; i++) {
        const wx = i * 36 + Math.sin(this.time * 3 + i) * 6;
        ctx.fillRect(wx, fy - 12 + Math.sin(this.time * 4 + i * 0.9) * 3, 28, 6);
      }
      ctx.restore();
    } else if (isSteampunkRealm) {
      // Rotating Brass Gears + Rising White Steam Plumes in the Clockwork Foundry!
      ctx.save();
      [78, this.width - 78].forEach((gx, idx) => {
        ctx.save();
        ctx.translate(gx, 46);
        ctx.rotate(this.time * (idx === 0 ? 0.8 : -1.1));
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      ctx.fillStyle = 'rgba(226, 232, 240, 0.12)';
      for (let i = 0; i < 8; i++) {
        const sx = 36 + i * 48 + Math.sin(this.time * 2 + i) * 5;
        const sy = fy - ((this.time * 28 + i * 19) % 80);
        ctx.fillRect(Math.round(sx), Math.round(sy), 10, 8);
      }
      ctx.restore();
    } else if (isGothicRealm) {
      // Giant Crimson Blood Moon + Drifting Scarlet Petals!
      ctx.save();
      ctx.fillStyle = 'rgba(225, 29, 72, 0.34)';
      ctx.beginPath();
      ctx.arc(this.width * 0.5, 46, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      for (let i = 0; i < 10; i++) {
        const px2 = (i * 42 + this.time * 22) % this.width;
        const py2 = (i * 17 + this.time * 18) % fy;
        ctx.fillRect(Math.round(px2), Math.round(py2), 4, 2);
      }
      ctx.restore();
    } else if (isPharaohRealm) {
      // Twin Sandstone Pyramid Silhouettes + Swirling Golden Sandstorm!
      ctx.save();
      ctx.fillStyle = 'rgba(202, 138, 4, 0.16)';
      ctx.beginPath();
      ctx.moveTo(40, fy);
      ctx.lineTo(110, 34);
      ctx.lineTo(180, fy);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(this.width - 180, fy);
      ctx.lineTo(this.width - 105, 46);
      ctx.lineTo(this.width - 30, fy);
      ctx.fill();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
      for (let i = 0; i < 14; i++) {
        const sx = ((i * 33 - this.time * 85) % this.width + this.width) % this.width;
        const sy = 24 + ((i * 19) % (fy - 28));
        ctx.fillRect(Math.round(sx), Math.round(sy), 12, 2);
      }
      ctx.restore();
    } else if (isDragonRealm) {
      // Glowing Magma Caldera Cracks + Rising Volcanic Embers!
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.fillRect(0, fy - 18, this.width, 18);
      for (let i = 0; i < 14; i++) {
        const ex2 = 16 + i * 28 + Math.sin(this.time * 3 + i) * 7;
        const ey2 = fy - ((this.time * 36 + i * 17) % (fy - 8));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(249, 115, 22, 0.5)';
        ctx.fillRect(Math.round(ex2), Math.round(ey2), 3, 3);
      }
      ctx.restore();
    } else if (isFrostRealm) {
      ctx.fillStyle = '#43779b';
      for (let i = 0; i < 9; i++) {
        const x = 12 + i * 51;
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.lineTo(x + 19, fy - 38 - (i % 4) * 10);
        ctx.lineTo(x + 36, fy);
        ctx.fill();
      }
      ctx.fillStyle = '#b6eaff';
      for (let i = 0; i < 22; i++) {
        const x = ((i * 37 + this.time * 12) % this.width);
        const y = (i * 17 + this.time * 22) % fy;
        ctx.fillRect(Math.floor(x), Math.floor(y), i % 3 + 1, 2);
      }
    } else if (isCasinoRealm) {
      ctx.strokeStyle = '#ff73c3';
      for (let i = 0; i < 7; i++) {
        const x = (i + 0.5) * this.width / 7;
        const y = 30 + (i % 2) * 12;
        ctx.strokeRect(x - 13, y, 26, 35);
        ctx.fillStyle = i % 2 === 0 ? '#ff7ac8' : '#ffde8c';
        ctx.fillRect(x - 4, y + 10, 8, 8);
        ctx.fillRect(x - 2, y + 7, 4, 14);
      }
    } else if (isAbyssRealm) {
      ctx.fillStyle = '#24545c';
      for (let i = 0; i < 8; i++) {
        const x = (i + 0.35) * this.width / 8;
        ctx.fillRect(x, 27, 13, fy - 27);
        ctx.fillRect(x - 5, 26, 23, 4);
      }
      ctx.strokeStyle = 'rgba(116, 232, 218, 0.5)';
      for (let i = 0; i < 13; i++) {
        const x = (i * 31 + Math.sin(this.time * 2 + i) * 8 + this.width) % this.width;
        const y = fy - ((i * 19 + this.time * 24) % fy);
        ctx.strokeRect(Math.floor(x), Math.floor(y), 3 + i % 4, 3 + i % 4);
      }
    } else if (isArkRealm) {
      ctx.strokeStyle = '#ffe5ac';
      ctx.fillStyle = '#c7a878';
      for (let i = 0; i < 7; i++) {
        const x = this.width * (i + 0.5) / 7;
        ctx.beginPath();
        ctx.arc(x, 43, 13 + (i % 2) * 5, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.fillRect(x - 3, 43, 6, fy - 43);
      }
    } else if (isVoidRealm) {
      const center = this.width / 2;
      ctx.strokeStyle = 'rgba(192,132,252,0.62)';
      for (let ring = 1; ring <= 3; ring++) {
        ctx.beginPath();
        ctx.ellipse(center, 53, ring * 25, ring * 10, this.time * 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#e9d5ff';
      for (let star = 0; star < 28; star++) {
        ctx.fillRect((star * 47 + 9) % this.width, 8 + (star * 37) % (fy - 12), star % 3 === 0 ? 2 : 1, 2);
      }
    }

    // Overhead hanging lamps + volumetric cones
    [110, this.width - 110].forEach((lx, i) => {
      ctx.fillStyle = '#3f343c';
      ctx.fillRect(lx - 14, 0, 28, 7);
      ctx.fillStyle = i === 0 ? '#fde68a' : '#fed7aa';
      ctx.fillRect(lx - 10, 6, 20, 3);
      ctx.fillStyle = i === 0 ? 'rgba(245, 184, 46, 0.06)' : 'rgba(239, 68, 68, 0.05)';
      ctx.beginPath();
      ctx.moveTo(lx - 10, 9);
      ctx.lineTo(lx - 90, fy);
      ctx.lineTo(lx + 90, fy);
      ctx.lineTo(lx + 10, 9);
      ctx.closePath();
      ctx.fill();
    });

    // Cheering crowd silhouettes
    ctx.fillStyle = '#170f18';
    for (let i = 0; i < 26; i++) {
      const cx = 4 + i * 16;
      const bob = Math.sin(this.time * 3.1 + i * 1.4) > 0.3 ? 2 : 0;
      ctx.fillRect(cx, 66 - bob, 12, 34 + bob);
      ctx.fillRect(cx + 2, 60 - bob, 8, 6);
    }
    ctx.fillStyle = '#0f0a11';
    for (let i = 0; i < 22; i++) {
      const cx = 10 + i * 18;
      const bob = Math.sin(this.time * 4.2 + i * 2.1) > 0.45 ? 3 : 0;
      ctx.fillRect(cx, 82 - bob, 14, 30 + bob);
      ctx.fillRect(cx + 3, 75 - bob, 8, 7);
    }

    // Crowd camera flashes
    for (const cf of this.crowdFlashes) {
      ctx.fillStyle = `rgba(255, 250, 230, ${Math.min(1, cf.life * 6)})`;
      ctx.fillRect(cf.x - 5, cf.y - 1, 11, 3);
      ctx.fillRect(cf.x - 1, cf.y - 5, 3, 11);
    }

    if (this.dramaticDim > 0) {
      ctx.fillStyle = `rgba(8, 4, 10, ${this.dramaticDim * 0.68})`;
      ctx.fillRect(-30, -30, this.width + 60, this.height + 60);
    }

    // Ring posts & ropes
    const postLeft = 16;
    const postRight = this.width - 16;
    ctx.fillStyle = '#292229';
    ctx.fillRect(postLeft - 6, fy - 88, 9, 98);
    ctx.fillRect(postRight - 3, fy - 88, 9, 98);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(postLeft - 5, fy - 82, 7, 56);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(postRight - 2, fy - 82, 7, 56);

    const ropeColors = ['#d92d20', '#f4ecd8', '#1d4ed8'];
    [fy - 70, fy - 48, fy - 26].forEach((ry, idx) => {
      const wob =
        this.ropeWobble > 0 ? Math.sin(this.time * 58 + idx * 2) * 5 * this.ropeWobble : 0;
      ctx.strokeStyle = ropeColors[idx];
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(postLeft + 2, ry);
      ctx.quadraticCurveTo(this.width / 2, ry + wob, postRight - 2, ry);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // 2. Ring Canvas Mat & 7 Tiles (Realm-specific floor palettes!)
    ctx.fillStyle = isCorsairRealm
      ? '#4a2c17'
      : isSteampunkRealm
        ? '#3f2812'
        : isGothicRealm
          ? '#29121e'
          : isPharaohRealm
            ? '#523b15'
            : isDragonRealm
              ? '#36120f'
              : '#2a222b';
    const laterMat = isFrostRealm ? '#37628b' : isCasinoRealm ? '#6a205a' : isAbyssRealm ? '#24515b' : isArkRealm ? '#665176' : isVoidRealm ? '#422c75' : null;
    if (laterMat) ctx.fillStyle = laterMat;
    ctx.fillRect(14, fy, this.width - 28, 28);
    ctx.fillStyle = '#d92d20';
    ctx.fillRect(14, fy + 26, this.width - 28, 4);
    ctx.fillStyle = '#140e16';
    ctx.fillRect(14, fy + 30, this.width - 28, 12);

    const tw = this.tileWidth();
    for (let t = 0; t < RING_TILES; t++) {
      const x = 22 + t * tw;
      const isCorner = t === 0 || t === RING_TILES - 1;
      ctx.fillStyle = laterMat && t % 2 === 0 ? laterMat : isCorner ? '#3b1c22' : t % 2 === 0 ? '#362e38' : '#2c252f';
      ctx.fillRect(x + 1, fy + 2, tw - 2, 22);
      ctx.fillStyle = isCorner ? '#5b242c' : '#4a3f4d';
      ctx.fillRect(x + 1, fy + 2, tw - 2, 2);

      if (this.preview) {
        let inPreview = false;
        let isAdvanceTile = false;
        let isFarRiskTile = false;
        if (this.preview.side === 'player' && this.playerState) {
          const origin = Math.min(
            this.enemyState ? this.enemyState.pos - 1 : 6,
            this.playerState.pos + this.preview.advanceBefore,
          );
          if (this.preview.advanceBefore > 0 && t > this.playerState.pos && t <= origin) {
            isAdvanceTile = true;
          }
          const d = t - origin;
          if (this.preview.maxRange > 0 && d >= this.preview.minRange && d <= this.preview.maxRange) {
            inPreview = true;
            if (this.preview.farRiskRange !== undefined && d === this.preview.farRiskRange) {
              isFarRiskTile = true;
            }
          }
        } else if (this.preview.side === 'enemy' && this.enemyState) {
          const origin = Math.max(
            this.playerState ? this.playerState.pos + 1 : 0,
            this.enemyState.pos - this.preview.advanceBefore,
          );
          if (this.preview.advanceBefore > 0 && t < this.enemyState.pos && t >= origin) {
            isAdvanceTile = true;
          }
          const d = origin - t;
          if (this.preview.maxRange > 0 && d >= this.preview.minRange && d <= this.preview.maxRange) {
            inPreview = true;
          }
        }

        if (isAdvanceTile && !inPreview) {
          ctx.save();
          ctx.strokeStyle = this.preview.accent;
          ctx.setLineDash([3, 2]);
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 3, fy + 4, tw - 6, 18);
          ctx.restore();
        }
        if (inPreview) {
          ctx.save();
          ctx.fillStyle = isFarRiskTile ? '#f59e0b' : this.preview.accent;
          ctx.globalAlpha = isFarRiskTile ? 0.2 : this.preview.side === 'enemy' ? 0.36 : 0.32;
          ctx.fillRect(x + 2, fy + 3, tw - 4, 20);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = isFarRiskTile
            ? '#fde047'
            : this.preview.side === 'enemy'
              ? '#fb7185'
              : this.preview.accent;
          ctx.lineWidth = 2;
          if (isFarRiskTile) ctx.setLineDash([4, 3]);
          ctx.strokeRect(x + 2, fy + 3, tw - 4, 20);
          if (isFarRiskTile) {
            ctx.fillStyle = '#fef08a';
            ctx.font = 'bold 8px "Galmuri11", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('50%?', x + tw / 2, fy - 1);
          }
          ctx.restore();
        }
      }

      ctx.fillStyle = isCorner ? '#fca5a5' : '#8c858b';
      ctx.font = 'bold 9px "Galmuri11", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isCorner ? '벽꿍' : `${t + 1}`, x + tw / 2, fy + 17);

      // Tesla Shocker Electric Shock Hazard Tiles!
      if (this.enemyState?.shockTiles?.includes(t)) {
        const pulse = 0.35 + 0.3 * Math.sin(this.time * 16 + t);
        ctx.save();
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        ctx.fillRect(x + 2, fy + 2, tw - 4, 21);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 6, fy + 18);
        ctx.lineTo(x + tw * 0.4, fy + 6);
        ctx.lineTo(x + tw * 0.6, fy + 14);
        ctx.lineTo(x + tw - 6, fy + 4);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8px "Galmuri11", monospace';
        ctx.fillText('⚡감전', x + tw / 2, fy - 2);
        ctx.restore();
      }

      // Valkyrie Red Bombing Target Tiles!
      if (this.enemyState?.bombTiles?.includes(t)) {
        const pulse = 0.42 + 0.34 * Math.sin(this.time * 18 + t);
        const cx = x + tw / 2;
        const cy = fy + 12;
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.fillRect(x + 2, fy + 2, tw - 4, 21);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x + 3, fy + 3, tw - 6, 19);
        // Target crosshair inside bombing tile
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.moveTo(cx - 9, cy);
        ctx.lineTo(cx + 9, cy);
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx, cy + 8);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8px "Galmuri11", monospace';
        ctx.fillText('🎯폭격', cx, fy - 2);
        ctx.restore();
      }

      // Reaper Spectral Doom Line Tiles (💀사선)!
      if (this.enemyState?.reaperTiles?.includes(t)) {
        const pulse = 0.42 + 0.3 * Math.sin(this.time * 15 + t);
        ctx.save();
        ctx.fillStyle = `rgba(147, 51, 234, ${pulse})`;
        ctx.fillRect(x + 2, fy + 2, tw - 4, 21);
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x + 3, fy + 3, tw - 6, 19);
        ctx.fillStyle = '#f5d0fe';
        ctx.font = 'bold 8px "Galmuri11", monospace';
        ctx.fillText('💀사선', x + tw / 2, fy - 2);
        ctx.restore();
      }

      // Chronos P2 Past-Turn Time Echo Tiles (⏳잔상)!
      if (this.enemyState?.chronosEchoTiles?.includes(t)) {
        const pulse = 0.42 + 0.3 * Math.sin(this.time * 16 + t);
        ctx.save();
        ctx.fillStyle = `rgba(20, 184, 166, ${pulse})`;
        ctx.fillRect(x + 2, fy + 2, tw - 4, 21);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 2]);
        ctx.strokeRect(x + 3, fy + 3, tw - 6, 19);
        ctx.fillStyle = '#99f6e4';
        ctx.font = 'bold 8px "Galmuri11", monospace';
        ctx.fillText('⏳잔상', x + tw / 2, fy - 2);
        ctx.restore();
      }

      // Ares / mut_lava Shrinking Lava Arena (T1~2: corners 0,6 -> T3+: tiles 0,1,5,6)!
      if (
        this.enemyState &&
        (this.enemyState.spriteId === 'ares' || this.enemyState.aresLavaDepth !== undefined) &&
        isAresLavaTile(t, this.enemyState.aresLavaDepth ?? 0)
      ) {
        const fl = 0.45 + 0.32 * Math.sin(this.time * 15 + t * 2);
        ctx.save();
        ctx.fillStyle = `rgba(239, 68, 68, ${fl})`;
        ctx.fillRect(x + 2, fy + 2, tw - 4, 21);
        ctx.fillStyle = '#f97316';
        for (let f = 0; f < 3; f++) {
          const fh = 9 + Math.sin(this.time * 18 + f * 2 + t) * 5;
          ctx.fillRect(Math.round(x + 8 + f * 12), Math.round(fy + 4 - fh), 5, Math.round(fh));
        }
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8px "Galmuri11", monospace';
        ctx.fillText('🔥용암', x + tw / 2, fy - 2);
        ctx.restore();
      }

      // R80 Zero-Day Stealth Glitch Tiles (3 pulsing neon-green ??? holograms!)
      if (this.enemyState?.stealthGlitchTiles?.includes(t)) {
        const gp = 0.38 + 0.32 * Math.sin(this.time * 16 + t * 2.1);
        const gx = x + tw / 2;
        ctx.save();
        ctx.fillStyle = `rgba(34, 197, 94, ${gp})`;
        ctx.fillRect(x + 2, fy + 2, tw - 4, 21);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 2]);
        ctx.strokeRect(x + 3, fy + 3, tw - 6, 19);
        // Glitching ghostly Zero-Day hologram on each candidate tile!
        const jitter = Math.sin(this.time * 40 + t * 3) * 3;
        drawFighterSprite(ctx, 'zero_day', 'idle_a', gx + jitter, fy + 4, 3, true, false, 0.42 + gp * 0.25, 0, undefined, false, 1, '#4ade80');
        ctx.fillStyle = '#052e16';
        ctx.fillRect(gx - 18, fy - 56, 36, 14);
        ctx.strokeStyle = '#4ade80';
        ctx.setLineDash([]);
        ctx.strokeRect(gx - 18, fy - 56, 36, 14);
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 10px "Galmuri11", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('???', gx, fy - 46);
        ctx.restore();
      }
    }

    // Persistent brass shell casings littering the boxing mat!
    for (const s of this.floorShells) {
      ctx.fillStyle = '#120d14';
      ctx.fillRect(Math.round(s.x), Math.round(s.y) + 1, s.w, 2);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.w, 2);
    }

    // Distance pill (masked to `?칸` when R80 Zero-Day is in Stealth Glitch!)
    if (this.playerState && this.enemyState) {
      const isStealthed = (this.enemyState.stealthGlitchTiles?.length ?? 0) > 0;
      const dist = Math.abs(this.enemyState.pos - this.playerState.pos);
      const midX = isStealthed
        ? this.width / 2
        : (this.tileCenterX(this.playerVisualPos) + this.tileCenterX(this.enemyVisualPos)) / 2;
      ctx.fillStyle = '#140e16';
      ctx.fillRect(midX - 28, fy + 27, 56, 13);
      ctx.strokeStyle = isStealthed ? '#4ade80' : '#f5b82e';
      ctx.lineWidth = 1;
      ctx.strokeRect(midX - 28, fy + 27, 56, 13);
      ctx.fillStyle = isStealthed ? '#86efac' : '#f4ecd8';
      ctx.font = 'bold 9px "Galmuri11", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(isStealthed ? '거리 ?칸' : `거리 ${dist}칸`, midX, fy + 36);
    }

    // 3. Sniper laser sight
    if (this.laser) {
      ctx.save();
      ctx.strokeStyle = this.laser.color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.moveTo(this.laser.x1, this.laser.y1);
      ctx.lineTo(this.laser.x2, this.laser.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Afterimage Ghosts (staggered neon trails & drifting silhouettes!)
    for (const g of this.ghosts) {
      if (g.delay && g.delay > 0) continue;
      const a = Math.max(0, (g.life / g.maxLife) * (g.maxAlpha ?? 0.45));
      drawFighterSprite(
        ctx,
        g.spriteId,
        g.pose,
        g.x,
        g.y,
        3,
        g.facingLeft,
        false,
        a,
        0,
        undefined,
        false,
        1,
        g.tint,
      );
    }

    // 4b. Wind Streaks (gliding backstep lines, bullet dodge trails, rush lines)
    for (const ws of this.windStreaks) {
      const a = Math.max(0, ws.life / ws.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.88;
      ctx.strokeStyle = ws.color;
      ctx.lineWidth = ws.width;
      ctx.beginPath();
      ctx.moveTo(ws.x1, ws.y1);
      ctx.lineTo(ws.x2, ws.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Fighters + Rotating Sniper Crosshair on Marked Targets!
    const idleFrame: FighterPose = Math.floor(this.time * 4.5) % 2 === 0 ? 'idle_a' : 'idle_b';
    const enemyIdleFrame: FighterPose =
      Math.floor(this.time * 4.5 + 1) % 2 === 0 ? 'idle_a' : 'idle_b';

    if (this.playerState) {
      const px = this.tileCenterX(this.playerVisualPos) + (this.koChoreo ? 0 : this.playerSlideX);
      const py = fy + 4 + this.playerAirY;
      const pose = this.playerPose === 'idle_a' ? idleFrame : this.playerPose;
      const playerHeadOff =
        Boolean(this.koChoreo && this.koChoreo.victim === 'player' && this.koChoreo.victimHeadgearOff);
      const playerScaleX =
        this.koChoreo && this.koChoreo.victim === 'player' ? this.koChoreo.victimScaleX : 1;

      // Active Phantom Backstep 1-beat shimmer aura trailing behind the player!
      if (this.phantomAuraTimer > 0 && !this.koChoreo) {
        const pulse = 0.2 + 0.14 * Math.sin(this.time * 16);
        const auraOffset = 9 + Math.sin(this.time * 11) * 4;
        drawFighterSprite(
          ctx,
          this.playerState.spriteId,
          pose,
          px + auraOffset,
          py,
          3,
          false,
          false,
          pulse,
          0,
          undefined,
          false,
          1,
          '#2dd4bf',
        );
      }

      // Player Overdrive Golden Aura when charged (100%) or active!
      if ((this.playerState.overdriveActive || (this.playerState.overdrive ?? 0) >= 100) && !this.koChoreo) {
        const active = Boolean(this.playerState.overdriveActive);
        ctx.save();
        ctx.globalAlpha = active ? 0.72 : 0.38 + 0.2 * Math.sin(this.time * 8);
        ctx.strokeStyle = active ? '#fde047' : '#f5b82e';
        ctx.lineWidth = active ? 3 : 2;
        ctx.beginPath();
        ctx.arc(px, py - 34, active ? 29 : 25, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < (active ? 6 : 3); i++) {
          const sy = py - 12 - ((this.time * 54 + i * 14) % 58);
          const sx = px + Math.sin(this.time * 9 + i * 2) * 16;
          ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#f97316';
          ctx.fillRect(Math.round(sx), Math.round(sy), 3, 4);
        }
        ctx.restore();
      }

      drawFighterSprite(
        ctx,
        this.playerState.spriteId,
        pose,
        px,
        py,
        3,
        false,
        this.playerFlash > 0,
        1,
        this.koChoreo ? 0 : this.playerTiltRad,
        fy + 4,
        playerHeadOff,
        playerScaleX,
      );
      if (this.playerState.markStacks > 0) this.drawCrosshair(ctx, px, py - 34, this.playerState.markStacks);
      if (this.playerState.shield > 0) {
        this.drawPersistentShieldAura(ctx, px + 22, py - 36, this.playerState.shield, false, false);
      }
      if (this.koChoreo?.dizzyActive && this.koChoreo.victim === 'player') {
        const starX = this.koChoreo.dizzyStanding ? px - 12 : px - 28;
        const starY = this.koChoreo.dizzyStanding ? py - 74 : fy - 18;
        this.drawDizzyStars(ctx, starX, starY);
      }
      this.drawStatusBadges(ctx, this.playerState, px, Math.min(py, fy + 4) - 78);
    }

    if (this.enemyState) {
      const ex = this.tileCenterX(this.enemyVisualPos) + (this.koChoreo ? 0 : this.enemySlideX);
      const valkyrieHoverLift =
        this.enemyState.airborne && !this.koChoreo ? -22 + Math.sin(this.time * 8) * 3 : 0;
      const ey = fy + 4 + this.enemyAirY + valkyrieHoverLift;
      const pose = this.enemyPose === 'idle_a' ? enemyIdleFrame : this.enemyPose;

      // Valkyrie Jet-Pack Hover Thruster Flames beneath her boots!
      if (this.enemyState.airborne && !this.koChoreo) {
        const flH = 11 + Math.sin(this.time * 32) * 4;
        ctx.save();
        ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
        ctx.fillRect(Math.round(ex - 9), Math.round(ey - 2), 6, Math.round(flH));
        ctx.fillRect(Math.round(ex + 3), Math.round(ey - 2), 6, Math.round(flH));
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(ex - 7), Math.round(ey - 2), 2, Math.round(flH * 0.65));
        ctx.fillRect(Math.round(ex + 5), Math.round(ey - 2), 2, Math.round(flH * 0.65));
        ctx.restore();
      }

      // Brutus Overheat glowing red furnace steam / Heat embers!
      if (this.enemyState.spriteId === 'brutus' && !this.koChoreo) {
        if (this.enemyState.overheated) {
          ctx.save();
          ctx.globalAlpha = 0.55 + 0.3 * Math.sin(this.time * 16);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ex, ey - 32, 27, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          for (let i = 0; i < 5; i++) {
            const sy = ey - 18 - ((this.time * 42 + i * 13) % 48);
            const sx = ex + Math.sin(this.time * 7 + i * 2) * 16;
            ctx.fillStyle = i % 2 === 0 ? '#fca5a5' : '#ef4444';
            ctx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
          }
        } else if ((this.enemyState.spinUp ?? 0) > 0) {
          const cnt = (this.enemyState.spinUp ?? 0) * 3;
          for (let i = 0; i < cnt; i++) {
            const a = this.time * 6 + (i / cnt) * Math.PI * 2;
            ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#fef08a';
            ctx.fillRect(Math.round(ex + Math.cos(a) * 20), Math.round(ey - 30 + Math.sin(a) * 14), 3, 3);
          }
        }
      }

      // Omega MK-X Protocol Aura (🔴 Assault / 🔵 Sniper / 🟣 Aegis + Overload Sparks)!
      if (this.enemyState.spriteId === 'omega_mkx' && this.enemyState.omegaProtocol && !this.koChoreo) {
        const protoCol =
          this.enemyState.omegaProtocol === 'assault'
            ? '#ef4444'
            : this.enemyState.omegaProtocol === 'sniper'
              ? '#38bdf8'
              : '#c084fc';
        ctx.save();
        ctx.globalAlpha = 0.42 + 0.25 * Math.sin(this.time * 10);
        ctx.strokeStyle = protoCol;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ex, ey - 34, 29, 0, Math.PI * 2);
        ctx.stroke();
        if ((this.enemyState.omegaOverloadTurns ?? 0) > 0) {
          ctx.strokeStyle = '#fef08a';
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.arc(ex, ey - 34, 34, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // League 6 Ambient Mythic Auras!
      if (this.enemyState.spriteId === 'reaper' && !this.koChoreo) {
        for (let i = 0; i < 5; i++) {
          const wy = ey - 12 - ((this.time * 32 + i * 15) % 58);
          const wx = ex + Math.sin(this.time * 4 + i * 1.7) * 20;
          ctx.fillStyle = i % 2 === 0 ? '#c084fc' : '#581c87';
          ctx.fillRect(Math.round(wx), Math.round(wy), 3, 4);
        }
      } else if (this.enemyState.spriteId === 'musashi' && this.enemyState.musashiStance && !this.koChoreo) {
        const isHeaven = this.enemyState.musashiStance === 'heaven';
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.25 * Math.sin(this.time * 8);
        ctx.strokeStyle = isHeaven ? '#fde047' : '#f43f5e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(ex, isHeaven ? ey - 54 : ey - 16, 22, isHeaven ? Math.PI * 1.1 : 0.1, isHeaven ? Math.PI * 1.9 : Math.PI * 0.9);
        ctx.stroke();
        ctx.restore();
      } else if (this.enemyState.spriteId === 'chronos' && !this.koChoreo) {
        // Rotating Astral Golden Clockwork Ring behind Chronos!
        ctx.save();
        ctx.translate(ex, ey - 38);
        ctx.rotate(this.time * ((this.enemyState.chronosPhase ?? 1) >= 3 ? -0.4 : 1.4));
        ctx.strokeStyle = (this.enemyState.chronosPhase ?? 1) >= 3 ? '#5eead4' : '#f5b82e';
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Ali golden butterfly sparkles around his footwork!
      if (this.enemyState.spriteId === 'ali') {
        for (let i = 0; i < 4; i++) {
          const a = this.time * 3.8 + (i * Math.PI) / 2;
          const bx = ex + Math.cos(a) * 24;
          const by = ey - 38 + Math.sin(a * 2) * 12;
          ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#38bdf8';
          ctx.fillRect(Math.round(bx), Math.round(by), 3, 2);
        }
      }

      // Shaolin Monk Golden Body shimmering bell barrier!
      if (this.enemyState.spriteId === 'monk' && this.enemyState.goldenBodyReady && !this.koChoreo) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(this.time * 9);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ex, ey - 32, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Kage 1~3 Shadow Clones flanking in ninja shadow formation!
      if ((this.enemyState.cloneStacks ?? 0) > 0 && !this.koChoreo) {
        const cCount = Math.min(3, this.enemyState.cloneStacks ?? 0);
        const sway = Math.sin(this.time * 9) * 3;
        if (cCount >= 1) {
          drawFighterSprite(ctx, 'kage', pose, ex + 16 + sway, ey, 3, true, false, 0.46, 0, undefined, false, 1, '#a855f7');
        }
        if (cCount >= 2) {
          drawFighterSprite(ctx, 'kage', pose, ex - 16 - sway, ey, 3, true, false, 0.4, 0, undefined, false, 1, '#6366f1');
        }
        if (cCount >= 3) {
          drawFighterSprite(ctx, 'kage', pose, ex + 28 + sway * 1.4, ey - 5, 3, true, false, 0.34, 0, undefined, false, 1, '#4f46e5');
        }
      }

      // Lu Bu permanent blazing crimson-gold Musou aura embers after Soul Rebirth!
      if (this.enemyState.spriteId === 'lubu' && this.enemyState.enraged && this.lubuSoulTimer <= 0) {
        for (let i = 0; i < 6; i++) {
          const a = this.time * 5.2 + (i * Math.PI) / 3;
          const lx = ex + Math.cos(a) * 24;
          const ly = ey - 36 + Math.sin(a * 1.6) * 18;
          ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#fef08a';
          ctx.fillRect(Math.round(lx), Math.round(ly), 4, 4);
        }
      }

      // Samurai glowing crimson charge embers proportional to iaidoCharge (1..3)!
      if (this.enemyState.iaidoCharge > 0) {
        for (let i = 0; i < this.enemyState.iaidoCharge * 3; i++) {
          const a = this.time * 4.5 + (i / (this.enemyState.iaidoCharge * 3)) * Math.PI * 2;
          const rx = ex + Math.cos(a) * (18 + this.enemyState.iaidoCharge * 3);
          const ry = ey - 32 + Math.sin(a) * 14;
          ctx.fillStyle = this.enemyState.iaidoCharge >= 3 ? '#fef08a' : '#f43f5e';
          ctx.fillRect(Math.round(rx), Math.round(ry), 4, 4);
        }
      }

      // Deadshot persistent crimson sniper laser lock line!
      if ((this.enemyState.deadshotAim ?? 0) > 0 && this.playerState && !this.koChoreo) {
        const pxTarget = this.tileCenterX(this.playerVisualPos);
        const aimY = fy - 36;
        const pulse = 0.55 + 0.35 * Math.sin(this.time * 14);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = (this.enemyState.deadshotAim ?? 0) >= 2 ? '#fef08a' : '#ef4444';
        ctx.lineWidth = (this.enemyState.deadshotAim ?? 0) >= 2 ? 2.4 : 1.6;
        ctx.setLineDash([7, 3]);
        ctx.beginPath();
        ctx.moveTo(ex - 20, aimY);
        ctx.lineTo(pxTarget, aimY);
        ctx.stroke();
        ctx.restore();
      }

      const enemyHeadOff =
        Boolean(this.koChoreo && this.koChoreo.victim === 'enemy' && this.koChoreo.victimHeadgearOff);
      const enemyScaleX =
        this.koChoreo && this.koChoreo.victim === 'enemy' ? this.koChoreo.victimScaleX : 1;
      const lubuDownForSoul = this.enemyState.spriteId === 'lubu' && this.lubuSoulTimer > 0.45;
      const zeroDayStealthed = (this.enemyState.stealthGlitchTiles?.length ?? 0) > 0 && !this.koChoreo;
      if (!zeroDayStealthed) {
        drawFighterSprite(
          ctx,
          this.enemyState.spriteId,
          lubuDownForSoul ? 'ko_down' : pose,
          ex,
          ey,
          3,
          true,
          this.enemyFlash > 0,
          1,
          this.koChoreo ? 0 : this.enemyTiltRad,
          fy + 4,
          enemyHeadOff,
          enemyScaleX,
          undefined,
          this.enemyState.abyssFloor,
        );
      }

      // Lu Bu Soul Rebirth 3-Act Spirit Animation: rises above fallen body -> screams -> dives back in!
      if (lubuDownForSoul) {
        const prog = 1 - this.lubuSoulTimer / 1.85; // 0..0.76
        let spiritY = ey;
        let spiritAlpha = 0.85;
        let spiritJitterX = 0;
        let spiritPose: FighterPose = 'upper_jump';
        if (prog < 0.32) {
          // Rise up out of fallen Lu Bu's body!
          const t = prog / 0.32;
          spiritY = ey - t * 48;
          spiritAlpha = 0.35 + t * 0.55;
        } else if (prog < 0.58) {
          // Hover & SCREAM furiously above fallen body!
          spiritY = ey - 48 + Math.sin(this.time * 42) * 3;
          spiritJitterX = Math.sin(this.time * 65) * 4;
          spiritAlpha = 0.88;
          // Roaring crimson-gold aura waves pulsing outward!
          const rWave = 22 + ((this.time * 120) % 42);
          ctx.save();
          ctx.globalAlpha = Math.max(0.1, 1 - (rWave - 22) / 42);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ex, spiritY - 34, rWave, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(ex, spiritY - 34, rWave * 0.72, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          // Dive straight back DOWN into fallen Lu Bu's body!
          const t = Math.min(1, (prog - 0.58) / 0.18);
          spiritY = ey - 48 * (1 - t * t);
          spiritPose = 'upper';
          spiritAlpha = 0.95;
          // Vertical crimson soul beam plunging into the body!
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(ex - 9, spiritY - 62, 18, Math.max(10, ey - spiritY + 46));
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(ex - 4, spiritY - 62, 8, Math.max(10, ey - spiritY + 46));
          ctx.restore();
        }

        // Giant blazing crimson-gold Warrior Spirit silhouette!
        drawFighterSprite(
          ctx,
          'lubu',
          spiritPose,
          ex + spiritJitterX,
          spiritY,
          3.6,
          true,
          false,
          spiritAlpha * 0.55,
          0,
          undefined,
          false,
          1.08,
          '#ef4444',
        );
        drawFighterSprite(
          ctx,
          'lubu',
          spiritPose,
          ex + spiritJitterX,
          spiritY,
          3.2,
          true,
          false,
          spiritAlpha * 0.78,
          0,
          undefined,
          false,
          1.0,
          '#fde047',
        );
      }
      if (this.enemyState.markStacks > 0) this.drawCrosshair(ctx, ex, ey - 34, this.enemyState.markStacks);
      if (this.enemyState.shield > 0) {
        this.drawPersistentShieldAura(ctx, ex - 22, ey - 36, this.enemyState.shield, this.enemyState.shieldReflect, true);
      }
      if (this.koChoreo?.dizzyActive && this.koChoreo.victim === 'enemy') {
        const starX = this.koChoreo.dizzyStanding ? ex + 12 : ex + 28;
        const starY = this.koChoreo.dizzyStanding ? ey - 74 : fy - 18;
        this.drawDizzyStars(ctx, starX, starY);
      }
      this.drawStatusBadges(ctx, this.enemyState, ex, Math.min(ey, fy + 4) - 78);
    }

    // 5b. Detached Boss KO Props (Helm / Kasa / Crown)
    for (const prop of this.koProps) {
      drawKoProp(ctx, prop.kind, prop.x, prop.y, prop.rot, 2);
    }

    // 6. Shockwave Rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6b. Perk Slash Arcs (Hammer Hook gravity arc, Dragon's Breath flame cone, Counter Gloves X-slash)
    for (const sa of this.slashArcs) {
      const a = Math.max(0, sa.life / sa.maxLife);
      const grow = 0.85 + (1 - a) * 0.35;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineCap = 'round';
      ctx.strokeStyle = sa.color;
      ctx.lineWidth = sa.width * a;
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.radius * grow, sa.startAngle, sa.endAngle);
      ctx.stroke();
      ctx.strokeStyle = sa.coreColor;
      ctx.lineWidth = Math.max(1.5, sa.width * 0.4 * a);
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.radius * grow, sa.startAngle, sa.endAngle);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Gun Beams & Muzzle Stars
    for (const b of this.beams) {
      if (b.delay > 0) continue;
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = b.coreColor;
      ctx.lineWidth = Math.max(1.5, b.width * 0.42);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x1 - 7, b.y1 - 2, 14, 4);
      ctx.fillRect(b.x1 - 2, b.y1 - 7, 4, 14);
      ctx.restore();
    }

    // 8. Bullet-Time Reload Glint Stars
    for (const gl of this.glints) {
      const t = gl.life / gl.maxLife;
      const r = Math.round(14 * Math.sin(t * Math.PI));
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gl.x - r, gl.y - 1, r * 2, 3);
      ctx.fillRect(gl.x - 1, gl.y - r, 3, r * 2);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(gl.x - 3, gl.y - 3, 6, 6);
      ctx.restore();
    }

    // 9. Flying Particles & Hero Brass Shells
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / (p.maxLife * 0.4));
      ctx.fillStyle = p.color;
      if (p.kind === 'shell') {
        const w = p.heroShell ? 7 : 4;
        const h = p.heroShell ? 3 : 2;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), w, h);
      } else {
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.restore();
    }

    ctx.restore(); // End world camera transform (screen-space FX below!)

    // Chronos Phase 3 Time-Stop Teal-Monochrome Atmosphere Tint!
    if (this.enemyState?.spriteId === 'chronos' && (this.enemyState.chronosPhase ?? 1) >= 3) {
      ctx.save();
      ctx.fillStyle = 'rgba(13, 148, 136, 0.14)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.35)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, this.width - 4, this.height - 4);
      ctx.restore();
    }

    // 10. Comic Speed Lines (Radial or Horizontal Sniper Streak)
    if (this.speedLinesTimer > 0) {
      this.drawSpeedLines(ctx);
    }

    // 11. 1-Frame High-Contrast Manga Impact Frame!
    if (this.impactFrameTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    } else if (this.impactFlash > 0) {
      ctx.fillStyle = `rgba(255, 245, 220, ${this.impactFlash * 2.0})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 12. Arcade Cut-in Banner (COUNTER!, 1-2 SNIPE!, SHOTGUN SKY K.O.!)
    if (this.banner) {
      const t = 1 - this.banner.life / this.banner.maxLife;
      const slideIn = Math.min(1, t * 7);
      const fadeOut = Math.min(1, this.banner.life * 4);
      ctx.save();
      ctx.globalAlpha = fadeOut;
      const by = 18;
      const bw = 230 * slideIn;
      const bx = (this.width - bw) / 2;
      ctx.fillStyle = '#09060a';
      ctx.fillRect(bx - 3, by - 3, bw + 6, 24);
      ctx.fillStyle = this.banner.color;
      ctx.fillRect(bx, by, bw, 18);
      if (slideIn > 0.7) {
        ctx.fillStyle = '#09060a';
        ctx.font = '900 12px "Galmuri11", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.banner.text, this.width / 2, by + 13);
      }
      ctx.restore();
    }

    // 13. Floating Combat Popups
    for (const pop of this.popups) {
      const alpha = Math.min(1, pop.life / (pop.maxLife * 0.4));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(13 * pop.scale)}px "Galmuri11", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#120d14';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    // 14. Full-Width Signature Quote Cut-In Banner (e.g. "FLOAT LIKE A BUTTERFLY, STING LIKE A BEE!!")
    if (this.megaCutIn) {
      const m = this.megaCutIn;
      const prog = 1 - m.life / m.maxLife;
      const fade = prog < 0.12 ? prog / 0.12 : prog > 0.8 ? (1 - prog) / 0.2 : 1;
      const slideX = prog < 0.14 ? (1 - prog / 0.14) * -90 : prog > 0.82 ? ((prog - 0.82) / 0.18) * 110 : 0;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, fade));
      const barY = 38;
      const barH = 38;
      ctx.fillStyle = 'rgba(8, 4, 12, 0.92)';
      ctx.fillRect(0, barY, this.width, barH);
      ctx.fillStyle = m.color;
      ctx.fillRect(0, barY, this.width, 2);
      ctx.fillRect(0, barY + barH - 2, this.width, 2);

      ctx.textAlign = 'center';
      ctx.fillStyle = m.color;
      ctx.font = 'bold 8px "Galmuri11", monospace';
      ctx.fillText(m.subText, this.width / 2 + slideX * 0.4, barY + 12);

      // Fit long quotes cleanly across 396px width
      const fontSize = m.text.length > 32 ? 10 : m.text.length > 22 ? 11 : 13;
      ctx.font = `900 ${fontSize}px "Galmuri11", monospace`;
      ctx.fillStyle = '#09060a';
      ctx.fillText(m.text, this.width / 2 + slideX + 2, barY + 29);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(m.text, this.width / 2 + slideX, barY + 27);
      ctx.restore();
    }

    // 15. Broadcast Instant Replay Overlay (subtle scanlines + blinking REC pill)
    if (this.replayBadge) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 6, 14, 0.14)';
      for (let y = 0; y < this.height; y += 4) {
        ctx.fillRect(0, y, this.width, 1);
      }
      // Top-left broadcast badge
      ctx.fillStyle = 'rgba(9, 6, 10, 0.88)';
      ctx.fillRect(8, 8, 184, 18);
      ctx.strokeStyle = '#d92d20';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(8, 8, 184, 18);
      if (Math.floor(this.time * 3) % 2 === 0) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(14, 14, 6, 6);
      }
      ctx.fillStyle = '#f4ecd8';
      ctx.font = 'bold 9px "Galmuri11", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(this.replayBadge, 24, 20);

      // Top-right mode indicator (SLOW-MO / HIGHLIGHT)
      ctx.fillStyle = 'rgba(9, 6, 10, 0.88)';
      ctx.fillRect(this.width - 78, 8, 70, 18);
      ctx.strokeStyle = '#f5b82e';
      ctx.strokeRect(this.width - 78, 8, 70, 18);
      ctx.fillStyle = '#f5b82e';
      ctx.textAlign = 'center';
      ctx.fillText(this.replayRightTag, this.width - 43, 20);
      ctx.restore();
    }
  }

  private drawDizzyStars(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const angle = this.time * 4.2 + (i * Math.PI * 2) / 3;
      const sx = Math.round(cx + Math.cos(angle) * 14);
      const sy = Math.round(cy + Math.sin(angle) * 5);
      // 4-point pixel star!
      ctx.fillStyle = '#09060a';
      ctx.fillRect(sx - 3, sy - 3, 7, 7);
      ctx.fillStyle = i % 2 === 0 ? '#f5b82e' : '#fef08a';
      ctx.fillRect(sx - 2, sy, 5, 1);
      ctx.fillRect(sx, sy - 2, 1, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.restore();
  }

  private drawCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number, stacks = 1): void {
    const locked = this.crosshairLockTimer > 0;
    const r = locked ? 10 : 14 + Math.sin(this.time * 8) * 1.5;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(locked ? 0 : this.time * 2.5);
    ctx.strokeStyle = locked ? '#ef4444' : '#f5b82e';
    ctx.lineWidth = locked ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    // 4 reticle ticks
    [
      [-r - 4, 0, -r + 3, 0],
      [r - 3, 0, r + 4, 0],
      [0, -r - 4, 0, -r + 3],
      [0, r - 3, 0, r + 4],
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
    if (stacks >= 2) {
      // Double Mark upgraded counter-rotating inner golden/crimson ring!
      ctx.rotate(-this.time * 5.2);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-r - 7, -r - 7);
      ctx.lineTo(-r - 2, -r - 2);
      ctx.moveTo(r + 7, r + 7);
      ctx.lineTo(r + 2, r + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSpeedLines(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.32)';
    ctx.lineWidth = 2;
    if (this.speedLinesHorizontal) {
      for (let i = 0; i < 14; i++) {
        const y = 12 + i * 15 + ((this.time * 200) % 10);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }
    } else {
      const cx = this.camFocusX;
      const cy = this.camFocusY;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 + this.time * 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 115, cy + Math.sin(a) * 85);
        ctx.lineTo(cx + Math.cos(a) * 260, cy + Math.sin(a) * 190);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawPersistentShieldAura(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    stacks: number,
    reflect: boolean,
    facingLeft = true,
  ): void {
    const pulse = 0.65 + 0.25 * Math.sin(this.time * 6.5);
    const baseColor = reflect ? '#facc15' : '#38bdf8';
    const coreColor = reflect ? '#fef08a' : '#bae6fd';
    const arcStart = facingLeft ? Math.PI * 0.68 : -Math.PI * 0.32;
    const arcEnd = facingLeft ? Math.PI * 1.32 : Math.PI * 0.32;
    const cx = facingLeft ? x + 8 : x - 8;
    const cxOuter = facingLeft ? x + 4 : x - 4;
    const pipX = facingLeft ? x - 19 : x + 13;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = baseColor;
    ctx.lineWidth = stacks >= 2 ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(cx, y, 24, arcStart, arcEnd);
    ctx.stroke();

    if (stacks >= 2) {
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cxOuter, y, 27, arcStart + 0.04, arcEnd - 0.04);
      ctx.stroke();
    }

    // Draw crisp stack pips along the front of the barrier
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < stacks; i++) {
      const py = y - (stacks - 1) * 5 + i * 10;
      ctx.fillStyle = '#09060a';
      ctx.fillRect(Math.round(pipX), Math.round(py - 3), 6, 6);
      ctx.fillStyle = coreColor;
      ctx.fillRect(Math.round(pipX + 1), Math.round(py - 2), 4, 4);
    }
    ctx.restore();
  }

  private drawStatusBadges(
    ctx: CanvasRenderingContext2D,
    f: FighterState,
    x: number,
    y: number,
  ): void {
    const badges: { label: string; bg: string }[] = [];
    if (f.markStacks > 0) {
      badges.push({ label: f.markStacks > 1 ? `표식 x${f.markStacks}` : '표식', bg: '#f5b82e' });
    }
    if (f.iaidoCharge > 0) {
      badges.push({ label: `발도 ${f.iaidoCharge}/3`, bg: '#f43f5e' });
    }
    if ((f.deadshotAim ?? 0) > 0) {
      badges.push({ label: `조준 x${f.deadshotAim}/2`, bg: '#ef4444' });
    }
    if (f.goldenBodyReady) badges.push({ label: '금강불괴', bg: '#f59e0b' });
    if ((f.cloneStacks ?? 0) > 0) {
      badges.push({ label: `분신 x${f.cloneStacks}/3`, bg: '#818cf8' });
      if (f.kageWeakness) {
        badges.push({ label: `약점:${kageWeaknessLabel(f.kageWeakness)}`, bg: '#fde047' });
      }
    }
    if (f.overheated) {
      badges.push({ label: '과열! +3', bg: '#ef4444' });
    } else if ((f.spinUp ?? 0) > 0) {
      badges.push({ label: `열기 Lv${f.spinUp}`, bg: '#f97316' });
    }
    if (f.airborne) {
      badges.push({ label: '🚀호버비행', bg: '#fb923c' });
    }
    if (f.hackedMove) {
      badges.push({ label: `🔒${MOVES[f.hackedMove].shortLabel}`, bg: '#e879f9' });
    }
    if (f.omegaProtocol) {
      const pLabel =
        f.omegaProtocol === 'assault'
          ? '🔴돌격+1'
          : f.omegaProtocol === 'sniper'
            ? '🔵저격+1'
            : '🟣방벽';
      const pBg =
        f.omegaProtocol === 'assault'
          ? '#f87171'
          : f.omegaProtocol === 'sniper'
            ? '#38bdf8'
            : '#c084fc';
      badges.push({ label: pLabel, bg: pBg });
    }
    if ((f.omegaOverloadTurns ?? 0) > 0) {
      badges.push({ label: '과부하+2', bg: '#facc15' });
    }
    if (f.spriteId === 'reaper' && f.reaperDoom !== undefined) {
      badges.push({
        label: f.reaperDoom <= 0 ? '💀선고발동!' : `💀카운트 ${f.reaperDoom}`,
        bg: f.reaperDoom <= 1 ? '#ef4444' : '#c084fc',
      });
      if (f.reaperReverseBrand) badges.push({ label: '역낙인+2', bg: '#fde047' });
    }
    if (f.spriteId === 'ares' && (f.aresLavaDepth ?? 0) >= 2) {
      badges.push({ label: '🔥용암확대!', bg: '#f97316' });
    }
    if (f.spriteId === 'musashi' && f.musashiStance) {
      badges.push({
        label: f.musashiStance === 'heaven' ? '☀️천(근접+2)' : '🌙지(원거리+2)',
        bg: f.musashiStance === 'heaven' ? '#fde047' : '#f43f5e',
      });
      if (f.musashiClashBroken) badges.push({ label: '⚔️기절 2배!', bg: '#ffffff' });
    }
    if (f.spriteId === 'old_bolt' && f.boltTrial) {
      const shortT =
        f.boltTrial === 'one_two'
          ? '원투'
          : f.boltTrial === 'slip_dodge'
            ? '위빙'
            : f.boltTrial === 'hook_break'
              ? '훅'
              : '3연타';
      badges.push({ label: `🥊시험:${shortT}`, bg: '#60a5fa' });
    }
    if (f.chronosPhase && f.chronosPhase >= 2) {
      badges.push({ label: f.chronosPhase === 3 ? '⏸️시간정지' : '⏪시간역행', bg: '#2dd4bf' });
    } else if (f.tempoReversedBeat !== undefined) {
      badges.push({ label: `⏳B${f.tempoReversedBeat + 1}역전`, bg: '#5eead4' });
    }
    if (f.overdriveActive) {
      badges.push({ label: '🔥OVERDRIVE!', bg: '#fde047' });
    }
    if (f.spriteId === 'magnum_emperor' && f.cylinderChamber !== undefined) {
      badges.push({
        label: f.cylinderChamber >= 6 ? '👑황금탄장전!' : `🪙탄창 ${f.cylinderChamber}/6`,
        bg: f.cylinderChamber >= 6 ? '#fde047' : '#f5b82e',
      });
    }
    if (f.spriteId === 'asura' && (f.asuraSealedArms ?? 0) > 0) {
      badges.push({ label: `🔥팔봉인 ${f.asuraSealedArms}/3`, bg: '#f59e0b' });
    }
    if ((f.stealthGlitchTiles?.length ?? 0) > 0) {
      badges.push({ label: '💻시야은신 ???', bg: '#4ade80' });
    }
    if ((f.solarHeat ?? 0) > 0) {
      badges.push({
        label: `☀️태양열 ${f.solarHeat}/4`,
        bg: (f.solarHeat ?? 0) >= 3 ? '#ef4444' : '#f97316',
      });
    }
    if (f.solarBurstReady) {
      badges.push({ label: '☀️폭발탄+3!', bg: '#fde047' });
    }
    if (f.rangeInverted) {
      badges.push({ label: '👁️사거리반전!', bg: '#c084fc' });
    }
    if (f.enraged) badges.push({ label: '각성!', bg: '#f5b82e' });
    if (f.counterReady) badges.push({ label: '카운터!', bg: '#4ade80' });
    if (f.exposed) badges.push({ label: '빈틈!', bg: '#ef4444' });
    if (f.shield > 0) {
      badges.push({
        label: f.shieldReflect ? `반사실드${f.shield}` : `실드 x${f.shield}`,
        bg: f.shieldReflect ? '#facc15' : '#60a5fa',
      });
    } else if (f.guarding) {
      badges.push({ label: f.guardReflect ? '반사방패' : '가드', bg: '#94a3b8' });
    }

    badges.forEach((b, i) => {
      const by = y - i * 15;
      const bw = Math.max(48, b.label.length * 7 + 10);
      const bx = Math.round(x - bw / 2);
      ctx.fillStyle = '#120d14';
      ctx.fillRect(bx, by - 11, bw, 14);
      ctx.fillStyle = b.bg;
      ctx.fillRect(bx + 1, by - 10, bw - 2, 12);
      ctx.fillStyle = '#120d14';
      ctx.font = 'bold 9px "Galmuri11", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, x, by - 1);
    });
  }
}
