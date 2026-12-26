import type { StoryVisionState } from '../types/game.ts';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../types/game.ts';
import { PALETTE } from './palette.ts';
import { drawPixelText, drawPixelTextCentered, wrapPixelText } from './pixelArt.ts';
import type { SpriteBank } from './sprites.ts';

export const INTRO_TOTAL_DURATION = 21.5;

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 73 + 17) % VIEW_WIDTH,
  y: (i * 41 + 11) % 150,
  spd: 0.8 + (i % 4) * 0.45,
}));

function drawStars(ctx: CanvasRenderingContext2D, time: number, maxY = 140): void {
  for (const s of STARS) {
    if (s.y > maxY) continue;
    const twinkle = Math.sin(time * s.spd + s.x) > -0.2;
    ctx.fillStyle = twinkle ? PALETTE.white : '#687996';
    ctx.fillRect(s.x, s.y, s.spd > 1.7 ? 2 : 1, 1);
  }
}

function drawCrestShard(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, hi: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size * 0.85, cy + size * 0.7);
  ctx.lineTo(cx - size * 0.85, cy + size * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hi;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size + 2);
  ctx.lineTo(cx + size * 0.35, cy + size * 0.25);
  ctx.lineTo(cx - size * 0.35, cy + size * 0.25);
  ctx.closePath();
  ctx.fill();
}

