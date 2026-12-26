import type { BossType, ChestDef, DungeonId, EnemySpawn, PickupType, SignDef } from '../types/game.ts';
import { ROOM_COLS, ROOM_ROWS, TileType } from '../types/game.ts';

export interface DungeonRoomDef {
  dungeonId: DungeonId;
  rx: number;
  ry: number;
  name: string;
  tiles: TileType[][];
  enemies: EnemySpawn[];
  chests: ChestDef[];
  signs: SignDef[];
  bonusPickups?: { type: PickupType; col: number; row: number }[];
  isDarkRoom?: boolean;
  isBossRoom?: boolean;
  bossType?: BossType;
  brazierPuzzle?: {
    puzzleId: string;
    coords: { col: number; row: number }[];
    revealChestId?: string;
    bridgeTiles?: { col: number; row: number }[];
    openShutter?: { doorId: string; tiles: { col: number; row: number }[] };
  };
  hasPushPuzzle?: {
    puzzleId: string;
    blockCol: number;
    blockRow: number;
    switchCol: number;
    switchRow: number;
    revealChestId: string;
  };
  shutterClearsOnEnemies?: { doorId: string; col: number; row: number }[];
}

function makeRoomBase(): TileType[][] {
  const g: TileType[][] = Array.from({ length: ROOM_ROWS }, () =>
    Array.from({ length: ROOM_COLS }, () => TileType.DUNGEON_FLOOR),
  );
  for (let c = 0; c < ROOM_COLS; c++) {
    g[0][c] = TileType.DUNGEON_WALL;
    g[1][c] = TileType.DUNGEON_WALL;
    g[ROOM_ROWS - 2][c] = TileType.DUNGEON_WALL;
    g[ROOM_ROWS - 1][c] = TileType.DUNGEON_WALL;
  }
  for (let r = 0; r < ROOM_ROWS; r++) {
    g[r][0] = TileType.DUNGEON_WALL;
    g[r][1] = TileType.DUNGEON_WALL;
    g[r][ROOM_COLS - 2] = TileType.DUNGEON_WALL;
    g[r][ROOM_COLS - 1] = TileType.DUNGEON_WALL;
  }
  g[1][4] = TileType.TORCH_WALL;
  g[1][15] = TileType.TORCH_WALL;
  return g;
}

function carveDoorN(g: TileType[][], t: TileType = TileType.DOOR_OPEN): void {
  g[0][9] = t; g[0][10] = t;
  g[1][9] = t; g[1][10] = t;
}
function carveDoorS(g: TileType[][], t: TileType = TileType.DOOR_OPEN): void {
  g[12][9] = t; g[12][10] = t;
  g[13][9] = t; g[13][10] = t;
}
function carveDoorW(g: TileType[][], t: TileType = TileType.DOOR_OPEN): void {
  g[6][0] = t; g[6][1] = t;
  g[7][0] = t; g[7][1] = t;
}
function carveDoorE(g: TileType[][], t: TileType = TileType.DOOR_OPEN): void {
  g[6][18] = t; g[6][19] = t;
  g[7][18] = t; g[7][19] = t;
}

