export const TILE_SIZE = 16;
export const VIEW_WIDTH = 320;
export const HUD_HEIGHT = 32;
export const PLAYFIELD_HEIGHT = 224;
export const VIEW_HEIGHT = HUD_HEIGHT + PLAYFIELD_HEIGHT; // 256
export const ROOM_COLS = 20;
export const ROOM_ROWS = 14;
export const ROOM_WIDTH = ROOM_COLS * TILE_SIZE; // 320
export const ROOM_HEIGHT = ROOM_ROWS * TILE_SIZE; // 224

export const OVERWORLD_COLS = 72;
export const OVERWORLD_ROWS = 54;
export const DUNGEON_GRID_COLS = 3;
export const DUNGEON_GRID_ROWS = 3;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type AreaId = 'overworld' | 'shop' | 'dungeon';
export type DungeonId = 'roots' | 'tides' | 'ember' | 'citadel';
export type CrestId = 'roots' | 'tides' | 'ember';
export type BossType = 'sylvarok' | 'cryolux' | 'ignis' | 'malakor';
export type SwordTier = 1 | 2 | 3;
export type ShieldTier = 1 | 2;
export type ItemId = 'boomerang' | 'bombs' | 'bow' | 'hookshot' | 'lantern' | 'fire_rod';

export const TileType = {
  // Overworld & Biomes
  GRASS: 0,
  GRASS_FLOWERS: 1,
  DIRT_PATH: 2,
  TREE: 3,
  PINE: 4,
  WATER: 5,
  BRIDGE: 6,
  CLIFF: 7,
  STAIRS: 8,
  BUSH: 9,
  BUSH_CUT: 10,
  BOULDER_CRACKED: 11,
  SIGN: 12,
  HOUSE_WALL: 13,
  HOUSE_ROOF: 14,
  HOUSE_ROOF_TOP: 15,
  SHOP_DOOR: 16,
  DUNGEON_ENTRANCE: 17,
  HEALING_SPRING: 18,
  RUINS_PILLAR: 19,
  RUINS_FLOOR: 20,
  FENCE: 21,
  HOUSE_DOOR: 22,
  HOUSE_WINDOW: 23,
  SHOP_SIGN: 24,
  BOULDER_SOLID: 25,
  DUNGEON_ARCH_TOP: 26,
  DUNGEON_ARCH_SIDE: 27,
  ALTAR_BASE: 28,
  SAND: 70,
  SHALLOW_WATER: 71,
  LAVA: 72,
  VOLCANIC_GROUND: 73,
  FORGE_ROOF: 74,
  DUNGEON_ENTRANCE_TIDES: 75,
  DUNGEON_ENTRANCE_EMBER: 76,
  DUNGEON_ENTRANCE_CITADEL: 77,
  CITADEL_SEAL: 78,
  ANVIL: 79,
  LORE_STELE: 80,
  BRAMBLE: 81,
  CHIMNEY: 82,

  // Shop
  WOOD_FLOOR: 30,
  WOOD_WALL: 31,
  RUG: 32,
  COUNTER: 33,
  SHOP_EXIT: 34,
  TORCH_WALL: 35,
  SHOP_SHELF: 36,
  SHOP_TORCH: 37,

  // Dungeon
  DUNGEON_FLOOR: 40,
  DUNGEON_WALL: 41,
  DUNGEON_PILLAR: 42,
  PIT: 43,
  BRIDGE_MAGIC: 44,
  POT: 45,
  POT_BROKEN: 46,
  PUSH_BLOCK: 47,
  FLOOR_SWITCH: 48,
  FLOOR_SWITCH_DOWN: 49,
  CRYSTAL_BLUE: 50,
  CRYSTAL_GOLD: 51,
  DOOR_OPEN: 52,
  DOOR_LOCKED: 53,
  DOOR_SHUTTER: 54,
  DOOR_BOSS: 55,
  WALL_CRACKED: 56,
  CHEST_CLOSED: 57,
  CHEST_OPEN: 58,
  BOSS_CHEST_CLOSED: 59,
  BOSS_CHEST_OPEN: 60,
  DUNGEON_EXIT: 61,
  EMERALD_ALTAR: 62,
  LORE_TABLET: 63,
  DUNGEON_CARPET: 64,
  PUSH_BLOCK_OW: 65,

  // Expanded Dungeon Mechanics
  ICE_FLOOR: 85,
  ICE_BARRIER: 86,
  GRAPPLE_POST: 87,
  BRAZIER_UNLIT: 88,
  BRAZIER_LIT: 89,
  CREST_ALTAR_ROOTS: 90,
  CREST_ALTAR_TIDES: 91,
  CREST_ALTAR_EMBER: 92,
  MASTER_PEDESTAL: 93,
} as const;

export type TileType = (typeof TileType)[keyof typeof TileType];

