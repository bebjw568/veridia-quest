import type { ShopItemDef } from '../types/game.ts';
import { ROOM_COLS, ROOM_ROWS, TileType } from '../types/game.ts';

export interface ShopBuild {
  tiles: TileType[][];
  items: ShopItemDef[];
}

export function buildShop(): ShopBuild {
  const tiles: TileType[][] = Array.from({ length: ROOM_ROWS }, () =>
    Array.from({ length: ROOM_COLS }, () => TileType.WOOD_FLOOR),
  );

  for (let c = 0; c < ROOM_COLS; c++) {
    tiles[0][c] = TileType.WOOD_WALL;
    tiles[1][c] = TileType.WOOD_WALL;
    tiles[ROOM_ROWS - 1][c] = TileType.WOOD_WALL;
  }
  for (let r = 0; r < ROOM_ROWS; r++) {
    tiles[r][0] = TileType.WOOD_WALL;
    tiles[r][1] = TileType.WOOD_WALL;
    tiles[r][ROOM_COLS - 2] = TileType.WOOD_WALL;
    tiles[r][ROOM_COLS - 1] = TileType.WOOD_WALL;
  }

  for (let c = 4; c <= 15; c++) {
    if (c === 5 || c === 14) {
      tiles[1][c] = TileType.SHOP_TORCH;
    } else if (c % 2 === 0) {
      tiles[1][c] = TileType.SHOP_SHELF;
    }
  }

  for (let c = 3; c <= 16; c++) {
    tiles[5][c] = TileType.COUNTER;
  }

  for (let r = 7; r <= 10; r++) {
    for (let c = 3; c <= 16; c++) {
      tiles[r][c] = TileType.RUG;
    }
  }

  tiles[ROOM_ROWS - 2][9] = TileType.SHOP_EXIT;
  tiles[ROOM_ROWS - 2][10] = TileType.SHOP_EXIT;
  tiles[ROOM_ROWS - 1][9] = TileType.WOOD_FLOOR;
  tiles[ROOM_ROWS - 1][10] = TileType.WOOD_FLOOR;

  const items: ShopItemDef[] = [
    {
      id: 'shop_potion',
      col: 4,
      row: 8,
      icon: 'potion',
      name: 'HEART POTION',
      price: 10,
      description: 'Restores 4 full hearts immediately!',
    },
    {
      id: 'shop_magic',
      col: 7,
      row: 8,
      icon: 'magic_jar',
      name: 'MAGIC ELIXIR',
      price: 15,
      description: 'Refills your entire Magic Meter + 2 hearts!',
    },
    {
      id: 'shop_bombs',
      col: 10,
      row: 8,
      icon: 'bombs',
      name: 'BOMBS X5',
      price: 15,
      description: 'Gives 5 bombs (unlocks Bomb Bag).',
    },
    {
      id: 'shop_bow',
      col: 13,
      row: 8,
      icon: 'bow',
      name: "HERO'S BOW",
      price: 35,
      description: 'Unlocks the Bow with 15 Arrows!',
      altIcon: 'arrows',
      altName: 'ARROWS X10',
      altPrice: 15,
      altDescription: 'Restocks 10 feathered arrows.',
    },
    {
      id: 'shop_mirror',
      col: 16,
      row: 8,
      oneTime: false,
      icon: 'mirror_shield',
      name: 'MIRROR AEGIS',
      price: 75,
      description: 'Reflects magic bolts, dark orbs, and rocks!',
      altIcon: 'heart_container',
      altName: 'HEART CONTAINER',
      altPrice: 50,
      altDescription: 'Permanently adds +1 maximum heart!',
    },
  ];

  return { tiles, items };
}
