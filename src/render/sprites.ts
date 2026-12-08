import type { FighterSpriteId } from '../game/types';
import { tryDrawSheetFrame } from './spriteSheet';

export type { FighterSpriteId };
export type FighterPose =
  | 'idle_a'
  | 'idle_b'
  | 'windup'
  | 'jab'
  | 'cross'
  | 'upper'
  | 'hook'
  | 'slip'
  | 'guard'
  | 'hit'
  | 'ko'
  // Attacker signature KO poses
  | 'upper_crouch'
  | 'upper_jump'
  | 'upper_land'
  | 'sniper_kneel'
  | 'hook_left'
  | 'hook_right'
  | 'cool_turn'
  // Victim dedicated KO sequence poses (no paper-spin!)
  | 'ko_chin_snap'
  | 'ko_air_up'
  | 'ko_air_apex'
  | 'ko_crumple'
  | 'ko_stagger_l'
  | 'ko_stagger_r'
  | 'ko_kneel'
  | 'ko_frozen'
  | 'ko_standing_ko'
  | 'ko_spin_back'
  | 'ko_down';

export type KoPropKind = 'spartan_helm' | 'samurai_kasa' | 'king_crown';

interface FighterPalette {
  ink: string;
  skin: string;
  skinDark: string;
  hair: string;
  gear: string;
  gearHi: string;
  shorts: string;
  trim: string;
  glove: string;
  gloveHi: string;
  steel: string;
  steelHi: string;
  boots: string;
}

const PALETTES: Record<FighterSpriteId, FighterPalette> = {
  player: {
    ink: '#120d14',
    skin: '#f5c294',
    skinDark: '#cf8e5f',
    hair: '#1f2335',
    gear: '#ef4444',
    gearHi: '#fca5a5',
    shorts: '#1d4ed8',
    trim: '#f5b82e',
    glove: '#dc2626',
    gloveHi: '#f87171',
    steel: '#64748b',
    steelHi: '#e2e8f0',
    boots: '#1e3a8a',
  },
  rookie: {
    ink: '#120d14',
    skin: '#e8b080',
    skinDark: '#bd7f52',
    hair: '#6b3410',
    gear: '#ca8a04',
    gearHi: '#fef08a',
    shorts: '#15803d',
    trim: '#facc15',
    glove: '#eab308',
    gloveHi: '#fef08a',
    steel: '#71717a',
    steelHi: '#e4e4e7',
    boots: '#14532d',
  },
  spartan: {
    ink: '#120d14',
    skin: '#d99a6c',
    skinDark: '#a6683f',
    hair: '#991b1b', // crimson helmet plume
    gear: '#d97706', // bronze helmet & shield
    gearHi: '#fde68a',
    shorts: '#991b1b', // crimson cape & tunic
    trim: '#f59e0b',
    glove: '#b45309',
    gloveHi: '#fcd34d',
    steel: '#d97706',
    steelHi: '#fef3c7',
    boots: '#78350f',
  },
  samurai: {
    ink: '#0d0b14',
    skin: '#ecd0be',
    skinDark: '#c09c86',
    hair: '#92400e', // woven straw kasa hat
    gear: '#f43f5e', // crimson obi & blade glow
    gearHi: '#fda4af',
    shorts: '#1e293b', // navy hakama
    trim: '#e11d48',
    glove: '#334155',
    gloveHi: '#94a3b8',
    steel: '#cbd5e1', // katana blade!
    steelHi: '#ffffff',
    boots: '#0f172a',
  },
  philosopher: {
    ink: '#120d14',
    skin: '#f0ccb0',
    skinDark: '#c79b78',
    hair: '#e2e8f0', // white beard & hair
    gear: '#2dd4bf', // zen qi highlight
    gearHi: '#ccfbf1',
    shorts: '#f4ecd8', // ivory toga/robe
    trim: '#eab308',
    glove: '#f0ccb0', // BARE HANDS!
    gloveHi: '#fef3c7',
    steel: '#2dd4bf',
    steelHi: '#ffffff',
    boots: '#78350f',
  },
  king: {
    ink: '#120d14',
    skin: '#e6b286',
    skinDark: '#b87d52',
    hair: '#f5b82e', // gold crown
    gear: '#f5b82e',
    gearHi: '#fef08a',
    shorts: '#7f1d1d', // royal crimson
    trim: '#f5b82e',
    glove: '#d97706', // golden magnum gloves!
    gloveHi: '#fef08a',
    steel: '#f59e0b',
    steelHi: '#ffffff',
    boots: '#450a0a',
  },
};

interface PoseConfig {
  leanX: number;
  bobY: number;
  headTiltX: number;
  headTiltY: number;
  frontArmX: number;
  frontArmY: number;
  backArmX: number;
  backArmY: number;
  barrelLen: number;
  barrelThick: number;
  barrelAngle: 'flat' | 'up' | 'low';
  stanceSpread: number;
  squashX: number;
  squashY: number;
}

