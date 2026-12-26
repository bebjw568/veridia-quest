import type {
  AreaId,
  ChestDef,
  DungeonId,
  EnemyEntity,
  NpcEntity,
  PickupEntity,
  ShopItemDef,
  SignDef,
  WorldFlags,
} from '../types/game.ts';
import {
  OVERWORLD_COLS,
  OVERWORLD_ROWS,
  ROOM_COLS,
  ROOM_ROWS,
  TILE_SIZE,
  TileType,
} from '../types/game.ts';
import { buildOverworld } from './overworldData.ts';
import { buildShop } from './shopData.ts';
import { buildAllDungeons } from './dungeonData.ts';
import type { DungeonRoomDef } from './dungeonData.ts';

export type { DungeonRoomDef };

export const DUNGEON_EXIT_TO_OVERWORLD: Record<DungeonId, { x: number; y: number }> = {
  roots: { x: 15.5 * TILE_SIZE, y: 6.8 * TILE_SIZE },
  tides: { x: 7.5 * TILE_SIZE, y: 41.8 * TILE_SIZE },
  ember: { x: 62.5 * TILE_SIZE, y: 23.8 * TILE_SIZE },
  citadel: { x: 35.5 * TILE_SIZE, y: 7.2 * TILE_SIZE },
};

export class WorldManager {
  area: AreaId = 'overworld';
  dungeonId: DungeonId = 'roots';
  dungeonRoomX = 1;
  dungeonRoomY = 2;

  private owData = buildOverworld();
  private shopData = buildShop();
  private allDungeons = buildAllDungeons();

  owTiles: TileType[][] = [];
  shopTiles: TileType[][] = [];
  activeRoomTiles: TileType[][] = [];
  activeRoomDef: DungeonRoomDef;

  allChests: ChestDef[] = [];
  activeChests: ChestDef[] = [];
  activeSigns: SignDef[] = [];
  activeShopItems: ShopItemDef[] = [];
  activeNpcs: NpcEntity[] = [];

  bossShutterClosed = false;

  constructor() {
    this.activeRoomDef = this.allDungeons.roots.get('1,2')!;
    this.collectAllChests();
    this.resetMaps();
  }

  private collectAllChests(): void {
    this.allChests = [...this.owData.chests];
    for (const dId of ['roots', 'tides', 'ember', 'citadel'] as DungeonId[]) {
      for (const room of this.allDungeons[dId].values()) {
        this.allChests.push(...room.chests);
      }
    }
  }

  resetMaps(): void {
    this.owTiles = this.owData.tiles.map((row) => [...row]);
    this.shopTiles = this.shopData.tiles.map((row) => [...row]);
    this.activeRoomTiles = this.cloneRoomTiles('roots', '1,2');
  }

  private cloneRoomTiles(dId: DungeonId, key: string): TileType[][] {
    const def = this.allDungeons[dId].get(key)!;
    return def.tiles.map((row) => [...row]);
  }

  getTotalChestsCount(): number {
    return this.allChests.length;
  }

  getWidthPx(): number {
    return this.area === 'overworld' ? OVERWORLD_COLS * TILE_SIZE : ROOM_COLS * TILE_SIZE;
  }

  getHeightPx(): number {
    return this.area === 'overworld' ? OVERWORLD_ROWS * TILE_SIZE : ROOM_ROWS * TILE_SIZE;
  }

  getCols(): number {
    return this.area === 'overworld' ? OVERWORLD_COLS : ROOM_COLS;
  }

  getRows(): number {
    return this.area === 'overworld' ? OVERWORLD_ROWS : ROOM_ROWS;
  }

  getRegionLabel(playerX: number, playerY: number): string {
    if (this.area === 'shop') return "BARNABY'S SHOP";
    if (this.area === 'dungeon') return this.activeRoomDef.name;
    return this.owData.regionName(playerX, playerY);
  }

