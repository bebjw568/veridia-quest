import type {
  AreaId,
  BossEntity,
  BossType,
  DialogueState,
  DungeonId,
  ItemGetState,
  ItemId,
  PlayerState,
  WorldFlags,
} from '../types/game.ts';
import {
  DUNGEON_GRID_COLS,
  DUNGEON_GRID_ROWS,
  HUD_HEIGHT,
  OVERWORLD_COLS,
  OVERWORLD_ROWS,
  TILE_SIZE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from '../types/game.ts';
import { PALETTE } from './palette.ts';
import { drawPixelText, drawPixelTextCentered, wrapPixelText } from './pixelArt.ts';
import { drawItemIconSprite } from './sprites.ts';
import type { SpriteBank } from './sprites.ts';

const BOSS_TITLES: Record<BossType, string> = {
  sylvarok: 'SYLVAROK - FOREST SENTINEL',
  cryolux: 'CRYOLUX - ABYSSAL LEVIATHAN',
  ignis: 'IGNIS REX - MAGMA COLOSSUS',
  malakor: 'MALAKOR - LORD OF ECHOES',
};

const MINIMAP_COLORS: Record<DungeonId, string> = {
  roots: '#2f8254',
  tides: '#2f6aa8',
  ember: '#a8422f',
  citadel: '#694fa8',
};

export function drawTopHud(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  player: PlayerState,
  area: AreaId,
  dungeonId: DungeonId,
  dungeonRoomX: number,
  dungeonRoomY: number,
  flags: WorldFlags,
  time: number,
): void {
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW_WIDTH, HUD_HEIGHT);
  ctx.fillStyle = PALETTE.hudFrameLight;
  ctx.fillRect(0, HUD_HEIGHT - 2, VIEW_WIDTH, 1);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, HUD_HEIGHT - 1, VIEW_WIDTH, 1);

  // --- Minimap (x=4..38, y=4..27) ---
  ctx.fillStyle = '#070c10';
  ctx.fillRect(4, 4, 34, 23);
  ctx.strokeStyle = PALETTE.hudFrame;
  ctx.lineWidth = 1;
  ctx.strokeRect(3.5, 3.5, 35, 24);

  const pulseOn = Math.floor(time * 4) % 2 === 0;
  if (area === 'dungeon') {
    const visited = flags.visitedDungeonRooms[dungeonId] ?? [];
    for (let ry = 0; ry < DUNGEON_GRID_ROWS; ry++) {
      for (let rx = 0; rx < DUNGEON_GRID_COLS; rx++) {
        const key = `${rx},${ry}`;
        const isCurrent = rx === dungeonRoomX && ry === dungeonRoomY;
        const isVisited = visited.includes(key);
        const mx = 6 + rx * 10;
        const my = 6 + ry * 7;
        if (isVisited || isCurrent || (rx === 1 && ry === 0)) {
          ctx.fillStyle = isCurrent
            ? pulseOn ? PALETTE.emeraldLight : PALETTE.goldLight
            : isVisited ? MINIMAP_COLORS[dungeonId] : '#291f2e';
          ctx.fillRect(mx, my, 9, 6);
          if (rx === 1 && ry === 0 && !flags.defeatedBosses.includes(dungeonId)) {
            ctx.fillStyle = PALETTE.heartRed;
            ctx.fillRect(mx + 3, my + 2, 3, 2);
          }
        }
      }
    }
  } else {
    // 9-biome Overworld minimap
    ctx.fillStyle = '#2d6334';
    ctx.fillRect(5, 5, 32, 21);
    ctx.fillStyle = '#2e72ad'; // Coast SW
    ctx.fillRect(5, 19, 10, 7);
    ctx.fillStyle = '#e0c784';
    ctx.fillRect(10, 18, 6, 3);
    ctx.fillStyle = '#733829'; // Ashen Ridge E
    ctx.fillRect(27, 11, 10, 8);
    ctx.fillStyle = '#4e4782'; // Citadel N
    ctx.fillRect(17, 5, 9, 5);
    const px = area === 'shop' ? 37 * TILE_SIZE : player.x;
    const py = area === 'shop' ? 25 * TILE_SIZE : player.y;
    const dotX = 5 + Math.max(0, Math.min(30, Math.floor((px / (OVERWORLD_COLS * TILE_SIZE)) * 31)));
    const dotY = 5 + Math.max(0, Math.min(19, Math.floor((py / (OVERWORLD_ROWS * TILE_SIZE)) * 20)));
    ctx.fillStyle = pulseOn ? PALETTE.goldLight : PALETTE.white;
    ctx.fillRect(dotX, dotY, 2, 2);
  }

  // --- Vertical Magic Meter (x=42..49) ---
  ctx.fillStyle = '#090e12';
  ctx.fillRect(42, 4, 8, 23);
  ctx.strokeStyle = PALETTE.hudFrameLight;
  ctx.strokeRect(42.5, 4.5, 7, 22);
  const magicH = Math.round((Math.max(0, player.magic) / Math.max(1, player.maxMagic)) * 18);
  ctx.fillStyle = PALETTE.magicBar;
  ctx.fillRect(44, 24 - magicH, 4, magicH);
  ctx.fillStyle = PALETTE.magicLight;
  ctx.fillRect(44, 24 - magicH, 1, magicH);

  // --- Slots: [A] Sword, [B] Tool, [S] Shield (x=54..122) ---
  drawSlotBox(ctx, 54, 6, 20, 20, 'A', PALETTE.goldLight);
  ctx.drawImage(sprites.items.swordIcons[player.swordTier], 60, 12);

  drawSlotBox(ctx, 77, 6, 20, 20, 'B', '#8cc4ff');
  if (player.equippedItem) {
    drawItemIconSprite(ctx, sprites, player.equippedItem, 81, 10);
  } else {
    drawPixelText(ctx, '-', 85, 13, '#4f5c63');
  }

  drawSlotBox(ctx, 100, 6, 20, 20, 'S', player.shieldActive ? PALETTE.emeraldLight : '#9bb0a0');
  ctx.drawImage(player.shieldTier === 2 ? sprites.items.shieldMirror : sprites.items.shieldOak, 106, 12);

  // --- Counters & 3 Crest Sockets (x=125..238) ---
  ctx.drawImage(sprites.items.rupeeGreen, 125, 6);
  drawPixelText(ctx, String(player.rupees).padStart(3, '0'), 135, 7, PALETTE.white);

  ctx.drawImage(sprites.items.smallKey, 125, 17);
  drawPixelText(ctx, String(player.keys), 135, 19, player.keys > 0 ? PALETTE.goldLight : PALETTE.white);
  if (player.hasBossKey) {
    ctx.drawImage(sprites.items.bossKey, 144, 17);
  }

  ctx.drawImage(sprites.items.bomb[0], 159, 5);
  drawPixelText(
    ctx,
    String(player.bombs).padStart(2, '0'),
    170,
    7,
    player.unlockedItems.includes('bombs') ? PALETTE.white : '#4a5459',
  );

  ctx.drawImage(sprites.items.arrow.up, 162, 17);
  drawPixelText(
    ctx,
    String(player.arrows).padStart(2, '0'),
    170,
    19,
    player.unlockedItems.includes('bow') ? PALETTE.white : '#4a5459',
  );

  // 3 Elemental Crest Medallions
  const crestColors: { id: 'roots' | 'tides' | 'ember'; c: string }[] = [
    { id: 'roots', c: PALETTE.emeraldMid },
    { id: 'tides', c: PALETTE.sapphireMid },
    { id: 'ember', c: PALETTE.rubyMid },
  ];
  drawPixelText(ctx, 'CRS', 188, 5, '#8fa399');
  crestColors.forEach((cr, i) => {
    const owned = player.crests.includes(cr.id);
    const cx = 188 + i * 9;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(cx, 13, 7, 7);
    ctx.strokeStyle = owned ? PALETTE.goldLight : '#394542';
    ctx.strokeRect(cx + 0.5, 13.5, 6, 6);
    ctx.fillStyle = owned ? cr.c : '#1c2421';
    ctx.fillRect(cx + 1, 14, 5, 5);
    if (owned) {
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(cx + 2, 15, 2, 1);
    }
  });

  // Equipped item index pip strip (up to 6 tools)
  const itemOrder: ItemId[] = ['boomerang', 'bombs', 'bow', 'hookshot', 'lantern', 'fire_rod'];
  itemOrder.forEach((id, i) => {
    const owned = player.unlockedItems.includes(id);
    const active = player.equippedItem === id;
    ctx.fillStyle = active ? PALETTE.goldLight : owned ? PALETTE.hudFrameLight : '#242b2e';
    ctx.fillRect(188 + i * 4.5, 23, 3, 3);
  });

  // --- Hearts (- LIFE -) (up to 10 hearts = 2 rows of 5) ---
  drawPixelTextCentered(ctx, '- LIFE -', 268, 4, PALETTE.heartLight);
  const totalHearts = Math.ceil(player.maxHp / 2);
  for (let i = 0; i < totalHearts; i++) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    const hx = 236 + col * 14;
    const hy = 13 + row * 9;
    const heartVal = player.hp - i * 2;
    const spr =
      heartVal >= 2
        ? sprites.items.heartFull
        : heartVal === 1
          ? sprites.items.heartHalf
          : sprites.items.heartEmpty;
    ctx.drawImage(spr, hx, hy);
  }
}

function drawSlotBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  accent: string,
): void {
  ctx.fillStyle = '#090c0f';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hudFrameLight;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(x + 1, y - 4, 8, 8);
  drawPixelText(ctx, label, x + 2, y - 3, accent);
}

export function drawDialogueBox(
  ctx: CanvasRenderingContext2D,
  dialogue: DialogueState,
  time: number,
): void {
  const bx = 8;
  const by = VIEW_HEIGHT - 60;
  const bw = VIEW_WIDTH - 16;
  const bh = 54;

  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fillRect(bx + 2, by + 2, bw, bh);
  ctx.fillStyle = PALETTE.dialogBorder;
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
  ctx.fillStyle = PALETTE.dialogBg;
  ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
  ctx.fillStyle = PALETTE.dialogBgInner;
  ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

  if (dialogue.speaker) {
    const tagW = Math.max(54, dialogue.speaker.length * 6 + 10);
    ctx.fillStyle = PALETTE.dialogBorder;
    ctx.fillRect(bx + 8, by - 9, tagW, 12);
    ctx.fillStyle = PALETTE.dialogBg;
    ctx.fillRect(bx + 9, by - 8, tagW - 2, 10);
    drawPixelText(ctx, dialogue.speaker, bx + 14, by - 6, PALETTE.goldLight, PALETTE.ink);
  }

  const fullPage = dialogue.pages[dialogue.pageIndex] ?? '';
  const shown = fullPage.slice(0, dialogue.charIndex);
  const lines = wrapPixelText(shown, 47);

  for (let i = 0; i < Math.min(3, lines.length); i++) {
    drawPixelText(ctx, lines[i], bx + 10, by + 10 + i * 12, PALETTE.white, PALETTE.ink);
  }

  if (dialogue.charIndex >= fullPage.length) {
    const bob = Math.floor(time * 5) % 2;
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(bx + bw - 16, by + bh - 11 + bob, 6, 2);
    ctx.fillRect(bx + bw - 15, by + bh - 9 + bob, 4, 2);
    ctx.fillRect(bx + bw - 14, by + bh - 7 + bob, 2, 1);
  }
}