function buildRoots(): Map<string, DungeonRoomDef> {
  const m = new Map<string, DungeonRoomDef>();

  // (1,2) Entrance Hall
  {
    const tiles = makeRoomBase();
    carveDoorN(tiles);
    carveDoorW(tiles);
    carveDoorS(tiles, TileType.DUNGEON_EXIT);
    for (let r = 2; r <= 11; r++) { tiles[r][9] = TileType.DUNGEON_CARPET; tiles[r][10] = TileType.DUNGEON_CARPET; }
    tiles[3][3] = TileType.POT; tiles[3][4] = TileType.POT; tiles[3][15] = TileType.POT; tiles[3][16] = TileType.POT;
    tiles[9][6] = TileType.LORE_TABLET;
    tiles[4][6] = TileType.DUNGEON_PILLAR; tiles[4][13] = TileType.DUNGEON_PILLAR; tiles[9][13] = TileType.DUNGEON_PILLAR;
    m.set('1,2', {
      dungeonId: 'roots', rx: 1, ry: 2, name: 'SANCTUM ENTRANCE', tiles, enemies: [], chests: [],
      signs: [{
        col: 6, row: 9, title: 'SANCTUM OF ROOTS', loreId: 'lore_roots',
        lines: ['Seek the Small Key in the west crypt, then unlock the east armory to claim the Bow and Boss Key.'],
      }],
    });
  }

  // (0,2) Torch Crypt
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    tiles[3][3] = TileType.DUNGEON_PILLAR; tiles[3][16] = TileType.DUNGEON_PILLAR;
    tiles[10][3] = TileType.DUNGEON_PILLAR; tiles[10][16] = TileType.DUNGEON_PILLAR;
    tiles[2][16] = TileType.POT; tiles[11][16] = TileType.POT;
    m.set('0,2', {
      dungeonId: 'roots', rx: 0, ry: 2, name: 'TORCH CRYPT', tiles,
      enemies: [
        { type: 'slime_green', col: 6, row: 5 },
        { type: 'slime_green', col: 7, row: 9 },
        { type: 'keese', col: 11, row: 4 },
        { type: 'keese', col: 12, row: 9 },
      ],
      chests: [{
        id: 'dg_key_1', area: 'dungeon', dungeonId: 'roots', rx: 0, ry: 2, col: 9, row: 6, hiddenUntilSolved: true,
        reward: { kind: 'small_key', dungeonId: 'roots', label: 'SMALL KEY', description: 'Unlocks the golden keyhole door in Central Hub!' },
      }],
      signs: [],
    });
  }

  // (1,1) Central Hub
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles); carveDoorW(tiles);
    tiles[6][18] = TileType.DOOR_LOCKED; tiles[7][18] = TileType.DOOR_LOCKED;
    tiles[1][9] = TileType.DOOR_BOSS; tiles[1][10] = TileType.DOOR_BOSS;
    for (let r = 2; r <= 11; r++) { tiles[r][9] = TileType.DUNGEON_CARPET; tiles[r][10] = TileType.DUNGEON_CARPET; }
    for (let c = 2; c <= 17; c++) { tiles[6][c] = TileType.DUNGEON_CARPET; tiles[7][c] = TileType.DUNGEON_CARPET; }
    tiles[3][4] = TileType.DUNGEON_PILLAR; tiles[3][15] = TileType.DUNGEON_PILLAR;
    tiles[10][4] = TileType.DUNGEON_PILLAR; tiles[10][15] = TileType.DUNGEON_PILLAR;
    m.set('1,1', {
      dungeonId: 'roots', rx: 1, ry: 1, name: 'ROOTS HUB', tiles,
      enemies: [{ type: 'stalfos', col: 6, row: 5 }, { type: 'stalfos', col: 13, row: 8 }],
      chests: [], signs: [],
    });
  }

  // (0,1) Rune Gallery (push puzzle -> Bombs; cracked N wall -> Secret Vault)
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    tiles[1][9] = TileType.WALL_CRACKED; tiles[1][10] = TileType.WALL_CRACKED;
    tiles[7][9] = TileType.PUSH_BLOCK;
    tiles[7][12] = TileType.FLOOR_SWITCH;
    tiles[4][4] = TileType.DUNGEON_PILLAR; tiles[4][15] = TileType.DUNGEON_PILLAR;
    tiles[10][4] = TileType.DUNGEON_PILLAR; tiles[10][15] = TileType.DUNGEON_PILLAR;
    tiles[10][10] = TileType.POT; tiles[10][11] = TileType.POT;
    m.set('0,1', {
      dungeonId: 'roots', rx: 0, ry: 1, name: 'RUNE GALLERY', tiles,
      enemies: [{ type: 'keese', col: 14, row: 4 }],
      chests: [{
        id: 'dg_bombs', area: 'dungeon', dungeonId: 'roots', rx: 0, ry: 1, col: 6, row: 4, hiddenUntilSolved: true,
        reward: { kind: 'bombs', amount: 10, label: 'BOMB BAG (+10)', description: 'Blast cracked dungeon walls and boulders!' },
      }],
      signs: [],
      hasPushPuzzle: { puzzleId: 'puzzle_0_1', blockCol: 9, blockRow: 7, switchCol: 12, switchRow: 7, revealChestId: 'dg_bombs' },
    });
  }

  // (0,0) Secret Vault
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles);
    for (let r = 3; r <= 10; r++) { tiles[r][9] = TileType.DUNGEON_CARPET; tiles[r][10] = TileType.DUNGEON_CARPET; }
    tiles[4][9] = TileType.CHEST_CLOSED;
    m.set('0,0', {
      dungeonId: 'roots', rx: 0, ry: 0, name: 'SECRET VAULT', tiles, enemies: [],
      chests: [{
        id: 'dg_secret_heart', area: 'dungeon', dungeonId: 'roots', rx: 0, ry: 0, col: 9, row: 4,
        reward: { kind: 'heart_container', label: 'HEART CONTAINER', description: 'Hidden forest relic grants +1 Maximum Heart!' },
      }],
      bonusPickups: [{ type: 'rupee_red', col: 7, row: 7 }, { type: 'magic_jar', col: 12, row: 7 }],
      signs: [],
    });
  }

  // (2,1) East Armory -> Bow + S shutter
  {
    const tiles = makeRoomBase();
    carveDoorW(tiles);
    tiles[12][9] = TileType.DOOR_SHUTTER; tiles[12][10] = TileType.DOOR_SHUTTER;
    tiles[4][5] = TileType.DUNGEON_PILLAR; tiles[9][5] = TileType.DUNGEON_PILLAR; tiles[9][14] = TileType.DUNGEON_PILLAR;
    tiles[2][16] = TileType.POT; tiles[2][17] = TileType.POT;
    m.set('2,1', {
      dungeonId: 'roots', rx: 2, ry: 1, name: 'EAST ARMORY', tiles,
      enemies: [{ type: 'moblin', col: 10, row: 5 }, { type: 'moblin', col: 14, row: 7 }, { type: 'stalfos', col: 11, row: 9 }],
      chests: [{
        id: 'dg_bow', area: 'dungeon', dungeonId: 'roots', rx: 2, ry: 1, col: 13, row: 4, hiddenUntilSolved: true,
        reward: { kind: 'item', item: 'bow', amount: 20, label: "HERO'S BOW", description: 'Fires feathered arrows across chasms & crystals!' },
      }],
      shutterClearsOnEnemies: [
        { doorId: 'roots_shutter_2_1_S', col: 9, row: 12 }, { doorId: 'roots_shutter_2_1_S', col: 10, row: 12 },
        { doorId: 'roots_shutter_2_1_S', col: 9, row: 13 }, { doorId: 'roots_shutter_2_1_S', col: 10, row: 13 },
      ],
      signs: [],
    });
  }

  // (2,2) Chasm Shrine -> Crystal Switch Bridge -> Boss Key
  {
    const tiles = makeRoomBase();
    carveDoorN(tiles);
    for (let c = 2; c <= 17; c++) { tiles[6][c] = TileType.PIT; tiles[7][c] = TileType.PIT; }
    tiles[9][9] = TileType.CRYSTAL_BLUE;
    tiles[10][10] = TileType.BOSS_CHEST_CLOSED;
    tiles[4][6] = TileType.LORE_TABLET;
    tiles[3][3] = TileType.POT; tiles[3][16] = TileType.POT;
    m.set('2,2', {
      dungeonId: 'roots', rx: 2, ry: 2, name: 'CHASM SHRINE', tiles, enemies: [],
      chests: [{
        id: 'dg_boss_key', area: 'dungeon', dungeonId: 'roots', rx: 2, ry: 2, col: 10, row: 10, isBossChest: true,
        reward: { kind: 'boss_key', dungeonId: 'roots', label: 'ROOTS BOSS KEY', description: 'Unlocks the skull door guarding Sylvarok!' },
      }],
      signs: [{ col: 6, row: 4, title: 'CHASM SWITCH', lines: ['Hit the blue crystal across the abyss with your Arrow or Boomerang!'] }],
    });
  }

  // (1,0) Boss Chamber — Sylvarok
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles, TileType.DOOR_OPEN);
    tiles[1][6] = TileType.TORCH_WALL; tiles[1][13] = TileType.TORCH_WALL;
    for (let r = 3; r <= 10; r++) for (let c = 8; c <= 11; c++) tiles[r][c] = TileType.DUNGEON_CARPET;
    tiles[2][2] = TileType.POT; tiles[2][17] = TileType.POT; tiles[11][2] = TileType.POT; tiles[11][17] = TileType.POT;
    m.set('1,0', {
      dungeonId: 'roots', rx: 1, ry: 0, name: 'SANCTUM SANCTUARY', tiles, enemies: [], chests: [], signs: [],
      isBossRoom: true, bossType: 'sylvarok',
    });
  }

  return m;
}