  getTile = (col: number, row: number): TileType => {
    const grid =
      this.area === 'overworld'
        ? this.owTiles
        : this.area === 'shop'
          ? this.shopTiles
          : this.activeRoomTiles;
    if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) {
      return this.area === 'dungeon' ? TileType.DUNGEON_WALL : TileType.TREE;
    }
    return grid[row][col];
  };

  setTile(col: number, row: number, tile: TileType): void {
    const grid =
      this.area === 'overworld'
        ? this.owTiles
        : this.area === 'shop'
          ? this.shopTiles
          : this.activeRoomTiles;
    if (row >= 0 && row < grid.length && col >= 0 && col < grid[0].length) {
      grid[row][col] = tile;
    }
  }

  getRoomKey(rx = this.dungeonRoomX, ry = this.dungeonRoomY): string {
    return `${rx},${ry}`;
  }

  hasDungeonRoom(rx: number, ry: number, dId = this.dungeonId): boolean {
    return this.allDungeons[dId].has(`${rx},${ry}`);
  }

  applyOverworldFlags(flags: WorldFlags): void {
    for (const chest of this.owData.chests) {
      if (flags.openedChests.includes(chest.id)) {
        this.owTiles[chest.row][chest.col] = TileType.CHEST_OPEN;
      }
    }
    for (const bw of flags.bombedWalls) {
      if (bw.startsWith('ow_')) {
        const [, rStr, cStr] = bw.split('_');
        const r = Number(rStr);
        const c = Number(cStr);
        if (!Number.isNaN(r) && !Number.isNaN(c)) {
          this.owTiles[r][c] = this.owTiles[r][c] === TileType.BOULDER_CRACKED ? TileType.SAND : TileType.DIRT_PATH;
        }
      }
    }
    for (const bb of flags.burnedBrambles) {
      const [rStr, cStr] = bb.split('_');
      const r = Number(rStr);
      const c = Number(cStr);
      if (!Number.isNaN(r) && !Number.isNaN(c)) {
        this.owTiles[r][c] = TileType.GRASS_FLOWERS;
      }
    }
    if (flags.solvedPuzzles.includes('ow_ruins_block')) {
      this.owTiles[43][59] = TileType.RUINS_FLOOR;
      this.owTiles[43][57] = TileType.PUSH_BLOCK_OW;
    }
    if (flags.citadelUnlocked) {
      this.owTiles[6][35] = TileType.RUINS_FLOOR;
      this.owTiles[6][36] = TileType.RUINS_FLOOR;
    }
  }

  loadArea(
    area: AreaId,
    flags: WorldFlags,
    dungeonId: DungeonId = this.dungeonId,
    rx = this.dungeonRoomX,
    ry = this.dungeonRoomY,
    makeEnemy: (spawn: { type: EnemyEntity['type']; col: number; row: number }, idx: number) => EnemyEntity,
    makePickup: (type: PickupEntity['type'], x: number, y: number) => PickupEntity,
    getNpcDynamicLines?: (id: string) => () => string[],
    onNpcTalk?: (id: string) => () => boolean,
  ): { enemies: EnemyEntity[]; pickups: PickupEntity[] } {
    this.area = area;
    this.bossShutterClosed = false;
    const enemies: EnemyEntity[] = [];
    const pickups: PickupEntity[] = [];

    if (area === 'overworld') {
      this.applyOverworldFlags(flags);
      this.activeChests = this.owData.chests;
      this.activeSigns = this.owData.signs;
      this.activeShopItems = [];
      this.activeNpcs = [
        {
          id: 'elder', name: 'ELDER ROWANWOOD', sprite: 'elder',
          x: 32 * TILE_SIZE, y: 25 * TILE_SIZE, facing: 'down', lines: [],
          dynamicLines: getNpcDynamicLines?.('elder'),
        },
        {
          id: 'blacksmith', name: 'TORIN THE SMITH', sprite: 'blacksmith',
          x: 42 * TILE_SIZE, y: 33 * TILE_SIZE, facing: 'down', lines: [],
          dynamicLines: getNpcDynamicLines?.('blacksmith'),
          onTalk: onNpcTalk?.('blacksmith'),
        },
        {
          id: 'woodsman', name: 'PIP THE WOODSMAN', sprite: 'woodsman',
          x: 15 * TILE_SIZE, y: 24 * TILE_SIZE, facing: 'down',
          lines: [
            'Cross the river west for the Gale Boomerang! Thick brambles south-west hide a heart if you ever find a Lantern.',
          ],
        },
        {
          id: 'marin', name: 'MARIN', sprite: 'marin',
          x: 12 * TILE_SIZE, y: 41 * TILE_SIZE, facing: 'down',
          lines: [
            'The Tidevault waves sound restless today. Inside awaits the Hookshot — and the Sapphire Crest!',
          ],
        },
      ];
      this.owData.enemies.forEach((sp, i) => enemies.push(makeEnemy(sp, i)));
    } else if (area === 'shop') {
      this.activeChests = [];
      this.activeSigns = [];
      this.activeShopItems = this.shopData.items;
      this.activeNpcs = [
        {
          id: 'merchant', name: 'BARNABY', sprite: 'merchant',
          x: 9.5 * TILE_SIZE, y: 4 * TILE_SIZE - 2, facing: 'down',
          lines: ['Welcome! Step up to any pedestal and press Z or Space. The Mirror Aegis reflects dark magic!'],
        },
      ];
    } else {
      this.dungeonId = dungeonId;
      this.dungeonRoomX = rx;
      this.dungeonRoomY = ry;
      const key = this.getRoomKey(rx, ry);
      if (!flags.visitedDungeonRooms[dungeonId]) {
        flags.visitedDungeonRooms[dungeonId] = [];
      }
      if (!flags.visitedDungeonRooms[dungeonId].includes(key)) {
        flags.visitedDungeonRooms[dungeonId].push(key);
      }

      this.activeRoomDef = this.allDungeons[dungeonId].get(key)!;
      this.activeRoomTiles = this.cloneRoomTiles(dungeonId, key);
      this.activeChests = this.activeRoomDef.chests;
      this.activeSigns = this.activeRoomDef.signs;
      this.activeShopItems = [];
      this.activeNpcs = [];

      // Restore unlocked locked doors / boss doors
      if (flags.unlockedDoors.includes(`${dungeonId}_${key}_E`)) {
        this.setTile(18, 6, TileType.DOOR_OPEN); this.setTile(19, 6, TileType.DOOR_OPEN);
        this.setTile(18, 7, TileType.DOOR_OPEN); this.setTile(19, 7, TileType.DOOR_OPEN);
      }
      if (flags.unlockedDoors.includes(`${dungeonId}_${key}_N_BOSS`)) {
        this.setTile(9, 0, TileType.DOOR_OPEN); this.setTile(10, 0, TileType.DOOR_OPEN);
        this.setTile(9, 1, TileType.DOOR_OPEN); this.setTile(10, 1, TileType.DOOR_OPEN);
      }

      // Bombed walls
      if (dungeonId === 'roots' && key === '0,1' && flags.bombedWalls.includes('roots_wall_0_1_N')) {
        this.setTile(9, 0, TileType.DOOR_OPEN); this.setTile(10, 0, TileType.DOOR_OPEN);
        this.setTile(9, 1, TileType.DOOR_OPEN); this.setTile(10, 1, TileType.DOOR_OPEN);
      }

      // Push block puzzle solved
      if (this.activeRoomDef.hasPushPuzzle && flags.solvedPuzzles.includes(this.activeRoomDef.hasPushPuzzle.puzzleId)) {
        const pz = this.activeRoomDef.hasPushPuzzle;
        this.setTile(pz.blockCol, pz.blockRow, TileType.DUNGEON_FLOOR);
        this.setTile(pz.switchCol, pz.switchRow, TileType.PUSH_BLOCK);
      }

      // Lit braziers & solved brazier puzzles
      for (const bKey of flags.litBraziers) {
        const [bD, bR, bC, bRow] = bKey.split(':');
        if (bD === dungeonId && bR === key) {
          this.setTile(Number(bC), Number(bRow), TileType.BRAZIER_LIT);
        }
      }
      if (this.activeRoomDef.brazierPuzzle && flags.solvedPuzzles.includes(this.activeRoomDef.brazierPuzzle.puzzleId)) {
        for (const bt of this.activeRoomDef.brazierPuzzle.bridgeTiles ?? []) {
          this.setTile(bt.col, bt.row, TileType.BRIDGE_MAGIC);
        }
        for (const st of this.activeRoomDef.brazierPuzzle.openShutter?.tiles ?? []) {
          this.setTile(st.col, st.row, TileType.DOOR_OPEN);
        }
      }

      // Melted ice barriers
      for (const iceKey of flags.meltedIce) {
        const [iD, iR, iC, iRow] = iceKey.split(':');
        if (iD === dungeonId && iR === key) {
          this.setTile(Number(iC), Number(iRow), TileType.ICE_FLOOR);
        }
      }

      // Roots crystal switch bridge
      if (dungeonId === 'roots' && key === '2,2' && flags.crystalGold) {
        this.setTile(9, 9, TileType.CRYSTAL_GOLD);
        this.setTile(9, 6, TileType.BRIDGE_MAGIC); this.setTile(10, 6, TileType.BRIDGE_MAGIC);
        this.setTile(9, 7, TileType.BRIDGE_MAGIC); this.setTile(10, 7, TileType.BRIDGE_MAGIC);
      }

      // Combat-clear shutters
      if (flags.solvedPuzzles.includes(`clear_${dungeonId}_${key}`)) {
        for (const s of this.activeRoomDef.shutterClearsOnEnemies ?? []) {
          this.setTile(s.col, s.row, TileType.DOOR_OPEN);
        }
      }

      // Master Emerald Blade pedestal
      if (dungeonId === 'citadel' && key === '2,1' && flags.masterBladeClaimed) {
        this.setTile(9, 4, TileType.DUNGEON_FLOOR);
      }

      // Defeated boss crest altars
      if (key === '1,0' && flags.defeatedBosses.includes(dungeonId)) {
        if (dungeonId === 'roots' && !flags.solvedPuzzles.includes('crest_claimed_roots')) {
          this.setTile(9, 3, TileType.CREST_ALTAR_ROOTS);
        } else if (dungeonId === 'tides' && !flags.solvedPuzzles.includes('crest_claimed_tides')) {
          this.setTile(9, 3, TileType.CREST_ALTAR_TIDES);
        } else if (dungeonId === 'ember' && !flags.solvedPuzzles.includes('crest_claimed_ember')) {
          this.setTile(9, 3, TileType.CREST_ALTAR_EMBER);
        }
      }

      // Apply opened / hidden chests
      for (const ch of this.activeRoomDef.chests) {
        const opened = flags.openedChests.includes(ch.id);
        if (opened) {
          this.setTile(ch.col, ch.row, ch.isBossChest ? TileType.BOSS_CHEST_OPEN : TileType.CHEST_OPEN);
        } else if (!ch.hiddenUntilSolved || flags.solvedPuzzles.includes(`chest_revealed_${ch.id}`)) {
          this.setTile(ch.col, ch.row, ch.isBossChest ? TileType.BOSS_CHEST_CLOSED : TileType.CHEST_CLOSED);
        } else {
          this.setTile(ch.col, ch.row, TileType.DUNGEON_FLOOR);
        }
      }

      // Enemies (respawn normal hub foes; clear rooms stay cleared if they rewarded chests/shutters)
      if (!flags.solvedPuzzles.includes(`clear_${dungeonId}_${key}`) || key === '1,1') {
        this.activeRoomDef.enemies.forEach((sp, i) => enemies.push(makeEnemy(sp, i)));
      }

      // One-time room pickups
      if (!flags.solvedPuzzles.includes(`pickups_${dungeonId}_${key}`)) {
        for (const bp of this.activeRoomDef.bonusPickups ?? []) {
          pickups.push(makePickup(bp.type, bp.col * TILE_SIZE + 4, bp.row * TILE_SIZE + 4));
        }
      }
    }

    return { enemies, pickups };
  }

  flipCrystalBridge(flags: WorldFlags): void {
    flags.crystalGold = true;
    this.setTile(9, 9, TileType.CRYSTAL_GOLD);
    this.setTile(9, 6, TileType.BRIDGE_MAGIC); this.setTile(10, 6, TileType.BRIDGE_MAGIC);
    this.setTile(9, 7, TileType.BRIDGE_MAGIC); this.setTile(10, 7, TileType.BRIDGE_MAGIC);
  }

  setBossRoomShutter(closed: boolean): void {
    this.bossShutterClosed = closed;
    const t = closed ? TileType.DOOR_SHUTTER : TileType.DOOR_OPEN;
    this.setTile(9, 12, t); this.setTile(10, 12, t);
    this.setTile(9, 13, t); this.setTile(10, 13, t);
  }

  resetBossPots(): void {
    if (this.area !== 'dungeon' || this.getRoomKey() !== '1,0') return;
    this.setTile(2, 2, TileType.POT); this.setTile(17, 2, TileType.POT);
    this.setTile(2, 11, TileType.POT); this.setTile(17, 11, TileType.POT);
  }
}
