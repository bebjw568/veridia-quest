import type { AreaId, DungeonId, ProjectileEntity } from '../types/game.ts';
import { PLAYFIELD_HEIGHT, TILE_SIZE, TileType, VIEW_WIDTH } from '../types/game.ts';
import { DUNGEON_BIOMES, PALETTE } from './palette.ts';
import { createCanvas } from './pixelArt.ts';

export class AtmosphereRenderer {
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private motes: { x: number; y: number; vx: number; vy: number; size: number; phase: number }[] = [];

  constructor() {
    const [c, ctx] = createCanvas(VIEW_WIDTH, PLAYFIELD_HEIGHT);
    this.lightCanvas = c;
    this.lightCtx = ctx;
    for (let i = 0; i < 24; i++) {
      this.motes.push({
        x: Math.random() * VIEW_WIDTH,
        y: Math.random() * PLAYFIELD_HEIGHT,
        vx: -8 + Math.random() * 16,
        vy: -12 + Math.random() * 18,
        size: Math.random() < 0.35 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  /**
   * Context-aware auto-tiling edge rounding & 3/4 depth drop shadows over rendered tiles.
   * Eliminates hard blocky edges between grass, dirt paths, sand, water, and lava.
   */
  drawAutoTileEdges(
    ctx: CanvasRenderingContext2D,
    getTile: (c: number, r: number) => TileType,
    startCol: number,
    endCol: number,
    startRow: number,
    endRow: number,
    area: AreaId,
    time: number,
  ): void {
    const foamShift = Math.floor(time * 4) % 2;
    const isGrassLike = (t: TileType) =>
      t === TileType.GRASS || t === TileType.GRASS_FLOWERS || t === TileType.BUSH || t === TileType.BUSH_CUT;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = getTile(c, r);
        const px = c * TILE_SIZE;
        const py = r * TILE_SIZE;

        // Soft grass lip overhanging dirt path / sand / ruins
        if (t === TileType.DIRT_PATH || t === TileType.SAND || t === TileType.RUINS_FLOOR) {
          if (isGrassLike(getTile(c, r - 1))) {
            ctx.fillStyle = PALETTE.grassDark;
            ctx.fillRect(px, py, 16, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.14)';
            ctx.fillRect(px, py + 2, 16, 1);
          }
          if (isGrassLike(getTile(c, r + 1))) {
            ctx.fillStyle = PALETTE.grassDark;
            ctx.fillRect(px, py + 14, 16, 2);
          }
          if (isGrassLike(getTile(c - 1, r))) {
            ctx.fillStyle = PALETTE.grassDark;
            ctx.fillRect(px, py, 2, 16);
          }
          if (isGrassLike(getTile(c + 1, r))) {
            ctx.fillStyle = PALETTE.grassDark;
            ctx.fillRect(px + 14, py, 2, 16);
          }
        }

        // Animated shoreline foam where water meets land
        if (t === TileType.WATER || t === TileType.SHALLOW_WATER) {
          const n = getTile(c, r - 1);
          const s = getTile(c, r + 1);
          const w = getTile(c - 1, r);
          const e = getTile(c + 1, r);
          ctx.fillStyle = 'rgba(224, 247, 255, 0.7)';
          if (n !== TileType.WATER && n !== TileType.SHALLOW_WATER && n !== TileType.BRIDGE) {
            ctx.fillRect(px, py + foamShift, 16, 1);
          }
          if (s !== TileType.WATER && s !== TileType.SHALLOW_WATER && s !== TileType.BRIDGE) {
            ctx.fillRect(px, py + 14 - foamShift, 16, 1);
          }
          if (w !== TileType.WATER && w !== TileType.SHALLOW_WATER && w !== TileType.BRIDGE) {
            ctx.fillRect(px + foamShift, py, 1, 16);
          }
          if (e !== TileType.WATER && e !== TileType.SHALLOW_WATER && e !== TileType.BRIDGE) {
            ctx.fillRect(px + 14 - foamShift, py, 1, 16);
          }
        }

        // Glowing rim where volcanic ground meets lava
        if (t === TileType.LAVA) {
          if (getTile(c, r - 1) !== TileType.LAVA) {
            ctx.fillStyle = PALETTE.volcDark;
            ctx.fillRect(px, py, 16, 2);
          }
        }

        // Soft 3/4 wall/cliff/building drop shadows onto walkable floor south of them
        if (area === 'overworld') {
          const north = getTile(c, r - 1);
          if (
            (north === TileType.CLIFF ||
              north === TileType.HOUSE_WALL ||
              north === TileType.HOUSE_WINDOW ||
              north === TileType.HOUSE_DOOR ||
              north === TileType.SHOP_DOOR) &&
            t !== TileType.CLIFF &&
            t !== TileType.HOUSE_WALL
          ) {
            ctx.fillStyle = 'rgba(10, 16, 12, 0.24)';
            ctx.fillRect(px, py, 16, 5);
          }
        } else if (area === 'dungeon') {
          // Classic ALTTP interior wall depth shadow along south-facing walls
          if (r === 2 && c >= 2 && c <= 17 && t !== TileType.DUNGEON_WALL && t !== TileType.PIT) {
            ctx.fillStyle = 'rgba(5, 8, 16, 0.36)';
            ctx.fillRect(px, py, 16, 4);
            ctx.fillStyle = 'rgba(5, 8, 16, 0.16)';
            ctx.fillRect(px, py + 4, 16, 3);
          }
        }
      }
    }
  }

  /**
   * Draws soft additive glow halos over torches, braziers, lava, crystals, springs, and altars.
   */
  drawGlowHalos(
    ctx: CanvasRenderingContext2D,
    getTile: (c: number, r: number) => TileType,
    startCol: number,
    endCol: number,
    startRow: number,
    endRow: number,
    projectiles: ProjectileEntity[],
    time: number,
  ): void {
    const prev = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    const flicker = 0.85 + Math.sin(time * 9.5) * 0.15;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = getTile(c, r);
        let color = '';
        let radius = 22;
        if (t === TileType.TORCH_WALL || t === TileType.SHOP_TORCH || t === TileType.BRAZIER_LIT) {
          color = 'rgba(255, 160, 50, 0.22)';
          radius = 28 * flicker;
        } else if (t === TileType.HEALING_SPRING) {
          color = 'rgba(80, 255, 220, 0.18)';
          radius = 24;
        } else if (t === TileType.EMERALD_ALTAR || t === TileType.CREST_ALTAR_ROOTS || t === TileType.MASTER_PEDESTAL) {
          color = 'rgba(60, 255, 140, 0.26)';
          radius = 30 * flicker;
        } else if (t === TileType.CREST_ALTAR_TIDES) {
          color = 'rgba(60, 175, 255, 0.26)';
          radius = 30 * flicker;
        } else if (t === TileType.CREST_ALTAR_EMBER) {
          color = 'rgba(255, 80, 90, 0.26)';
          radius = 30 * flicker;
        } else if (t === TileType.LAVA) {
          color = 'rgba(255, 100, 30, 0.13)';
          radius = 22;
        } else if (t === TileType.CRYSTAL_BLUE) {
          color = 'rgba(70, 160, 255, 0.18)';
          radius = 18;
        } else if (t === TileType.CRYSTAL_GOLD) {
          color = 'rgba(255, 215, 70, 0.2)';
          radius = 20;
        }
        if (color) {
          const cx = c * TILE_SIZE + 8;
          const cy = r * TILE_SIZE + 8;
          const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
          grad.addColorStop(0, color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        }
      }
    }

    for (const pr of projectiles) {
      if (!pr.active) continue;
      if (pr.kind === 'fireball' || pr.kind === 'sword_beam' || pr.kind === 'dark_orb') {
        const radius = pr.kind === 'fireball' ? 22 : 16;
        const col =
          pr.kind === 'fireball'
            ? 'rgba(255, 130, 40, 0.35)'
            : pr.kind === 'sword_beam'
              ? 'rgba(100, 255, 175, 0.35)'
              : 'rgba(190, 80, 255, 0.3)';
        const grad = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, radius);
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(pr.x - radius, pr.y - radius, radius * 2, radius * 2);
      }
    }

    ctx.globalCompositeOperation = prev;
  }

