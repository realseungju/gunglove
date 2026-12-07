import type { FighterSpriteId } from '../game/types';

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
  | 'ko';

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
): void {
  const pal = PALETTES[spriteId];
  const cfg = POSES[pose];
  const isSpartan = spriteId === 'spartan';
  const isSamurai = spriteId === 'samurai';
  const isPhilosopher = spriteId === 'philosopher';
  const isKing = spriteId === 'king';
  const isRookie = spriteId === 'rookie';
  const isPlayer = spriteId === 'player';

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

  const shadowY = groundShadowY ?? footY;
  const airLift = Math.max(0, shadowY - footY);
  const shadowScale = Math.max(0.35, 1 - airLift / 160);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.48 * shadowScale})`;
  const shadowW = Math.round((isKing || isSpartan ? 17 : 14) * pixelSize * shadowScale);
  ctx.fillRect(
    Math.round(centerX - shadowW / 2),
    Math.round(shadowY - pixelSize),
    shadowW,
    Math.round(pixelSize * 2.2),
  );

  ctx.translate(Math.round(centerX), Math.round(footY));
  if (angleRad !== 0) {
    ctx.translate(0, -11 * pixelSize);
    ctx.rotate(angleRad);
    ctx.translate(0, 11 * pixelSize);
  }
  if (facingLeft) ctx.scale(-1, 1);
  ctx.scale(cfg.squashX, cfg.squashY);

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

  if (isSpartan) {
    // Corinthian bronze helmet + tall red crest plume!
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 1, headW + 2, 6, gear, ink, gearHi);
    pxRect(ctx, ox, oy, px, hx + 3, hy + 2, 3, 2, ink); // T-visor slit
    outlinedBox(ctx, ox, oy, px, hx - 2, hy - 5, headW + 2, 4, hair, ink, '#f87171');
  } else if (isSamurai) {
    // Iconic wide woven straw Kasa hat!
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 3, 1, 1, ink);
    outlinedBox(ctx, ox, oy, px, hx - 4, hy - 1, headW + 8, 3, hair, ink, '#fcd34d');
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 3, headW + 2, 2, hair, ink, '#fde68a');
  } else if (isPhilosopher) {
    // Wise white hair + flowing white beard!
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 1, ink);
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 2, headW + 2, 3, hair, ink, '#ffffff');
    outlinedBox(ctx, ox, oy, px, hx + 1, hy + 4, headW, 4, hair, ink, '#ffffff');
  } else if (isKing) {
    // Eyes + tall Golden Championship Crown!
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 2, ink);
    pxRect(ctx, ox, oy, px, hx + headW - 4, hy + 2, 1, 2, ink);
    outlinedBox(ctx, ox, oy, px, hx - 1, hy - 4, headW + 2, 4, gear, ink, gearHi);
    pxRect(ctx, ox, oy, px, hx + 1, hy - 2, 2, 1, '#dc2626'); // crown ruby
  } else {
    pxRect(ctx, ox, oy, px, hx + headW - 2, hy + 2, 1, 2, ink);
    pxRect(ctx, ox, oy, px, hx + headW - 4, hy + 2, 1, 2, ink);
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
    if (pose === 'guard' || pose === 'windup' || pose === 'idle_a' || pose === 'idle_b') {
      outlinedBox(ctx, ox, oy, px, -3, torsoY + 5, 11, 2, '#111827', ink, gear);
      outlinedBox(ctx, ox, oy, px, gloveX - 2, gloveY, 3, 3, glove, ink, gloveHi);
    } else if (pose === 'upper') {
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