function buildTides(): Map<string, DungeonRoomDef> {
  const m = new Map<string, DungeonRoomDef>();

  // (1,2) Entrance Hall
  {
    const tiles = makeRoomBase();
    carveDoorN(tiles); carveDoorW(tiles); carveDoorS(tiles, TileType.DUNGEON_EXIT);
    for (let r = 2; r <= 11; r++) { tiles[r][9] = TileType.DUNGEON_CARPET; tiles[r][10] = TileType.DUNGEON_CARPET; }
    tiles[9][6] = TileType.LORE_TABLET;
    tiles[3][3] = TileType.POT; tiles[3][16] = TileType.POT;
    m.set('1,2', {
      dungeonId: 'tides', rx: 1, ry: 2, name: 'TIDEVAULT FOYER', tiles, enemies: [], chests: [],
      signs: [{ col: 6, row: 9, title: 'TIDEVAULT GROTTO', lines: ['Claim the Small Key west, then unlock the east reliquary for the Hookshot!'] }],
    });
  }

  // (0,2) Sluice Chamber -> Small Key
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    for (let r = 4; r <= 9; r++) { tiles[r][5] = TileType.ICE_FLOOR; tiles[r][6] = TileType.ICE_FLOOR; }
    tiles[3][15] = TileType.POT; tiles[10][15] = TileType.POT;
    m.set('0,2', {
      dungeonId: 'tides', rx: 0, ry: 2, name: 'SLUICE CHAMBER', tiles,
      enemies: [{ type: 'slime_blue', col: 7, row: 5 }, { type: 'frost_keese', col: 11, row: 4 }, { type: 'frost_keese', col: 10, row: 9 }],
      chests: [{
        id: 'td_key_1', area: 'dungeon', dungeonId: 'tides', rx: 0, ry: 2, col: 6, row: 6, hiddenUntilSolved: true,
        reward: { kind: 'small_key', dungeonId: 'tides', label: 'TIDES KEY', description: 'Unlocks the golden door in the Central Lagoon!' },
      }],
      signs: [],
    });
  }

  // (1,1) Central Lagoon
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles); carveDoorW(tiles);
    tiles[6][18] = TileType.DOOR_LOCKED; tiles[7][18] = TileType.DOOR_LOCKED;
    tiles[1][9] = TileType.DOOR_BOSS; tiles[1][10] = TileType.DOOR_BOSS;
    // Decorative shallow water corners & ice patches
    for (let r = 3; r <= 4; r++) for (let c = 3; c <= 6; c++) tiles[r][c] = TileType.PIT;
    for (let r = 3; r <= 4; r++) for (let c = 13; c <= 16; c++) tiles[r][c] = TileType.PIT;
    tiles[4][7] = TileType.GRAPPLE_POST; tiles[4][12] = TileType.GRAPPLE_POST;
    m.set('1,1', {
      dungeonId: 'tides', rx: 1, ry: 1, name: 'CENTRAL LAGOON', tiles,
      enemies: [{ type: 'frost_keese', col: 8, row: 5 }, { type: 'slime_blue', col: 13, row: 9 }],
      chests: [], signs: [],
    });
  }

  // (2,1) Sunken Reliquary -> Hookshot!
  {
    const tiles = makeRoomBase();
    carveDoorW(tiles);
    tiles[3][14] = TileType.DUNGEON_PILLAR; tiles[10][14] = TileType.DUNGEON_PILLAR;
    tiles[6][13] = TileType.POT; tiles[7][13] = TileType.POT;
    m.set('2,1', {
      dungeonId: 'tides', rx: 2, ry: 1, name: 'SUNKEN RELIQUARY', tiles,
      enemies: [{ type: 'frost_keese', col: 9, row: 4 }, { type: 'darknut', col: 12, row: 7 }],
      chests: [{
        id: 'td_hookshot', area: 'dungeon', dungeonId: 'tides', rx: 2, ry: 1, col: 15, row: 6, hiddenUntilSolved: true,
        reward: { kind: 'item', item: 'hookshot', label: 'HOOKSHOT', description: 'Grapple posts & chests across chasms and stun foes!' },
      }],
      signs: [],
    });
  }

  // (0,1) Frost Gallery -> Ice Floor + Hookshot Post -> Boss Key (+ optional Ice Barrier secret heart)
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    for (let r = 3; r <= 10; r++) for (let c = 10; c <= 16; c++) tiles[r][c] = TileType.ICE_FLOOR;
    // Water chasm separating Hookshot island with Boss Key
    for (let r = 2; r <= 11; r++) { tiles[r][7] = TileType.PIT; tiles[r][8] = TileType.PIT; }
    tiles[6][6] = TileType.GRAPPLE_POST;
    tiles[6][9] = TileType.GRAPPLE_POST;
    tiles[6][3] = TileType.BOSS_CHEST_CLOSED;
    // Optional secret Heart Container behind Ice Barrier (melt with Fire Rod later!)
    tiles[3][3] = TileType.CHEST_CLOSED;
    tiles[3][4] = TileType.ICE_BARRIER;
    tiles[4][3] = TileType.ICE_BARRIER;
    tiles[4][4] = TileType.ICE_BARRIER;
    m.set('0,1', {
      dungeonId: 'tides', rx: 0, ry: 1, name: 'FROST GALLERY', tiles,
      enemies: [{ type: 'frost_keese', col: 13, row: 4 }],
      chests: [
        {
          id: 'td_boss_key', area: 'dungeon', dungeonId: 'tides', rx: 0, ry: 1, col: 3, row: 6, isBossChest: true,
          reward: { kind: 'boss_key', dungeonId: 'tides', label: 'TIDES BOSS KEY', description: 'Unlocks the lagoon skull gate guarding Cryolux!' },
        },
        {
          id: 'td_secret_heart', area: 'dungeon', dungeonId: 'tides', rx: 0, ry: 1, col: 3, row: 3,
          reward: { kind: 'heart_container', label: 'HEART CONTAINER', description: 'Melted the glacial seal! +1 Maximum Heart.' },
        },
      ],
      signs: [],
    });
  }

  // (1,0) Boss Chamber — Cryolux
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles, TileType.DOOR_OPEN);
    for (let r = 3; r <= 10; r++) for (let c = 4; c <= 15; c++) tiles[r][c] = TileType.ICE_FLOOR;
    for (let r = 4; r <= 9; r++) for (let c = 8; c <= 11; c++) tiles[r][c] = TileType.DUNGEON_CARPET;
    tiles[2][2] = TileType.POT; tiles[2][17] = TileType.POT; tiles[11][2] = TileType.POT; tiles[11][17] = TileType.POT;
    m.set('1,0', {
      dungeonId: 'tides', rx: 1, ry: 0, name: 'ABYSSAL CHAMBER', tiles, enemies: [], chests: [], signs: [],
      isBossRoom: true, bossType: 'cryolux',
    });
  }

  return m;
}