const POSES: Record<FighterPose, PoseConfig> = {
  idle_a: {
    leanX: 0,
    bobY: 0,
    headTiltX: 0,
    headTiltY: 0,
    frontArmX: 7,
    frontArmY: -10,
    backArmX: 2,
    backArmY: -9,
    barrelLen: 4,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 3,
    squashX: 1,
    squashY: 1,
  },
  idle_b: {
    leanX: 0.5,
    bobY: 1,
    headTiltX: 0,
    headTiltY: 1,
    frontArmX: 7,
    frontArmY: -9,
    backArmX: 2,
    backArmY: -8,
    barrelLen: 4,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 3.5,
    squashX: 1.03,
    squashY: 0.97,
  },
  windup: {
    leanX: -3,
    bobY: 2,
    headTiltX: -2,
    headTiltY: 1,
    frontArmX: 3,
    frontArmY: -11,
    backArmX: -5,
    backArmY: -10,
    barrelLen: 4,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 4,
    squashX: 0.92,
    squashY: 1.08,
  },
  jab: {
    leanX: 3,
    bobY: 0,
    headTiltX: 2,
    headTiltY: 0,
    frontArmX: 14,
    frontArmY: -12,
    backArmX: 0,
    backArmY: -10,
    barrelLen: 5,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 5,
    squashX: 1.08,
    squashY: 0.95,
  },
  cross: {
    leanX: 4,
    bobY: 1,
    headTiltX: 2,
    headTiltY: 1,
    frontArmX: 15,
    frontArmY: -12,
    backArmX: -3,
    backArmY: -9,
    barrelLen: 10,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 6,
    squashX: 1.12,
    squashY: 0.92,
  },
  upper: {
    leanX: 3,
    bobY: -3,
    headTiltX: 1,
    headTiltY: -2,
    frontArmX: 10,
    frontArmY: -18,
    backArmX: -2,
    backArmY: -8,
    barrelLen: 6,
    barrelThick: 3,
    barrelAngle: 'up',
    stanceSpread: 4,
    squashX: 0.92,
    squashY: 1.14,
  },
  hook: {
    leanX: 2,
    bobY: 0,
    headTiltX: 1,
    headTiltY: 0,
    frontArmX: 12,
    frontArmY: -11,
    backArmX: 8,
    backArmY: -9,
    barrelLen: 6,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 5,
    squashX: 1.06,
    squashY: 0.96,
  },
  slip: {
    leanX: -2,
    bobY: 5,
    headTiltX: -2,
    headTiltY: 4,
    frontArmX: 5,
    frontArmY: -7,
    backArmX: -1,
    backArmY: -6,
    barrelLen: 3,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 5,
    squashX: 1.15,
    squashY: 0.82,
  },
  guard: {
    leanX: -1,
    bobY: 1,
    headTiltX: -1,
    headTiltY: 1,
    frontArmX: 6,
    frontArmY: -13,
    backArmX: 4,
    backArmY: -11,
    barrelLen: 2,
    barrelThick: 3,
    barrelAngle: 'up',
    stanceSpread: 3,
    squashX: 0.96,
    squashY: 1.02,
  },
  hit: {
    leanX: -4,
    bobY: -1,
    headTiltX: -4,
    headTiltY: -1,
    frontArmX: 4,
    frontArmY: -14,
    backArmX: -5,
    backArmY: -11,
    barrelLen: 3,
    barrelThick: 2,
    barrelAngle: 'up',
    stanceSpread: 4,
    squashX: 0.88,
    squashY: 1.1,
  },
  ko: {
    leanX: -6,
    bobY: 11,
    headTiltX: -7,
    headTiltY: 9,
    frontArmX: 2,
    frontArmY: -3,
    backArmX: -8,
    backArmY: -4,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 6,
    squashX: 1.25,
    squashY: 0.65,
  },
  // Attacker signature KO poses
  upper_crouch: {
    leanX: 2,
    bobY: 5,
    headTiltX: 2,
    headTiltY: 3,
    frontArmX: 5,
    frontArmY: -4,
    backArmX: -2,
    backArmY: -6,
    barrelLen: 5,
    barrelThick: 3,
    barrelAngle: 'up',
    stanceSpread: 5,
    squashX: 1.18,
    squashY: 0.78,
  },
  upper_jump: {
    leanX: 5,
    bobY: -5,
    headTiltX: 3,
    headTiltY: -4,
    frontArmX: 11,
    frontArmY: -22,
    backArmX: -3,
    backArmY: -7,
    barrelLen: 7,
    barrelThick: 3,
    barrelAngle: 'up',
    stanceSpread: 2,
    squashX: 0.86,
    squashY: 1.2,
  },
  upper_land: {
    leanX: 1,
    bobY: 2,
    headTiltX: 1,
    headTiltY: 0,
    frontArmX: 8,
    frontArmY: -14,
    backArmX: -2,
    backArmY: -8,
    barrelLen: 5,
    barrelThick: 3,
    barrelAngle: 'up',
    stanceSpread: 4,
    squashX: 1.06,
    squashY: 0.94,
  },
  sniper_kneel: {
    leanX: 3,
    bobY: 4,
    headTiltX: 3,
    headTiltY: 3,
    frontArmX: 16,
    frontArmY: -10,
    backArmX: 4,
    backArmY: -10,
    barrelLen: 12,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 6,
    squashX: 1.1,
    squashY: 0.86,
  },
  hook_left: {
    leanX: 4,
    bobY: 0,
    headTiltX: 2,
    headTiltY: 0,
    frontArmX: 14,
    frontArmY: -13,
    backArmX: -3,
    backArmY: -9,
    barrelLen: 6,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 5,
    squashX: 1.1,
    squashY: 0.94,
  },
  hook_right: {
    leanX: 5,
    bobY: -1,
    headTiltX: 3,
    headTiltY: 0,
    frontArmX: 15,
    frontArmY: -10,
    backArmX: 9,
    backArmY: -14,
    barrelLen: 7,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 6,
    squashX: 1.14,
    squashY: 0.92,
  },
  cool_turn: {
    leanX: -2,
    bobY: 0,
    headTiltX: -2,
    headTiltY: 0,
    frontArmX: -3,
    frontArmY: -4,
    backArmX: -6,
    backArmY: -5,
    barrelLen: 4,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 3,
    squashX: 0.98,
    squashY: 1.02,
  },
  // Victim dedicated KO sequence poses
  ko_chin_snap: {
    leanX: -6,
    bobY: -3,
    headTiltX: -6,
    headTiltY: -5,
    frontArmX: 5,
    frontArmY: -17,
    backArmX: -7,
    backArmY: -15,
    barrelLen: 3,
    barrelThick: 2,
    barrelAngle: 'up',
    stanceSpread: 5,
    squashX: 0.84,
    squashY: 1.18,
  },
  ko_air_up: {
    leanX: -4,
    bobY: -4,
    headTiltX: -5,
    headTiltY: -3,
    frontArmX: 6,
    frontArmY: -10,
    backArmX: -7,
    backArmY: -9,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 2,
    squashX: 0.9,
    squashY: 1.12,
  },
  ko_air_apex: {
    leanX: -3,
    bobY: 0,
    headTiltX: -6,
    headTiltY: 1,
    frontArmX: 5,
    frontArmY: -6,
    backArmX: -7,
    backArmY: -6,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 5,
    squashX: 1.15,
    squashY: 0.85,
  },
  ko_crumple: {
    leanX: -6,
    bobY: 3,
    headTiltX: 3,
    headTiltY: 4,
    frontArmX: 2,
    frontArmY: -8,
    backArmX: -3,
    backArmY: -7,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 4,
    squashX: 0.92,
    squashY: 0.9,
  },
  ko_stagger_l: {
    leanX: -5,
    bobY: 0,
    headTiltX: -5,
    headTiltY: -2,
    frontArmX: 6,
    frontArmY: -14,
    backArmX: -6,
    backArmY: -12,
    barrelLen: 3,
    barrelThick: 2,
    barrelAngle: 'up',
    stanceSpread: 5,
    squashX: 0.9,
    squashY: 1.06,
  },
  ko_stagger_r: {
    leanX: -3,
    bobY: 2,
    headTiltX: 3,
    headTiltY: 1,
    frontArmX: -2,
    frontArmY: -12,
    backArmX: 6,
    backArmY: -15,
    barrelLen: 3,
    barrelThick: 2,
    barrelAngle: 'up',
    stanceSpread: 6,
    squashX: 1.06,
    squashY: 0.94,
  },
  ko_kneel: {
    leanX: -2,
    bobY: 7,
    headTiltX: 3,
    headTiltY: 6,
    frontArmX: 4,
    frontArmY: -3,
    backArmX: -4,
    backArmY: -4,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 4,
    squashX: 1.08,
    squashY: 0.82,
  },
  ko_frozen: {
    leanX: -2,
    bobY: 0,
    headTiltX: -1,
    headTiltY: 1,
    frontArmX: 5,
    frontArmY: -7,
    backArmX: -2,
    backArmY: -7,
    barrelLen: 3,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 3,
    squashX: 0.98,
    squashY: 1.01,
  },
  ko_standing_ko: {
    leanX: -3,
    bobY: 0,
    headTiltX: -5,
    headTiltY: -4,
    frontArmX: 2,
    frontArmY: -3,
    backArmX: -4,
    backArmY: -4,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'low',
    stanceSpread: 3,
    squashX: 0.96,
    squashY: 1.04,
  },
  ko_spin_back: {
    leanX: 0,
    bobY: -2,
    headTiltX: 0,
    headTiltY: -2,
    frontArmX: -7,
    frontArmY: -12,
    backArmX: 7,
    backArmY: -10,
    barrelLen: 2,
    barrelThick: 2,
    barrelAngle: 'flat',
    stanceSpread: 4,
    squashX: 0.94,
    squashY: 1.04,
  },
  ko_down: {
    leanX: 0,
    bobY: 0,
    headTiltX: 0,
    headTiltY: 0,
    frontArmX: 0,
    frontArmY: 0,
    backArmX: 0,
    backArmY: 0,
    barrelLen: 0,
    barrelThick: 0,
    barrelAngle: 'flat',
    stanceSpread: 0,
    squashX: 1,
    squashY: 1,
  },
};