export type GameStateMode =
  | 'intro'
  | 'title'
  | 'playing'
  | 'dialogue'
  | 'itemGet'
  | 'storyVision'
  | 'transition'
  | 'gameover'
  | 'victory';

export type EnemyType =
  | 'slime_green'
  | 'slime_blue'
  | 'octorok'
  | 'moblin'
  | 'keese'
  | 'frost_keese'
  | 'stalfos'
  | 'darknut'
  | 'wizzrobe';

export type PickupType =
  | 'heart'
  | 'magic_jar'
  | 'rupee_green'
  | 'rupee_blue'
  | 'rupee_red'
  | 'bomb'
  | 'arrow'
  | 'heart_container'
  | 'crest_roots'
  | 'crest_tides'
  | 'crest_ember';

export type ProjectileKind =
  | 'arrow'
  | 'boomerang'
  | 'bomb'
  | 'hookshot'
  | 'fireball'
  | 'sword_beam'
  | 'rock'
  | 'spear'
  | 'boss_orb'
  | 'frost_orb'
  | 'dark_orb'
  | 'magic_bolt';

export type ItemIconId =
  | ItemId
  | 'small_key'
  | 'boss_key'
  | 'heart_container'
  | 'magic_jar'
  | 'rupee_red'
  | 'emerald_crest'
  | 'crest_roots'
  | 'crest_tides'
  | 'crest_ember'
  | 'potion'
  | 'sunblade'
  | 'master_blade'
  | 'mirror_shield'
  | 'boots';

export type ChestReward =
  | { kind: 'item'; item: ItemId; amount?: number; label: string; description: string }
  | { kind: 'bombs'; amount: number; label: string; description: string }
  | { kind: 'arrows'; amount: number; label: string; description: string }
  | { kind: 'small_key'; dungeonId: DungeonId; label: string; description: string }
  | { kind: 'boss_key'; dungeonId: DungeonId; label: string; description: string }
  | { kind: 'heart_container'; label: string; description: string }
  | { kind: 'rupees'; amount: number; label: string; description: string }
  | { kind: 'sword'; tier: SwordTier; label: string; description: string }
  | { kind: 'shield'; tier: ShieldTier; label: string; description: string }
  | { kind: 'boots'; label: string; description: string };

export interface ChestDef {
  id: string;
  area: AreaId;
  dungeonId?: DungeonId;
  rx?: number;
  ry?: number;
  col: number;
  row: number;
  isBossChest?: boolean;
  hiddenUntilSolved?: boolean;
  reward: ChestReward;
}

export interface NpcEntity {
  id: string;
  name: string;
  sprite: 'elder' | 'woodsman' | 'merchant' | 'blacksmith' | 'marin';
  x: number;
  y: number;
  facing: Direction;
  lines: string[];
  dynamicLines?: () => string[];
  onTalk?: () => boolean; // returns true if handled with custom action/modal
}

export interface SignDef {
  col: number;
  row: number;
  title: string;
  lines: string[];
  loreId?: string;
}

export interface ShopItemDef {
  id: string;
  col: number;
  row: number;
  oneTime?: boolean;
  icon: 'potion' | 'magic_jar' | 'bombs' | 'bow' | 'arrows' | 'heart_container' | 'mirror_shield';
  name: string;
  price: number;
  description: string;
  altIcon?: 'arrows' | 'heart_container';
  altName?: string;
  altPrice?: number;
  altDescription?: string;
}

export interface EnemySpawn {
  type: EnemyType;
  col: number;
  row: number;
}

export interface PushBlockState {
  active: boolean;
  fromCol: number;
  fromRow: number;
  toCol: number;
  toRow: number;
  progress: number;
  area: AreaId;
}

export interface ItemGetState {
  icon: ItemIconId;
  title: string;
  description: string;
  timer: number;
}

export interface StoryVisionState {
  accent: 'emerald' | 'sapphire' | 'ruby' | 'gold';
  icon: 'crest_roots' | 'crest_tides' | 'crest_ember' | 'citadel_seal' | 'emerald_crest';
  title: string;
  pages: string[];
  pageIndex: number;
  charIndex: number;
  timer: number;
  onComplete?: () => void;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  iceVx: number;
  iceVy: number;
  facing: Direction;
  hp: number; // half-hearts (starts 6 = 3 full hearts, up to 20 = 10 full hearts)
  maxHp: number;
  magic: number; // 0..100
  maxMagic: number;
  rupees: number;
  swordTier: SwordTier;
  shieldTier: ShieldTier;
  hasPegasusBoots: boolean;
  dashTimer: number;
  dashCooldown: number;
  dashDir: Direction;
  keys: number; // active dungeon keys convenience
  hasBossKey: boolean; // active dungeon boss key convenience
  dungeonKeys: Record<DungeonId, number>;
  bossKeys: Record<DungeonId, boolean>;
  crests: CrestId[];
  bombs: number;
  maxBombs: number;
  arrows: number;
  maxArrows: number;
  unlockedItems: ItemId[];
  equippedItem: ItemId | null;
  swordTimer: number;
  swordDuration: number;
  swordDir: Direction;
  swordHitIds: Set<string>;
  spinCharge: number;
  spinReady: boolean;
  spinTimer: number;
  spinHitIds: Set<string>;
  shieldActive: boolean;
  hurtTimer: number;
  invulnTimer: number;
  knockVx: number;
  knockVy: number;
  walkPhase: number;
  moving: boolean;
  pushTimer: number;
  pushDir: Direction | null;
  pushTarget: { col: number; row: number } | null;
  itemCooldown: number;
  hookshotPulling: boolean;
  hookshotTargetX: number;
  hookshotTargetY: number;
  lanternGlowTimer: number;
}