function buildEmber(): Map<string, DungeonRoomDef> {
  const m = new Map<string, DungeonRoomDef>();

  // (1,2) Entrance Hall -> grants Sun Lantern immediately so zero softlock!
  {
    const tiles = makeRoomBase();
    carveDoorN(tiles); carveDoorW(tiles); carveDoorS(tiles, TileType.DUNGEON_EXIT);
    tiles[4][6] = TileType.CHEST_CLOSED;
    tiles[9][13] = TileType.LORE_TABLET;
    tiles[3][3] = TileType.POT; tiles[3][16] = TileType.POT;
    m.set('1,2', {
      dungeonId: 'ember', rx: 1, ry: 2, name: 'CALDERA ENTRANCE', tiles, enemies: [],
      chests: [{
        id: 'em_lantern', area: 'dungeon', dungeonId: 'ember', rx: 1, ry: 2, col: 6, row: 4,
        reward: { kind: 'item', item: 'lantern', label: 'SUN LANTERN', description: 'Lights dark rooms, braziers & burns thorns (uses Magic)!' },
      }],
      signs: [{ col: 13, row: 9, title: 'CALDERA FORGE', lines: ['Take the Sun Lantern to illuminate the Darkened Crypt west and ignite its four braziers!'] }],
    });
  }

  // (0,2) Darkened Crypt (isDarkRoom + 4 braziers -> Small Key)
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    tiles[4][5] = TileType.BRAZIER_UNLIT; tiles[4][13] = TileType.BRAZIER_UNLIT;
    tiles[9][5] = TileType.BRAZIER_UNLIT; tiles[9][13] = TileType.BRAZIER_UNLIT;
    tiles[10][16] = TileType.POT; tiles[3][16] = TileType.POT;
    m.set('0,2', {
      dungeonId: 'ember', rx: 0, ry: 2, name: 'DARKENED CRYPT', tiles, isDarkRoom: true,
      enemies: [{ type: 'stalfos', col: 9, row: 5 }, { type: 'keese', col: 8, row: 8 }],
      chests: [{
        id: 'em_key_1', area: 'dungeon', dungeonId: 'ember', rx: 0, ry: 2, col: 9, row: 6, hiddenUntilSolved: true,
        reward: { kind: 'small_key', dungeonId: 'ember', label: 'EMBER KEY', description: 'Unlocks the golden door in the Magma Hub!' },
      }],
      brazierPuzzle: {
        puzzleId: 'em_brazier_0_2',
        coords: [{ col: 5, row: 4 }, { col: 13, row: 4 }, { col: 5, row: 9 }, { col: 13, row: 9 }],
        revealChestId: 'em_key_1',
      },
      signs: [],
    });
  }

  // (1,1) Magma Hub
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles); carveDoorW(tiles);
    tiles[6][18] = TileType.DOOR_LOCKED; tiles[7][18] = TileType.DOOR_LOCKED;
    tiles[1][9] = TileType.DOOR_BOSS; tiles[1][10] = TileType.DOOR_BOSS;
    for (let c = 3; c <= 6; c++) { tiles[3][c] = TileType.PIT; tiles[10][c] = TileType.PIT; }
    for (let c = 13; c <= 16; c++) { tiles[3][c] = TileType.PIT; tiles[10][c] = TileType.PIT; }
    m.set('1,1', {
      dungeonId: 'ember', rx: 1, ry: 1, name: 'MAGMA HUB', tiles,
      enemies: [{ type: 'moblin', col: 6, row: 6 }, { type: 'wizzrobe', col: 13, row: 6 }],
      chests: [], signs: [],
    });
  }

  // (2,1) Forge Vault -> Fire Rod!
  {
    const tiles = makeRoomBase();
    carveDoorW(tiles);
    tiles[3][14] = TileType.BRAZIER_LIT; tiles[10][14] = TileType.BRAZIER_LIT;
    m.set('2,1', {
      dungeonId: 'ember', rx: 2, ry: 1, name: 'FORGE VAULT', tiles,
      enemies: [{ type: 'darknut', col: 11, row: 5 }, { type: 'wizzrobe', col: 13, row: 9 }],
      chests: [{
        id: 'em_fire_rod', area: 'dungeon', dungeonId: 'ember', rx: 2, ry: 1, col: 15, row: 6, hiddenUntilSolved: true,
        reward: { kind: 'item', item: 'fire_rod', label: 'FIRE ROD', description: 'Hurls blazing fireballs to ignite far braziers & melt ice!' },
      }],
      signs: [],
    });
  }

  // (0,1) Magma Bridge -> Shoot 2 distant braziers with Fire Rod -> raises bridge to Boss Key!
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    for (let r = 2; r <= 11; r++) { tiles[r][7] = TileType.PIT; tiles[r][8] = TileType.PIT; }
    tiles[4][6] = TileType.BRAZIER_UNLIT;
    tiles[9][6] = TileType.BRAZIER_UNLIT;
    tiles[6][3] = TileType.BOSS_CHEST_CLOSED;
    tiles[4][12] = TileType.LORE_TABLET;
    m.set('0,1', {
      dungeonId: 'ember', rx: 0, ry: 1, name: 'MAGMA BRIDGE', tiles, enemies: [],
      chests: [{
        id: 'em_boss_key', area: 'dungeon', dungeonId: 'ember', rx: 0, ry: 1, col: 3, row: 6, isBossChest: true,
        reward: { kind: 'boss_key', dungeonId: 'ember', label: 'EMBER BOSS KEY', description: 'Opens the skull gate guarding Ignis Rex!' },
      }],
      brazierPuzzle: {
        puzzleId: 'em_bridge_0_1',
        coords: [{ col: 6, row: 4 }, { col: 6, row: 9 }],
        bridgeTiles: [
          { col: 7, row: 6 }, { col: 8, row: 6 },
          { col: 7, row: 7 }, { col: 8, row: 7 },
        ],
      },
      signs: [{ col: 12, row: 4, title: 'FAR BRAZIERS', lines: ['Fire Rod flames leap across lava! Ignite both western braziers to summon the bridge.'] }],
    });
  }

  // (1,0) Boss Chamber — Ignis Rex
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles, TileType.DOOR_OPEN);
    tiles[1][6] = TileType.TORCH_WALL; tiles[1][13] = TileType.TORCH_WALL;
    for (let r = 3; r <= 10; r++) for (let c = 8; c <= 11; c++) tiles[r][c] = TileType.DUNGEON_CARPET;
    tiles[2][2] = TileType.POT; tiles[2][17] = TileType.POT; tiles[11][2] = TileType.POT; tiles[11][17] = TileType.POT;
    m.set('1,0', {
      dungeonId: 'ember', rx: 1, ry: 0, name: 'HEART OF CALDERA', tiles, enemies: [], chests: [], signs: [],
      isBossRoom: true, bossType: 'ignis',
    });
  }

  return m;
}