function pxRect(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  px: number,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(ox + x * px),
    Math.round(oy + y * px),
    Math.round(w * px),
    Math.round(h * px),
  );
}

function outlinedBox(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  px: number,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  ink: string,
  highlight?: string,
): void {
  pxRect(ctx, ox, oy, px, x - 1, y - 1, w + 2, h + 2, ink);
  pxRect(ctx, ox, oy, px, x, y, w, h, fill);
  if (highlight && w >= 2 && h >= 2) {
    pxRect(ctx, ox, oy, px, x, y, w, 1, highlight);
  }
}

export function drawKoProp(
  ctx: CanvasRenderingContext2D,
  kind: KoPropKind,
  x: number,
  y: number,
  rot: number,
  px = 3,
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  const ink = '#120d14';

  if (kind === 'spartan_helm') {
    outlinedBox(ctx, 0, 0, px, -4, -3, 8, 5, '#d97706', ink, '#fde68a');
    outlinedBox(ctx, 0, 0, px, -5, -7, 8, 4, '#991b1b', ink, '#f87171');
    pxRect(ctx, 0, 0, px, 0, -1, 3, 2, ink);
  } else if (kind === 'samurai_kasa') {
    outlinedBox(ctx, 0, 0, px, -7, -1, 14, 3, '#92400e', ink, '#fcd34d');
    outlinedBox(ctx, 0, 0, px, -4, -3, 8, 2, '#92400e', ink, '#fde68a');
  } else if (kind === 'king_crown') {
    outlinedBox(ctx, 0, 0, px, -4, -3, 8, 4, '#f5b82e', ink, '#fef08a');
    pxRect(ctx, 0, 0, px, -3, -5, 2, 2, '#f5b82e');
    pxRect(ctx, 0, 0, px, 1, -5, 2, 2, '#f5b82e');
    pxRect(ctx, 0, 0, px, -1, -1, 2, 1, '#dc2626');
  }
  ctx.restore();
}