function drawParallaxHills(ctx: CanvasRenderingContext2D, t: number, dark: boolean): void {
  // Distant mountain ridge
  ctx.fillStyle = dark ? '#18142b' : '#3a6658';
  ctx.beginPath();
  ctx.moveTo(0, 178);
  for (let x = 0; x <= VIEW_WIDTH; x += 32) {
    const h = 112 + Math.sin((x + t * 5) * 0.025) * 20 + Math.cos(x * 0.04) * 10;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Mid rolling hills
  ctx.fillStyle = dark ? '#110d1f' : '#2f7a3c';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  for (let x = 0; x <= VIEW_WIDTH; x += 24) {
    const h = 152 + Math.sin((x + t * 14) * 0.03) * 14;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.lineTo(0, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Foreground grass ledge
  ctx.fillStyle = dark ? '#0a0714' : '#22592c';
  ctx.fillRect(0, 184, VIEW_WIDTH, 72);
}

/**
 * 5-act animated pixel-art intro cutscene (auto-advances into Title Splash at 21.5s).
 */
export function drawIntroCutscene(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  t: number,
  soundHook?: { lightning?: () => void },
): void {
  // Act 1: 0.0 - 3.2s — Cartridge Studio Splash
  if (t < 3.2) {
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawStars(ctx, t, 250);

    // Emerald comet streak
    const p = Math.min(1, t / 1.4);
    const cometX = Math.round(VIEW_WIDTH * p);
    const cometY = Math.round(118 - Math.sin(p * Math.PI) * 32);
    if (p < 0.95) {
      const grad = ctx.createLinearGradient(cometX - 50, cometY, cometX, cometY);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, PALETTE.emeraldLight);
      ctx.fillStyle = grad;
      ctx.fillRect(cometX - 50, cometY - 2, 50, 4);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(cometX - 2, cometY - 3, 6, 6);
    }

    const alpha = Math.max(0, Math.min(1, (t - 0.8) / 0.8));
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprites.items.crestRoots, VIEW_WIDTH / 2 - 22, 92);
    ctx.drawImage(sprites.items.crestTides, VIEW_WIDTH / 2 - 6, 86);
    ctx.drawImage(sprites.items.crestEmber, VIEW_WIDTH / 2 + 10, 92);
    drawPixelTextCentered(ctx, 'VERIDIA LEGENDS', VIEW_WIDTH / 2, 118, PALETTE.goldLight, PALETTE.ink, 2);
    drawPixelTextCentered(ctx, 'PRESENTS', VIEW_WIDTH / 2, 142, PALETTE.emeraldLight, PALETTE.ink, 1);
    ctx.globalAlpha = 1;
  }
  // Act 2: 3.2 - 9.0s — The Three Spirits & Uniting of the Crests
  else if (t < 9.0) {
    const lt = t - 3.2;
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, '#102845');
    sky.addColorStop(0.55, '#2b6a8a');
    sky.addColorStop(1, '#e8c170');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    drawStars(ctx, t, 80);

    // Drifting clouds
    ctx.fillStyle = 'rgba(255, 248, 224, 0.55)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 96 + lt * 12) % 380) - 40;
      const cy = 28 + (i % 2) * 24;
      ctx.fillRect(Math.round(cx), cy, 42, 8);
      ctx.fillRect(Math.round(cx + 8), cy - 5, 24, 6);
    }

    drawParallaxHills(ctx, lt, false);

    // Three golden-elemental shards spiraling into center emblem
    const converge = Math.min(1, lt / 3.8);
    const orbitR = (1 - converge) * 78;
    const spin = lt * 2.4;
    const centerX = VIEW_WIDTH / 2;
    const centerY = 92;

    const shards: [number, string, string][] = [
      [0, PALETTE.emeraldMid, PALETTE.emeraldLight],
      [(Math.PI * 2) / 3, PALETTE.sapphireMid, PALETTE.sapphireLight],
      [(Math.PI * 4) / 3, PALETTE.rubyMid, PALETTE.rubyLight],
    ];
    for (const [offset, c, hi] of shards) {
      const sx = centerX + Math.cos(spin + offset) * orbitR;
      const sy = centerY + Math.sin(spin + offset) * (orbitR * 0.55);
      drawCrestShard(ctx, sx, sy, 14, c, hi);
    }

    // Center radiant glow once united
    if (converge > 0.7) {
      const g = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, 54);
      g.addColorStop(0, 'rgba(255, 245, 180, 0.55)');
      g.addColorStop(1, 'rgba(255, 245, 180, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(centerX - 54, centerY - 54, 108, 108);
    }

    // Story letterbox bar
    ctx.fillStyle = 'rgba(8, 12, 18, 0.85)';
    ctx.fillRect(0, 198, VIEW_WIDTH, 58);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, 198, VIEW_WIDTH, 1);
    drawPixelTextCentered(ctx, 'IN AGES PAST, THREE ELEMENTAL CRESTS', VIEW_WIDTH / 2, 210, PALETTE.white, PALETTE.ink);
    drawPixelTextCentered(ctx, 'SHIELDED THE REALM OF VERIDIA IN HARMONY.', VIEW_WIDTH / 2, 224, PALETTE.emeraldLight, PALETTE.ink);
  }
  // Act 3: 9.0 - 15.5s — Malakor's Shadow & Citadel Rising
  else if (t < 15.5) {
    const lt = t - 9.0;
    const flash = (lt > 0.8 && lt < 0.96) || (lt > 3.1 && lt < 3.24);
    if (lt > 0.79 && lt < 0.82) soundHook?.lightning?.();

    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, flash ? '#6a4c8f' : '#140c24');
    sky.addColorStop(0.6, flash ? '#a66ab8' : '#361538');
    sky.addColorStop(1, '#5e1a28');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Rising Citadel of Echoes silhouette
    const rise = Math.min(1, lt / 3.0);
    const baseY = Math.round(188 - rise * 48);
    ctx.fillStyle = '#090612';
    ctx.fillRect(128, baseY, 64, 96);
    ctx.fillRect(114, baseY + 24, 92, 80);
    ctx.fillRect(148, baseY - 36, 24, 42);
    ctx.beginPath();
    ctx.moveTo(160, baseY - 62);
    ctx.lineTo(148, baseY - 34);
    ctx.lineTo(172, baseY - 34);
    ctx.closePath();
    ctx.fill();
    // Glowing spire eye windows
    ctx.fillStyle = '#ff3d57';
    ctx.fillRect(156, baseY - 22, 3, 6);
    ctx.fillRect(161, baseY - 22, 3, 6);
    ctx.fillRect(140, baseY + 14, 6, 10);
    ctx.fillRect(174, baseY + 14, 6, 10);

    // Jagged lightning bolt
    if (flash) {
      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(86, 0);
      ctx.lineTo(74, 44);
      ctx.lineTo(92, 72);
      ctx.lineTo(70, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(238, 0);
      ctx.lineTo(250, 38);
      ctx.lineTo(230, 82);
      ctx.lineTo(246, 134);
      ctx.stroke();
    }

    // 3 dark comets shooting outward to Forest, Coast, Volcano
    const cp = Math.min(1, Math.max(0, (lt - 2.0) / 3.0));
    if (cp > 0) {
      ctx.fillStyle = PALETTE.emeraldLight;
      ctx.fillRect(Math.round(160 - cp * 130), Math.round(baseY - 20 + cp * 90), 5, 5);
      ctx.fillStyle = PALETTE.sapphireLight;
      ctx.fillRect(Math.round(160 - cp * 80), Math.round(baseY - 16 + cp * 135), 5, 5);
      ctx.fillStyle = PALETTE.torchOrange;
      ctx.fillRect(Math.round(160 + cp * 135), Math.round(baseY - 18 + cp * 98), 5, 5);
    }

    // Glowing red eyes of Malakor looming faintly above
    ctx.globalAlpha = Math.min(0.85, lt / 2.2);
    ctx.fillStyle = '#ff384c';
    ctx.fillRect(136, 36, 14, 4);
    ctx.fillRect(170, 36, 14, 4);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(141, 37, 4, 2);
    ctx.fillRect(175, 37, 4, 2);
    ctx.globalAlpha = 1;

    ctx.fillStyle = 'rgba(10, 6, 16, 0.88)';
    ctx.fillRect(0, 198, VIEW_WIDTH, 58);
    ctx.fillStyle = PALETTE.rubyMid;
    ctx.fillRect(0, 198, VIEW_WIDTH, 1);
    drawPixelTextCentered(ctx, 'UNTIL MALAKOR, LORD OF ECHOES, AWOKE', VIEW_WIDTH / 2, 210, PALETTE.rubyLight, PALETTE.ink);
    drawPixelTextCentered(ctx, 'AND SCATTERED THEM ACROSS THREE TEMPLES.', VIEW_WIDTH / 2, 224, PALETTE.white, PALETTE.ink);
  }
  // Act 4: 15.5 - 21.5s — Awakening of the Ranger at Sunrise
  else {
    const lt = t - 15.5;
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, '#1e4273');
    sky.addColorStop(0.55, '#d67847');
    sky.addColorStop(1, '#ffe494');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Rising sun disc
    const sunY = Math.round(145 - lt * 8);
    ctx.fillStyle = '#fff5bd';
    ctx.beginPath();
    ctx.arc(VIEW_WIDTH / 2, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    drawParallaxHills(ctx, lt * 0.4, false);

    // Hero Rowan lifting the blade at hill crest (scaled 2x)
    ctx.drawImage(sprites.heroItemGet, VIEW_WIDTH / 2 - 16, 134, 32, 32);
    ctx.drawImage(sprites.swords[3].up, VIEW_WIDTH / 2 - 6, 108, 12, 28);

    // Light gleam pulse on raised sword
    const pulse = 0.5 + 0.5 * Math.sin(t * 10);
    ctx.fillStyle = `rgba(128, 255, 190, ${pulse * 0.6})`;
    ctx.fillRect(VIEW_WIDTH / 2 - 10, 104, 20, 4);

    // Drifting leaves
    ctx.fillStyle = '#92db63';
    for (let i = 0; i < 8; i++) {
      const lx = ((i * 53 + lt * 38) % (VIEW_WIDTH + 20)) - 10;
      const ly = 32 + ((i * 37 + Math.sin(lt * 2 + i) * 18) % 150);
      ctx.fillRect(Math.round(lx), Math.round(ly), 3, 2);
    }

    ctx.fillStyle = 'rgba(10, 16, 14, 0.85)';
    ctx.fillRect(0, 198, VIEW_WIDTH, 58);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, 198, VIEW_WIDTH, 1);
    drawPixelTextCentered(ctx, 'NOW, YOUNG RANGER ROWAN OF VERDANT VILLAGE', VIEW_WIDTH / 2, 210, PALETTE.goldLight, PALETTE.ink);
    drawPixelTextCentered(ctx, 'MUST RECLAIM THE CRESTS BEFORE NIGHT FALLS.', VIEW_WIDTH / 2, 224, PALETTE.white, PALETTE.ink);

    // Soft white flash fade into Title Splash on final 0.7s
    if (lt > 5.3) {
      const fa = Math.min(1, (lt - 5.3) / 0.7);
      ctx.fillStyle = `rgba(255, 255, 240, ${fa})`;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }
  }

  // Subtle corner Skip prompt
  drawPixelText(ctx, 'PRESS ANY KEY TO SKIP', VIEW_WIDTH - 134, 8, PALETTE.cream, PALETTE.ink);
}