function buildCitadel(): Map<string, DungeonRoomDef> {
  const m = new Map<string, DungeonRoomDef>();

  // (1,2) Grand Foyer
  {
    const tiles = makeRoomBase();
    carveDoorN(tiles); carveDoorW(tiles);
    tiles[6][18] = TileType.DOOR_LOCKED; tiles[7][18] = TileType.DOOR_LOCKED;
    carveDoorS(tiles, TileType.DUNGEON_EXIT);
    for (let r = 2; r <= 11; r++) { tiles[r][9] = TileType.DUNGEON_CARPET; tiles[r][10] = TileType.DUNGEON_CARPET; }
    tiles[4][5] = TileType.DUNGEON_PILLAR; tiles[4][14] = TileType.DUNGEON_PILLAR;
    tiles[9][5] = TileType.DUNGEON_PILLAR; tiles[9][14] = TileType.DUNGEON_PILLAR;
    m.set('1,2', {
      dungeonId: 'citadel', rx: 1, ry: 2, name: 'CITADEL FOYER', tiles, enemies: [], chests: [], signs: [],
    });
  }

  // (0,2) Crystal & Grapple Crossing -> Small Key
  {
    const tiles = makeRoomBase();
    carveDoorE(tiles);
    for (let r = 2; r <= 11; r++) { tiles[r][8] = TileType.PIT; tiles[r][9] = TileType.PIT; }
    tiles[6][7] = TileType.GRAPPLE_POST; tiles[6][10] = TileType.GRAPPLE_POST;
    tiles[6][4] = TileType.CHEST_CLOSED;
    m.set('0,2', {
      dungeonId: 'citadel', rx: 0, ry: 2, name: 'STARLIGHT SPAN', tiles,
      enemies: [{ type: 'wizzrobe', col: 13, row: 5 }],
      chests: [{
        id: 'ct_key_1', area: 'dungeon', dungeonId: 'citadel', rx: 0, ry: 2, col: 4, row: 6,
        reward: { kind: 'small_key', dungeonId: 'citadel', label: 'CITADEL KEY', description: 'Unlocks the Shadow Sanctum to the east!' },
      }],
      signs: [],
    });
  }

  // (2,2) Shadow Sanctum (dark room + braziers -> opens N shutter to Royal Guard Hall!)
  {
    const tiles = makeRoomBase();
    carveDoorW(tiles);
    tiles[1][9] = TileType.DOOR_SHUTTER; tiles[1][10] = TileType.DOOR_SHUTTER;
    tiles[4][6] = TileType.BRAZIER_UNLIT; tiles[4][13] = TileType.BRAZIER_UNLIT;
    m.set('2,2', {
      dungeonId: 'citadel', rx: 2, ry: 2, name: 'SHADOW SANCTUM', tiles, isDarkRoom: true,
      enemies: [{ type: 'darknut', col: 9, row: 7 }, { type: 'keese', col: 13, row: 8 }],
      chests: [],
      brazierPuzzle: {
        puzzleId: 'ct_brazier_2_2',
        coords: [{ col: 6, row: 4 }, { col: 13, row: 4 }],
        openShutter: {
          doorId: 'ct_shutter_2_2_N',
          tiles: [{ col: 9, row: 0 }, { col: 10, row: 0 }, { col: 9, row: 1 }, { col: 10, row: 1 }],
        },
      },
      signs: [],
    });
  }

  // (2,1) Royal Guard Hall -> Master Emerald Blade pedestal + Citadel Boss Key!
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles);
    tiles[4][9] = TileType.MASTER_PEDESTAL;
    tiles[4][14] = TileType.BOSS_CHEST_CLOSED;
    tiles[6][6] = TileType.LORE_TABLET;
    m.set('2,1', {
      dungeonId: 'citadel', rx: 2, ry: 1, name: 'ROYAL GUARD HALL', tiles,
      enemies: [{ type: 'darknut', col: 8, row: 8 }, { type: 'wizzrobe', col: 13, row: 7 }],
      chests: [{
        id: 'ct_boss_key', area: 'dungeon', dungeonId: 'citadel', rx: 2, ry: 1, col: 14, row: 4, isBossChest: true,
        reward: { kind: 'boss_key', dungeonId: 'citadel', label: 'ROYAL BOSS KEY', description: 'Unseals the Throne of Echoes where Malakor waits!' },
      }],
      signs: [{ col: 6, row: 6, title: 'MASTER BLADE', loreId: 'lore_master_blade', lines: ['Claim the Master Emerald Blade! At full life, it fires radiant emerald beams.'] }],
    });
  }

  // (1,1) Throne Antechamber
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles);
    tiles[1][9] = TileType.DOOR_BOSS; tiles[1][10] = TileType.DOOR_BOSS;
    for (let r = 2; r <= 11; r++) { tiles[r][9] = TileType.DUNGEON_CARPET; tiles[r][10] = TileType.DUNGEON_CARPET; }
    tiles[3][3] = TileType.POT; tiles[3][4] = TileType.POT; tiles[3][15] = TileType.POT; tiles[3][16] = TileType.POT;
    tiles[8][6] = TileType.LORE_TABLET;
    m.set('1,1', {
      dungeonId: 'citadel', rx: 1, ry: 1, name: 'THRONE ANTECHAMBER', tiles, enemies: [], chests: [],
      bonusPickups: [{ type: 'magic_jar', col: 13, row: 8 }, { type: 'heart', col: 14, row: 8 }],
      signs: [{ col: 6, row: 8, title: 'FINAL PROPHECY', loreId: 'lore_citadel', lines: ['Strike Malakor\'s dark orbs back with your sword or Mirror Aegis to shatter his shadow shield!'] }],
    });
  }

  // (1,0) Final Boss Chamber — Malakor, Lord of Echoes
  {
    const tiles = makeRoomBase();
    carveDoorS(tiles, TileType.DOOR_OPEN);
    tiles[1][6] = TileType.TORCH_WALL; tiles[1][13] = TileType.TORCH_WALL;
    for (let r = 3; r <= 10; r++) for (let c = 7; c <= 12; c++) tiles[r][c] = TileType.DUNGEON_CARPET;
    tiles[2][2] = TileType.POT; tiles[2][17] = TileType.POT; tiles[11][2] = TileType.POT; tiles[11][17] = TileType.POT;
    m.set('1,0', {
      dungeonId: 'citadel', rx: 1, ry: 0, name: 'THRONE OF ECHOES', tiles, enemies: [], chests: [], signs: [],
      isBossRoom: true, bossType: 'malakor',
    });
  }

  return m;
}

export function buildAllDungeons(): Record<DungeonId, Map<string, DungeonRoomDef>> {
  return {
    roots: buildRoots(),
    tides: buildTides(),
    ember: buildEmber(),
    citadel: buildCitadel(),
  };
}