export interface EnemyEntity {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction;
  hp: number;
  maxHp: number;
  speed: number;
  aiTimer: number;
  attackCooldown: number;
  hurtTimer: number;
  stunTimer: number;
  knockVx: number;
  knockVy: number;
  animPhase: number;
  hopZ: number;
  hopVz: number;
  phaseAlpha: number;
  alive: boolean;
}

export interface BossEntity {
  active: boolean;
  defeated: boolean;
  engaged: boolean;
  bossType: BossType;
  dungeonId: DungeonId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: Direction;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  state: 'idle' | 'walk' | 'telegraph' | 'attack' | 'dash' | 'teleport' | 'stunned' | 'dying';
  stateTimer: number;
  eyeOpen: boolean;
  shielded: boolean;
  hurtTimer: number;
  stunTimer: number;
  teleportTimer: number;
  orbitAngle: number;
  dashTargetX: number;
  dashTargetY: number;
  animPhase: number;
  deathTimer: number;
  nextSummonPhase: number;
  potsResetForPhase: number;
}

export interface ProjectileEntity {
  id: string;
  kind: ProjectileKind;
  fromPlayer: boolean;
  x: number;
  y: number;
  originX?: number;
  originY?: number;
  vx: number;
  vy: number;
  dir: Direction;
  life: number;
  maxLife: number;
  returning?: boolean;
  latched?: boolean;
  distance?: number;
  damage: number;
  active: boolean;
  animPhase: number;
  reflected?: boolean;
}

export interface PickupEntity {
  id: string;
  type: PickupType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  age: number;
  maxAge: number;
  grabbedByBoomerang?: boolean;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
  ring?: boolean;
  ringRadius?: number;
}

export interface WorldFlags {
  openedChests: string[];
  unlockedDoors: string[];
  bombedWalls: string[];
  solvedPuzzles: string[];
  purchasedShopItems: string[];
  discoveredLore: string[];
  litBraziers: string[];
  meltedIce: string[];
  burnedBrambles: string[];
  defeatedBosses: DungeonId[];
  visitedDungeonRooms: Record<DungeonId, string[]>;
  crystalGold: boolean;
  bossDefeated: boolean; // legacy alias synced to roots/final
  citadelUnlocked: boolean;
  masterBladeClaimed: boolean;
  emeraldCrestClaimed: boolean;
  swordUpgraded: boolean;
  enemiesDefeated: number;
  playTimeSeconds: number;
  seenIntro: boolean;
}

export interface SaveData {
  version: 2;
  area: AreaId;
  dungeonId: DungeonId;
  dungeonRoomX: number;
  dungeonRoomY: number;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  hp: number;
  maxHp: number;
  magic: number;
  maxMagic: number;
  rupees: number;
  swordTier: SwordTier;
  shieldTier: ShieldTier;
  hasPegasusBoots: boolean;
  dungeonKeys: Record<DungeonId, number>;
  bossKeys: Record<DungeonId, boolean>;
  crests: CrestId[];
  bombs: number;
  maxBombs: number;
  arrows: number;
  maxArrows: number;
  unlockedItems: ItemId[];
  equippedItem: ItemId | null;
  flags: WorldFlags;
}

export interface DialogueState {
  speaker: string;
  pages: string[];
  pageIndex: number;
  charIndex: number;
  timer: number;
  onComplete?: () => void;
}

export interface GameSnapshot {
  mode: GameStateMode;
  area: AreaId;
  dungeonId: DungeonId;
  regionLabel: string;
  objectiveText: string;
  hp: number;
  maxHp: number;
  magic: number;
  rupees: number;
  swordTier: SwordTier;
  shieldTier: ShieldTier;
  hasPegasusBoots: boolean;
  keys: number;
  hasBossKey: boolean;
  crests: CrestId[];
  defeatedBosses: DungeonId[];
  unlockedItems: ItemId[];
  discoveredLore: string[];
  openedChestsCount: number;
  totalChestsCount: number;
  citadelUnlocked: boolean;
  emeraldCrestClaimed: boolean;
  muted: boolean;
  hasSave: boolean;
  volume: number;
}
