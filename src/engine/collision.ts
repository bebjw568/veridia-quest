import { TILE_SIZE, TileType } from '../types/game.ts';

export type CollisionMode = 'walk' | 'fly' | 'projectile' | 'hookshot_pull';

export function isTileSolid(tile: TileType, mode: CollisionMode): boolean {
  switch (tile) {
    // Always walkable
    case TileType.GRASS:
    case TileType.GRASS_FLOWERS:
    case TileType.DIRT_PATH:
    case TileType.SAND:
    case TileType.SHALLOW_WATER:
    case TileType.VOLCANIC_GROUND:
    case TileType.BRIDGE:
    case TileType.STAIRS:
    case TileType.BUSH_CUT:
    case TileType.SHOP_DOOR:
    case TileType.DUNGEON_ENTRANCE:
    case TileType.DUNGEON_ENTRANCE_TIDES:
    case TileType.DUNGEON_ENTRANCE_EMBER:
    case TileType.DUNGEON_ENTRANCE_CITADEL:
    case TileType.HEALING_SPRING:
    case TileType.RUINS_FLOOR:
    case TileType.WOOD_FLOOR:
    case TileType.RUG:
    case TileType.SHOP_EXIT:
    case TileType.DUNGEON_FLOOR:
    case TileType.DUNGEON_CARPET:
    case TileType.ICE_FLOOR:
    case TileType.BRIDGE_MAGIC:
    case TileType.POT_BROKEN:
    case TileType.FLOOR_SWITCH:
    case TileType.FLOOR_SWITCH_DOWN:
    case TileType.DOOR_OPEN:
    case TileType.DUNGEON_EXIT:
    case TileType.ALTAR_BASE:
      return false;

    // Hazards / chasms: block walking, passable for fly/projectile/hookshot pull
    case TileType.WATER:
    case TileType.LAVA:
    case TileType.PIT:
      return mode === 'walk';

    // Low interactive props: projectiles handle hit separately
    case TileType.BUSH:
    case TileType.POT:
    case TileType.CRYSTAL_BLUE:
    case TileType.CRYSTAL_GOLD:
    case TileType.BRAMBLE:
    case TileType.ICE_BARRIER:
    case TileType.GRAPPLE_POST:
    case TileType.BRAZIER_UNLIT:
    case TileType.BRAZIER_LIT:
      return mode === 'walk';

    // Solid for everyone (walls, trees, closed doors, houses, chests, seals, statues)
    case TileType.TREE:
    case TileType.PINE:
    case TileType.CLIFF:
    case TileType.BOULDER_CRACKED:
    case TileType.BOULDER_SOLID:
    case TileType.SIGN:
    case TileType.HOUSE_WALL:
    case TileType.HOUSE_ROOF:
    case TileType.HOUSE_ROOF_TOP:
    case TileType.FORGE_ROOF:
    case TileType.CHIMNEY:
    case TileType.HOUSE_DOOR:
    case TileType.HOUSE_WINDOW:
    case TileType.SHOP_SIGN:
    case TileType.RUINS_PILLAR:
    case TileType.FENCE:
    case TileType.DUNGEON_ARCH_TOP:
    case TileType.DUNGEON_ARCH_SIDE:
    case TileType.WOOD_WALL:
    case TileType.COUNTER:
    case TileType.TORCH_WALL:
    case TileType.SHOP_TORCH:
    case TileType.SHOP_SHELF:
    case TileType.DUNGEON_WALL:
    case TileType.DUNGEON_PILLAR:
    case TileType.PUSH_BLOCK:
    case TileType.PUSH_BLOCK_OW:
    case TileType.DOOR_LOCKED:
    case TileType.DOOR_SHUTTER:
    case TileType.DOOR_BOSS:
    case TileType.WALL_CRACKED:
    case TileType.CITADEL_SEAL:
    case TileType.ANVIL:
    case TileType.LORE_STELE:
    case TileType.CHEST_CLOSED:
    case TileType.CHEST_OPEN:
    case TileType.BOSS_CHEST_CLOSED:
    case TileType.BOSS_CHEST_OPEN:
    case TileType.EMERALD_ALTAR:
    case TileType.CREST_ALTAR_ROOTS:
    case TileType.CREST_ALTAR_TIDES:
    case TileType.CREST_ALTAR_EMBER:
    case TileType.MASTER_PEDESTAL:
    case TileType.LORE_TABLET:
      return true;
  }
}

export function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export type TileGetter = (col: number, row: number) => TileType;