function drawKoDownLayout(
  ctx: CanvasRenderingContext2D,
  px: number,
  pal: FighterPalette,
  spriteId: FighterSpriteId,
  flashWhite: boolean,
  headgearOff: boolean,
): void {
  const ink = flashWhite ? '#ffffff' : pal.ink;
  const skin = flashWhite ? '#ffffff' : pal.skin;
  const skinDark = flashWhite ? '#ffffff' : pal.skinDark;
  const hair = flashWhite ? '#ffffff' : pal.hair;
  const gear = flashWhite ? '#ffffff' : pal.gear;
  const gearHi = flashWhite ? '#ffffff' : pal.gearHi;
  const shorts = flashWhite ? '#ffffff' : pal.shorts;
  const trim = flashWhite ? '#ffffff' : pal.trim;
  const glove = flashWhite ? '#ffffff' : pal.glove;
  const gloveHi = flashWhite ? '#ffffff' : pal.gloveHi;
  const boots = flashWhite ? '#ffffff' : pal.boots;

  // Flat on the boxing canvas mat! Head on left (-11), torso center (-4), legs & boots right (+6..+13)
  // Legs & boots stretched out
  outlinedBox(ctx, 0, 0, px, 4, -5, 6, 3, skinDark, ink);
  outlinedBox(ctx, 0, 0, px, 9, -6, 4, 4, boots, ink, trim);
  outlinedBox(ctx, 0, 0, px, 5, -3, 5, 3, skin, ink);
  outlinedBox(ctx, 0, 0, px, 10, -4, 4, 3, boots, ink, trim);

  // Shorts / Lower outfit
  outlinedBox(ctx, 0, 0, px, 0, -6, 6, 5, shorts, ink, trim);

  // Torso lying flat on back
  const torsoCol = spriteId === 'spartan' ? gear : spriteId === 'samurai' || spriteId === 'philosopher' ? shorts : skin;
  outlinedBox(ctx, 0, 0, px, -7, -6, 8, 5, torsoCol, ink, spriteId === 'spartan' ? gearHi : undefined);

  // Arms sprawled limply
  outlinedBox(ctx, 0, 0, px, -5, -9, 4, 3, glove, ink, gloveHi);
  outlinedBox(ctx, 0, 0, px, -3, -2, 4, 3, glove, ink, gloveHi);

  // Head resting flat on mat with X-eyes!
  outlinedBox(ctx, 0, 0, px, -13, -6, 6, 5, skin, ink);
  pxRect(ctx, 0, 0, px, -13, -2, 6, 1, skinDark);
  // X knocked-out eye
  pxRect(ctx, 0, 0, px, -11, -5, 1, 1, ink);
  pxRect(ctx, 0, 0, px, -9, -5, 1, 1, ink);
  pxRect(ctx, 0, 0, px, -10, -4, 1, 1, ink);
  pxRect(ctx, 0, 0, px, -11, -3, 1, 1, ink);
  pxRect(ctx, 0, 0, px, -9, -3, 1, 1, ink);

  // Hair (headgear knocked off if boss prop detached!)
  if (spriteId === 'philosopher') {
    outlinedBox(ctx, 0, 0, px, -14, -7, 5, 2, hair, ink, '#ffffff');
    outlinedBox(ctx, 0, 0, px, -9, -7, 4, 2, hair, ink, '#ffffff');
  } else if (spriteId === 'player') {
    outlinedBox(ctx, 0, 0, px, -14, -7, 5, 2, hair, ink);
    pxRect(ctx, 0, 0, px, -13, -5, 2, 1, gear);
  } else if (!headgearOff) {
    outlinedBox(ctx, 0, 0, px, -14, -7, 5, 2, hair, ink);
  } else {
    pxRect(ctx, 0, 0, px, -13, -6, 2, 4, '#27202b');
  }
}