export function drawItemGetBanner(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  itemGet: ItemGetState,
): void {
  const bx = 22;
  const by = VIEW_HEIGHT - 72;
  const bw = VIEW_WIDTH - 44;
  const bh = 58;

  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.fillRect(bx + 2, by + 2, bw, bh);
  ctx.fillStyle = PALETTE.emeraldLight;
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = PALETTE.dialogBg;
  ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);

  ctx.fillStyle = '#0c1626';
  ctx.fillRect(bx + 10, by + 14, 26, 26);
  ctx.strokeStyle = PALETTE.goldLight;
  ctx.strokeRect(bx + 10.5, by + 14.5, 25, 25);
  drawItemIconSprite(ctx, sprites, itemGet.icon, bx + 17, by + 21);

  drawPixelText(ctx, itemGet.title, bx + 44, by + 10, PALETTE.goldLight, PALETTE.ink);
  const lines = wrapPixelText(itemGet.description, 35);
  for (let i = 0; i < Math.min(2, lines.length); i++) {
    drawPixelText(ctx, lines[i], bx + 44, by + 24 + i * 11, PALETTE.white, PALETTE.ink);
  }
  drawPixelText(ctx, '[ENTER/Z] CONTINUE', bx + bw - 116, by + bh - 12, '#82c5ff');
}

export function drawBossBar(ctx: CanvasRenderingContext2D, boss: BossEntity): void {
  if (!boss.engaged || boss.defeated) return;
  const bx = 48;
  const by = VIEW_HEIGHT - 22;
  const bw = 224;
  const bh = 10;

  ctx.fillStyle = 'rgba(0,0,0,0.78)';
  ctx.fillRect(bx - 2, by - 11, bw + 4, bh + 14);
  drawPixelTextCentered(ctx, BOSS_TITLES[boss.bossType], VIEW_WIDTH / 2, by - 9, PALETTE.goldLight, PALETTE.ink);

  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  ctx.fillStyle = '#1f161b';
  ctx.fillRect(bx, by, bw, bh);

  const ratio = Math.max(0, boss.hp / boss.maxHp);
  const fillW = Math.round(bw * ratio);
  ctx.fillStyle =
    boss.bossType === 'malakor'
      ? boss.phase === 3 ? '#ff3d6e' : '#a852ff'
      : boss.phase === 3 ? '#f03e4d' : boss.phase === 2 ? '#e69f25' : PALETTE.emeraldMid;
  ctx.fillRect(bx, by, fillW, bh);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(bx, by, fillW, 3);
}