export function boxHitsSolid(
  x: number,
  y: number,
  w: number,
  h: number,
  getTile: TileGetter,
  mode: CollisionMode,
): boolean {
  const left = Math.floor(x / TILE_SIZE);
  const right = Math.floor((x + w - 0.01) / TILE_SIZE);
  const top = Math.floor(y / TILE_SIZE);
  const bottom = Math.floor((y + h - 0.01) / TILE_SIZE);

  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      if (isTileSolid(getTile(col, row), mode)) return true;
    }
  }
  return false;
}

export function moveWithCollision(
  x: number,
  y: number,
  dx: number,
  dy: number,
  hitOffsetX: number,
  hitOffsetY: number,
  hitW: number,
  hitH: number,
  getTile: TileGetter,
  mode: CollisionMode,
  cornerSlide: boolean,
): { x: number; y: number; blockedX: boolean; blockedY: boolean } {
  let nx = x;
  let ny = y;
  let blockedX = false;
  let blockedY = false;

  if (dx !== 0) {
    if (!boxHitsSolid(nx + hitOffsetX + dx, ny + hitOffsetY, hitW, hitH, getTile, mode)) {
      nx += dx;
    } else {
      blockedX = true;
      if (cornerSlide && dy === 0) {
        const edgeCol = dx > 0
          ? Math.floor((nx + hitOffsetX + dx + hitW - 0.01) / TILE_SIZE)
          : Math.floor((nx + hitOffsetX + dx) / TILE_SIZE);
        const topRow = Math.floor((ny + hitOffsetY) / TILE_SIZE);
        const botRow = Math.floor((ny + hitOffsetY + hitH - 0.01) / TILE_SIZE);
        if (topRow !== botRow) {
          const topSolid = isTileSolid(getTile(edgeCol, topRow), mode);
          const botSolid = isTileSolid(getTile(edgeCol, botRow), mode);
          const nudge = Math.min(Math.abs(dx), 1.4);
          if (!topSolid && botSolid) {
            const overlap = ny + hitOffsetY + hitH - botRow * TILE_SIZE;
            if (overlap <= 6 && !boxHitsSolid(nx + hitOffsetX, ny + hitOffsetY - nudge, hitW, hitH, getTile, mode)) {
              ny -= Math.min(nudge, overlap);
            }
          } else if (topSolid && !botSolid) {
            const overlap = (topRow + 1) * TILE_SIZE - (ny + hitOffsetY);
            if (overlap <= 6 && !boxHitsSolid(nx + hitOffsetX, ny + hitOffsetY + nudge, hitW, hitH, getTile, mode)) {
              ny += Math.min(nudge, overlap);
            }
          }
        }
      }
    }
  }

  if (dy !== 0) {
    if (!boxHitsSolid(nx + hitOffsetX, ny + hitOffsetY + dy, hitW, hitH, getTile, mode)) {
      ny += dy;
    } else {
      blockedY = true;
      if (cornerSlide && dx === 0) {
        const edgeRow = dy > 0
          ? Math.floor((ny + hitOffsetY + dy + hitH - 0.01) / TILE_SIZE)
          : Math.floor((ny + hitOffsetY + dy) / TILE_SIZE);
        const leftCol = Math.floor((nx + hitOffsetX) / TILE_SIZE);
        const rightCol = Math.floor((nx + hitOffsetX + hitW - 0.01) / TILE_SIZE);
        if (leftCol !== rightCol) {
          const leftSolid = isTileSolid(getTile(leftCol, edgeRow), mode);
          const rightSolid = isTileSolid(getTile(rightCol, edgeRow), mode);
          const nudge = Math.min(Math.abs(dy), 1.4);
          if (!leftSolid && rightSolid) {
            const overlap = nx + hitOffsetX + hitW - rightCol * TILE_SIZE;
            if (overlap <= 6 && !boxHitsSolid(nx + hitOffsetX - nudge, ny + hitOffsetY, hitW, hitH, getTile, mode)) {
              nx -= Math.min(nudge, overlap);
            }
          } else if (leftSolid && !rightSolid) {
            const overlap = (leftCol + 1) * TILE_SIZE - (nx + hitOffsetX);
            if (overlap <= 6 && !boxHitsSolid(nx + hitOffsetX + nudge, ny + hitOffsetY, hitW, hitH, getTile, mode)) {
              nx += Math.min(nudge, overlap);
            }
          }
        }
      }
    }
  }

  return { x: nx, y: ny, blockedX, blockedY };
}