function drawKoAirLayout(
  ctx: CanvasRenderingContext2D,
  px: number,
  pal: FighterPalette,
  spriteId: FighterSpriteId,
  pose: 'ko_air_up' | 'ko_air_apex',
  flashWhite: boolean,
  headgearOff: boolean,
): void {
  const ink = flashWhite ? '#ffffff' : pal.ink;
  const skin = flashWhite ? '#ffffff' : pal.skin;
  const skinDark = flashWhite ? '#ffffff' : pal.skinDark;
  const hair = flashWhite ? '#ffffff' : pal.hair;
  const gear = flashWhite ? '#ffffff' : pal.gear;
  const gearHi = flashWhite ? '#ffffff' : pal.gearHi;
  const shorts = flashWhite ? '#ffffff' : pal.shorts;
  const trim = flashWhite ? '#ffffff' : pal.trim;
  const glove = flashWhite ? '#ffffff' : pal.glove;
  const gloveHi = flashWhite ? '#ffffff' : pal.gloveHi;
  const boots = flashWhite ? '#ffffff' : pal.boots;
  const torsoCol = spriteId === 'spartan' ? gear : spriteId === 'samurai' || spriteId === 'philosopher' ? shorts : skin;

  if (pose === 'ko_air_up') {
    // Shot upward: chest arched up, head snapped back, legs & arms dangling limply below!
    outlinedBox(ctx, 0, 0, px, -3, -6, 3, 5, skinDark, ink);
    outlinedBox(ctx, 0, 0, px, -4, -2, 4, 3, boots, ink, trim);
    outlinedBox(ctx, 0, 0, px, 1, -7, 3, 5, skin, ink);
    outlinedBox(ctx, 0, 0, px, 2, -3, 4, 3, boots, ink, trim);

    outlinedBox(ctx, 0, 0, px, -4, -11, 8, 5, shorts, ink, trim);
    outlinedBox(ctx, 0, 0, px, -5, -18, 8, 8, torsoCol, ink, spriteId === 'spartan' ? gearHi : undefined);

    // Dangling arms flailing outward
    outlinedBox(ctx, 0, 0, px, 4, -14, 4, 4, glove, ink, gloveHi);
    outlinedBox(ctx, 0, 0, px, -9, -15, 4, 4, glove, ink, gloveHi);

    // Head snapped violently backward (chin pointed skyward!)
    outlinedBox(ctx, 0, 0, px, -8, -24, 6, 6, skin, ink);
    pxRect(ctx, 0, 0, px, -8, -20, 6, 2, skinDark);
    // Wide shocked eye
    pxRect(ctx, 0, 0, px, -4, -22, 2, 2, '#ffffff');
    pxRect(ctx, 0, 0, px, -3, -22, 1, 1, ink);
    if (!headgearOff && spriteId === 'philosopher') {
      outlinedBox(ctx, 0, 0, px, -9, -25, 6, 3, hair, ink, '#ffffff');
    }
  } else {
    // Apex zero-G arch: torso horizontal belly-up, head drooping left, legs drooping right!
    outlinedBox(ctx, 0, 0, px, 5, -10, 5, 4, skinDark, ink);
    outlinedBox(ctx, 0, 0, px, 9, -7, 4, 4, boots, ink, trim);
    outlinedBox(ctx, 0, 0, px, 4, -8, 5, 3, skin, ink);

    outlinedBox(ctx, 0, 0, px, 0, -14, 6, 5, shorts, ink, trim);
    outlinedBox(ctx, 0, 0, px, -7, -15, 8, 6, torsoCol, ink, spriteId === 'spartan' ? gearHi : undefined);

    // Arms hanging straight down in slow motion!
    outlinedBox(ctx, 0, 0, px, -4, -8, 4, 4, glove, ink, gloveHi);
    outlinedBox(ctx, 0, 0, px, 1, -7, 4, 4, glove, ink, gloveHi);

    // Head drooping down on left side
    outlinedBox(ctx, 0, 0, px, -13, -12, 6, 6, skin, ink);
    pxRect(ctx, 0, 0, px, -11, -10, 2, 1, ink);
    if (!headgearOff && spriteId === 'philosopher') {
      outlinedBox(ctx, 0, 0, px, -14, -13, 5, 2, hair, ink, '#ffffff');
    }
  }
}

