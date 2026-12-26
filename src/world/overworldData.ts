import type { ChestDef, EnemySpawn, SignDef } from '../types/game.ts';
import { OVERWORLD_COLS, OVERWORLD_ROWS, TileType } from '../types/game.ts';

export interface OverworldBuild {
  tiles: TileType[][];
  chests: ChestDef[];
  signs: SignDef[];
  enemies: EnemySpawn[];
  regionName: (x: number, y: number) => string;
}

function fillRect(grid: TileType[][], x: number, y: number, w: number, h: number, t: TileType): void {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      if (r >= 0 && r < OVERWORLD_ROWS && c >= 0 && c < OVERWORLD_COLS) {
        grid[r][c] = t;
      }
    }
  }
}

function stampHouse(grid: TileType[][], x: number, y: number, kind: 'home' | 'shop' | 'forge'): void {
  fillRect(grid, x, y, 5, 1, kind === 'forge' ? TileType.FORGE_ROOF : TileType.HOUSE_ROOF_TOP);
  if (kind !== 'forge') grid[y][x + 3] = TileType.CHIMNEY;
  fillRect(grid, x, y + 1, 5, 1, kind === 'forge' ? TileType.FORGE_ROOF : TileType.HOUSE_ROOF);
  fillRect(grid, x, y + 2, 5, 2, TileType.HOUSE_WALL);
  if (kind === 'shop') {
    grid[y + 2][x + 1] = TileType.HOUSE_WINDOW;
    grid[y + 2][x + 3] = TileType.SHOP_SIGN;
    grid[y + 3][x + 1] = TileType.HOUSE_WINDOW;
    grid[y + 3][x + 2] = TileType.SHOP_DOOR;
    grid[y + 3][x + 3] = TileType.HOUSE_WINDOW;
  } else if (kind === 'forge') {
    grid[y + 2][x + 1] = TileType.HOUSE_WINDOW;
    grid[y + 2][x + 3] = TileType.HOUSE_WINDOW;
    grid[y + 3][x + 2] = TileType.HOUSE_DOOR;
  } else {
    grid[y + 2][x + 1] = TileType.HOUSE_WINDOW;
    grid[y + 2][x + 3] = TileType.HOUSE_WINDOW;
    grid[y + 3][x + 2] = TileType.HOUSE_DOOR;
  }
}

function stampPortal(grid: TileType[][], col: number, row: number, portal: TileType): void {
  fillRect(grid, col - 2, row - 2, 6, 1, TileType.DUNGEON_ARCH_TOP);
  fillRect(grid, col - 2, row - 1, 6, 1, TileType.DUNGEON_ARCH_SIDE);
  grid[row - 1][col] = TileType.DUNGEON_ARCH_TOP;
  grid[row - 1][col + 1] = TileType.DUNGEON_ARCH_TOP;
  grid[row][col - 1] = TileType.DUNGEON_ARCH_SIDE;
  grid[row][col] = portal;
  grid[row][col + 1] = portal;
  grid[row][col + 2] = TileType.DUNGEON_ARCH_SIDE;
}