export function drawGameOverOverlay(
  ctx: CanvasRenderingContext2D,
  selectedOption: number,
  time: number,
): void {
  ctx.fillStyle = 'rgba(20, 8, 10, 0.84)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  drawPixelTextCentered(ctx, 'GAME OVER', VIEW_WIDTH / 2, 74, '#ff6e7a', PALETTE.ink, 3);
  drawPixelTextCentered(ctx, 'ECHOES FALL SILENT...', VIEW_WIDTH / 2, 108, PALETTE.cream, PALETTE.ink, 1);

  const opts = ['CONTINUE FROM SAVE', 'NEW QUEST'];
  opts.forEach((label, idx) => {
    const sel = selectedOption === idx;
    const y = 148 + idx * 20;
    drawPixelTextCentered(ctx, label, VIEW_WIDTH / 2, y, sel ? PALETTE.goldLight : PALETTE.white, PALETTE.ink, 1);
    if (sel && Math.floor(time * 4) % 2 === 0) {
      ctx.fillStyle = PALETTE.goldLight;
      ctx.fillRect(82, y + 1, 5, 5);
    }
  });
}

export function drawVictoryOverlay(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  player: PlayerState,
  flags: WorldFlags,
  totalChests: number,
  totalLore: number,
  selectedOption: number,
  time: number,
): void {
  ctx.fillStyle = 'rgba(8, 20, 18, 0.9)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, VIEW_WIDTH - 28, VIEW_HEIGHT - 28);
  ctx.strokeStyle = PALETTE.emeraldMid;
  ctx.lineWidth = 1;
  ctx.strokeRect(18, 18, VIEW_WIDTH - 36, VIEW_HEIGHT - 36);

  const bob = Math.sin(time * 3) * 2;
  ctx.drawImage(sprites.items.crestRoots, VIEW_WIDTH / 2 - 22, Math.round(26 + bob));
  ctx.drawImage(sprites.items.crestTides, VIEW_WIDTH / 2 - 6, Math.round(22 + bob));
  ctx.drawImage(sprites.items.crestEmber, VIEW_WIDTH / 2 + 10, Math.round(26 + bob));

  drawPixelTextCentered(ctx, 'LEGEND COMPLETE!', VIEW_WIDTH / 2, 46, PALETTE.goldLight, PALETTE.ink, 2);
  drawPixelTextCentered(
    ctx,
    'MALAKOR IS VANQUISHED. DAWN RETURNS.',
    VIEW_WIDTH / 2,
    68,
    PALETTE.emeraldLight,
    PALETTE.ink,
    1,
  );

  const mins = Math.floor(flags.playTimeSeconds / 60);
  const secs = Math.floor(flags.playTimeSeconds % 60);
  const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const stats = [
    `TIME:       ${timeStr}`,
    `DUNGEONS:   ${flags.defeatedBosses.length} / 4`,
    `HEARTS:     ${player.hp / 2} / ${player.maxHp / 2}`,
    `TREASURES:  ${flags.openedChests.length} / ${totalChests}`,
    `LORE FOUND: ${flags.discoveredLore.length} / ${totalLore}`,
    `FOES SLAIN: ${flags.enemiesDefeated}`,
  ];
  stats.forEach((line, i) => {
    drawPixelText(ctx, line, 96, 88 + i * 12, PALETTE.white, PALETTE.ink);
  });

  const opts = ['KEEP EXPLORING', 'NEW QUEST'];
  opts.forEach((label, idx) => {
    const sel = selectedOption === idx;
    const y = 186 + idx * 18;
    drawPixelTextCentered(ctx, label, VIEW_WIDTH / 2, y, sel ? PALETTE.goldLight : PALETTE.white, PALETTE.ink, 1);
    if (sel && Math.floor(time * 4) % 2 === 0) {
      ctx.fillStyle = PALETTE.emeraldLight;
      ctx.fillRect(92, y + 1, 5, 5);
    }
  });
}