export function drawFighterSprite(
  ctx: CanvasRenderingContext2D,
  spriteId: FighterSpriteId,
  pose: FighterPose,
  centerX: number,
  footY: number,
  pixelSize: number,
  facingLeft: boolean,
  flashWhite = false,
  alpha = 1,
  angleRad = 0,
  groundShadowY?: number,
  headgearOff = false,
  scaleXMult = 1,
): void {
  const pal = PALETTES[spriteId];
  const cfg = POSES[pose];
  const isSpartan = spriteId === 'spartan';
  const isSamurai = spriteId === 'samurai';
  const isPhilosopher = spriteId === 'philosopher';
  const isKing = spriteId === 'king';
  const isRookie = spriteId === 'rookie';
  const isPlayer = spriteId === 'player';

  const shadowY = groundShadowY ?? footY;
  const airLift = Math.max(0, shadowY - footY);
  const shadowScale = Math.max(0.32, 1 - airLift / 160);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = `rgba(0, 0, 0, ${0.48 * shadowScale})`;
  const shadowBase = pose === 'ko_down' ? 24 : isKing || isSpartan ? 17 : 14;
  const shadowW = Math.round(shadowBase * pixelSize * shadowScale);
  ctx.fillRect(
    Math.round(centerX - shadowW / 2),
    Math.round(shadowY - pixelSize),
    shadowW,
    Math.round(pixelSize * 2.2),
  );
  ctx.restore();

  // Phase 2 hook: if a 64x64 sprite sheet PNG+JSON exists in public/sprites/, draw it directly!
  if (!flashWhite && tryDrawSheetFrame(ctx, spriteId, pose, centerX, footY, facingLeft, alpha)) {
    return;
  }

  // Dedicated non-spinning KO layouts!
  if (pose === 'ko_down' || pose === 'ko_air_up' || pose === 'ko_air_apex') {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(centerX), Math.round(footY));
    if (facingLeft) ctx.scale(-1, 1);
    if (pose === 'ko_down') {
      drawKoDownLayout(ctx, pixelSize, pal, spriteId, flashWhite, headgearOff);
    } else {
      drawKoAirLayout(ctx, pixelSize, pal, spriteId, pose, flashWhite, headgearOff);
    }
    ctx.restore();
    return;
  }

  const ink = flashWhite ? '#ffffff' : pal.ink;
  const skin = flashWhite ? '#ffffff' : pal.skin;
  const skinDark = flashWhite ? '#ffffff' : pal.skinDark;
  const hair = flashWhite ? '#ffffff' : pal.hair;
  const gear = flashWhite ? '#ffffff' : pal.gear;
  const gearHi = flashWhite ? '#ffffff' : pal.gearHi;
  const shorts = flashWhite ? '#ffffff' : pal.shorts;
  const trim = flashWhite ? '#ffffff' : pal.trim;
  const glove = flashWhite ? '#ffffff' : pal.glove;
  const gloveHi = flashWhite ? '#ffffff' : pal.gloveHi;
  const steel = flashWhite ? '#ffffff' : pal.steel;
  const steelHi = flashWhite ? '#ffffff' : pal.steelHi;
  const boots = flashWhite ? '#ffffff' : pal.boots;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.translate(Math.round(centerX), Math.round(footY));
  if (angleRad !== 0) {
    ctx.translate(0, -11 * pixelSize);
    ctx.rotate(angleRad);
    ctx.translate(0, 11 * pixelSize);
  }
  if (facingLeft) ctx.scale(-1, 1);
  ctx.scale(cfg.squashX * scaleXMult, cfg.squashY);

  const px = pixelSize;
  const ox = cfg.leanX * px;
  const oy = cfg.bobY * px;

  const torsoW = isKing ? 9 : isSpartan ? 8 : 7;
  const torsoH = isKing ? 9 : 8;
  const torsoX = -Math.floor(torsoW / 2);
  const torsoY = -15;

  // Flowing Cape behind Spartan or Magnum King!
  if (isSpartan || isKing) {
    const wave = pose === 'idle_b' || pose === 'jab' || pose === 'cross' ? 1 : 0;
    outlinedBox(ctx, ox, oy, px, torsoX - 5 - wave, torsoY + 1, 5, 11, shorts, ink, trim);
  }

  // 1. Legs & Boots
  const legSpread = cfg.stanceSpread;
  outlinedBox(ctx, ox, oy, px, -legSpread - 2, -6, 3, 4, skinDark, ink);
  outlinedBox(ctx, ox, oy, px, -legSpread - 2, -3, 4, 3, boots, ink, trim);
  outlinedBox(ctx, ox, oy, px, legSpread - 1, -6, 3, 4, skin, ink);
  outlinedBox(ctx, ox, oy, px, legSpread - 1, -3, 4, 3, boots, ink, trim);

  // 2. Rear Arm
  if (isPhilosopher) {
    outlinedBox(ctx, ox, oy, px, cfg.backArmX - 1, cfg.backArmY - 1, 3, 3, skin, ink, gearHi);
  } else {
    outlinedBox(ctx, ox, oy, px, cfg.backArmX - 2, cfg.backArmY - 2, 4, 4, glove, ink, gloveHi);
  }

  // 3. Lower Outfit (Shorts / Hakama / Toga)
  if (isSamurai || isPhilosopher) {
    outlinedBox(ctx, ox, oy, px, torsoX - 2, -9, torsoW + 4, 6, shorts, ink, trim);
  } else {
    outlinedBox(ctx, ox, oy, px, torsoX - 1, -9, torsoW + 2, 4, shorts, ink, trim);
    pxRect(ctx, ox, oy, px, torsoX, -9, torsoW, 1, trim);
  }

  // 4. Torso
  if (isSamurai) {
    outlinedBox(ctx, ox, oy, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, steel);
    pxRect(ctx, ox, oy, px, torsoX, torsoY + 3, torsoW, 2, gear); // crimson obi sash
  } else if (isPhilosopher) {
    outlinedBox(ctx, ox, oy, px, torsoX, torsoY, torsoW, torsoH, shorts, ink, trim);
    // Diagonal draped toga sash
    pxRect(ctx, ox, oy, px, torsoX, torsoY, 3, 3, skin);
    pxRect(ctx, ox, oy, px, torsoX + 2, torsoY + 2, torsoW - 2, 2, trim);
  } else if (isSpartan) {
    // Bronze cuirass
    outlinedBox(ctx, ox, oy, px, torsoX, torsoY, torsoW, torsoH, gear, ink, gearHi);
    pxRect(ctx, ox, oy, px, torsoX + 1, torsoY + 4, torsoW - 2, 2, skinDark);
  } else {
    outlinedBox(ctx, ox, oy, px, torsoX, torsoY, torsoW, torsoH, skin, ink);
    pxRect(ctx, ox, oy, px, torsoX, torsoY + torsoH - 2, torsoW, 2, skinDark);
    pxRect(ctx, ox, oy, px, torsoX + torsoW - 2, torsoY, 2, torsoH, skinDark);
    if (isKing) {
      outlinedBox(ctx, ox, oy, px, torsoX - 2, torsoY - 1, 3, 3, gear, ink, gearHi);
    }
  }

  // 5. Head & Signature Genre Headgear!
  const hx = -3 + cfg.headTiltX;
  const hy = torsoY - 7 + cfg.headTiltY;
  const headW = isKing ? 7 : 6;
  outlinedBox(ctx, ox, oy, px, hx, hy, headW, 6, skin, ink);
  pxRect(ctx, ox, oy, px, hx, hy + 4, headW, 2, skinDark);

  if (isSpartan && !headgearOff) {
    // Corinthian bronze helmet + tall red crest plume!
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 1, headW + 2, 6, gear, ink, gearHi);
    pxRect(ctx, ox, oy, px, hx + 3, hy + 2, 3, 2, ink); // T-visor slit
    outlinedBox(ctx, ox, oy, px, hx - 2, hy - 5, headW + 2, 4, hair, ink, '#f87171');
  } else if (isSamurai && !headgearOff) {
    // Iconic wide woven straw Kasa hat!
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 3, 1, 1, ink);
    outlinedBox(ctx, ox, oy, px, hx - 4, hy - 1, headW + 8, 3, hair, ink, '#fcd34d');
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 3, headW + 2, 2, hair, ink, '#fde68a');
  } else if (isPhilosopher) {
    // Wise white hair + flowing white beard!
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 1, ink);
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 2, headW + 2, 3, hair, ink, '#ffffff');
    outlinedBox(ctx, ox, oy, px, hx + 1, hy + 4, headW, 4, hair, ink, '#ffffff');
  } else if (isKing && !headgearOff) {
    // Eyes + tall Golden Championship Crown!
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 2, ink);
    pxRect(ctx, ox, oy, px, hx + headW - 4, hy + 2, 1, 2, ink);
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 4, headW + 2, 4, gear, ink, gearHi);
    pxRect(ctx, ox, oy, px, hx + 1, hy - 2, 2, 1, '#dc2626'); // crown ruby
  } else {
    if (pose === 'ko_spin_back') {
      // Back of head during whirlwind hook spin!
      outlinedBox(ctx, ox, oy, px, hx - 1, hy - 2, headW + 2, 6, hair, ink);
      if (isPlayer) {
        pxRect(ctx, ox, oy, px, hx - 1, hy + 1, headW + 2, 1, gear);
      }
    } else if (pose === 'ko_chin_snap' || pose === 'ko_frozen' || pose === 'ko_standing_ko') {
      // Knocked-out blank/X eyes while chin is snapped skyward!
      if (pose === 'ko_standing_ko') {
        pxRect(ctx, ox, oy, px, hx + headW - 3, hy + 1, 2, 2, '#ffffff');
        pxRect(ctx, ox, oy, px, hx + headW - 3, hy + 1, 1, 1, ink);
        pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 1, ink);
        pxRect(ctx, ox, oy, px, hx - 1, hy + 1, 1, 2, '#38bdf8'); // sweat drop
      } else {
        pxRect(ctx, ox, oy, px, hx + headW - 3, hy + 2, 2, 2, '#ffffff');
        pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 1, ink);
        if (pose === 'ko_frozen') {
          pxRect(ctx, ox, oy, px, hx - 1, hy + 1, 1, 2, '#38bdf8');
        }
      }
    } else {
      pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 2, ink);
      pxRect(ctx, ox, oy, px, hx + headW - 4, hy + 2, 1, 2, ink);
    }
    if (pose !== 'ko_spin_back') {
      if (isPlayer) {
        outlinedBox(ctx, ox, oy, px, hx - 1, hy - 2, headW + 2, 3, hair, ink);
        pxRect(ctx, ox, oy, px, hx, hy + 1, headW, 1, gear);
        const tailWave = pose === 'idle_b' || pose === 'jab' || pose === 'cross' ? 1 : 0;
        outlinedBox(ctx, ox, oy, px, hx - 4, hy + 1 + tailWave, 4, 2, gear, ink, gearHi);
      } else if (isRookie) {
        outlinedBox(ctx, ox, oy, px, hx - 1, hy - 1, headW + 2, 3, gear, ink, gearHi);
        pxRect(ctx, ox, oy, px, hx - 1, hy + 1, 2, 4, gear);
      }
    }
  }

  // 6. Signature Weapon / Bare-Hand / Gun-Glove!
  const armStartX = torsoX + torsoW - 1;
  const armStartY = torsoY + 2;
  const gloveX = cfg.frontArmX;
  const gloveY = cfg.frontArmY;

  if (gloveX - armStartX > 2) {
    outlinedBox(
      ctx,
      ox,
      oy,
      px,
      armStartX,
      Math.min(armStartY, gloveY + 1),
      gloveX - armStartX + 1,
      3,
      skin,
      ink,
    );
  }

  if (isSpartan) {
    // Long Bronze Spear + Circular Hoplon Shield!
    const spearLen = pose === 'jab' || pose === 'cross' ? 16 : 11;
    outlinedBox(ctx, ox, oy, px, gloveX - 3, gloveY, spearLen, 2, '#78350f', ink);
    outlinedBox(ctx, ox, oy, px, gloveX + spearLen - 3, gloveY - 1, 4, 3, steel, ink, steelHi);
    // Hoplon Shield
    const shieldX = pose === 'guard' ? gloveX + 2 : gloveX - 1;
    const shieldY = pose === 'guard' ? torsoY - 3 : torsoY;
    outlinedBox(ctx, ox, oy, px, shieldX, shieldY, 4, 11, gear, ink, gearHi);
    pxRect(ctx, ox, oy, px, shieldX + 1, shieldY + 4, 2, 3, '#991b1b');
  } else if (isSamurai) {
    // Katana! Sheathed during guard/windup, gleaming drawn steel blade during slashes!
    if (
      pose === 'guard' ||
      pose === 'windup' ||
      pose === 'idle_a' ||
      pose === 'idle_b' ||
      pose === 'upper_crouch'
    ) {
      outlinedBox(ctx, ox, oy, px, -3, torsoY + 5, 11, 2, '#111827', ink, gear);
      outlinedBox(ctx, ox, oy, px, gloveX - 2, gloveY, 3, 3, glove, ink, gloveHi);
    } else if (pose === 'upper' || pose === 'upper_jump' || pose === 'upper_land') {
      // Sky Cleave upward blade!
      outlinedBox(ctx, ox, oy, px, gloveX, gloveY - 12, 3, 13, steel, ink, steelHi);
      outlinedBox(ctx, ox, oy, px, gloveX - 1, gloveY, 4, 3, glove, ink, gear);
    } else {
      // Horizontal Iaido Flash blade!
      outlinedBox(ctx, ox, oy, px, gloveX + 2, gloveY, 15, 2, steel, ink, steelHi);
      outlinedBox(ctx, ox, oy, px, gloveX - 1, gloveY - 1, 4, 4, glove, ink, gear);
    }
  } else if (isPhilosopher) {
    // Bare-hand martial arts palm with subtle qi glow!
    outlinedBox(ctx, ox, oy, px, gloveX - 1, gloveY - 1, 4, 4, skin, ink, gearHi);
    if (pose !== 'idle_a' && pose !== 'idle_b') {
      pxRect(ctx, ox, oy, px, gloveX + 3, gloveY - 1, 2, 4, gear);
    }
  } else {
    // Gun-Glove Boxers (Player / Rookie / Magnum King)
    const gw = isKing ? 6 : 5;
    const gh = isKing ? 5 : 4;
    outlinedBox(ctx, ox, oy, px, gloveX - 1, gloveY - 1, gw, gh, glove, ink, gloveHi);

    if (cfg.barrelAngle === 'up') {
      outlinedBox(
        ctx,
        ox,
        oy,
        px,
        gloveX + 1,
        gloveY - cfg.barrelLen - 1,
        cfg.barrelThick,
        cfg.barrelLen,
        steel,
        ink,
        steelHi,
      );
    } else {
      const bLen = isKing ? cfg.barrelLen + 2 : cfg.barrelLen;
      outlinedBox(
        ctx,
        ox,
        oy,
        px,
        gloveX + gw - 1,
        gloveY,
        bLen,
        cfg.barrelThick,
        steel,
        ink,
        steelHi,
      );
      pxRect(ctx, ox, oy, px, gloveX + gw - 1 + bLen - 1, gloveY, 1, cfg.barrelThick, gearHi);
    }

    if (pose === 'guard') {
      outlinedBox(ctx, ox, oy, px, gloveX + 3, torsoY - 4, 3, 12, steel, ink, steelHi);
    }
  }

  ctx.restore();
}

