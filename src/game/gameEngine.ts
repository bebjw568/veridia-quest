import type {
  AreaId,
  BossEntity,
  ChestDef,
  CrestId,
  DialogueState,
  Direction,
  DungeonId,
  EnemyEntity,
  GameSnapshot,
  GameStateMode,
  ItemGetState,
  ItemId,
  Particle,
  PickupEntity,
  PickupType,
  PlayerState,
  ProjectileEntity,
  PushBlockState,
  SaveData,
  ShopItemDef,
  StoryVisionState,
  WorldFlags,
} from '../types/game.ts';
import {
  HUD_HEIGHT,
  PLAYFIELD_HEIGHT,
  ROOM_COLS,
  ROOM_HEIGHT,
  ROOM_ROWS,
  ROOM_WIDTH,
  TILE_SIZE,
  TileType,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from '../types/game.ts';
import { SoundEngine } from '../audio/soundEngine.ts';
import { Camera } from '../engine/camera.ts';
import { isTileSolid, moveWithCollision, rectsOverlap } from '../engine/collision.ts';
import { InputManager } from '../engine/input.ts';
import type { InputAction } from '../engine/input.ts';
import { clearSavedGame, hasSavedGame, loadGame, saveGame } from '../engine/save.ts';
import { createBoss, updateBoss } from '../entities/boss.ts';
import { createEnemy, updateEnemy } from '../entities/enemies.ts';
import { drawParticles, spawnBurst, spawnRing, updateParticles } from '../entities/particles.ts';
import { AtmosphereRenderer } from '../graphics/atmosphere.ts';
import {
  drawBossBar,
  drawDialogueBox,
  drawGameOverOverlay,
  drawItemGetBanner,
  drawTopHud,
  drawVictoryOverlay,
} from '../graphics/hud.ts';
import {
  drawAnimatedTitleSplash,
  drawIntroCutscene,
  drawStoryVision,
  INTRO_TOTAL_DURATION,
} from '../graphics/introCutscene.ts';
import { PALETTE } from '../graphics/palette.ts';
import { drawPixelTextCentered } from '../graphics/pixelArt.ts';
import { buildSpriteBank } from '../graphics/sprites.ts';
import type { SpriteBank } from '../graphics/sprites.ts';
import { buildTileAtlas } from '../graphics/tiles.ts';
import type { TileAtlas } from '../graphics/tiles.ts';
import { getCitadelSealVision, getCrestVision, getCurrentObjective, LORE_CHAPTERS } from '../world/storyData.ts';
import { DUNGEON_EXIT_TO_OVERWORLD, WorldManager } from '../world/worldManager.ts';

interface GameEngineHooks {
  isDialogOpen: () => boolean;
  onSnapshot: (snap: GameSnapshot) => void;
  onAnnounce: (message: string) => void;
}

interface PendingTransition {
  area: AreaId;
  dungeonId: DungeonId;
  rx: number;
  ry: number;
  spawnX: number;
  spawnY: number;
  facing: Direction;
  phase: 'out' | 'in';
  timer: number;
  duration: number;
}

function defaultFlags(): WorldFlags {
  return {
    openedChests: [],
    unlockedDoors: [],
    bombedWalls: [],
    solvedPuzzles: [],
    purchasedShopItems: [],
    discoveredLore: [],
    litBraziers: [],
    meltedIce: [],
    burnedBrambles: [],
    defeatedBosses: [],
    visitedDungeonRooms: { roots: [], tides: [], ember: [], citadel: [] },
    crystalGold: false,
    bossDefeated: false,
    citadelUnlocked: false,
    masterBladeClaimed: false,
    emeraldCrestClaimed: false,
    swordUpgraded: false,
    enemiesDefeated: 0,
    playTimeSeconds: 0,
    seenIntro: false,
  };
}

function defaultPlayer(): PlayerState {
  return {
    x: 35 * TILE_SIZE + 8,
    y: 26 * TILE_SIZE,
    vx: 0,
    vy: 0,
    iceVx: 0,
    iceVy: 0,
    facing: 'down',
    hp: 6,
    maxHp: 6,
    magic: 100,
    maxMagic: 100,
    rupees: 25,
    swordTier: 1,
    shieldTier: 1,
    hasPegasusBoots: false,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: 'down',
    keys: 0,
    hasBossKey: false,
    dungeonKeys: { roots: 0, tides: 0, ember: 0, citadel: 0 },
    bossKeys: { roots: false, tides: false, ember: false, citadel: false },
    crests: [],
    bombs: 0,
    maxBombs: 20,
    arrows: 0,
    maxArrows: 30,
    unlockedItems: [],
    equippedItem: null,
    swordTimer: 0,
    swordDuration: 0.2,
    swordDir: 'down',
    swordHitIds: new Set(),
    spinCharge: 0,
    spinReady: false,
    spinTimer: 0,
    spinHitIds: new Set(),
    shieldActive: false,
    hurtTimer: 0,
    invulnTimer: 0,
    knockVx: 0,
    knockVy: 0,
    walkPhase: 0,
    moving: false,
    pushTimer: 0,
    pushDir: null,
    pushTarget: null,
    itemCooldown: 0,
    hookshotPulling: false,
    hookshotTargetX: 0,
    hookshotTargetY: 0,
    lanternGlowTimer: 0,
  };
}

const ITEM_ORDER: ItemId[] = ['boomerang', 'bombs', 'bow', 'hookshot', 'lantern', 'fire_rod'];

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tiles: TileAtlas;
  private sprites: SpriteBank;
  private atmosphere = new AtmosphereRenderer();
  private sound = new SoundEngine();
  private input: InputManager;
  private camera = new Camera();
  private world = new WorldManager();
  private hooks: GameEngineHooks;

  private mode: GameStateMode = 'intro';
  private player: PlayerState = defaultPlayer();
  private flags: WorldFlags = defaultFlags();
  private enemies: EnemyEntity[] = [];
  private boss: BossEntity = createBoss('sylvarok', 'roots');
  private projectiles: ProjectileEntity[] = [];
  private pickups: PickupEntity[] = [];
  private particles: Particle[] = [];

  private dialogue: DialogueState | null = null;
  private itemGet: ItemGetState | null = null;
  private storyVision: StoryVisionState | null = null;
  private transition: PendingTransition | null = null;
  private pushBlock: PushBlockState | null = null;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsedTime = 0;
  private introTime = 0;
  private splashTime = 0;
  private swordDropPlayed = false;
  private hitstopTimer = 0;
  private menuSelection = 0;
  private healingCooldown = 0;
  private transitionCooldown = 0;
  private lastSnapshotTime = 0;
  private lastRegion = '';
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, hooks: GameEngineHooks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.hooks = hooks;

    this.tiles = buildTileAtlas();
    this.sprites = buildSpriteBank();
    this.input = new InputManager(hooks.isDialogOpen, () => this.sound.unlock());

    this.loadAreaInternal('overworld', 35 * TILE_SIZE + 8, 26 * TILE_SIZE, 'down');
    this.camera.snapTo(this.player.x + 8, this.player.y + 8, this.world.getWidthPx(), this.world.getHeightPx());

    // Start on animated Intro Cutscene for brand-new players, or Title Splash if save exists
    if (hasSavedGame()) {
      this.mode = 'title';
      this.splashTime = 0;
      this.menuSelection = 1;
    } else {
      this.mode = 'intro';
      this.introTime = 0;
    }

    this.exposeDevHook();
    this.emitSnapshot(true);
  }

  private exposeDevHook(): void {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__veridiaDebug = {
      startNewGame: () => this.startNewGame(),
      playIntro: (atSec = 0) => this.playIntro(atSec),
      showTitle: () => this.showTitleSplash(),
      warp: (area: AreaId, col: number, row: number) => {
        this.mode = 'playing';
        this.loadAreaInternal(area, col * TILE_SIZE, row * TILE_SIZE, 'down');
        this.camera.snapTo(this.player.x + 8, this.player.y + 8, this.world.getWidthPx(), this.world.getHeightPx());
        this.syncMusic();
        this.emitSnapshot(true);
      },
      warpDungeon: (dId: DungeonId, rx: number, ry: number, col: number, row: number) => {
        this.mode = 'playing';
        this.loadAreaInternal('dungeon', col * TILE_SIZE, row * TILE_SIZE, 'down', dId, rx, ry);
        this.camera.snapTo(ROOM_WIDTH / 2, ROOM_HEIGHT / 2, ROOM_WIDTH, ROOM_HEIGHT);
        this.syncMusic();
        this.emitSnapshot(true);
      },
      grantFullArsenal: () => {
        this.player.unlockedItems = [...ITEM_ORDER];
        this.player.equippedItem = 'hookshot';
        this.player.swordTier = 3;
        this.player.shieldTier = 2;
        this.player.hasPegasusBoots = true;
        this.player.bombs = 18;
        this.player.arrows = 28;
        this.player.magic = 100;
        this.player.rupees = 250;
        this.player.maxHp = 16;
        this.player.hp = 16;
        this.player.crests = ['roots', 'tides', 'ember'];
        this.player.dungeonKeys = { roots: 2, tides: 2, ember: 2, citadel: 2 };
        this.player.bossKeys = { roots: true, tides: true, ember: true, citadel: true };
        this.syncActiveDungeonKeys();
        this.emitSnapshot(true);
      },
      getState: () => ({
        mode: this.mode,
        area: this.world.area,
        dungeon: this.world.dungeonId,
        room: [this.world.dungeonRoomX, this.world.dungeonRoomY],
        player: [Math.round(this.player.x), Math.round(this.player.y)],
        hp: this.player.hp,
        magic: Math.round(this.player.magic),
        crests: this.player.crests,
        items: this.player.unlockedItems,
        swordTier: this.player.swordTier,
      }),
    };
  }

  playIntro(atSec = 0): void {
    this.sound.unlock();
    this.mode = 'intro';
    this.introTime = atSec;
    this.sound.playMusic('intro');
    this.emitSnapshot(true);
  }

  showTitleSplash(): void {
    this.sound.unlock();
    this.mode = 'title';
    this.splashTime = 0;
    this.swordDropPlayed = false;
    this.menuSelection = hasSavedGame() ? 1 : 0;
    this.sound.playMusic('title');
    this.emitSnapshot(true);
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const loop = (now: number) => {
      if (this.destroyed) return;
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.tick(dt);
      this.render(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.input.destroy();
  }

  setTouchAction(action: InputAction, active: boolean): void {
    this.input.setTouchAction(action, active);
  }

  toggleMute(): boolean {
    this.sound.unlock();
    const m = this.sound.toggleMute();
    this.emitSnapshot(true);
    return m;
  }

  setVolume(val: number): void {
    this.sound.unlock();
    this.sound.setVolume(val);
    this.emitSnapshot(true);
  }

  handleCanvasClick(): void {
    this.sound.unlock();
    this.canvas.focus();
    if (this.mode === 'intro') {
      this.showTitleSplash();
    } else if (this.mode === 'title') {
      this.activateTitleSelection();
    } else if (this.mode === 'dialogue') {
      this.advanceDialogue();
    } else if (this.mode === 'itemGet') {
      this.closeItemGet();
    } else if (this.mode === 'storyVision') {
      this.advanceStoryVision();
    }
  }

  startNewGame(): void {
    this.sound.unlock();
    this.flags = defaultFlags();
    this.flags.seenIntro = true;
    this.player = defaultPlayer();
    this.boss = createBoss('sylvarok', 'roots');
    this.world.resetMaps();
    this.dialogue = null;
    this.itemGet = null;
    this.storyVision = null;
    this.transition = null;
    this.pushBlock = null;
    this.mode = 'playing';
    this.loadAreaInternal('overworld', 35 * TILE_SIZE + 8, 26 * TILE_SIZE, 'down');
    this.camera.snapTo(this.player.x + 8, this.player.y + 8, this.world.getWidthPx(), this.world.getHeightPx());
    this.syncMusic();
    this.saveCurrentProgress();
    this.hooks.onAnnounce('New quest begun in Verdant Village.');
    this.emitSnapshot(true);
  }

  continueFromSave(): boolean {
    this.sound.unlock();
    const data = loadGame();
    if (!data) return false;
    this.flags = { ...defaultFlags(), ...data.flags };
    this.player = defaultPlayer();
    Object.assign(this.player, {
      facing: data.playerFacing,
      hp: Math.max(2, data.hp),
      maxHp: data.maxHp,
      magic: data.magic ?? 100,
      maxMagic: data.maxMagic ?? 100,
      rupees: data.rupees,
      swordTier: data.swordTier ?? 1,
      shieldTier: data.shieldTier ?? 1,
      hasPegasusBoots: Boolean(data.hasPegasusBoots),
      dungeonKeys: { ...this.player.dungeonKeys, ...data.dungeonKeys },
      bossKeys: { ...this.player.bossKeys, ...data.bossKeys },
      crests: [...(data.crests ?? [])],
      bombs: data.bombs,
      maxBombs: data.maxBombs,
      arrows: data.arrows,
      maxArrows: data.maxArrows,
      unlockedItems: [...data.unlockedItems],
      equippedItem: data.equippedItem,
    });
    this.world.resetMaps();
    this.dialogue = null;
    this.itemGet = null;
    this.storyVision = null;
    this.transition = null;
    this.pushBlock = null;
    this.mode = 'playing';
    this.loadAreaInternal(
      data.area,
      data.playerX,
      data.playerY,
      data.playerFacing,
      data.dungeonId ?? 'roots',
      data.dungeonRoomX,
      data.dungeonRoomY,
    );
    this.camera.snapTo(this.player.x + 8, this.player.y + 8, this.world.getWidthPx(), this.world.getHeightPx());
    this.syncMusic();
    this.hooks.onAnnounce(`Continued quest in ${this.world.getRegionLabel(this.player.x, this.player.y)}.`);
    this.emitSnapshot(true);
    return true;
  }

  saveCurrentProgress(): boolean {
    if (this.mode === 'intro' || this.mode === 'title' || this.mode === 'gameover') return false;
    const data: SaveData = {
      version: 2,
      area: this.world.area,
      dungeonId: this.world.dungeonId,
      dungeonRoomX: this.world.dungeonRoomX,
      dungeonRoomY: this.world.dungeonRoomY,
      playerX: this.player.x,
      playerY: this.player.y,
      playerFacing: this.player.facing,
      hp: Math.max(2, this.player.hp),
      maxHp: this.player.maxHp,
      magic: this.player.magic,
      maxMagic: this.player.maxMagic,
      rupees: this.player.rupees,
      swordTier: this.player.swordTier,
      shieldTier: this.player.shieldTier,
      hasPegasusBoots: this.player.hasPegasusBoots,
      dungeonKeys: { ...this.player.dungeonKeys },
      bossKeys: { ...this.player.bossKeys },
      crests: [...this.player.crests],
      bombs: this.player.bombs,
      maxBombs: this.player.maxBombs,
      arrows: this.player.arrows,
      maxArrows: this.player.maxArrows,
      unlockedItems: [...this.player.unlockedItems],
      equippedItem: this.player.equippedItem,
      flags: {
        ...this.flags,
        openedChests: [...this.flags.openedChests],
        unlockedDoors: [...this.flags.unlockedDoors],
        bombedWalls: [...this.flags.bombedWalls],
        solvedPuzzles: [...this.flags.solvedPuzzles],
        purchasedShopItems: [...this.flags.purchasedShopItems],
        discoveredLore: [...this.flags.discoveredLore],
        litBraziers: [...this.flags.litBraziers],
        meltedIce: [...this.flags.meltedIce],
        burnedBrambles: [...this.flags.burnedBrambles],
        defeatedBosses: [...this.flags.defeatedBosses],
        visitedDungeonRooms: {
          roots: [...(this.flags.visitedDungeonRooms.roots ?? [])],
          tides: [...(this.flags.visitedDungeonRooms.tides ?? [])],
          ember: [...(this.flags.visitedDungeonRooms.ember ?? [])],
          citadel: [...(this.flags.visitedDungeonRooms.citadel ?? [])],
        },
      },
    };
    const ok = saveGame(data);
    if (ok) this.hooks.onAnnounce('Progress saved.');
    this.emitSnapshot(true);
    return ok;
  }

  resetSave(): void {
    clearSavedGame();
    this.hooks.onAnnounce('Saved game cleared.');
    this.emitSnapshot(true);
  }

  private syncActiveDungeonKeys(): void {
    this.player.keys = this.player.dungeonKeys[this.world.dungeonId] ?? 0;
    this.player.hasBossKey = Boolean(this.player.bossKeys[this.world.dungeonId]);
  }

  private syncMusic(): void {
    if (this.mode === 'intro') { this.sound.playMusic('intro'); return; }
    if (this.mode === 'title') { this.sound.playMusic('title'); return; }
    if (this.world.area === 'shop') { this.sound.playMusic('shop'); return; }
    if (this.world.area === 'dungeon') {
      if (this.world.activeRoomDef.isBossRoom && this.boss.engaged && !this.boss.defeated) {
        this.sound.playMusic(this.boss.bossType === 'malakor' ? 'final_boss' : 'boss');
      } else {
        this.sound.playMusic(`dungeon_${this.world.dungeonId}`);
      }
      return;
    }
    const region = this.world.getRegionLabel(this.player.x, this.player.y);
    this.sound.playMusic(region === 'VERDANT VILLAGE' ? 'village' : 'overworld');
  }

  private loadAreaInternal(
    area: AreaId,
    spawnX: number,
    spawnY: number,
    facing: Direction,
    dungeonId: DungeonId = this.world.dungeonId,
    rx = this.world.dungeonRoomX,
    ry = this.world.dungeonRoomY,
  ): void {
    this.projectiles = [];
    this.particles = [];
    this.pushBlock = null;
    this.healingCooldown = 0;
    this.transitionCooldown = 0.25;
    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.facing = facing;
    this.player.iceVx = 0;
    this.player.iceVy = 0;
    this.player.swordTimer = 0;
    this.player.spinCharge = 0;
    this.player.spinReady = false;
    this.player.spinTimer = 0;
    this.player.knockVx = 0;
    this.player.knockVy = 0;
    this.player.hookshotPulling = false;
    this.player.dashTimer = 0;
    this.player.pushTimer = 0;

    const loaded = this.world.loadArea(
      area,
      this.flags,
      dungeonId,
      rx,
      ry,
      (sp, idx) => createEnemy(sp, idx),
      (type, x, y) => this.makePickup(type, x, y),
      (npcId) => {
        if (npcId === 'elder') {
          return () => [getCurrentObjective(this.player, this.flags)];
        }
        if (npcId === 'blacksmith') {
          return () => {
            if (this.player.swordTier >= 2) {
              return ['My finest steel already sings at your side, Rowan! May it cleave the darkness.'];
            }
            const cost = this.player.crests.length >= 2 ? 0 : 60;
            return cost === 0
              ? ['Two Crests warm the anvil! Let me temper your blade into the Sunblade for free!']
              : [`Bring me 60 Rupees (or 2 Crests) and I'll temper your Hero's Blade into the Sunblade!`];
          };
        }
        return () => [];
      },
      (npcId) => {
        if (npcId === 'blacksmith') {
          return () => {
            if (this.player.swordTier >= 2) return false;
            const cost = this.player.crests.length >= 2 ? 0 : 60;
            if (this.player.rupees >= cost) {
              this.player.rupees -= cost;
              this.player.swordTier = 2;
              this.flags.swordUpgraded = true;
              this.showItemGet({
                icon: 'sunblade',
                title: 'TEMPERED SUNBLADE',
                description: 'Torin forged a golden blade dealing double damage!',
                timer: 0.5,
              });
              return true;
            }
            return false;
          };
        }
        return () => false;
      },
    );

    this.enemies = loaded.enemies;
    this.pickups = loaded.pickups;
    this.syncActiveDungeonKeys();

    if (
      area === 'dungeon' &&
      this.world.activeRoomDef.isBossRoom &&
      !this.flags.defeatedBosses.includes(dungeonId)
    ) {
      this.boss = createBoss(this.world.activeRoomDef.bossType ?? 'sylvarok', dungeonId);
      this.boss.active = true;
      this.boss.engaged = false;
    } else {
      this.boss.active = false;
      this.boss.engaged = false;
    }

    const region = this.world.getRegionLabel(this.player.x, this.player.y);
    if (region !== this.lastRegion) {
      this.lastRegion = region;
      if (this.mode === 'playing') this.hooks.onAnnounce(`Entered ${region}`);
    }
  }

  private startTransition(
    area: AreaId,
    spawnX: number,
    spawnY: number,
    facing: Direction,
    dungeonId: DungeonId = this.world.dungeonId,
    rx = this.world.dungeonRoomX,
    ry = this.world.dungeonRoomY,
  ): void {
    if (this.transition) return;
    this.transition = { area, dungeonId, rx, ry, spawnX, spawnY, facing, phase: 'out', timer: 0, duration: 0.16 };
    this.mode = 'transition';
  }

  private makePickup(type: PickupType, x: number, y: number): PickupEntity {
    return {
      id: `pk_${Math.random().toString(36).slice(2, 9)}`,
      type, x, y, vx: 0, vy: 0, z: 6, vz: 48, age: 0,
      maxAge: type === 'heart_container' ? 9999 : 14,
      active: true,
    };
  }

  private spawnDrop(x: number, y: number, fromBush: boolean): void {
    const roll = Math.random();
    if (this.player.hp < this.player.maxHp && roll < (fromBush ? 0.28 : 0.24)) {
      this.pickups.push(this.makePickup('heart', x, y));
    } else if (this.player.magic < this.player.maxMagic && roll < 0.44) {
      this.pickups.push(this.makePickup('magic_jar', x, y));
    } else if (roll < 0.68) {
      this.pickups.push(this.makePickup('rupee_green', x, y));
    } else if (roll < 0.8) {
      this.pickups.push(this.makePickup('rupee_blue', x, y));
    } else if (roll < 0.9 && this.player.unlockedItems.includes('bombs') && this.player.bombs < this.player.maxBombs) {
      this.pickups.push(this.makePickup('bomb', x, y));
    } else if (this.player.unlockedItems.includes('bow') && this.player.arrows < this.player.maxArrows) {
      this.pickups.push(this.makePickup('arrow', x, y));
    }
  }

  private openDialogue(speaker: string, pages: string[], onComplete?: () => void): void {
    if (pages.length === 0) return;
    this.dialogue = { speaker, pages, pageIndex: 0, charIndex: 0, timer: 0, onComplete };
    this.mode = 'dialogue';
    this.hooks.onAnnounce(`${speaker}: ${pages[0]}`);
  }

  private advanceDialogue(): void {
    if (!this.dialogue) return;
    const full = this.dialogue.pages[this.dialogue.pageIndex] ?? '';
    if (this.dialogue.charIndex < full.length) {
      this.dialogue.charIndex = full.length;
      return;
    }
    this.dialogue.pageIndex++;
    if (this.dialogue.pageIndex >= this.dialogue.pages.length) {
      const done = this.dialogue.onComplete;
      this.dialogue = null;
      this.mode = 'playing';
      done?.();
    } else {
      this.dialogue.charIndex = 0;
      this.dialogue.timer = 0;
    }
  }

  private showItemGet(itemGet: ItemGetState): void {
    this.itemGet = { ...itemGet, timer: 0.42 };
    this.mode = 'itemGet';
    this.sound.sfx(
      itemGet.icon.startsWith('crest_') || itemGet.icon === 'emerald_crest'
        ? 'crestFanfare'
        : 'itemFanfare',
    );
    this.hooks.onAnnounce(`Found ${itemGet.title}!`);
  }

  private closeItemGet(): void {
    if (!this.itemGet) return;
    const icon = this.itemGet.icon;
    this.itemGet = null;
    if (icon === 'emerald_crest') {
      this.mode = 'victory';
      this.menuSelection = 0;
      this.sound.sfx('victoryFanfare');
      this.saveCurrentProgress();
    } else if (icon === 'crest_roots' || icon === 'crest_tides' || icon === 'crest_ember') {
      const crest = icon.replace('crest_', '') as CrestId;
      this.storyVision = getCrestVision(crest, () => {
        this.mode = 'playing';
        this.saveCurrentProgress();
        this.emitSnapshot(true);
      });
      this.mode = 'storyVision';
    } else {
      this.mode = 'playing';
      this.saveCurrentProgress();
    }
    this.emitSnapshot(true);
  }

  private advanceStoryVision(): void {
    if (!this.storyVision) return;
    const full = this.storyVision.pages[this.storyVision.pageIndex] ?? '';
    if (this.storyVision.charIndex < full.length) {
      this.storyVision.charIndex = full.length;
      return;
    }
    this.storyVision.pageIndex++;
    if (this.storyVision.pageIndex >= this.storyVision.pages.length) {
      const done = this.storyVision.onComplete;
      this.storyVision = null;
      this.mode = 'playing';
      done?.();
    } else {
      this.storyVision.charIndex = 0;
      this.storyVision.timer = 0;
    }
  }

  private activateTitleSelection(): void {
    const saved = hasSavedGame();
    if (saved) {
      if (this.menuSelection === 0) this.startNewGame();
      else if (this.menuSelection === 1) this.continueFromSave();
      else this.playIntro(0);
    } else {
      if (this.menuSelection === 0) this.startNewGame();
      else this.playIntro(0);
    }
  }

  private tick(dt: number): void {
    this.elapsedTime += dt;
    this.input.update();
    if (this.input.justPressed('mute')) this.toggleMute();
    if (this.hitstopTimer > 0) { this.hitstopTimer -= dt; return; }
    this.camera.updateShake(dt);

    switch (this.mode) {
      case 'intro': {
        this.introTime += dt;
        if (this.introTime >= INTRO_TOTAL_DURATION || this.input.skipJustPressed()) {
          this.showTitleSplash();
        }
        break;
      }

      case 'title': {
        this.splashTime += dt;
        if (this.splashTime >= 0.35 && !this.swordDropPlayed) {
          this.swordDropPlayed = true;
          this.sound.sfx('titleSwordDrop');
        }
        const optCount = hasSavedGame() ? 3 : 2;
        if (this.input.justPressed('up')) {
          this.menuSelection = (this.menuSelection + optCount - 1) % optCount;
          this.sound.sfx('dialogueBlip');
        } else if (this.input.justPressed('down')) {
          this.menuSelection = (this.menuSelection + 1) % optCount;
          this.sound.sfx('dialogueBlip');
        }
        if (this.input.confirmJustPressed()) this.activateTitleSelection();
        break;
      }

      case 'transition': {
        if (!this.transition) { this.mode = 'playing'; break; }
        this.transition.timer += dt;
        if (this.transition.phase === 'out' && this.transition.timer >= this.transition.duration) {
          this.loadAreaInternal(
            this.transition.area,
            this.transition.spawnX,
            this.transition.spawnY,
            this.transition.facing,
            this.transition.dungeonId,
            this.transition.rx,
            this.transition.ry,
          );
          this.camera.snapTo(this.player.x + 8, this.player.y + 8, this.world.getWidthPx(), this.world.getHeightPx());
          this.syncMusic();
          this.saveCurrentProgress();
          this.transition.phase = 'in';
          this.transition.timer = 0;
        } else if (this.transition.phase === 'in' && this.transition.timer >= this.transition.duration) {
          this.transition = null;
          this.mode = 'playing';
          this.emitSnapshot(true);
        }
        break;
      }

      case 'dialogue': {
        if (!this.dialogue) { this.mode = 'playing'; break; }
        const full = this.dialogue.pages[this.dialogue.pageIndex] ?? '';
        if (this.dialogue.charIndex < full.length) {
          this.dialogue.timer += dt;
          if (this.dialogue.timer >= 0.022) {
            this.dialogue.timer = 0;
            this.dialogue.charIndex++;
            if (this.dialogue.charIndex % 3 === 0) this.sound.sfx('dialogueBlip');
          }
        }
        if (this.input.confirmJustPressed()) this.advanceDialogue();
        break;
      }

      case 'storyVision': {
        if (!this.storyVision) { this.mode = 'playing'; break; }
        const full = this.storyVision.pages[this.storyVision.pageIndex] ?? '';
        if (this.storyVision.charIndex < full.length) {
          this.storyVision.timer += dt;
          if (this.storyVision.timer >= 0.024) {
            this.storyVision.timer = 0;
            this.storyVision.charIndex++;
            if (this.storyVision.charIndex % 4 === 0) this.sound.sfx('dialogueBlip');
          }
        }
        if (this.input.confirmJustPressed()) this.advanceStoryVision();
        break;
      }

      case 'itemGet': {
        if (!this.itemGet) { this.mode = 'playing'; break; }
        if (this.itemGet.timer > 0) this.itemGet.timer -= dt;
        if (this.itemGet.timer <= 0 && this.input.confirmJustPressed()) this.closeItemGet();
        break;
      }

      case 'gameover': {
        if (this.input.justPressed('up') || this.input.justPressed('down')) {
          this.menuSelection = this.menuSelection === 0 ? 1 : 0;
          this.sound.sfx('dialogueBlip');
        }
        if (this.input.confirmJustPressed()) {
          if (this.menuSelection === 0 && hasSavedGame()) this.continueFromSave();
          else this.startNewGame();
        }
        break;
      }

      case 'victory': {
        if (this.input.justPressed('up') || this.input.justPressed('down')) {
          this.menuSelection = this.menuSelection === 0 ? 1 : 0;
          this.sound.sfx('dialogueBlip');
        }
        if (this.input.confirmJustPressed()) {
          if (this.menuSelection === 0) { this.mode = 'playing'; this.syncMusic(); this.emitSnapshot(true); }
          else this.startNewGame();
        }
        break;
      }

      case 'playing':
        this.flags.playTimeSeconds += dt;
        this.updatePlaying(dt);
        break;
    }

    if (this.elapsedTime - this.lastSnapshotTime > 0.25) {
      this.emitSnapshot(false);
    }
  }

  private updatePlaying(dt: number): void {
    const p = this.player;
    if (this.transitionCooldown > 0) this.transitionCooldown -= dt;
    if (this.healingCooldown > 0) this.healingCooldown -= dt;
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.itemCooldown > 0) p.itemCooldown = Math.max(0, p.itemCooldown - dt);
    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (p.lanternGlowTimer > 0) p.lanternGlowTimer = Math.max(0, p.lanternGlowTimer - dt);

    // Gentle passive magic trickle so player is never permanently stuck in dark rooms
    if (p.magic < p.maxMagic) p.magic = Math.min(p.maxMagic, p.magic + dt * 2.2);

    if (this.input.justPressed('cycleItem')) this.cycleEquippedItem();
    for (let i = 0; i < ITEM_ORDER.length; i++) {
      if (this.input.justPressed(`select${i + 1}` as InputAction)) this.selectItem(ITEM_ORDER[i]);
    }

    if (this.pushBlock?.active) {
      this.pushBlock.progress += dt / 0.24;
      if (this.pushBlock.progress >= 1) this.finishPushBlock();
    } else if (p.hookshotPulling) {
      this.updateHookshotPull(dt);
    } else {
      this.updatePlayer(dt);
    }

    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateBossState(dt);
    this.updatePickups(dt);
    updateParticles(this.particles, dt);

    this.checkTransitions();
    this.checkHealingSpring();
    this.checkDungeonRoomClear();
    this.checkCitadelSealAutoBreak();

    if (this.world.area === 'overworld') {
      this.camera.follow(p.x + 8, p.y + 8, this.world.getWidthPx(), this.world.getHeightPx(), dt);
    } else {
      this.camera.snapTo(ROOM_WIDTH / 2, ROOM_HEIGHT / 2, ROOM_WIDTH, ROOM_HEIGHT);
    }

    const region = this.world.getRegionLabel(p.x, p.y);
    if (region !== this.lastRegion) {
      this.lastRegion = region;
      this.syncMusic();
      this.hooks.onAnnounce(`Entered ${region}`);
      this.emitSnapshot(true);
    }
  }

  private updateHookshotPull(dt: number): void {
    const p = this.player;
    const dx = p.hookshotTargetX - (p.x + 8);
    const dy = p.hookshotTargetY - (p.y + 8);
    const dist = Math.hypot(dx, dy);
    if (dist < 14) {
      p.hookshotPulling = false;
      this.projectiles = this.projectiles.filter((pr) => pr.kind !== 'hookshot');
      return;
    }
    const spd = 225;
    p.x += (dx / dist) * spd * dt;
    p.y += (dy / dist) * spd * dt;
  }

  private cycleEquippedItem(): void {
    if (this.player.unlockedItems.length === 0) return;
    const idx = this.player.equippedItem ? this.player.unlockedItems.indexOf(this.player.equippedItem) : -1;
    this.player.equippedItem = this.player.unlockedItems[(idx + 1) % this.player.unlockedItems.length];
    this.sound.sfx('dialogueBlip');
    this.emitSnapshot(true);
  }

  private selectItem(item: ItemId): void {
    if (!this.player.unlockedItems.includes(item)) return;
    this.player.equippedItem = item;
    this.sound.sfx('dialogueBlip');
    this.emitSnapshot(true);
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    if (Math.abs(p.knockVx) > 6 || Math.abs(p.knockVy) > 6) {
      const res = moveWithCollision(p.x, p.y, p.knockVx * dt, p.knockVy * dt, 3, 7, 10, 8, this.world.getTile, 'walk', false);
      p.x = res.x; p.y = res.y;
      const damp = Math.pow(0.015, dt);
      p.knockVx *= damp; p.knockVy *= damp;
      return;
    }
    p.knockVx = 0; p.knockVy = 0;

    if (p.swordTimer > 0) {
      p.swordTimer -= dt;
      this.checkSwordHits();
      if (p.swordTimer <= 0 && this.input.held('attack')) p.spinCharge = Math.max(0.01, p.spinCharge);
    }

    if (p.spinTimer > 0) {
      p.spinTimer -= dt;
      this.checkSpinHits();
    }

    // Pegasus Boots Dash
    if (this.input.justPressed('dash') && p.hasPegasusBoots && p.dashCooldown <= 0 && p.swordTimer <= 0) {
      p.dashTimer = 0.22;
      p.dashCooldown = 0.52;
      p.dashDir = p.facing;
      this.sound.sfx('pegasusDash');
      spawnBurst(this.particles, p.x + 8, p.y + 13, 6, [PALETTE.cream, PALETTE.white], 30, 0.25);
    }

    p.shieldActive = this.input.held('shield') && p.swordTimer <= 0 && p.spinTimer <= 0 && p.dashTimer <= 0;

    let ix = 0; let iy = 0;
    if (this.input.held('left')) ix -= 1;
    if (this.input.held('right')) ix += 1;
    if (this.input.held('up')) iy -= 1;
    if (this.input.held('down')) iy += 1;

    p.moving = ix !== 0 || iy !== 0 || p.dashTimer > 0;
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dv = this.dirVec(p.dashDir);
      ix = dv.x; iy = dv.y;
    } else if ((ix !== 0 || iy !== 0) && p.swordTimer <= 0 && !p.shieldActive) {
      p.facing = Math.abs(ix) >= Math.abs(iy) ? (ix > 0 ? 'right' : 'left') : (iy > 0 ? 'down' : 'up');
    }

    const onIce = this.world.getTile(Math.floor((p.x + 8) / TILE_SIZE), Math.floor((p.y + 11) / TILE_SIZE)) === TileType.ICE_FLOOR;
    let speed = p.dashTimer > 0 ? 175 : 80;
    if (p.shieldActive) speed *= 0.55;
    if (p.swordTimer > 0) speed *= 0.25;
    if (p.spinCharge > 0) speed *= 0.72;
    if (ix !== 0 && iy !== 0 && p.dashTimer <= 0) { const inv = 1 / Math.SQRT2; ix *= inv; iy *= inv; }

    let dx = ix * speed * dt;
    let dy = iy * speed * dt;
    if (onIce && p.dashTimer <= 0) {
      p.iceVx += (ix * 92 - p.iceVx) * Math.min(1, dt * 3.8);
      p.iceVy += (iy * 92 - p.iceVy) * Math.min(1, dt * 3.8);
      dx = p.iceVx * dt; dy = p.iceVy * dt;
    } else {
      p.iceVx = 0; p.iceVy = 0;
    }

    const res = moveWithCollision(p.x, p.y, dx, dy, 3, 7, 10, 8, this.world.getTile, 'walk', true);
    p.x = Math.max(0, Math.min(this.world.getWidthPx() - 16, res.x));
    p.y = Math.max(0, Math.min(this.world.getHeightPx() - 16, res.y));

    if (p.moving) p.walkPhase += dt * (p.dashTimer > 0 ? 16 : p.shieldActive ? 6 : 9);

    if (p.moving && p.swordTimer <= 0 && (res.blockedX || res.blockedY)) {
      this.tryBumpOrPush(dt);
    } else {
      p.pushTimer = 0; p.pushDir = null; p.pushTarget = null;
    }

    if (this.input.justPressed('attack')) {
      if (!this.tryContextInteract()) {
        p.swordTimer = p.swordDuration;
        p.swordDir = p.facing;
        p.swordHitIds.clear();
        p.spinCharge = 0; p.spinReady = false;
        this.sound.sfx('swordSlash');
        // Master Emerald Blade shoots radiant sword beams at full life!
        if (p.swordTier === 3 && p.hp === p.maxHp) {
          const dv = this.dirVec(p.facing);
          this.projectiles.push({
            id: `beam_${Math.random()}`, kind: 'sword_beam', fromPlayer: true,
            x: p.x + 8 + dv.x * 10, y: p.y + 8 + dv.y * 10,
            vx: dv.x * 190, vy: dv.y * 190, dir: p.facing,
            life: 1.0, maxLife: 1.0, damage: 2, active: true, animPhase: 0,
          });
          this.sound.sfx('swordBeam');
        }
      }
    } else if (this.input.held('attack') && p.swordTimer <= 0 && p.spinTimer <= 0) {
      p.spinCharge += dt;
      if (p.spinCharge >= 0.58 && !p.spinReady) {
        p.spinReady = true;
        this.sound.sfx('spinCharge');
        spawnRing(this.particles, p.x + 8, p.y + 8, 16, PALETTE.goldLight, 0.25);
      }
    } else if (this.input.justReleased('attack')) {
      if (p.spinReady) {
        p.spinTimer = 0.28; p.spinHitIds.clear();
        p.spinCharge = 0; p.spinReady = false;
        this.sound.sfx('spinRelease');
        spawnRing(this.particles, p.x + 8, p.y + 8, 28, PALETTE.emeraldLight, 0.3);
      } else {
        p.spinCharge = 0; p.spinReady = false;
      }
    }

    if (this.input.justPressed('item') && p.itemCooldown <= 0 && p.swordTimer <= 0) {
      this.useEquippedItem();
    }
  }

  private getFacingPoint(dist = 13): { x: number; y: number; col: number; row: number } {
    const cx = this.player.x + 8;
    const cy = this.player.y + 9;
    const v = this.dirVec(this.player.facing);
    const fx = cx + v.x * dist;
    const fy = cy + v.y * dist;
    return { x: fx, y: fy, col: Math.floor(fx / TILE_SIZE), row: Math.floor(fy / TILE_SIZE) };
  }

  private tryContextInteract(): boolean {
    const p = this.player;
    const front = this.getFacingPoint(13);

    for (const npc of this.world.activeNpcs) {
      if (Math.hypot(npc.x + 8 - front.x, npc.y + 8 - front.y) < 16) {
        if (npc.onTalk?.()) return true;
        this.openDialogue(npc.name, npc.dynamicLines ? npc.dynamicLines() : npc.lines);
        return true;
      }
    }

    if (this.world.area === 'shop') {
      for (const item of this.world.activeShopItems) {
        const ix = item.col * TILE_SIZE + 8;
        const iy = item.row * TILE_SIZE + 8;
        if (Math.hypot(ix - front.x, iy - front.y) < 16 || Math.hypot(ix - (p.x + 8), iy - (p.y + 8)) < 16) {
          this.buyShopItem(item);
          return true;
        }
      }
    }

    const tile = this.world.getTile(front.col, front.row);
    if (tile === TileType.CHEST_CLOSED || tile === TileType.BOSS_CHEST_CLOSED) {
      const chest = this.world.activeChests.find((c) => c.col === front.col && c.row === front.row);
      if (chest && !this.flags.openedChests.includes(chest.id)) { this.openChest(chest); return true; }
    }

    if (tile === TileType.SIGN || tile === TileType.LORE_TABLET || tile === TileType.LORE_STELE) {
      const sign = this.world.activeSigns.find((s) => s.col === front.col && s.row === front.row);
      if (sign) {
        if (sign.loreId && !this.flags.discoveredLore.includes(sign.loreId)) {
          this.flags.discoveredLore.push(sign.loreId);
          this.sound.sfx('secretChime');
          this.emitSnapshot(true);
        }
        this.openDialogue(sign.title, sign.lines);
        return true;
      }
    }

    if (tile === TileType.DOOR_LOCKED && this.world.area === 'dungeon') {
      return this.tryUnlockDungeonDoor('locked');
    }
    if (tile === TileType.DOOR_BOSS && this.world.area === 'dungeon') {
      return this.tryUnlockDungeonDoor('boss');
    }

    if (tile === TileType.MASTER_PEDESTAL) {
      this.flags.masterBladeClaimed = true;
      this.player.swordTier = 3;
      this.world.setTile(front.col, front.row, TileType.DUNGEON_FLOOR);
      this.showItemGet({
        icon: 'master_blade',
        title: 'MASTER EMERALD BLADE',
        description: 'Triple power! Fires radiant sword beams at full life.',
        timer: 0.6,
      });
      return true;
    }

    if (
      tile === TileType.CREST_ALTAR_ROOTS ||
      tile === TileType.CREST_ALTAR_TIDES ||
      tile === TileType.CREST_ALTAR_EMBER
    ) {
      const crest: CrestId =
        tile === TileType.CREST_ALTAR_ROOTS ? 'roots' : tile === TileType.CREST_ALTAR_TIDES ? 'tides' : 'ember';
      if (!p.crests.includes(crest)) p.crests.push(crest);
      this.flags.solvedPuzzles.push(`crest_claimed_${crest}`);
      this.world.setTile(front.col, front.row, TileType.DUNGEON_CARPET);
      this.showItemGet({
        icon: `crest_${crest}`,
        title: `CREST OF ${crest.toUpperCase()}`,
        description: 'An ancient Elemental Crest awakens in your hands!',
        timer: 0.6,
      });
      return true;
    }

    return false;
  }

  private tryUnlockDungeonDoor(kind: 'locked' | 'boss'): boolean {
    const key = this.world.getRoomKey();
    const dId = this.world.dungeonId;
    if (kind === 'locked') {
      if ((this.player.dungeonKeys[dId] ?? 0) > 0) {
        this.player.dungeonKeys[dId]--;
        this.syncActiveDungeonKeys();
        this.flags.unlockedDoors.push(`${dId}_${key}_E`);
        this.world.setTile(18, 6, TileType.DOOR_OPEN); this.world.setTile(19, 6, TileType.DOOR_OPEN);
        this.world.setTile(18, 7, TileType.DOOR_OPEN); this.world.setTile(19, 7, TileType.DOOR_OPEN);
        this.sound.sfx('doorOpen');
        spawnBurst(this.particles, 18.5 * TILE_SIZE, 7 * TILE_SIZE, 10, [PALETTE.goldLight, PALETTE.white]);
        this.emitSnapshot(true);
        return true;
      }
      this.openDialogue('LOCKED DOOR', ['Find a Small Key inside this temple to unlock this golden door!']);
      return true;
    } else {
      if (this.player.bossKeys[dId]) {
        this.flags.unlockedDoors.push(`${dId}_${key}_N_BOSS`);
        this.world.setTile(9, 0, TileType.DOOR_OPEN); this.world.setTile(10, 0, TileType.DOOR_OPEN);
        this.world.setTile(9, 1, TileType.DOOR_OPEN); this.world.setTile(10, 1, TileType.DOOR_OPEN);
        this.sound.sfx('doorOpen');
        this.camera.addShake(0.5);
        spawnBurst(this.particles, 10 * TILE_SIZE, 1.5 * TILE_SIZE, 14, [PALETTE.goldLight, PALETTE.emeraldLight]);
        this.emitSnapshot(true);
        return true;
      }
      this.openDialogue('BOSS DOOR', ['A heavy skull seal locks this gate. Claim this temple\'s Boss Key first!']);
      return true;
    }
  }

  private buyShopItem(item: ShopItemDef): void {
    const p = this.player;
    const isBowAlt = item.id === 'shop_bow' && p.unlockedItems.includes('bow');
    const isShieldAlt = item.id === 'shop_mirror' && p.shieldTier >= 2;
    const name = isBowAlt || isShieldAlt ? (item.altName ?? item.name) : item.name;
    const price = isBowAlt || isShieldAlt ? (item.altPrice ?? item.price) : item.price;

    if (p.rupees < price) {
      this.openDialogue('BARNABY', [`The ${name} costs ${price} Rupees. Gather more from bushes or foes!`]);
      return;
    }
    p.rupees -= price;
    if (item.id === 'shop_potion') {
      p.hp = Math.min(p.maxHp, p.hp + 8);
      this.sound.sfx('healSpring');
      this.showItemGet({ icon: 'potion', title: 'HEART POTION', description: 'Restored up to 4 full hearts!', timer: 0.4 });
    } else if (item.id === 'shop_magic') {
      p.magic = p.maxMagic; p.hp = Math.min(p.maxHp, p.hp + 4);
      this.sound.sfx('healSpring');
      this.showItemGet({ icon: 'magic_jar', title: 'MAGIC ELIXIR', description: 'Magic Meter completely restored + 2 hearts!', timer: 0.4 });
    } else if (item.id === 'shop_bombs') {
      if (!p.unlockedItems.includes('bombs')) p.unlockedItems.push('bombs');
      p.equippedItem = 'bombs'; p.bombs = Math.min(p.maxBombs, p.bombs + 5);
      this.showItemGet({ icon: 'bombs', title: 'BOMBS X5', description: 'Blast cracked boulders & walls!', timer: 0.4 });
    } else if (item.id === 'shop_bow') {
      if (!isBowAlt) {
        p.unlockedItems.push('bow'); p.equippedItem = 'bow';
        p.arrows = Math.min(p.maxArrows, p.arrows + 15);
        this.showItemGet({ icon: 'bow', title: "HERO'S BOW", description: 'Fires arrows across chasms & crystals!', timer: 0.4 });
      } else {
        p.arrows = Math.min(p.maxArrows, p.arrows + 10);
        this.sound.sfx('rupeePickup');
        this.openDialogue('BARNABY', ['Restocked 10 feathered arrows!']);
      }
    } else if (item.id === 'shop_mirror') {
      if (!isShieldAlt) {
        p.shieldTier = 2;
        this.showItemGet({ icon: 'mirror_shield', title: 'MIRROR AEGIS', description: 'Reflects magic bolts, dark orbs & rocks!', timer: 0.5 });
      } else {
        p.maxHp = Math.min(20, p.maxHp + 2); p.hp = p.maxHp;
        this.showItemGet({ icon: 'heart_container', title: 'HEART CONTAINER', description: 'Maximum life increased by +1 Heart!', timer: 0.4 });
      }
    }
    this.emitSnapshot(true);
  }

  private openChest(chest: ChestDef): void {
    const p = this.player;
    this.flags.openedChests.push(chest.id);
    this.world.setTile(chest.col, chest.row, chest.isBossChest ? TileType.BOSS_CHEST_OPEN : TileType.CHEST_OPEN);
    this.sound.sfx('chestOpen');
    spawnBurst(this.particles, chest.col * TILE_SIZE + 8, chest.row * TILE_SIZE + 6, 12, [PALETTE.goldLight, PALETTE.emeraldLight, PALETTE.white]);

    const r = chest.reward;
    if (r.kind === 'item') {
      if (!p.unlockedItems.includes(r.item)) {
        p.unlockedItems.push(r.item);
        p.equippedItem = r.item;
        if (r.item === 'bow') p.arrows = Math.min(p.maxArrows, p.arrows + (r.amount ?? 15));
        this.showItemGet({ icon: r.item, title: r.label, description: r.description, timer: 0.45 });
      } else {
        p.rupees += 30;
        if (r.item === 'bow') p.arrows = Math.min(p.maxArrows, p.arrows + (r.amount ?? 20));
        this.showItemGet({ icon: 'rupee_red', title: '30 RUPEES', description: 'You already own this relic, so take gold instead!', timer: 0.45 });
      }
    } else if (r.kind === 'bombs') {
      if (!p.unlockedItems.includes('bombs')) p.unlockedItems.push('bombs');
      p.equippedItem = 'bombs'; p.bombs = Math.min(p.maxBombs, p.bombs + r.amount);
      this.showItemGet({ icon: 'bombs', title: r.label, description: r.description, timer: 0.45 });
    } else if (r.kind === 'small_key') {
      p.dungeonKeys[r.dungeonId] = (p.dungeonKeys[r.dungeonId] ?? 0) + 1;
      this.syncActiveDungeonKeys();
      this.showItemGet({ icon: 'small_key', title: r.label, description: r.description, timer: 0.45 });
    } else if (r.kind === 'boss_key') {
      p.bossKeys[r.dungeonId] = true;
      this.syncActiveDungeonKeys();
      this.showItemGet({ icon: 'boss_key', title: r.label, description: r.description, timer: 0.45 });
    } else if (r.kind === 'heart_container') {
      p.maxHp = Math.min(20, p.maxHp + 2); p.hp = p.maxHp;
      this.showItemGet({ icon: 'heart_container', title: r.label, description: r.description, timer: 0.45 });
    } else if (r.kind === 'boots') {
      p.hasPegasusBoots = true;
      this.showItemGet({ icon: 'boots', title: r.label, description: r.description, timer: 0.45 });
    } else if (r.kind === 'rupees') {
      p.rupees += r.amount;
      this.showItemGet({ icon: 'rupee_red', title: r.label, description: r.description, timer: 0.45 });
    }
    this.emitSnapshot(true);
  }

  private tryBumpOrPush(dt: number): void {
    const p = this.player;
    const front = this.getFacingPoint(10);
    const tile = this.world.getTile(front.col, front.row);

    if (tile === TileType.DOOR_LOCKED && this.world.area === 'dungeon' && (p.dungeonKeys[this.world.dungeonId] ?? 0) > 0) {
      this.tryUnlockDungeonDoor('locked');
      return;
    }
    if (tile === TileType.DOOR_BOSS && this.world.area === 'dungeon' && p.bossKeys[this.world.dungeonId]) {
      this.tryUnlockDungeonDoor('boss');
      return;
    }
    if (tile !== TileType.PUSH_BLOCK && tile !== TileType.PUSH_BLOCK_OW) {
      p.pushTimer = 0; return;
    }
    if (p.pushDir !== p.facing || p.pushTarget?.col !== front.col || p.pushTarget?.row !== front.row) {
      p.pushDir = p.facing; p.pushTarget = { col: front.col, row: front.row }; p.pushTimer = 0;
    }
    p.pushTimer += dt;
    if (p.pushTimer >= 0.24) {
      const v = this.dirVec(p.facing);
      const tc = front.col + v.x;
      const tr = front.row + v.y;
      const destTile = this.world.getTile(tc, tr);
      if (destTile === TileType.DUNGEON_FLOOR || destTile === TileType.FLOOR_SWITCH || destTile === TileType.RUINS_FLOOR) {
        this.world.setTile(front.col, front.row, tile === TileType.PUSH_BLOCK_OW ? TileType.RUINS_FLOOR : TileType.DUNGEON_FLOOR);
        this.pushBlock = { active: true, fromCol: front.col, fromRow: front.row, toCol: tc, toRow: tr, progress: 0, area: this.world.area };
        this.sound.sfx('blockPush');
        p.pushTimer = 0;
      }
    }
  }

  private finishPushBlock(): void {
    if (!this.pushBlock) return;
    const pb = this.pushBlock;
    const isOw = pb.area === 'overworld';
    this.world.setTile(pb.toCol, pb.toRow, isOw ? TileType.PUSH_BLOCK_OW : TileType.PUSH_BLOCK);
    this.pushBlock = null;

    if (isOw && pb.fromCol === 59 && pb.fromRow === 43 && !this.flags.solvedPuzzles.includes('ow_ruins_block')) {
      this.flags.solvedPuzzles.push('ow_ruins_block');
      this.sound.sfx('secretChime');
    }
    if (this.world.area === 'dungeon' && this.world.activeRoomDef.hasPushPuzzle) {
      const pz = this.world.activeRoomDef.hasPushPuzzle;
      if (pb.toCol === pz.switchCol && pb.toRow === pz.switchRow && !this.flags.solvedPuzzles.includes(pz.puzzleId)) {
        this.flags.solvedPuzzles.push(pz.puzzleId);
        this.flags.solvedPuzzles.push(`chest_revealed_${pz.revealChestId}`);
        this.world.setTile(6, 4, TileType.CHEST_CLOSED);
        spawnBurst(this.particles, 6.5 * TILE_SIZE, 4.5 * TILE_SIZE, 14, [PALETTE.goldLight, PALETTE.emeraldLight]);
        this.sound.sfx('secretChime');
      }
    }
  }

  private useEquippedItem(): void {
    const p = this.player;
    if (!p.equippedItem) return;
    const v = this.dirVec(p.facing);

    switch (p.equippedItem) {
      case 'boomerang':
        if (this.projectiles.some((pr) => pr.kind === 'boomerang' && pr.active)) return;
        this.projectiles.push({
          id: `boom_${Math.random()}`, kind: 'boomerang', fromPlayer: true,
          x: p.x + 8 + v.x * 8, y: p.y + 8 + v.y * 8, vx: v.x * 165, vy: v.y * 165,
          dir: p.facing, life: 3, maxLife: 3, distance: 0, returning: false, damage: 0, active: true, animPhase: 0,
        });
        this.sound.sfx('boomerangThrow'); p.itemCooldown = 0.25;
        break;

      case 'bombs':
        if (p.bombs <= 0) { this.sound.sfx('dialogueBlip'); return; }
        p.bombs--;
        this.projectiles.push({
          id: `bomb_${Math.random()}`, kind: 'bomb', fromPlayer: true,
          x: p.x + 8 + v.x * 10, y: p.y + 8 + v.y * 10, vx: 0, vy: 0,
          dir: p.facing, life: 1.6, maxLife: 1.6, damage: 3, active: true, animPhase: 0,
        });
        this.sound.sfx('bombPlace'); p.itemCooldown = 0.35; this.emitSnapshot(true);
        break;

      case 'bow':
        if (p.arrows <= 0) { this.sound.sfx('dialogueBlip'); return; }
        p.arrows--;
        this.projectiles.push({
          id: `arrow_${Math.random()}`, kind: 'arrow', fromPlayer: true,
          x: p.x + 8 + v.x * 9, y: p.y + 8 + v.y * 9, vx: v.x * 190, vy: v.y * 190,
          dir: p.facing, life: 1.5, maxLife: 1.5, damage: 2, active: true, animPhase: 0,
        });
        this.sound.sfx('bowShoot'); p.itemCooldown = 0.26; this.emitSnapshot(true);
        break;

      case 'hookshot':
        if (this.projectiles.some((pr) => pr.kind === 'hookshot' && pr.active)) return;
        this.projectiles.push({
          id: `hook_${Math.random()}`, kind: 'hookshot', fromPlayer: true,
          x: p.x + 8 + v.x * 8, y: p.y + 8 + v.y * 8,
          originX: p.x + 8, originY: p.y + 8,
          vx: v.x * 230, vy: v.y * 230, dir: p.facing,
          life: 1.8, maxLife: 1.8, distance: 0, returning: false, damage: 1, active: true, animPhase: 0,
        });
        this.sound.sfx('hookshotFire'); p.itemCooldown = 0.22;
        break;

      case 'lantern': {
        if (p.magic < 8) { this.sound.sfx('dialogueBlip'); return; }
        p.magic -= 8;
        p.lanternGlowTimer = 10;
        this.sound.sfx('lanternIgnite');
        const front = this.getFacingPoint(15);
        spawnBurst(this.particles, front.x, front.y, 10, [PALETTE.torchOrange, PALETTE.torchYellow, PALETTE.white], 36, 0.3);
        this.igniteTile(front.col, front.row);
        this.emitSnapshot(true);
        break;
      }

      case 'fire_rod':
        if (p.magic < 14) { this.sound.sfx('dialogueBlip'); return; }
        p.magic -= 14;
        this.projectiles.push({
          id: `fire_${Math.random()}`, kind: 'fireball', fromPlayer: true,
          x: p.x + 8 + v.x * 10, y: p.y + 8 + v.y * 10, vx: v.x * 172, vy: v.y * 172,
          dir: p.facing, life: 1.4, maxLife: 1.4, damage: 3, active: true, animPhase: 0,
        });
        this.sound.sfx('fireRodCast'); p.itemCooldown = 0.32; this.emitSnapshot(true);
        break;
    }
  }

  private igniteTile(col: number, row: number): void {
    const t = this.world.getTile(col, row);
    if (t === TileType.BRAZIER_UNLIT) {
      this.world.setTile(col, row, TileType.BRAZIER_LIT);
      if (this.world.area === 'dungeon') {
        const bKey = `${this.world.dungeonId}:${this.world.getRoomKey()}:${col}:${row}`;
        if (!this.flags.litBraziers.includes(bKey)) this.flags.litBraziers.push(bKey);
        this.checkBrazierPuzzle();
      }
    } else if (t === TileType.BRAMBLE) {
      this.world.setTile(col, row, TileType.GRASS_FLOWERS);
      this.flags.burnedBrambles.push(`${row}_${col}`);
      spawnBurst(this.particles, col * TILE_SIZE + 8, row * TILE_SIZE + 8, 12, [PALETTE.torchOrange, PALETTE.torchYellow, '#633829']);
      this.sound.sfx('secretChime');
    } else if (t === TileType.ICE_BARRIER) {
      this.world.setTile(col, row, TileType.ICE_FLOOR);
      if (this.world.area === 'dungeon') {
        this.flags.meltedIce.push(`${this.world.dungeonId}:${this.world.getRoomKey()}:${col}:${row}`);
      }
      spawnBurst(this.particles, col * TILE_SIZE + 8, row * TILE_SIZE + 8, 12, [PALETTE.iceWhite, PALETTE.iceLight, PALETTE.white]);
      this.sound.sfx('secretChime');
    }
  }

  private checkBrazierPuzzle(): void {
    const bp = this.world.activeRoomDef.brazierPuzzle;
    if (!bp || this.flags.solvedPuzzles.includes(bp.puzzleId)) return;
    const allLit = bp.coords.every(({ col, row }) => this.world.getTile(col, row) === TileType.BRAZIER_LIT);
    if (!allLit) return;
    this.flags.solvedPuzzles.push(bp.puzzleId);
    this.sound.sfx('secretChime');
    if (bp.revealChestId) {
      const ch = this.world.activeChests.find((c) => c.id === bp.revealChestId);
      if (ch) {
        this.flags.solvedPuzzles.push(`chest_revealed_${ch.id}`);
        this.world.setTile(ch.col, ch.row, ch.isBossChest ? TileType.BOSS_CHEST_CLOSED : TileType.CHEST_CLOSED);
        spawnBurst(this.particles, ch.col * TILE_SIZE + 8, ch.row * TILE_SIZE + 8, 16, [PALETTE.goldLight, PALETTE.torchYellow]);
      }
    }
    for (const bt of bp.bridgeTiles ?? []) {
      this.world.setTile(bt.col, bt.row, TileType.BRIDGE_MAGIC);
      spawnBurst(this.particles, bt.col * TILE_SIZE + 8, bt.row * TILE_SIZE + 8, 8, [PALETTE.goldLight, PALETTE.blueCrystalLight]);
    }
    if (bp.openShutter) {
      for (const st of bp.openShutter.tiles) this.world.setTile(st.col, st.row, TileType.DOOR_OPEN);
      this.sound.sfx('doorOpen');
    }
  }

  private checkCitadelSealAutoBreak(): void {
    if (this.world.area !== 'overworld' || this.flags.citadelUnlocked) return;
    if (this.player.crests.length < 3) return;
    const dist = Math.hypot(this.player.x - 35.5 * TILE_SIZE, this.player.y - 7.5 * TILE_SIZE);
    if (dist < 44) {
      this.flags.citadelUnlocked = true;
      this.world.setTile(35, 6, TileType.RUINS_FLOOR);
      this.world.setTile(36, 6, TileType.RUINS_FLOOR);
      this.camera.addShake(0.8);
      this.sound.sfx('lightningCrash');
      spawnBurst(this.particles, 36 * TILE_SIZE, 6.5 * TILE_SIZE, 28, [PALETTE.emeraldLight, PALETTE.sapphireLight, PALETTE.rubyLight, PALETTE.goldLight], 85, 0.7, 3);
      this.storyVision = getCitadelSealVision(() => {
        this.mode = 'playing';
        this.saveCurrentProgress();
        this.emitSnapshot(true);
      });
      this.mode = 'storyVision';
    }
  }

  private getSwordRect(): { x: number; y: number; w: number; h: number } {
    const p = this.player;
    switch (p.swordDir) {
      case 'up': return { x: p.x + 1, y: p.y - 13, w: 14, h: 15 };
      case 'down': return { x: p.x + 1, y: p.y + 13, w: 14, h: 15 };
      case 'left': return { x: p.x - 13, y: p.y + 2, w: 15, h: 14 };
      case 'right': return { x: p.x + 14, y: p.y + 2, w: 15, h: 14 };
    }
  }

  private checkSwordHits(): void {
    const box = this.getSwordRect();
    const dmg = this.player.swordTier === 3 ? 3 : this.player.swordTier === 2 ? 2 : 1;
    this.cutPropsInRect(box.x, box.y, box.w, box.h);
    this.damageTargetsInRect(box.x, box.y, box.w, box.h, dmg, this.player.swordHitIds, false);

    // Classic Echo Orb sword-tennis deflection against Malakor / Wizzrobes!
    for (const pr of this.projectiles) {
      if (!pr.active || pr.fromPlayer) continue;
      if ((pr.kind === 'dark_orb' || pr.kind === 'magic_bolt') && rectsOverlap(box.x, box.y, box.w, box.h, pr.x - 5, pr.y - 5, 10, 10)) {
        pr.fromPlayer = true;
        pr.vx = -pr.vx * 1.4;
        pr.vy = -pr.vy * 1.4;
        pr.damage = 4;
        pr.life = 2.0;
        pr.reflected = true;
        this.sound.sfx('shieldBlock');
        spawnBurst(this.particles, pr.x, pr.y, 8, [PALETTE.goldLight, PALETTE.emeraldLight]);
      }
    }
  }

  private checkSpinHits(): void {
    const cx = this.player.x + 8;
    const cy = this.player.y + 8;
    const dmg = this.player.swordTier === 3 ? 5 : this.player.swordTier === 2 ? 3 : 2;
    this.cutPropsInRect(cx - 22, cy - 22, 44, 44);
    this.damageTargetsInRect(cx - 22, cy - 22, 44, 44, dmg, this.player.spinHitIds, true);
  }

  private cutPropsInRect(rx: number, ry: number, rw: number, rh: number): void {
    const c0 = Math.floor(rx / TILE_SIZE);
    const c1 = Math.floor((rx + rw) / TILE_SIZE);
    const r0 = Math.floor(ry / TILE_SIZE);
    const r1 = Math.floor((ry + rh) / TILE_SIZE);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const t = this.world.getTile(c, r);
        if (t === TileType.BUSH) {
          this.world.setTile(c, r, TileType.BUSH_CUT);
          this.sound.sfx('bushCut');
          spawnBurst(this.particles, c * TILE_SIZE + 8, r * TILE_SIZE + 8, 8, [PALETTE.treeLeafMid, PALETTE.treeLeafLight]);
          this.spawnDrop(c * TILE_SIZE + 4, r * TILE_SIZE + 4, true);
        } else if (t === TileType.POT) {
          this.world.setTile(c, r, TileType.POT_BROKEN);
          this.sound.sfx('potBreak');
          spawnBurst(this.particles, c * TILE_SIZE + 8, r * TILE_SIZE + 8, 9, ['#9c6848', '#6e4934', '#c9936d']);
          this.spawnDrop(c * TILE_SIZE + 4, r * TILE_SIZE + 4, true);
        } else if (t === TileType.CRYSTAL_BLUE && !this.flags.crystalGold) {
          this.world.flipCrystalBridge(this.flags);
          this.sound.sfx('secretChime');
          spawnBurst(this.particles, 9.5 * TILE_SIZE, 9.5 * TILE_SIZE, 12, [PALETTE.goldLight, PALETTE.blueCrystalLight]);
        }
      }
    }
  }

  private damageTargetsInRect(rx: number, ry: number, rw: number, rh: number, dmg: number, hitIds: Set<string>, ignoreArmor: boolean): void {
    for (const e of this.enemies) {
      if (!e.alive || hitIds.has(e.id)) continue;
      if (rectsOverlap(rx, ry, rw, rh, e.x + 1, e.y + 1, 14, 14)) {
        hitIds.add(e.id);
        // Darknut blocks frontal strikes!
        if (e.type === 'darknut' && !ignoreArmor && e.stunTimer <= 0) {
          const hitFromFront =
            (e.facing === 'down' && this.player.y > e.y + 4) ||
            (e.facing === 'up' && this.player.y < e.y - 4) ||
            (e.facing === 'right' && this.player.x > e.x + 4) ||
            (e.facing === 'left' && this.player.x < e.x - 4);
          if (hitFromFront) {
            this.sound.sfx('shieldBlock');
            spawnBurst(this.particles, e.x + 8, e.y + 8, 5, [PALETTE.goldLight, PALETTE.white]);
            continue;
          }
        }
        this.damageEnemy(e, dmg, this.player.x + 8, this.player.y + 8);
      }
    }

    if (this.boss.active && !this.boss.defeated && this.boss.state !== 'dying' && !hitIds.has('boss')) {
      if (rectsOverlap(rx, ry, rw, rh, this.boss.x + 2, this.boss.y + 2, 28, 28)) {
        hitIds.add('boss');
        const vuln = this.boss.state === 'stunned' || this.boss.eyeOpen || ignoreArmor || !this.boss.shielded;
        if (vuln) {
          this.damageBoss(this.boss.state === 'stunned' ? dmg * 2 : dmg);
        } else {
          this.sound.sfx('shieldBlock');
          spawnBurst(this.particles, this.boss.x + 16, this.boss.y + 24, 6, [PALETTE.goldLight, PALETTE.white]);
        }
      }
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number, fromX: number, fromY: number): void {
    e.hp -= dmg; e.hurtTimer = 0.22;
    const ang = Math.atan2(e.y + 8 - fromY, e.x + 8 - fromX);
    e.knockVx = Math.cos(ang) * 130; e.knockVy = Math.sin(ang) * 130;
    if (e.hp <= 0) {
      e.alive = false; this.flags.enemiesDefeated++;
      this.sound.sfx('enemyDie'); this.hitstopTimer = 0.025;
      spawnBurst(this.particles, e.x + 8, e.y + 8, 12, [PALETTE.white, PALETTE.goldLight, PALETTE.emeraldLight], 55, 0.38, 3);
      this.spawnDrop(e.x + 4, e.y + 4, false);
    } else {
      this.sound.sfx('enemyHit');
      spawnBurst(this.particles, e.x + 8, e.y + 8, 5, [PALETTE.white, PALETTE.goldLight], 40, 0.2);
    }
  }

  private damageBoss(dmg: number, stun = false): void {
    if (!this.boss.active || this.boss.defeated || this.boss.state === 'dying') return;
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.hurtTimer = 0.2;
    this.sound.sfx('enemyHit'); this.hitstopTimer = 0.03; this.camera.addShake(0.35);
    spawnBurst(this.particles, this.boss.x + 16, this.boss.y + 16, 10, [PALETTE.emeraldLight, PALETTE.white, PALETTE.goldLight]);
    if (stun && this.boss.hp > 0) {
      this.boss.state = 'stunned'; this.boss.stunTimer = 2.6; this.boss.eyeOpen = true; this.boss.shielded = false;
    }
    if (this.boss.hp <= 0) {
      this.boss.state = 'dying'; this.boss.deathTimer = 1.9;
      this.sound.sfx('bossRoar'); this.sound.playMusic('none');
      this.enemies = [];
    }
  }

  private hurtPlayer(dmg: number, fromX: number, fromY: number): void {
    if (this.player.invulnTimer > 0 || this.player.dashTimer > 0 || this.mode !== 'playing') return;
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.hurtTimer = 0.25; this.player.invulnTimer = 1.15;
    const ang = Math.atan2(this.player.y + 8 - fromY, this.player.x + 8 - fromX);
    this.player.knockVx = Math.cos(ang) * 140; this.player.knockVy = Math.sin(ang) * 140;
    this.camera.addShake(0.45); this.sound.sfx('playerHurt'); this.emitSnapshot(true);
    if (this.player.hp <= 0) {
      this.mode = 'gameover'; this.menuSelection = 0; this.sound.playMusic('none'); this.emitSnapshot(true);
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (!pr.active) { this.projectiles.splice(i, 1); continue; }
      pr.animPhase += dt * 16; pr.life -= dt;

      if (pr.kind === 'bomb') {
        if (pr.life <= 0) { this.explodeBomb(pr.x, pr.y); this.projectiles.splice(i, 1); }
        continue;
      }

      if (pr.kind === 'hookshot') {
        const spd = 230;
        if (!pr.returning) {
          pr.x += pr.vx * dt; pr.y += pr.vy * dt;
          pr.distance = (pr.distance ?? 0) + spd * dt;
          const c = Math.floor(pr.x / TILE_SIZE); const r = Math.floor(pr.y / TILE_SIZE);
          const t = this.world.getTile(c, r);
          if (t === TileType.GRAPPLE_POST || t === TileType.CHEST_CLOSED || t === TileType.CHEST_OPEN || t === TileType.BOSS_CHEST_CLOSED) {
            this.sound.sfx('hookshotLatch');
            spawnBurst(this.particles, pr.x, pr.y, 7, [PALETTE.goldLight, PALETTE.white]);
            p.hookshotPulling = true;
            p.hookshotTargetX = c * TILE_SIZE + 8;
            p.hookshotTargetY = r * TILE_SIZE + 8;
            pr.returning = true;
            continue;
          }
          if (isTileSolid(t, 'projectile') || (pr.distance ?? 0) >= 132) {
            pr.returning = true;
          }
          for (const e of this.enemies) {
            if (e.alive && Math.hypot(e.x + 8 - pr.x, e.y + 8 - pr.y) < 12) {
              e.stunTimer = 2.6;
              this.damageEnemy(e, 1, pr.x, pr.y);
              pr.returning = true;
            }
          }
          if (this.boss.active && !this.boss.defeated && Math.hypot(this.boss.x + 16 - pr.x, this.boss.y + 16 - pr.y) < 18) {
            if (this.boss.bossType === 'cryolux' || this.boss.bossType === 'ignis') {
              this.damageBoss(2, true);
            }
            pr.returning = true;
          }
        } else if (!p.hookshotPulling) {
          const dx = p.x + 8 - pr.x; const dy = p.y + 8 - pr.y; const dist = Math.hypot(dx, dy);
          if (dist < 12) { pr.active = false; continue; }
          pr.x += (dx / dist) * spd * dt; pr.y += (dy / dist) * spd * dt;
        }
        continue;
      }

      if (pr.kind === 'boomerang') {
        const spd = 164;
        if (!pr.returning) {
          pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.distance = (pr.distance ?? 0) + spd * dt;
          const col = Math.floor(pr.x / TILE_SIZE); const row = Math.floor(pr.y / TILE_SIZE);
          const t = this.world.getTile(col, row);
          if (t === TileType.CRYSTAL_BLUE && !this.flags.crystalGold) {
            this.world.flipCrystalBridge(this.flags); this.sound.sfx('secretChime'); pr.returning = true;
          } else if (isTileSolid(t, 'projectile') || (pr.distance ?? 0) >= 104) { pr.returning = true; }
        } else {
          const dx = p.x + 8 - pr.x; const dy = p.y + 8 - pr.y; const dist = Math.hypot(dx, dy);
          if (dist < 10) { pr.active = false; continue; }
          pr.x += (dx / dist) * spd * dt; pr.y += (dy / dist) * spd * dt;
        }
        for (const e of this.enemies) {
          if (e.alive && Math.hypot(e.x + 8 - pr.x, e.y + 8 - pr.y) < 12) {
            if (e.stunTimer <= 0) { e.stunTimer = 2.4; this.sound.sfx('enemyHit'); }
            pr.returning = true;
          }
        }
        for (const pk of this.pickups) {
          if (pk.active && Math.hypot(pk.x + 4 - pr.x, pk.y + 4 - pr.y) < 14) { pk.x = pr.x - 4; pk.y = pr.y - 4; }
        }
        continue;
      }

      // Linear projectiles
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      const col = Math.floor(pr.x / TILE_SIZE); const row = Math.floor(pr.y / TILE_SIZE);
      const t = this.world.getTile(col, row);

      if (pr.kind === 'fireball' && (t === TileType.BRAZIER_UNLIT || t === TileType.BRAMBLE || t === TileType.ICE_BARRIER)) {
        this.igniteTile(col, row);
        pr.active = false;
        continue;
      }
      if (pr.kind === 'arrow' && t === TileType.CRYSTAL_BLUE && !this.flags.crystalGold) {
        this.world.flipCrystalBridge(this.flags); this.sound.sfx('secretChime'); pr.active = false; continue;
      }
      if ((pr.kind === 'arrow' || pr.kind === 'fireball') && t === TileType.POT) {
        this.world.setTile(col, row, TileType.POT_BROKEN); this.sound.sfx('potBreak');
        this.spawnDrop(col * TILE_SIZE + 4, row * TILE_SIZE + 4, true);
        pr.active = false; continue;
      }
      if (pr.life <= 0 || isTileSolid(t, 'projectile')) {
        spawnBurst(this.particles, pr.x, pr.y, 4, [PALETTE.white, PALETTE.goldLight], 30, 0.16);
        pr.active = false; continue;
      }

      if (pr.fromPlayer) {
        for (const e of this.enemies) {
          if (e.alive && Math.hypot(e.x + 8 - pr.x, e.y + 8 - pr.y) < 12) {
            this.damageEnemy(e, pr.damage, pr.x, pr.y); pr.active = false; break;
          }
        }
        if (pr.active && this.boss.active && !this.boss.defeated && this.boss.state !== 'dying') {
          if (Math.hypot(this.boss.x + 16 - pr.x, this.boss.y + 16 - pr.y) < 18) {
            const stuns = (pr.kind === 'dark_orb' && pr.reflected) || (pr.kind === 'fireball' && this.boss.bossType === 'cryolux') || (pr.kind === 'arrow' && this.boss.eyeOpen);
            this.damageBoss(pr.damage, stuns);
            pr.active = false;
          }
        }
      } else if (Math.hypot(p.x + 8 - pr.x, p.y + 8 - pr.y) < 10) {
        const facingIncoming =
          (p.facing === 'up' && pr.vy > 0) || (p.facing === 'down' && pr.vy < 0) ||
          (p.facing === 'left' && pr.vx > 0) || (p.facing === 'right' && pr.vx < 0);
        if (p.shieldActive && facingIncoming) {
          this.sound.sfx('shieldBlock');
          spawnBurst(this.particles, pr.x, pr.y, 6, [PALETTE.goldLight, PALETTE.white], 45, 0.2);
          if (pr.kind === 'rock' || (p.shieldTier === 2 && (pr.kind === 'dark_orb' || pr.kind === 'magic_bolt' || pr.kind === 'boss_orb'))) {
            pr.fromPlayer = true; pr.vx = -pr.vx * 1.35; pr.vy = -pr.vy * 1.35;
            pr.damage = 4; pr.life = 1.8; pr.reflected = true;
          } else { pr.active = false; }
        } else {
          this.hurtPlayer(pr.damage, pr.x, pr.y); pr.active = false;
        }
      }
    }
  }

  private explodeBomb(x: number, y: number): void {
    this.sound.sfx('bombExplode'); this.camera.addShake(0.75);
    spawnRing(this.particles, x, y, 38, PALETTE.torchYellow, 0.32);
    spawnBurst(this.particles, x, y, 18, [PALETTE.torchOrange, PALETTE.torchYellow, PALETTE.white, '#6e6a63'], 75, 0.48, 3);
    const radius = 34;
    for (let r = Math.floor((y - radius) / TILE_SIZE); r <= Math.floor((y + radius) / TILE_SIZE); r++) {
      for (let c = Math.floor((x - radius) / TILE_SIZE); c <= Math.floor((x + radius) / TILE_SIZE); c++) {
        const t = this.world.getTile(c, r);
        if (t === TileType.BOULDER_CRACKED) {
          this.world.setTile(c, r, this.world.area === 'overworld' && r === 39 ? TileType.SAND : TileType.DIRT_PATH);
          this.flags.bombedWalls.push(`ow_${r}_${c}`);
          this.sound.sfx('secretChime');
        } else if (t === TileType.WALL_CRACKED) {
          if (this.world.area === 'dungeon' && this.world.dungeonId === 'roots' && this.world.getRoomKey() === '0,1') {
            this.flags.bombedWalls.push('roots_wall_0_1_N');
            this.world.setTile(9, 0, TileType.DOOR_OPEN); this.world.setTile(10, 0, TileType.DOOR_OPEN);
            this.world.setTile(9, 1, TileType.DOOR_OPEN); this.world.setTile(10, 1, TileType.DOOR_OPEN);
            this.sound.sfx('secretChime');
          }
        } else if (t === TileType.BUSH) {
          this.world.setTile(c, r, TileType.BUSH_CUT); this.spawnDrop(c * TILE_SIZE + 4, r * TILE_SIZE + 4, true);
        } else if (t === TileType.POT) {
          this.world.setTile(c, r, TileType.POT_BROKEN); this.spawnDrop(c * TILE_SIZE + 4, r * TILE_SIZE + 4, true);
        }
      }
    }
    for (const e of this.enemies) {
      if (e.alive && Math.hypot(e.x + 8 - x, e.y + 8 - y) <= radius) this.damageEnemy(e, 4, x, y);
    }
    if (this.boss.active && !this.boss.defeated && Math.hypot(this.boss.x + 16 - x, this.boss.y + 16 - y) <= radius + 16) {
      this.damageBoss(4, true);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      updateEnemy(e, p, this.world.getTile, (pr) => {
        this.projectiles.push({ ...pr, id: `epr_${Math.random()}`, active: true, animPhase: 0 });
      }, dt);
      if (e.stunTimer <= 0 && e.phaseAlpha > 0.6 && rectsOverlap(p.x + 3, p.y + 6, 10, 9, e.x + 2, e.y + 3, 12, 11)) {
        this.hurtPlayer(e.type === 'darknut' ? 2 : 1, e.x + 8, e.y + 8);
      }
    }
  }

  private updateBossState(dt: number): void {
    if (!this.boss.active || this.boss.defeated) return;
    if (!this.boss.engaged && this.player.y < 10.2 * TILE_SIZE) {
      this.boss.engaged = true;
      this.world.setBossRoomShutter(true);
      this.sound.sfx('bossRoar');
      this.sound.playMusic(this.boss.bossType === 'malakor' ? 'final_boss' : 'boss');
      this.camera.addShake(0.6);
    }
    if (!this.boss.engaged) return;

    updateBoss(this.boss, this.player, dt, {
      spawnProjectile: (pr) => this.projectiles.push({ ...pr, id: `bpr_${Math.random()}`, active: true, animPhase: 0 }),
      summonKeese: (x, y, frost) => {
        if (this.enemies.filter((e) => e.alive).length >= 2) return;
        const k = createEnemy({ type: frost ? 'frost_keese' : 'keese', col: Math.round(x / TILE_SIZE), row: Math.round(y / TILE_SIZE) }, 99);
        k.x = Math.max(32, Math.min(ROOM_WIDTH - 48, x)); k.y = Math.max(32, Math.min(ROOM_HEIGHT - 48, y));
        this.enemies.push(k);
      },
      resetPots: () => this.world.resetBossPots(),
      shake: (amt) => this.camera.addShake(amt),
      onRoar: () => this.sound.sfx('bossRoar'),
      onExplode: (x, y) => {
        this.sound.sfx('bombExplode');
        spawnBurst(this.particles, x, y, 12, [PALETTE.emeraldLight, PALETTE.goldLight, PALETTE.white], 60, 0.35, 3);
      },
      onDefeated: (x, y) => {
        const dId = this.boss.dungeonId;
        if (!this.flags.defeatedBosses.includes(dId)) this.flags.defeatedBosses.push(dId);
        this.world.setBossRoomShutter(false);
        spawnBurst(this.particles, x, y, 28, [PALETTE.emeraldLight, PALETTE.goldLight, PALETTE.white], 85, 0.7, 3);
        this.sound.sfx('secretChime');

        if (dId === 'citadel') {
          this.flags.emeraldCrestClaimed = true;
          this.showItemGet({
            icon: 'emerald_crest',
            title: 'VERIDIA SAVED!',
            description: 'Malakor falls and dawn floods the realm once more!',
            timer: 0.7,
          });
        } else {
          this.pickups.push(this.makePickup('heart_container', x - 6, y - 6));
          const altar =
            dId === 'roots' ? TileType.CREST_ALTAR_ROOTS : dId === 'tides' ? TileType.CREST_ALTAR_TIDES : TileType.CREST_ALTAR_EMBER;
          this.world.setTile(9, 3, altar);
          this.sound.playMusic(`dungeon_${dId}`);
          this.saveCurrentProgress();
        }
      },
    });

    if (this.boss.state !== 'dying' && rectsOverlap(this.player.x + 3, this.player.y + 6, 10, 9, this.boss.x + 4, this.boss.y + 4, 24, 24)) {
      this.hurtPlayer(this.boss.phase === 3 || this.boss.bossType === 'malakor' ? 2 : 1, this.boss.x + 16, this.boss.y + 16);
    }
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      if (!pk.active) { this.pickups.splice(i, 1); continue; }
      pk.age += dt;
      if (pk.age >= pk.maxAge) { this.pickups.splice(i, 1); continue; }
      if (pk.z > 0 || pk.vz > 0) { pk.vz -= 180 * dt; pk.z += pk.vz * dt; if (pk.z <= 0) { pk.z = 0; pk.vz = 0; } }
      if (rectsOverlap(p.x + 2, p.y + 4, 12, 12, pk.x - 1, pk.y - 1, 12, 12)) {
        if (pk.type === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 2); this.sound.sfx('heartPickup'); }
        else if (pk.type === 'magic_jar') { p.magic = Math.min(p.maxMagic, p.magic + 45); this.sound.sfx('keyPickup'); }
        else if (pk.type === 'rupee_green') { p.rupees += 1; this.sound.sfx('rupeePickup'); }
        else if (pk.type === 'rupee_blue') { p.rupees += 5; this.sound.sfx('rupeePickup'); }
        else if (pk.type === 'rupee_red') { p.rupees += 20; this.sound.sfx('rupeePickup'); }
        else if (pk.type === 'bomb') { p.bombs = Math.min(p.maxBombs, p.bombs + 2); this.sound.sfx('keyPickup'); }
        else if (pk.type === 'arrow') { p.arrows = Math.min(p.maxArrows, p.arrows + 5); this.sound.sfx('keyPickup'); }
        else if (pk.type === 'heart_container') {
          p.maxHp = Math.min(20, p.maxHp + 2); p.hp = p.maxHp;
          this.showItemGet({ icon: 'heart_container', title: 'HEART CONTAINER', description: 'Maximum life raised by +1 Heart!', timer: 0.45 });
        }
        pk.active = false; this.emitSnapshot(true);
      }
    }
  }

  private checkDungeonRoomClear(): void {
    if (this.world.area !== 'dungeon') return;
    const key = `clear_${this.world.dungeonId}_${this.world.getRoomKey()}`;
    if (this.flags.solvedPuzzles.includes(key)) return;
    if (this.world.activeRoomDef.enemies.length === 0) return;
    if (this.enemies.some((e) => e.alive)) return;

    this.flags.solvedPuzzles.push(key);
    for (const s of this.world.activeRoomDef.shutterClearsOnEnemies ?? []) {
      this.world.setTile(s.col, s.row, TileType.DOOR_OPEN);
      this.sound.sfx('doorOpen');
    }
    for (const ch of this.world.activeRoomDef.chests) {
      if (ch.hiddenUntilSolved && !this.flags.openedChests.includes(ch.id) && !this.world.activeRoomDef.hasPushPuzzle && !this.world.activeRoomDef.brazierPuzzle) {
        this.flags.solvedPuzzles.push(`chest_revealed_${ch.id}`);
        this.world.setTile(ch.col, ch.row, ch.isBossChest ? TileType.BOSS_CHEST_CLOSED : TileType.CHEST_CLOSED);
        spawnBurst(this.particles, ch.col * TILE_SIZE + 8, ch.row * TILE_SIZE + 8, 14, [PALETTE.goldLight, PALETTE.emeraldLight]);
        this.sound.sfx('secretChime');
      }
    }
  }

  private checkHealingSpring(): void {
    if (this.world.area !== 'overworld' || this.healingCooldown > 0) return;
    const col = Math.floor((this.player.x + 8) / TILE_SIZE);
    const row = Math.floor((this.player.y + 10) / TILE_SIZE);
    if (this.world.getTile(col, row) === TileType.HEALING_SPRING) {
      if (this.player.hp < this.player.maxHp || this.player.magic < this.player.maxMagic) {
        this.player.hp = this.player.maxHp; this.player.magic = this.player.maxMagic;
        this.sound.sfx('healSpring');
        spawnBurst(this.particles, this.player.x + 8, this.player.y + 8, 16, [PALETTE.springGlow, PALETTE.emeraldLight, PALETTE.white]);
        this.emitSnapshot(true);
      }
      this.healingCooldown = 1.5;
    }
  }

  private checkTransitions(): void {
    if (this.transition || this.transitionCooldown > 0) return;
    const col = Math.floor((this.player.x + 8) / TILE_SIZE);
    const row = Math.floor((this.player.y + 10) / TILE_SIZE);
    const tile = this.world.getTile(col, row);

    if (this.world.area === 'overworld') {
      if (tile === TileType.SHOP_DOOR) this.startTransition('shop', 9 * TILE_SIZE + 8, 10.7 * TILE_SIZE, 'up');
      else if (tile === TileType.DUNGEON_ENTRANCE) this.startTransition('dungeon', 9 * TILE_SIZE + 8, 10.2 * TILE_SIZE, 'up', 'roots', 1, 2);
      else if (tile === TileType.DUNGEON_ENTRANCE_TIDES) this.startTransition('dungeon', 9 * TILE_SIZE + 8, 10.2 * TILE_SIZE, 'up', 'tides', 1, 2);
      else if (tile === TileType.DUNGEON_ENTRANCE_EMBER) this.startTransition('dungeon', 9 * TILE_SIZE + 8, 10.2 * TILE_SIZE, 'up', 'ember', 1, 2);
      else if (tile === TileType.DUNGEON_ENTRANCE_CITADEL) this.startTransition('dungeon', 9 * TILE_SIZE + 8, 10.2 * TILE_SIZE, 'up', 'citadel', 1, 2);
    } else if (this.world.area === 'shop') {
      if (tile === TileType.SHOP_EXIT) this.startTransition('overworld', 39 * TILE_SIZE, 24.6 * TILE_SIZE, 'down');
    } else if (this.world.area === 'dungeon') {
      if (tile === TileType.DUNGEON_EXIT) {
        const dest = DUNGEON_EXIT_TO_OVERWORLD[this.world.dungeonId];
        this.startTransition('overworld', dest.x, dest.y, 'down');
        return;
      }
      const rx = this.world.dungeonRoomX; const ry = this.world.dungeonRoomY;
      if (this.player.y < 8 && this.world.hasDungeonRoom(rx, ry - 1)) {
        this.startTransition('dungeon', this.player.x, (ROOM_ROWS - 2.6) * TILE_SIZE, 'up', this.world.dungeonId, rx, ry - 1);
      } else if (this.player.y > (ROOM_ROWS - 1.5) * TILE_SIZE && this.world.hasDungeonRoom(rx, ry + 1)) {
        this.startTransition('dungeon', this.player.x, 1.8 * TILE_SIZE, 'down', this.world.dungeonId, rx, ry + 1);
      } else if (this.player.x < 8 && this.world.hasDungeonRoom(rx - 1, ry)) {
        this.startTransition('dungeon', (ROOM_COLS - 2.4) * TILE_SIZE, this.player.y, 'left', this.world.dungeonId, rx - 1, ry);
      } else if (this.player.x > (ROOM_COLS - 1.5) * TILE_SIZE && this.world.hasDungeonRoom(rx + 1, ry)) {
        this.startTransition('dungeon', 1.8 * TILE_SIZE, this.player.y, 'right', this.world.dungeonId, rx + 1, ry);
      }
    }
  }

  private dirVec(d: Direction): { x: number; y: number } {
    switch (d) {
      case 'up': return { x: 0, y: -1 };
      case 'down': return { x: 0, y: 1 };
      case 'left': return { x: -1, y: 0 };
      case 'right': return { x: 1, y: 0 };
    }
  }

  private emitSnapshot(force: boolean): void {
    if (!force && this.elapsedTime - this.lastSnapshotTime < 0.25) return;
    this.lastSnapshotTime = this.elapsedTime;
    this.hooks.onSnapshot({
      mode: this.mode,
      area: this.world.area,
      dungeonId: this.world.dungeonId,
      regionLabel: this.world.getRegionLabel(this.player.x, this.player.y),
      objectiveText: getCurrentObjective(this.player, this.flags),
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      magic: Math.round(this.player.magic),
      rupees: this.player.rupees,
      swordTier: this.player.swordTier,
      shieldTier: this.player.shieldTier,
      hasPegasusBoots: this.player.hasPegasusBoots,
      keys: this.player.keys,
      hasBossKey: this.player.hasBossKey,
      crests: [...this.player.crests],
      defeatedBosses: [...this.flags.defeatedBosses],
      unlockedItems: [...this.player.unlockedItems],
      discoveredLore: [...this.flags.discoveredLore],
      openedChestsCount: this.flags.openedChests.length,
      totalChestsCount: this.world.getTotalChestsCount(),
      citadelUnlocked: this.flags.citadelUnlocked,
      emeraldCrestClaimed: this.flags.emeraldCrestClaimed,
      muted: this.sound.isMuted(),
      hasSave: hasSavedGame(),
      volume: this.sound.getVolume(),
    });
  }

  // =========================================================================
  // RENDERING
  // =========================================================================
  private render(dt: number): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.mode === 'intro') {
      drawIntroCutscene(ctx, this.sprites, this.introTime, {
        lightning: () => this.sound.sfx('lightningCrash'),
      });
      return;
    }

    if (this.mode === 'title') {
      drawAnimatedTitleSplash(ctx, this.sprites, hasSavedGame(), this.menuSelection, this.splashTime);
      return;
    }

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    const animFrame = Math.floor(this.elapsedTime * 4) % 4;
    const camX = this.camera.renderX;
    const camY = this.camera.renderY;
    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(this.world.getCols() - 1, Math.ceil((camX + VIEW_WIDTH) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(this.world.getRows() - 1, Math.ceil((camY + PLAYFIELD_HEIGHT) / TILE_SIZE));

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, HUD_HEIGHT, VIEW_WIDTH, PLAYFIELD_HEIGHT);
    ctx.clip();
    ctx.translate(-camX, HUD_HEIGHT - camY);

    // 1. Base textured tiles (4-variant grass + biome dungeon stonework)
    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tile = this.world.getTile(c, r);
        const hash = (c * 37 + r * 17) ^ (c * r);
        ctx.drawImage(this.tiles.get(tile, animFrame, this.world.dungeonId, hash), c * TILE_SIZE, r * TILE_SIZE);
      }
    }

    // 2. Context-aware auto-tiling edges, foam & 3/4 wall/cliff drop shadows
    this.atmosphere.drawAutoTileEdges(ctx, this.world.getTile, startCol, endCol, startRow, endRow, this.world.area, this.elapsedTime);

    this.drawSlidingPushBlock(ctx);
    this.drawShopItems(ctx);
    this.drawPickups(ctx);
    this.drawNpcs(ctx);
    this.drawEnemies(ctx, animFrame);
    this.drawBoss(ctx);
    this.drawHookshotChain(ctx);
    this.drawPlayer(ctx);
    this.drawProjectiles(ctx);
    drawParticles(ctx, this.particles);

    // 3. Soft additive lighting halos over torches, braziers, lava, altars & spells
    this.atmosphere.drawGlowHalos(ctx, this.world.getTile, startCol, endCol, startRow, endRow, this.projectiles, this.elapsedTime);
    ctx.restore();

    // 4. Darkened room lantern cutout mask
    if (this.world.area === 'dungeon' && this.world.activeRoomDef.isDarkRoom) {
      const lanternR =
        this.player.equippedItem === 'lantern' || this.player.lanternGlowTimer > 0 ? 96 : 38;
      this.atmosphere.drawDarkMask(
        ctx,
        this.player.x - camX,
        this.player.y - camY,
        lanternR,
        this.world.getTile,
        camX,
        camY,
        this.projectiles,
        this.elapsedTime,
      );
    }

    // 5. Biome ambient motes & sunlight shafts
    this.atmosphere.drawAmbientMotes(ctx, this.world.area, this.world.dungeonId, HUD_HEIGHT, PLAYFIELD_HEIGHT, dt, this.elapsedTime);

    // 6. Top 32px SNES/GBA HUD
    drawTopHud(
      ctx, this.sprites, this.player, this.world.area,
      this.world.dungeonId, this.world.dungeonRoomX, this.world.dungeonRoomY,
      this.flags, this.elapsedTime,
    );

    if (this.world.area === 'dungeon' && this.world.activeRoomDef.isBossRoom && this.mode === 'playing') {
      drawBossBar(ctx, this.boss);
    }
    if (this.mode === 'dialogue' && this.dialogue) drawDialogueBox(ctx, this.dialogue, this.elapsedTime);
    if (this.mode === 'itemGet' && this.itemGet) drawItemGetBanner(ctx, this.sprites, this.itemGet);
    if (this.mode === 'storyVision' && this.storyVision) drawStoryVision(ctx, this.sprites, this.storyVision, this.elapsedTime);
    if (this.mode === 'gameover') drawGameOverOverlay(ctx, this.menuSelection, this.elapsedTime);
    if (this.mode === 'victory') {
      drawVictoryOverlay(ctx, this.sprites, this.player, this.flags, this.world.getTotalChestsCount(), LORE_CHAPTERS.length, this.menuSelection, this.elapsedTime);
    }

    if (this.transition) {
      const ratio = Math.max(0, Math.min(1, this.transition.timer / this.transition.duration));
      const alpha = this.transition.phase === 'out' ? ratio : 1 - ratio;
      ctx.fillStyle = `rgba(6, 10, 10, ${alpha})`;
      ctx.fillRect(0, HUD_HEIGHT, VIEW_WIDTH, PLAYFIELD_HEIGHT);
    }
  }

  private drawSlidingPushBlock(ctx: CanvasRenderingContext2D): void {
    if (!this.pushBlock?.active) return;
    const pb = this.pushBlock;
    const x = (pb.fromCol + (pb.toCol - pb.fromCol) * pb.progress) * TILE_SIZE;
    const y = (pb.fromRow + (pb.toRow - pb.fromRow) * pb.progress) * TILE_SIZE;
    ctx.drawImage(this.tiles.get(pb.area === 'overworld' ? TileType.PUSH_BLOCK_OW : TileType.PUSH_BLOCK, 0), Math.round(x), Math.round(y));
  }

  private drawHookshotChain(ctx: CanvasRenderingContext2D): void {
    const hook = this.projectiles.find((pr) => pr.kind === 'hookshot' && pr.active);
    if (!hook) return;
    const x0 = this.player.x + 8;
    const y0 = this.player.y + 8;
    const steps = 8;
    ctx.fillStyle = PALETTE.goldLight;
    for (let i = 1; i < steps; i++) {
      const lx = x0 + ((hook.x - x0) * i) / steps;
      const ly = y0 + ((hook.y - y0) * i) / steps;
      ctx.fillRect(Math.round(lx - 1.5), Math.round(ly - 1.5), 3, 3);
    }
    ctx.drawImage(this.sprites.items.hookshot, Math.round(hook.x - 5), Math.round(hook.y - 5));
  }

  private drawShopItems(ctx: CanvasRenderingContext2D): void {
    if (this.world.area !== 'shop') return;
    for (const item of this.world.activeShopItems) {
      const isBowAlt = item.id === 'shop_bow' && this.player.unlockedItems.includes('bow');
      const isShieldAlt = item.id === 'shop_mirror' && this.player.shieldTier >= 2;
      const price = isBowAlt || isShieldAlt ? (item.altPrice ?? item.price) : item.price;
      const ix = item.col * TILE_SIZE; const iy = item.row * TILE_SIZE;
      ctx.fillStyle = PALETTE.shadow; ctx.fillRect(ix + 2, iy + 12, 12, 3);
      const bob = Math.sin(this.elapsedTime * 3 + item.col) * 1.2;
      let spr = this.sprites.items.potion;
      if (item.icon === 'magic_jar') spr = this.sprites.items.magicJar;
      else if (item.icon === 'bombs') spr = this.sprites.items.bomb[0];
      else if (item.icon === 'bow') spr = isBowAlt ? this.sprites.items.arrow.up : this.sprites.items.bow;
      else if (item.icon === 'mirror_shield') spr = isShieldAlt ? this.sprites.items.heartContainer : this.sprites.items.shieldMirror;
      ctx.drawImage(spr, Math.round(ix + 4), Math.round(iy + 2 + bob));
      drawPixelTextCentered(ctx, `${price}`, ix + 8, iy + 16, PALETTE.goldLight, PALETTE.ink);
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D): void {
    for (const pk of this.pickups) {
      if (!pk.active) continue;
      if (pk.maxAge - pk.age < 2.5 && Math.floor(this.elapsedTime * 14) % 2 === 0) continue;
      const x = Math.round(pk.x);
      const y = Math.round(pk.y - pk.z + Math.sin(this.elapsedTime * 5 + pk.x) * 1.2);
      ctx.fillStyle = PALETTE.shadow; ctx.fillRect(x + 1, Math.round(pk.y + 8), 6, 2);
      const spr =
        pk.type === 'heart' ? this.sprites.items.heartPickup
        : pk.type === 'magic_jar' ? this.sprites.items.magicJar
        : pk.type === 'rupee_blue' ? this.sprites.items.rupeeBlue
        : pk.type === 'rupee_red' ? this.sprites.items.rupeeRed
        : pk.type === 'bomb' ? this.sprites.items.bomb[0]
        : pk.type === 'arrow' ? this.sprites.items.arrow.up
        : pk.type === 'heart_container' ? this.sprites.items.heartContainer
        : this.sprites.items.rupeeGreen;
      ctx.drawImage(spr, x, y);
    }
  }

  private drawNpcs(ctx: CanvasRenderingContext2D): void {
    for (const npc of this.world.activeNpcs) {
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(Math.round(npc.x + 2), Math.round(npc.y + 13), 12, 3);
      ctx.drawImage(this.sprites.npcs[npc.sprite], Math.round(npc.x), Math.round(npc.y + (Math.floor(this.elapsedTime * 2) % 2) * 0.5));
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D, animFrame: number): void {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const x = Math.round(e.x); const y = Math.round(e.y - e.hopZ);
      ctx.globalAlpha = e.phaseAlpha;
      ctx.fillStyle = PALETTE.shadow; ctx.fillRect(x + 2, Math.round(e.y + 12), 12, 3);
      const frame = Math.floor(e.animPhase) % 2;
      if (e.hurtTimer > 0 && Math.floor(this.elapsedTime * 24) % 2 === 0) {
        ctx.fillStyle = PALETTE.white; ctx.fillRect(x + 2, y + 2, 12, 12);
      } else {
        ctx.drawImage(this.sprites.enemies[e.type][frame], x, y);
      }
      ctx.globalAlpha = 1;
      if (e.stunTimer > 0) {
        const starX = x + 8 + Math.cos(this.elapsedTime * 10) * 5;
        ctx.fillStyle = animFrame % 2 === 0 ? PALETTE.goldLight : PALETTE.blueCrystalLight;
        ctx.fillRect(Math.round(starX), Math.round(y - 2), 2, 2);
        ctx.fillRect(Math.round(x + 16 - (starX - x)), Math.round(y - 2), 2, 2);
      }
    }
  }

  private drawBoss(ctx: CanvasRenderingContext2D): void {
    if (!this.boss.active || this.boss.defeated) return;
    const b = this.boss;
    const set = this.sprites.bosses[b.bossType];
    const x = Math.round(b.x);
    const y = Math.round(b.y + Math.sin(b.animPhase) * 1.5);
    const spr =
      b.hurtTimer > 0 ? set.hurt
      : b.state === 'stunned' ? set.stunned
      : b.phase === 3 && b.eyeOpen ? set.enraged
      : b.eyeOpen || b.state === 'telegraph' ? set.open
      : set.closed;
    if (b.state === 'teleport') ctx.globalAlpha = 0.35;
    ctx.drawImage(spr, x, y);
    ctx.globalAlpha = 1;
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;
    if (p.invulnTimer > 0 && Math.floor(this.elapsedTime * 22) % 2 === 0 && this.mode === 'playing') return;
    const x = Math.round(p.x); const y = Math.round(p.y);
    ctx.fillStyle = PALETTE.shadow; ctx.fillRect(x + 3, y + 13, 10, 3);

    if (p.spinTimer > 0) {
      const ang = this.elapsedTime * 28;
      ctx.strokeStyle = p.swordTier === 3 ? '#59f2c4' : PALETTE.emeraldLight;
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 8, y + 8, 19, ang, ang + Math.PI * 1.6); ctx.stroke();
    }

    if (p.swordTimer > 0 && p.swordDir === 'up') this.drawSword(ctx, x, y);

    if (this.mode === 'itemGet' && this.itemGet) {
      ctx.drawImage(this.sprites.heroItemGet, x, y);
      const map: Record<string, HTMLCanvasElement> = {
        boomerang: this.sprites.items.boomerang[0],
        bombs: this.sprites.items.bomb[0],
        bow: this.sprites.items.bow,
        hookshot: this.sprites.items.hookshot,
        lantern: this.sprites.items.lantern,
        fire_rod: this.sprites.items.fireRod,
        small_key: this.sprites.items.smallKey,
        boss_key: this.sprites.items.bossKey,
        heart_container: this.sprites.items.heartContainer,
        magic_jar: this.sprites.items.magicJar,
        rupee_red: this.sprites.items.rupeeRed,
        sunblade: this.sprites.items.swordIcons[2],
        master_blade: this.sprites.items.swordIcons[3],
        mirror_shield: this.sprites.items.shieldMirror,
        boots: this.sprites.items.boots,
        potion: this.sprites.items.potion,
        emerald_crest: this.sprites.items.crestRoots,
        crest_roots: this.sprites.items.crestRoots,
        crest_tides: this.sprites.items.crestTides,
        crest_ember: this.sprites.items.crestEmber,
      };
      ctx.drawImage(map[this.itemGet.icon] ?? this.sprites.items.smallKey, x + 2, y - 12);
    } else {
      const heroSet = p.shieldTier === 2 ? this.sprites.heroMirror : this.sprites.hero;
      ctx.drawImage(heroSet[p.facing][p.moving ? Math.floor(p.walkPhase) % 2 : 0], x, y);
    }

    if (p.spinReady && Math.floor(this.elapsedTime * 16) % 2 === 0) {
      ctx.fillStyle = PALETTE.goldLight; ctx.fillRect(x + 12, y - 2, 3, 3);
    }

    if (p.shieldActive) {
      ctx.strokeStyle = p.shieldTier === 2 ? '#8cf5ff' : PALETTE.goldLight;
      ctx.lineWidth = 1;
      if (p.facing === 'down') ctx.strokeRect(x + 3.5, y + 14.5, 9, 2);
      if (p.facing === 'up') ctx.strokeRect(x + 3.5, y - 1.5, 9, 2);
      if (p.facing === 'left') ctx.strokeRect(x - 1.5, y + 4.5, 2, 9);
      if (p.facing === 'right') ctx.strokeRect(x + 15.5, y + 4.5, 2, 9);
    }

    if (p.swordTimer > 0 && p.swordDir !== 'up') this.drawSword(ctx, x, y);
  }

  private drawSword(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const dir = this.player.swordDir;
    const progress = 1 - this.player.swordTimer / this.player.swordDuration;
    const spr = this.sprites.swords[this.player.swordTier][dir];
    const sweep = (progress - 0.5) * 6;
    if (dir === 'up') ctx.drawImage(spr, Math.round(x + 5 + sweep), y - 12);
    else if (dir === 'down') ctx.drawImage(spr, Math.round(x + 5 - sweep), y + 13);
    else if (dir === 'left') ctx.drawImage(spr, x - 12, Math.round(y + 6 - sweep));
    else ctx.drawImage(spr, x + 14, Math.round(y + 6 + sweep));

    ctx.strokeStyle = this.player.swordTier === 3 ? '#96ffe1' : this.player.swordTier === 2 ? PALETTE.goldLight : PALETTE.white;
    ctx.lineWidth = 2; ctx.beginPath();
    if (dir === 'up') ctx.arc(x + 8, y + 4, 15, -Math.PI * 0.85, -Math.PI * 0.15);
    if (dir === 'down') ctx.arc(x + 8, y + 12, 15, Math.PI * 0.15, Math.PI * 0.85);
    if (dir === 'left') ctx.arc(x + 4, y + 8, 15, Math.PI * 0.65, Math.PI * 1.35);
    if (dir === 'right') ctx.arc(x + 12, y + 8, 15, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const pr of this.projectiles) {
      if (!pr.active || pr.kind === 'hookshot') continue;
      const x = Math.round(pr.x); const y = Math.round(pr.y);
      if (pr.kind === 'boomerang') ctx.drawImage(this.sprites.items.boomerang[Math.floor(pr.animPhase) % 4], x - 4, y - 4);
      else if (pr.kind === 'bomb') ctx.drawImage(this.sprites.items.bomb[pr.life < 0.7 && Math.floor(this.elapsedTime * 16) % 2 === 0 ? 1 : 0], x - 4, y - 5);
      else if (pr.kind === 'arrow') { const s = this.sprites.items.arrow[pr.dir]; ctx.drawImage(s, x - Math.floor(s.width / 2), y - Math.floor(s.height / 2)); }
      else if (pr.kind === 'rock') ctx.drawImage(this.sprites.items.rock, x - 3, y - 3);
      else if (pr.kind === 'spear') { const s = this.sprites.items.spear[pr.dir]; ctx.drawImage(s, x - Math.floor(s.width / 2), y - Math.floor(s.height / 2)); }
      else if (pr.kind === 'fireball') {
        ctx.fillStyle = PALETTE.rubyMid; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = PALETTE.torchOrange; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = PALETTE.torchCore; ctx.fillRect(x - 1, y - 1, 3, 3);
      } else if (pr.kind === 'sword_beam') {
        ctx.fillStyle = PALETTE.emeraldLight; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = PALETTE.white; ctx.fillRect(x - 2, y - 2, 4, 4);
      } else if (pr.kind === 'frost_orb') {
        ctx.fillStyle = PALETTE.sapphireDark; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = PALETTE.iceLight; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = PALETTE.white; ctx.fillRect(x - 1, y - 1, 2, 2);
      } else if (pr.kind === 'dark_orb' || pr.kind === 'magic_bolt') {
        ctx.fillStyle = pr.reflected ? PALETTE.goldLight : '#6c24a6'; ctx.fillRect(x - 5, y - 5, 10, 10);
        ctx.fillStyle = pr.reflected ? PALETTE.emeraldLight : '#d46bff'; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = PALETTE.white; ctx.fillRect(x - 1, y - 1, 2, 2);
      } else if (pr.kind === 'boss_orb') {
        ctx.fillStyle = PALETTE.emeraldDark; ctx.fillRect(x - 4, y - 4, 8, 8);
        ctx.fillStyle = this.boss.phase === 3 ? '#ff4d5e' : PALETTE.emeraldLight; ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = PALETTE.white; ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }
}