export function buildOverworld(): OverworldBuild {
  const tiles: TileType[][] = Array.from({ length: OVERWORLD_ROWS }, () =>
    Array.from({ length: OVERWORLD_COLS }, () => TileType.GRASS),
  );

  // Outer dense border
  fillRect(tiles, 0, 0, OVERWORLD_COLS, 2, TileType.PINE);
  fillRect(tiles, 0, OVERWORLD_ROWS - 2, OVERWORLD_COLS, 2, TileType.TREE);
  fillRect(tiles, 0, 0, 2, OVERWORLD_ROWS, TileType.TREE);
  fillRect(tiles, OVERWORLD_COLS - 2, 0, 2, OVERWORLD_ROWS, TileType.TREE);

  // Macro-region divider belts (3 cols x 3 rows of 24x18 tiles):
  // Col dividers at 23..24 and 47..48; Row dividers at 17..18 and 35..36
  fillRect(tiles, 23, 2, 2, 50, TileType.TREE);
  fillRect(tiles, 47, 2, 2, 50, TileType.TREE);
  fillRect(tiles, 2, 17, 68, 2, TileType.CLIFF);
  fillRect(tiles, 2, 35, 68, 2, TileType.FENCE);

  // Open major corridors through dividers
  // West <-> Center (rows 25..28)
  fillRect(tiles, 22, 25, 4, 4, TileType.DIRT_PATH);
  // Center <-> East (rows 25..28)
  fillRect(tiles, 46, 25, 4, 4, TileType.DIRT_PATH);
  // North-West <-> Center-North (rows 9..12)
  fillRect(tiles, 22, 9, 4, 4, TileType.DIRT_PATH);
  // Center-North <-> North-East (rows 9..12)
  fillRect(tiles, 46, 9, 4, 4, TileType.DIRT_PATH);
  // South-West <-> South (rows 42..45)
  fillRect(tiles, 22, 42, 4, 4, TileType.DIRT_PATH);
  // South <-> South-East (rows 42..45)
  fillRect(tiles, 46, 42, 4, 4, TileType.DIRT_PATH);

  // Vertical stairs & road links
  // NW <-> W (cols 10..12)
  fillRect(tiles, 10, 16, 3, 4, TileType.STAIRS);
  // N <-> Center (cols 34..37) -> leads straight to Citadel Seal!
  fillRect(tiles, 34, 16, 4, 4, TileType.STAIRS);
  // NE <-> E (cols 58..60)
  fillRect(tiles, 58, 16, 3, 4, TileType.STAIRS);
  // W <-> SW (cols 10..13)
  fillRect(tiles, 10, 34, 4, 4, TileType.DIRT_PATH);
  // Center <-> South (cols 34..37)
  fillRect(tiles, 34, 34, 4, 4, TileType.DIRT_PATH);
  // E <-> SE (cols 58..61)
  fillRect(tiles, 58, 34, 4, 4, TileType.DIRT_PATH);

  // Scatter wildflower patches organically
  for (let r = 3; r < OVERWORLD_ROWS - 3; r++) {
    for (let c = 3; c < OVERWORLD_COLS - 3; c++) {
      if (tiles[r][c] === TileType.GRASS && ((c * 17 + r * 31) % 29 === 0)) {
        tiles[r][c] = TileType.GRASS_FLOWERS;
      }
    }
  }

  // =========================================================================
  // 1. CENTER: VERDANT VILLAGE (cols 25..46, rows 19..34)
  // =========================================================================
  fillRect(tiles, 34, 19, 4, 16, TileType.DIRT_PATH);
  fillRect(tiles, 25, 25, 22, 4, TileType.DIRT_PATH);
  fillRect(tiles, 28, 24, 14, 6, TileType.DIRT_PATH);

  // Player's home (NW of plaza)
  stampHouse(tiles, 26, 20, 'home');
  // Barnaby's Shop (NE of plaza): door at (39, 23)!
  stampHouse(tiles, 37, 20, 'shop');
  // Torin's Blacksmith Forge (SE of plaza): anvil at (42, 31)
  stampHouse(tiles, 40, 29, 'forge');
  tiles[32][44] = TileType.ANVIL;
  fillRect(tiles, 38, 32, 6, 2, TileType.DIRT_PATH);

  // Village bushes, signs, Lore Stele #1
  tiles[30][28] = TileType.BUSH;
  tiles[31][28] = TileType.BUSH;
  tiles[30][29] = TileType.BUSH;
  tiles[31][29] = TileType.BUSH;
  tiles[24][33] = TileType.SIGN;
  tiles[26][38] = TileType.SIGN;
  tiles[31][32] = TileType.LORE_STELE; // lore_creation

  // =========================================================================
  // 2. WEST: WHISPERING GLADE (cols 2..22, rows 19..34)
  // =========================================================================
  fillRect(tiles, 10, 19, 2, 16, TileType.WATER);
  fillRect(tiles, 10, 25, 2, 3, TileType.BRIDGE);
  fillRect(tiles, 6, 25, 4, 3, TileType.DIRT_PATH);
  fillRect(tiles, 12, 25, 11, 3, TileType.DIRT_PATH);
  fillRect(tiles, 12, 19, 2, 7, TileType.DIRT_PATH);
  // Boomerang chest (ow_boomerang)
  fillRect(tiles, 5, 22, 3, 3, TileType.GRASS_FLOWERS);
  tiles[23][6] = TileType.CHEST_CLOSED;
  tiles[22][5] = TileType.BUSH;
  tiles[22][7] = TileType.BUSH;
  tiles[26][15] = TileType.SIGN;
  // Bramble-guarded Heart Container secret (burn with Lantern or Fire Rod!)
  fillRect(tiles, 3, 29, 5, 5, TileType.BRAMBLE);
  fillRect(tiles, 4, 30, 3, 3, TileType.GRASS_FLOWERS);
  tiles[31][5] = TileType.CHEST_CLOSED; // ow_heart_bramble
  tiles[29][5] = TileType.BRAMBLE;
  tiles[20][17] = TileType.TREE;
  tiles[32][16] = TileType.TREE;

  // =========================================================================
  // 3. NORTH-WEST: FAIRY SPRING & SANCTUM OF ROOTS (cols 2..22, rows 2..16)
  // =========================================================================
  fillRect(tiles, 4, 9, 9, 7, TileType.GRASS_FLOWERS);
  fillRect(tiles, 5, 10, 4, 4, TileType.WATER);
  fillRect(tiles, 6, 11, 2, 2, TileType.HEALING_SPRING);
  fillRect(tiles, 10, 10, 13, 2, TileType.DIRT_PATH);
  fillRect(tiles, 13, 6, 6, 4, TileType.RUINS_FLOOR);
  stampPortal(tiles, 15, 5, TileType.DUNGEON_ENTRANCE); // Dungeon 1: roots!
  tiles[7][13] = TileType.SIGN;
  tiles[14][15] = TileType.PINE;
  tiles[4][5] = TileType.PINE;

  // =========================================================================
  // 4. NORTH-CENTER: CITADEL OF ECHOES (cols 25..46, rows 2..16)
  // =========================================================================
  fillRect(tiles, 29, 4, 14, 12, TileType.RUINS_FLOOR);
  fillRect(tiles, 34, 10, 4, 7, TileType.DIRT_PATH);
  fillRect(tiles, 25, 9, 22, 3, TileType.RUINS_FLOOR);
  stampPortal(tiles, 35, 5, TileType.DUNGEON_ENTRANCE_CITADEL); // Dungeon 4: citadel!
  // Three-Crest Seal barrier directly across entrance (opens when all 3 Crests held)
  tiles[6][34] = TileType.RUINS_PILLAR;
  tiles[6][35] = TileType.CITADEL_SEAL;
  tiles[6][36] = TileType.CITADEL_SEAL;
  tiles[6][37] = TileType.RUINS_PILLAR;
  tiles[8][33] = TileType.LORE_STELE; // lore_citadel
  tiles[12][30] = TileType.RUINS_PILLAR;
  tiles[12][41] = TileType.RUINS_PILLAR;

  // =========================================================================
  // 5. NORTH-EAST: SKYBRIDGE APPROACH (cols 49..69, rows 2..16)
  // =========================================================================
  fillRect(tiles, 49, 9, 14, 3, TileType.RUINS_FLOOR);
  fillRect(tiles, 58, 12, 3, 5, TileType.RUINS_FLOOR);
  tiles[5][53] = TileType.RUINS_PILLAR;
  tiles[5][63] = TileType.RUINS_PILLAR;
  tiles[13][53] = TileType.RUINS_PILLAR;
  tiles[6][58] = TileType.CHEST_CLOSED; // ow_boots (Pegasus Boots!)
  tiles[6][56] = TileType.RUINS_PILLAR;
  tiles[6][60] = TileType.RUINS_PILLAR;

  // =========================================================================
  // 6. EAST: ASHEN RIDGE & EMBERFORGE CALDERA (cols 49..69, rows 19..34)
  // =========================================================================
  fillRect(tiles, 49, 19, 21, 16, TileType.VOLCANIC_GROUND);
  fillRect(tiles, 49, 25, 14, 3, TileType.VOLCANIC_GROUND);
  fillRect(tiles, 58, 28, 3, 7, TileType.VOLCANIC_GROUND);
  // Lava river bisecting ridge with stone bridge
  fillRect(tiles, 55, 19, 2, 16, TileType.LAVA);
  fillRect(tiles, 55, 25, 2, 3, TileType.BRIDGE);
  // Emberforge Caldera portal at (62..63, 22)
  stampPortal(tiles, 62, 22, TileType.DUNGEON_ENTRANCE_EMBER); // Dungeon 3: ember!
  tiles[24][60] = TileType.LORE_STELE; // lore_ember
  tiles[31][52] = TileType.BOULDER_CRACKED;
  tiles[32][52] = TileType.VOLCANIC_GROUND;

  // =========================================================================
  // 7. SOUTH-WEST: AZURE COAST & TIDEVAULT GROTTO (cols 2..22, rows 37..51)
  // =========================================================================
  fillRect(tiles, 2, 37, 21, 15, TileType.SAND);
  fillRect(tiles, 2, 46, 21, 6, TileType.WATER);
  fillRect(tiles, 2, 44, 21, 2, TileType.SHALLOW_WATER);
  // Wooden pier leading out toward Tidevault Grotto
  fillRect(tiles, 10, 42, 3, 6, TileType.BRIDGE);
  // Tidevault Grotto portal on cliff edge at (7..8, 40)
  stampPortal(tiles, 7, 40, TileType.DUNGEON_ENTRANCE_TIDES); // Dungeon 2: tides!
  tiles[41][14] = TileType.LORE_STELE; // lore_tides
  // Cracked boulder secret Heart Container cove at (4, 38)
  fillRect(tiles, 3, 37, 3, 3, TileType.BOULDER_SOLID);
  tiles[38][4] = TileType.CHEST_CLOSED; // ow_heart_coast
  tiles[39][4] = TileType.BOULDER_CRACKED;
  tiles[38][5] = TileType.BOULDER_SOLID;
  tiles[38][3] = TileType.BOULDER_SOLID;

  // =========================================================================
  // 8. SOUTH: SUNLIT MEADOW (cols 25..46, rows 37..51)
  // =========================================================================
  fillRect(tiles, 25, 42, 22, 3, TileType.DIRT_PATH);
  fillRect(tiles, 34, 37, 4, 6, TileType.DIRT_PATH);
  tiles[40][28] = TileType.LORE_STELE; // lore_malakor
  tiles[47][30] = TileType.BUSH;
  tiles[47][31] = TileType.BUSH;
  tiles[47][40] = TileType.TREE;
  tiles[40][43] = TileType.TREE;

  // =========================================================================
  // 9. SOUTH-EAST: SUNKEN RUINS (cols 49..69, rows 37..51)
  // =========================================================================
  fillRect(tiles, 50, 38, 19, 13, TileType.RUINS_FLOOR);
  fillRect(tiles, 49, 42, 2, 3, TileType.DIRT_PATH);
  tiles[39][53] = TileType.RUINS_PILLAR;
  tiles[39][64] = TileType.RUINS_PILLAR;
  tiles[49][53] = TileType.RUINS_PILLAR;
  tiles[49][64] = TileType.RUINS_PILLAR;
  // Push-block alcove guarding Bomb Bag (ow_bombs)
  tiles[41][58] = TileType.RUINS_PILLAR;
  tiles[41][59] = TileType.RUINS_PILLAR;
  tiles[41][60] = TileType.RUINS_PILLAR;
  tiles[42][58] = TileType.RUINS_PILLAR;
  tiles[42][60] = TileType.RUINS_PILLAR;
  tiles[42][59] = TileType.CHEST_CLOSED; // ow_bombs
  tiles[43][59] = TileType.PUSH_BLOCK_OW;
  // Grapple-post island across water holding Heart Container!
  fillRect(tiles, 60, 46, 8, 5, TileType.WATER);
  fillRect(tiles, 64, 47, 3, 3, TileType.RUINS_FLOOR);
  tiles[48][64] = TileType.GRAPPLE_POST;
  tiles[48][65] = TileType.CHEST_CLOSED; // ow_heart_hookshot

  const chests: ChestDef[] = [
    {
      id: 'ow_boomerang',
      area: 'overworld',
      col: 6,
      row: 23,
      reward: {
        kind: 'item',
        item: 'boomerang',
        label: 'GALE BOOMERANG',
        description: 'Press X to stun foes, flip crystals, and fetch loot!',
      },
    },
    {
      id: 'ow_heart_bramble',
      area: 'overworld',
      col: 5,
      row: 31,
      reward: {
        kind: 'heart_container',
        label: 'HEART CONTAINER',
        description: 'Burned the thorns! +1 Maximum Heart.',
      },
    },
    {
      id: 'ow_heart_coast',
      area: 'overworld',
      col: 4,
      row: 38,
      reward: {
        kind: 'heart_container',
        label: 'HEART CONTAINER',
        description: 'Blasted the cove stone! +1 Maximum Heart.',
      },
    },
    {
      id: 'ow_bombs',
      area: 'overworld',
      col: 59,
      row: 42,
      reward: {
        kind: 'bombs',
        amount: 10,
        label: 'BOMB BAG (+10)',
        description: 'Press X to blast cracked boulders & hidden walls!',
      },
    },
    {
      id: 'ow_heart_hookshot',
      area: 'overworld',
      col: 65,
      row: 48,
      reward: {
        kind: 'heart_container',
        label: 'HEART CONTAINER',
        description: 'Grappled the sunken island! +1 Maximum Heart.',
      },
    },
    {
      id: 'ow_boots',
      area: 'overworld',
      col: 58,
      row: 6,
      reward: {
        kind: 'boots',
        label: 'PEGASUS BOOTS',
        description: 'Press C or F to dash swiftly across danger!',
      },
    },
  ];

  const signs: SignDef[] = [
    {
      col: 33, row: 24, title: 'CROSSROADS',
      lines: ['WEST: Glade & Sanctum of Roots.', 'SOUTH-WEST: Azure Coast.', 'EAST: Ashen Ridge & Emberforge.'],
    },
    {
      col: 38, row: 26, title: 'VILLAGE SQUARE',
      lines: ['North: Barnaby\'s Shop & Mirror Aegis.', 'South-East: Torin\'s Blacksmith Forge.'],
    },
    {
      col: 32, row: 31, title: 'LORE: THE THREE SPIRITS', loreId: 'lore_creation',
      lines: ['Before dawn, the Spirits of Root, Tide, and Ember forged three Crests to shield Veridia.'],
    },
    {
      col: 15, row: 26, title: 'WHISPERING GLADE',
      lines: ['Bridge west holds the Gale Boomerang. Stairs north climb to the Fairy Spring & Sanctum of Roots.'],
    },
    {
      col: 13, row: 7, title: 'SANCTUM OF ROOTS',
      lines: ['Dungeon I: Reclaim the Emerald Crest of Roots from Sylvarok!'],
    },
    {
      col: 33, row: 8, title: 'CITADEL OF ECHOES', loreId: 'lore_citadel',
      lines: ['When all three Crests shine together, this seal breaks to open Malakor\'s sky fortress.'],
    },
    {
      col: 14, row: 41, title: 'LORE: TIDEVAULT GROTTO', loreId: 'lore_tides',
      lines: ['Dungeon II lies along the coral cliffs. Recover the Hookshot to cross its frozen lagoons.'],
    },
    {
      col: 60, row: 24, title: 'LORE: EMBERFORGE CALDERA', loreId: 'lore_ember',
      lines: ['Dungeon III burns east past the lava river. Relight its dark braziers with the Sun Lantern.'],
    },
    {
      col: 28, row: 40, title: 'LORE: MALAKOR', loreId: 'lore_malakor',
      lines: ['Malakor sought all three Crests to drown the world in echo-shadow. Stop him atop the spire!'],
    },
  ];

  const enemies: EnemySpawn[] = [
    // Whispering Glade
    { type: 'slime_green', col: 15, row: 23 },
    { type: 'slime_green', col: 16, row: 29 },
    { type: 'octorok', col: 7, row: 28 },
    // Fairy Spring road
    { type: 'slime_green', col: 17, row: 12 },
    // Azure Coast
    { type: 'octorok', col: 16, row: 42 },
    { type: 'slime_blue', col: 9, row: 43 },
    { type: 'octorok', col: 19, row: 40 },
    // Sunlit Meadow
    { type: 'slime_blue', col: 31, row: 42 },
    { type: 'moblin', col: 40, row: 44 },
    { type: 'octorok', col: 36, row: 47 },
    // Sunken Ruins
    { type: 'stalfos', col: 54, row: 41 },
    { type: 'moblin', col: 61, row: 40 },
    { type: 'darknut', col: 56, row: 47 },
    // Ashen Ridge
    { type: 'moblin', col: 52, row: 23 },
    { type: 'stalfos', col: 61, row: 29 },
    { type: 'wizzrobe', col: 65, row: 26 },
    // Skybridge Approach
    { type: 'darknut', col: 54, row: 10 },
    { type: 'wizzrobe', col: 62, row: 11 },
    { type: 'moblin', col: 58, row: 7 },
    // Citadel Plaza outer guards
    { type: 'darknut', col: 31, row: 10 },
    { type: 'darknut', col: 40, row: 10 },
  ];

  return {
    tiles,
    chests,
    signs,
    enemies,
    regionName(x: number, y: number): string {
      const col = x / 16;
      const row = y / 16;
      if (row < 18) {
        if (col < 24) return 'FAIRY SPRING';
        if (col < 48) return 'CITADEL PLAZA';
        return 'SKYBRIDGE APPROACH';
      }
      if (row >= 36) {
        if (col < 24) return 'AZURE COAST';
        if (col < 48) return 'SUNLIT MEADOW';
        return 'SUNKEN RUINS';
      }
      if (col < 24) return 'WHISPERING GLADE';
      if (col < 48) return 'VERDANT VILLAGE';
      return 'ASHEN RIDGE';
    },
  };
}