/**
 * Iconic Animated Title Splash Screen with parallax horizon, soaring birds,
 * floating dust, and Master Emerald Blade dropping through the logo!
 */
export function drawAnimatedTitleSplash(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  hasSave: boolean,
  selectedOption: number,
  splashTime: number,
): void {
  // Golden-blue twilight ALTTP sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, 164);
  sky.addColorStop(0, '#132a4f');
  sky.addColorStop(0.52, '#2d6fa3');
  sky.addColorStop(1, '#7fc2d9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawStars(ctx, splashTime, 56);

  // Distant drifting pixel clouds
  ctx.fillStyle = 'rgba(248, 244, 232, 0.72)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 98 + splashTime * (7 + i * 2)) % 390) - 50;
    const cy = 22 + (i % 2) * 28;
    ctx.fillRect(Math.round(cx), cy, 46, 9);
    ctx.fillRect(Math.round(cx + 10), cy - 5, 26, 6);
  }

  // Distant mountain + Citadel spire silhouette
  drawParallaxHills(ctx, splashTime * 0.5, false);
  ctx.fillStyle = '#2d4a57';
  ctx.fillRect(244, 96, 22, 46);
  ctx.beginPath();
  ctx.moveTo(255, 76);
  ctx.lineTo(245, 97);
  ctx.lineTo(265, 97);
  ctx.closePath();
  ctx.fill();

  // Shimmering foreground lake strip
  ctx.fillStyle = '#2678bf';
  ctx.fillRect(0, 168, VIEW_WIDTH, 22);
  ctx.fillStyle = '#8ad4ff';
  for (let i = 0; i < 8; i++) {
    const rx = ((i * 44 + splashTime * 16) % 340) - 10;
    ctx.fillRect(Math.round(rx), 172 + (i % 3) * 5, 16, 1);
  }

  // Soaring pixel birds
  ctx.fillStyle = PALETTE.ink;
  for (let i = 0; i < 3; i++) {
    const bx = ((i * 110 + splashTime * 24) % 350) - 20;
    const by = 48 + i * 14 + Math.sin(splashTime * 4 + i) * 3;
    const flap = Math.floor(splashTime * 7 + i) % 2 === 0;
    ctx.fillRect(Math.round(bx), Math.round(by), 2, 1);
    ctx.fillRect(Math.round(bx - 2), Math.round(by + (flap ? -1 : 1)), 2, 1);
    ctx.fillRect(Math.round(bx + 2), Math.round(by + (flap ? -1 : 1)), 2, 1);
  }

  // Sword drop impact animation (0.0 - 0.55s)
  const dropProgress = Math.min(1, splashTime / 0.35);
  const swordY = Math.round(-60 + dropProgress * 78);
  const shakeY = splashTime > 0.35 && splashTime < 0.55 ? Math.sin(splashTime * 90) * 3 : 0;

  ctx.save();
  ctx.translate(0, shakeY);

  // Ornamental Crest Shield backing behind title
  ctx.fillStyle = 'rgba(12, 22, 18, 0.88)';
  ctx.fillRect(26, 30, 268, 92);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(27, 31, 266, 90);
  ctx.strokeStyle = PALETTE.emeraldMid;
  ctx.lineWidth = 1;
  ctx.strokeRect(31, 35, 258, 82);

  // Vertical Master Emerald Blade piercing behind the wordmark
  ctx.drawImage(sprites.swords[3].down, VIEW_WIDTH / 2 - 9, swordY, 18, 42);

  // 3 Elemental Crests gleaming cleanly above the title wordmark
  ctx.drawImage(sprites.items.crestRoots, VIEW_WIDTH / 2 - 42, 37);
  ctx.drawImage(sprites.items.crestTides, VIEW_WIDTH / 2 - 6, 35);
  ctx.drawImage(sprites.items.crestEmber, VIEW_WIDTH / 2 + 30, 37);

  // Title typography
  drawPixelTextCentered(ctx, 'VERIDIA', VIEW_WIDTH / 2, 56, PALETTE.goldLight, PALETTE.ink, 3);
  drawPixelTextCentered(ctx, 'ECHOES OF THE EMERALD CREST', VIEW_WIDTH / 2, 86, PALETTE.emeraldLight, PALETTE.ink, 1);
  drawPixelTextCentered(ctx, 'FOUR TEMPLES * LEGENDS EDITION', VIEW_WIDTH / 2, 100, PALETTE.cream, PALETTE.ink, 1);
  ctx.restore();

  // Impact white flash right as sword strikes
  if (splashTime >= 0.34 && splashTime < 0.48) {
    const a = 1 - (splashTime - 0.34) / 0.14;
    ctx.fillStyle = `rgba(255, 255, 235, ${a * 0.7})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  // Menu options (NEW QUEST / CONTINUE QUEST / WATCH INTRO)
  const options = hasSave
    ? ['NEW QUEST', 'CONTINUE QUEST', 'WATCH INTRO']
    : ['BEGIN QUEST', 'WATCH INTRO'];
  const boxH = options.length * 16 + 14;
  const my = 148;
  ctx.fillStyle = 'rgba(10, 18, 16, 0.9)';
  ctx.fillRect(74, my, 172, boxH);
  ctx.strokeStyle = PALETTE.hudFrameLight;
  ctx.lineWidth = 1;
  ctx.strokeRect(74.5, my + 0.5, 171, boxH - 1);

  const pulse = Math.floor(splashTime * 4) % 2 === 0;
  options.forEach((label, idx) => {
    const isSel = selectedOption === idx;
    const ly = my + 9 + idx * 16;
    drawPixelTextCentered(
      ctx,
      label,
      VIEW_WIDTH / 2,
      ly,
      isSel ? PALETTE.goldLight : PALETTE.white,
      PALETTE.ink,
      1,
    );
    if (isSel && pulse) {
      ctx.fillStyle = PALETTE.emeraldLight;
      ctx.fillRect(88, ly + 1, 5, 5);
    }
  });

  drawPixelTextCentered(ctx, 'PRESS ENTER, Z, OR CLICK PLAY', VIEW_WIDTH / 2, 224, PALETTE.goldLight, PALETTE.ink, 1);
  drawPixelTextCentered(ctx, 'WASD  Z:SWORD  X:ITEM  C:DASH  SHIFT:SHIELD', VIEW_WIDTH / 2, 238, PALETTE.cream, PALETTE.ink, 1);
}

/**
 * Dramatic Story Vision Interlude triggered upon claiming Crests or unsealing the Citadel.
 */
export function drawStoryVision(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  vision: StoryVisionState,
  time: number,
): void {
  const accentHex =
    vision.accent === 'emerald'
      ? PALETTE.emeraldLight
      : vision.accent === 'sapphire'
        ? PALETTE.sapphireLight
        : vision.accent === 'ruby'
          ? PALETTE.rubyLight
          : PALETTE.goldLight;

  ctx.fillStyle = 'rgba(6, 10, 18, 0.9)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawStars(ctx, time, 220);

  const bob = Math.sin(time * 3) * 3;
  const cx = VIEW_WIDTH / 2;
  const cy = 78 + bob;

  // Radiant halo
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
  grad.addColorStop(0, accentHex + '66');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - 56, cy - 56, 112, 112);

  if (vision.icon === 'crest_roots' || vision.icon === 'emerald_crest') {
    ctx.drawImage(sprites.items.crestRoots, cx - 18, cy - 18, 36, 36);
  } else if (vision.icon === 'crest_tides') {
    ctx.drawImage(sprites.items.crestTides, cx - 18, cy - 18, 36, 36);
  } else if (vision.icon === 'crest_ember') {
    ctx.drawImage(sprites.items.crestEmber, cx - 18, cy - 18, 36, 36);
  } else {
    ctx.drawImage(sprites.items.crestRoots, cx - 34, cy - 10, 24, 24);
    ctx.drawImage(sprites.items.crestTides, cx - 12, cy - 22, 24, 24);
    ctx.drawImage(sprites.items.crestEmber, cx + 10, cy - 10, 24, 24);
  }

  drawPixelTextCentered(ctx, vision.title, cx, 128, accentHex, PALETTE.ink, 1);

  const page = vision.pages[vision.pageIndex] ?? '';
  const shown = page.slice(0, vision.charIndex);
  const lines = wrapPixelText(shown, 42);

  ctx.fillStyle = 'rgba(14, 24, 42, 0.9)';
  ctx.fillRect(18, 148, VIEW_WIDTH - 36, 78);
  ctx.strokeStyle = accentHex;
  ctx.strokeRect(18.5, 148.5, VIEW_WIDTH - 37, 77);

  for (let i = 0; i < Math.min(4, lines.length); i++) {
    drawPixelTextCentered(ctx, lines[i], cx, 160 + i * 13, PALETTE.white, PALETTE.ink, 1);
  }

  if (vision.charIndex >= page.length) {
    drawPixelTextCentered(ctx, '[ENTER / Z] CONTINUE', cx, 236, PALETTE.goldLight, PALETTE.ink, 1);
  }
}