export function moveIconSvg(moveId: string, color: string): string {
  const s = (rects: string) =>
    `<svg class="px-icon" viewBox="0 0 12 12" width="18" height="18" shape-rendering="crispEdges">${rects}</svg>`;
  switch (moveId) {
    case 'jab':
      return s(
        `<rect x="1" y="3" width="9" height="3" fill="${color}"/>` +
          `<rect x="8" y="3" width="3" height="2" fill="#f8fafc"/>` +
          `<rect x="2" y="6" width="3" height="4" fill="#94a3b8"/>`,
      );
    case 'cross':
      return s(
        `<rect x="0" y="5" width="12" height="2" fill="${color}"/>` +
          `<rect x="4" y="3" width="4" height="2" fill="#f8fafc"/>` +
          `<rect x="1" y="7" width="3" height="3" fill="#64748b"/>`,
      );
    case 'upper':
      return s(
        `<rect x="1" y="7" width="4" height="3" fill="#92400e"/>` +
          `<rect x="3" y="5" width="6" height="3" fill="${color}"/>` +
          `<rect x="6" y="2" width="4" height="3" fill="#e2e8f0"/>`,
      );
    case 'hook':
      return s(
        `<rect x="1" y="4" width="8" height="3" fill="${color}"/>` +
          `<rect x="5" y="7" width="2" height="4" fill="#e2e8f0"/>` +
          `<rect x="10" y="3" width="2" height="1" fill="#fef08a"/>` +
          `<rect x="10" y="5" width="2" height="1" fill="#fef08a"/>` +
          `<rect x="10" y="7" width="2" height="1" fill="#fef08a"/>`,
      );
    case 'slip':
      return s(
        `<rect x="2" y="2" width="3" height="7" fill="${color}"/>` +
          `<rect x="7" y="4" width="3" height="6" fill="${color}"/>`,
      );
    case 'step_in':
      return s(
        `<rect x="1" y="5" width="7" height="2" fill="${color}"/>` +
          `<rect x="6" y="3" width="2" height="6" fill="${color}"/>` +
          `<rect x="8" y="4" width="2" height="4" fill="${color}"/>`,
      );
    case 'backstep':
      return s(
        `<rect x="4" y="5" width="7" height="2" fill="${color}"/>` +
          `<rect x="4" y="3" width="2" height="6" fill="${color}"/>` +
          `<rect x="2" y="4" width="2" height="4" fill="${color}"/>`,
      );
    case 'spear_thrust':
      return s(
        `<rect x="0" y="5" width="8" height="2" fill="#b45309"/>` +
          `<rect x="7" y="4" width="3" height="4" fill="${color}"/>` +
          `<rect x="10" y="5" width="2" height="2" fill="#ffffff"/>`,
      );
    case 'phalanx_march':
    case 'shield_bash':
      return s(
        `<rect x="2" y="1" width="8" height="8" fill="${color}"/>` +
          `<rect x="3" y="9" width="6" height="2" fill="${color}"/>` +
          `<rect x="5" y="3" width="2" height="5" fill="#991b1b"/>`,
      );
    case 'iaido_stance':
      return s(
        `<rect x="1" y="7" width="10" height="2" fill="#334155"/>` +
          `<rect x="2" y="6" width="3" height="4" fill="${color}"/>` +
          `<rect x="7" y="2" width="2" height="4" fill="#fef08a"/>`,
      );
    case 'iaido_slash':
      return s(
        `<rect x="0" y="5" width="12" height="2" fill="#ffffff"/>` +
          `<rect x="2" y="4" width="8" height="1" fill="${color}"/>` +
          `<rect x="2" y="7" width="8" height="1" fill="${color}"/>`,
      );
    case 'iaido_cleave':
      return s(
        `<rect x="5" y="0" width="2" height="12" fill="#ffffff"/>` +
          `<rect x="3" y="2" width="2" height="8" fill="${color}"/>` +
          `<rect x="7" y="2" width="2" height="8" fill="${color}"/>`,
      );
    case 'palm_strike':
    case 'dialectic_flurry':
      return s(
        `<rect x="3" y="3" width="6" height="6" fill="${color}"/>` +
          `<rect x="2" y="5" width="2" height="3" fill="${color}"/>` +
          `<rect x="9" y="2" width="2" height="8" fill="#ffffff"/>`,
      );
    case 'flow_step':
      return s(
        `<rect x="2" y="3" width="6" height="2" fill="${color}"/>` +
          `<rect x="4" y="5" width="6" height="2" fill="#ffffff"/>` +
          `<rect x="2" y="7" width="6" height="2" fill="${color}"/>`,
      );
    case 'magnum_rush':
      return s(
        `<rect x="1" y="2" width="10" height="3" fill="${color}"/>` +
          `<rect x="1" y="7" width="10" height="3" fill="${color}"/>` +
          `<rect x="9" y="2" width="3" height="2" fill="#ffffff"/>` +
          `<rect x="9" y="7" width="3" height="2" fill="#ffffff"/>`,
      );
    default:
      return s(
        `<rect x="2" y="2" width="8" height="6" fill="${color}"/>` +
          `<rect x="3" y="8" width="6" height="2" fill="${color}"/>`,
      );
  }
}