  /**
   * Renders dark room shadow mask (lantern puzzle rooms!) punched cleanly around Rowan, lit braziers, and fireballs.
   */
  drawDarkMask(
    ctx: CanvasRenderingContext2D,
    playerScreenX: number,
    playerScreenY: number,
    lanternRadius: number,
    getTile: (c: number, r: number) => TileType,
    camX: number,
    camY: number,
    projectiles: ProjectileEntity[],
    time: number,
  ): void {
    const lctx = this.lightCtx;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, VIEW_WIDTH, PLAYFIELD_HEIGHT);
    lctx.fillStyle = 'rgba(4, 7, 16, 0.87)';
    lctx.fillRect(0, 0, VIEW_WIDTH, PLAYFIELD_HEIGHT);

    lctx.globalCompositeOperation = 'destination-out';
    const pulse = Math.sin(time * 8) * 3;

    const punch = (sx: number, sy: number, r: number) => {
      const grad = lctx.createRadialGradient(sx, sy, r * 0.25, sx, sy, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.7, 'rgba(0,0,0,0.8)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    };

    punch(playerScreenX + 8, playerScreenY + 8, lanternRadius + pulse);

    // Punches for lit braziers & wall torches
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 20; c++) {
        const t = getTile(c, r);
        if (t === TileType.BRAZIER_LIT || t === TileType.TORCH_WALL) {
          punch(c * TILE_SIZE + 8 - camX, r * TILE_SIZE + 8 - camY, 54 + pulse);
        }
      }
    }

