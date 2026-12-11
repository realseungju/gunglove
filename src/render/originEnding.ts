import { drawFighterSprite } from './sprites';

export function drawOriginEnding(canvas: HTMLCanvasElement, handoff: boolean): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const center = Math.round(width / 2);
  const feet = height - 22;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#151424';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#302940';
  for (const y of [48, 64, 82]) ctx.fillRect(16, y, width - 32, 2);
  ctx.fillRect(16, feet + 3, width - 32, 4);

  const gap = handoff ? 62 : 83;
  drawFighterSprite(ctx, 'player', 'idle_a', center - gap, feet, 3.2, false);
  drawFighterSprite(ctx, 'origin', handoff ? 'jab' : 'idle_b', center + gap, feet, 3.2, true);
  if (!handoff) return;

  const handoffX = center - 13;
  const handoffY = feet - 53;
  ctx.fillStyle = '#100d1c';
  ctx.fillRect(handoffX, handoffY, 25, 15);
  ctx.fillStyle = '#a78bfa';
  ctx.fillRect(handoffX + 4, handoffY + 3, 17, 9);
  ctx.fillStyle = '#e9d5ff';
  ctx.fillRect(handoffX + 4, handoffY + 3, 17, 2);
  ctx.fillStyle = '#7c3aed';
  ctx.fillRect(handoffX + 8, handoffY + 9, 13, 3);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(handoffX + 7, handoffY + 6, 3, 3);
}