    for (const pr of projectiles) {
      if (pr.active && pr.kind === 'fireball') {
        punch(pr.x - camX, pr.y - camY, 44);
      }
    }

    ctx.drawImage(this.lightCanvas, 0, 32);
  }

  /**
   * Renders viewport-space ambient floating particles & subtle sunlight shafts.
   */
  drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    area: AreaId,
    biome: DungeonId,
    topY: number,
    height: number,
    dt: number,
    time: number,
  ): void {
    // Dappled golden sunlight shafts across overworld
    if (area === 'overworld') {
      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = '#fff3b8';
      for (let i = 0; i < 3; i++) {
        const sx = ((i * 140 + time * 4) % 420) - 60;
        ctx.beginPath();
        ctx.moveTo(sx, topY);
        ctx.lineTo(sx + 48, topY);
        ctx.lineTo(sx - 28, topY + height);
        ctx.lineTo(sx - 76, topY + height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (area === 'dungeon') {
      ctx.fillStyle = DUNGEON_BIOMES[biome].ambientTint;
      ctx.fillRect(0, topY, VIEW_WIDTH, height);
    }

    const colors =
      area === 'overworld'
        ? ['#fff3b8', '#a1f081', '#e8ffcf']
        : area === 'shop'
          ? ['#ffe48a', '#ffd27d']
          : DUNGEON_BIOMES[biome].particleColors;

    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      const vy = biome === 'ember' && area === 'dungeon' ? -18 : m.vy;
      m.x = (m.x + m.vx * dt + VIEW_WIDTH) % VIEW_WIDTH;
      m.y = (m.y + vy * dt + height) % height;
      const alpha = 0.3 + 0.45 * (0.5 + 0.5 * Math.sin(time * 3 + m.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(Math.round(m.x), Math.round(topY + m.y), m.size, m.size);
    }
    ctx.globalAlpha = 1;
  }
}
