import type { DungeonId } from '../types/game.ts';
import { TileType } from '../types/game.ts';
import { DUNGEON_BIOMES, PALETTE } from './palette.ts';
import type { DungeonBiomeColors } from './palette.ts';
import { createCanvas, createPixelCanvas } from './pixelArt.ts';

export interface TileAtlas {
  get(tile: TileType, animFrame: number, biome?: DungeonId, hash?: number): HTMLCanvasElement;
}

function makeSolidTile(draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const [c, ctx] = createCanvas(16, 16);
  draw(ctx);
  return c;
}

function fillGrassRich(ctx: CanvasRenderingContext2D, variant = 0): void {
  ctx.fillStyle = PALETTE.grassBase;
  ctx.fillRect(0, 0, 16, 16);
  // Soft sunlit blotches for non-grid SNES look
  ctx.fillStyle = PALETTE.grassLight;
  if (variant === 0) {
    ctx.fillRect(2, 2, 4, 3);
    ctx.fillRect(10, 9, 4, 3);
  } else if (variant === 1) {
    ctx.fillRect(8, 1, 5, 4);
    ctx.fillRect(1, 10, 4, 3);
  } else if (variant === 2) {
    ctx.fillRect(4, 6, 5, 4);
    ctx.fillRect(11, 2, 3, 2);
  } else {
    ctx.fillRect(1, 3, 3, 3);
    ctx.fillRect(9, 11, 5, 3);
  }
  ctx.fillStyle = PALETTE.grassDark;
  const blades = [
    [2, 3], [3, 4], [11, 2], [12, 3], [6, 9], [7, 10], [13, 12], [1, 13], [9, 14],
  ];
  for (let i = 0; i < blades.length; i++) {
    const [bx, by] = blades[i];
    ctx.fillRect((bx + variant * 4) % 15, (by + variant * 3) % 15, 1, 2);
  }
  ctx.fillStyle = PALETTE.grassLightest;
  ctx.fillRect((3 + variant * 5) % 14, (2 + variant * 4) % 14, 1, 1);
  ctx.fillRect((11 + variant * 3) % 14, (10 + variant * 2) % 14, 1, 1);
  if (variant === 3) {
    // tiny clover tuft
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(6, 5, 3, 2);
    ctx.fillStyle = PALETTE.grassLightest;
    ctx.fillRect(6, 4, 1, 1);
    ctx.fillRect(8, 4, 1, 1);
  }
}

export function buildTileAtlas(): TileAtlas {
  const staticTiles = new Map<TileType, HTMLCanvasElement>();
  const animTiles = new Map<TileType, HTMLCanvasElement[]>();
  const grassVariants: HTMLCanvasElement[] = [0, 1, 2, 3].map((v) =>
    makeSolidTile((ctx) => fillGrassRich(ctx, v)),
  );
  const biomeCache = new Map<string, HTMLCanvasElement>();

  // --- GRASS ---
  staticTiles.set(TileType.GRASS, grassVariants[0]);

  // --- GRASS_FLOWERS ---
  staticTiles.set(TileType.GRASS_FLOWERS, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 1);
    const flowers: [number, number, string, string][] = [
      [3, 4, PALETTE.flowerYellow, PALETTE.flowerRed],
      [11, 6, PALETTE.white, PALETTE.flowerYellow],
      [7, 12, PALETTE.flowerPink, PALETTE.white],
      [13, 12, PALETTE.flowerBlue, PALETTE.white],
    ];
    for (const [fx, fy, petal, core] of flowers) {
      ctx.fillStyle = PALETTE.grassDeep;
      ctx.fillRect(fx - 1, fy + 1, 3, 1);
      ctx.fillStyle = petal;
      ctx.fillRect(fx - 1, fy, 1, 1);
      ctx.fillRect(fx + 1, fy, 1, 1);
      ctx.fillRect(fx, fy - 1, 1, 1);
      ctx.fillRect(fx, fy + 1, 1, 1);
      ctx.fillStyle = core;
      ctx.fillRect(fx, fy, 1, 1);
    }
  }));

  // --- DIRT_PATH ---
  staticTiles.set(TileType.DIRT_PATH, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.dirtBase;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.dirtLight;
    ctx.fillRect(1, 1, 4, 2);
    ctx.fillRect(9, 2, 4, 2);
    ctx.fillRect(3, 8, 5, 2);
    ctx.fillRect(11, 11, 3, 2);
    ctx.fillStyle = PALETTE.dirtDark;
    const pebbles = [[4, 5], [10, 6], [13, 9], [2, 12], [8, 1], [14, 14], [6, 14], [1, 7]];
    for (const [x, y] of pebbles) ctx.fillRect(x, y, 2, 1);
    ctx.fillStyle = PALETTE.dirtEdge;
    ctx.fillRect(10, 13, 1, 1);
    ctx.fillRect(3, 6, 1, 1);
  }));

  // --- SAND (Azure Coast) ---
  staticTiles.set(TileType.SAND, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.sandBase;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.sandLight;
    ctx.fillRect(1, 2, 5, 2);
    ctx.fillRect(9, 6, 5, 2);
    ctx.fillRect(3, 12, 4, 2);
    ctx.fillStyle = PALETTE.sandDark;
    ctx.fillRect(6, 4, 2, 1);
    ctx.fillRect(13, 3, 2, 1);
    ctx.fillRect(2, 9, 2, 1);
    ctx.fillRect(11, 13, 2, 1);
    // Tiny pink seashell speckle
    ctx.fillStyle = PALETTE.flowerPink;
    ctx.fillRect(12, 10, 1, 1);
  }));

  // --- VOLCANIC_GROUND (Ashen Ridge) ---
  staticTiles.set(TileType.VOLCANIC_GROUND, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.volcBase;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.volcMid;
    ctx.fillRect(1, 1, 6, 6);
    ctx.fillRect(9, 8, 6, 6);
    ctx.fillStyle = PALETTE.volcLight;
    ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(10, 9, 3, 1);
    ctx.fillStyle = PALETTE.volcDark;
    ctx.fillRect(7, 0, 1, 8);
    ctx.fillRect(0, 8, 16, 1);
    ctx.fillStyle = '#d9481a';
    ctx.fillRect(4, 13, 2, 1);
    ctx.fillRect(13, 4, 1, 1);
  }));

  // --- TREE (rich ALTTP multi-layer oak) ---
  staticTiles.set(TileType.TREE, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 2);
    // Soft shadow
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(1, 12, 14, 4);
    // Flared trunk
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(4, 10, 8, 5);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(5, 10, 6, 4);
    ctx.fillStyle = PALETTE.barkMid;
    ctx.fillRect(6, 10, 4, 4);
    ctx.fillStyle = PALETTE.barkLight;
    ctx.fillRect(6, 10, 1, 3);
    // Canopy clusters
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(3, 0, 10, 1);
    ctx.fillRect(1, 1, 14, 2);
    ctx.fillRect(0, 3, 16, 8);
    ctx.fillRect(2, 11, 12, 2);
    ctx.fillStyle = PALETTE.treeLeafDark;
    ctx.fillRect(2, 2, 12, 10);
    ctx.fillRect(1, 4, 14, 6);
    ctx.fillStyle = PALETTE.treeLeafMid;
    ctx.fillRect(2, 2, 12, 7);
    ctx.fillRect(1, 3, 14, 5);
    ctx.fillStyle = PALETTE.treeLeafLight;
    ctx.fillRect(3, 1, 6, 4);
    ctx.fillRect(9, 2, 4, 3);
    ctx.fillRect(5, 5, 4, 3);
    ctx.fillRect(2, 5, 2, 2);
    ctx.fillStyle = PALETTE.treeLeafHighlight;
    ctx.fillRect(4, 1, 3, 2);
    ctx.fillRect(10, 2, 2, 1);
    ctx.fillRect(6, 5, 2, 1);
    // Depth scalloping
    ctx.fillStyle = PALETTE.treeLeafDark;
    ctx.fillRect(4, 8, 2, 1);
    ctx.fillRect(9, 8, 2, 1);
    ctx.fillRect(12, 6, 2, 1);
  }));

  // --- PINE ---
  staticTiles.set(TileType.PINE, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 1);
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(2, 12, 12, 4);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(5, 11, 6, 4);
    ctx.fillStyle = PALETTE.barkMid;
    ctx.fillRect(6, 11, 4, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(7, 0, 2, 2);
    ctx.fillRect(5, 2, 6, 3);
    ctx.fillRect(3, 5, 10, 3);
    ctx.fillRect(1, 8, 14, 4);
    ctx.fillStyle = PALETTE.pineDark;
    ctx.fillRect(2, 9, 12, 3);
    ctx.fillRect(4, 6, 8, 3);
    ctx.fillRect(6, 2, 4, 3);
    ctx.fillStyle = PALETTE.pineMid;
    ctx.fillRect(2, 8, 12, 2);
    ctx.fillRect(4, 5, 8, 2);
    ctx.fillRect(6, 2, 4, 2);
    ctx.fillStyle = PALETTE.pineLight;
    ctx.fillRect(7, 1, 2, 1);
    ctx.fillRect(5, 4, 4, 1);
    ctx.fillRect(3, 7, 5, 1);
    ctx.fillRect(10, 8, 3, 1);
  }));

  // --- WATER (4 shimmering frames) ---
  const makeWater = (frame: number) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.waterDeep;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.waterBase;
      ctx.fillRect(0, 1, 16, 14);
      ctx.fillStyle = PALETTE.waterMid;
      const s = frame * 3;
      ctx.fillRect((1 + s) % 14, 2, 6, 2);
      ctx.fillRect((8 + s) % 14, 8, 6, 2);
      ctx.fillRect((3 + s) % 14, 12, 5, 2);
      ctx.fillStyle = PALETTE.waterLight;
      ctx.fillRect((2 + s) % 14, 3, 4, 1);
      ctx.fillRect((10 + s) % 14, 8, 3, 1);
      ctx.fillRect((4 + s) % 14, 12, 4, 1);
      ctx.fillStyle = PALETTE.waterFoam;
      ctx.fillRect((3 + s) % 15, 3, 1, 1);
      if (frame % 2 === 0) ctx.fillRect((6 + s) % 15, 12, 1, 1);
    });
  animTiles.set(TileType.WATER, [0, 1, 2, 3].map(makeWater));

  // --- SHALLOW_WATER (2 frames) ---
  const makeShallow = (frame: number) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.shallowBase;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.shallowLight;
      ctx.fillRect((2 + frame * 3) % 13, 4, 4, 1);
      ctx.fillRect((8 + frame * 4) % 13, 11, 5, 1);
      ctx.fillStyle = PALETTE.waterFoam;
      ctx.fillRect((3 + frame * 3) % 14, 4, 1, 1);
    });
  animTiles.set(TileType.SHALLOW_WATER, [makeShallow(0), makeShallow(1)]);

  // --- LAVA (4 glowing frames) ---
  const makeLava = (frame: number) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.lavaDeep;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.lavaBase;
      ctx.fillRect(1, 1, 14, 14);
      const s = frame * 3;
      ctx.fillStyle = PALETTE.lavaLight;
      ctx.fillRect((2 + s) % 12, 3, 5, 3);
      ctx.fillRect((8 + s) % 12, 10, 5, 3);
      ctx.fillStyle = PALETTE.lavaCore;
      ctx.fillRect((3 + s) % 12, 4, 2, 1);
      ctx.fillRect((9 + s) % 12, 11, 2, 1);
    });
  animTiles.set(TileType.LAVA, [0, 1, 2, 3].map(makeLava));

  // --- HEALING_SPRING (2 frames) ---
  const makeSpring = (frame: number) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.springBase;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.springLight;
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = PALETTE.springBase;
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = PALETTE.springGlow;
      const sx = frame === 0 ? 5 : 10;
      const sy = frame === 0 ? 5 : 10;
      ctx.fillRect(sx - 1, sy, 3, 1);
      ctx.fillRect(sx, sy - 1, 1, 3);
      ctx.fillRect(frame === 0 ? 11 : 4, frame === 0 ? 11 : 4, 2, 1);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(sx, sy, 1, 1);
    });
  animTiles.set(TileType.HEALING_SPRING, [makeSpring(0), makeSpring(1)]);

  // --- BRIDGE ---
  staticTiles.set(TileType.BRIDGE, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.waterDeep;
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 0; x < 16; x += 4) {
      ctx.fillStyle = PALETTE.barkDark;
      ctx.fillRect(x, 1, 4, 14);
      ctx.fillStyle = PALETTE.woodFloor;
      ctx.fillRect(x + 1, 2, 3, 12);
      ctx.fillStyle = PALETTE.woodFloorLight;
      ctx.fillRect(x + 1, 2, 3, 2);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(x + 2, 4, 1, 1);
      ctx.fillRect(x + 2, 11, 1, 1);
    }
    ctx.fillStyle = PALETTE.barkMid;
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillStyle = PALETTE.barkLight;
    ctx.fillRect(0, 0, 16, 1);
    ctx.fillRect(0, 14, 16, 1);
  }));

  // --- CLIFF (ALTTP striated rock with grass lip) ---
  staticTiles.set(TileType.CLIFF, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.cliffDeep;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.cliffTop;
    ctx.fillRect(0, 0, 16, 5);
    ctx.fillStyle = PALETTE.cliffHighlight;
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillStyle = PALETTE.cliffMid;
    ctx.fillRect(1, 5, 6, 9);
    ctx.fillRect(9, 5, 6, 9);
    ctx.fillStyle = PALETTE.cliffTop;
    ctx.fillRect(2, 6, 4, 2);
    ctx.fillRect(10, 6, 4, 2);
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillStyle = PALETTE.cliffDeep;
    ctx.fillRect(7, 5, 2, 10);
  }));

  // --- STAIRS ---
  staticTiles.set(TileType.STAIRS, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
      ctx.fillStyle = '#9aa1ad';
      ctx.fillRect(1, y, 14, 3);
      ctx.fillStyle = '#cfd6e0';
      ctx.fillRect(1, y, 14, 1);
      ctx.fillStyle = '#5c6473';
      ctx.fillRect(1, y + 3, 14, 1);
    }
    ctx.fillStyle = PALETTE.cliffMid;
    ctx.fillRect(0, 0, 1, 16);
    ctx.fillRect(15, 0, 1, 16);
  }));

  // --- BUSH ---
  staticTiles.set(TileType.BUSH, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 0);
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(2, 12, 12, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(3, 2, 10, 1);
    ctx.fillRect(1, 4, 14, 8);
    ctx.fillRect(2, 12, 12, 2);
    ctx.fillStyle = PALETTE.treeLeafDark;
    ctx.fillRect(2, 3, 12, 10);
    ctx.fillStyle = PALETTE.treeLeafMid;
    ctx.fillRect(3, 3, 10, 7);
    ctx.fillRect(2, 5, 12, 5);
    ctx.fillStyle = PALETTE.treeLeafLight;
    ctx.fillRect(3, 4, 4, 2);
    ctx.fillRect(9, 4, 3, 2);
    ctx.fillRect(6, 7, 4, 2);
    ctx.fillStyle = PALETTE.treeLeafHighlight;
    ctx.fillRect(4, 4, 2, 1);
    ctx.fillRect(10, 4, 1, 1);
    ctx.fillStyle = PALETTE.flowerRed;
    ctx.fillRect(5, 9, 1, 1);
    ctx.fillRect(11, 7, 1, 1);
  }));

  // --- BUSH_CUT ---
  staticTiles.set(TileType.BUSH_CUT, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 0);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(5, 8, 6, 4);
    ctx.fillStyle = PALETTE.dirtLight;
    ctx.fillRect(6, 8, 4, 2);
    ctx.fillStyle = PALETTE.treeLeafMid;
    ctx.fillRect(3, 10, 2, 1);
    ctx.fillRect(11, 11, 2, 1);
    ctx.fillRect(9, 6, 1, 1);
  }));

  // --- BRAMBLE (burnable thorny vines) ---
  staticTiles.set(TileType.BRAMBLE, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#33201b';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#633829';
    ctx.fillRect(2, 3, 12, 2);
    ctx.fillRect(2, 8, 12, 2);
    ctx.fillRect(4, 2, 2, 12);
    ctx.fillRect(10, 2, 2, 12);
    ctx.fillStyle = '#9e5434';
    ctx.fillRect(3, 4, 2, 1);
    ctx.fillRect(11, 9, 2, 1);
    ctx.fillStyle = '#c42b3f';
    ctx.fillRect(7, 5, 2, 2);
    ctx.fillRect(5, 11, 2, 2);
  }));

  // --- BOULDER_SOLID & BOULDER_CRACKED ---
  staticTiles.set(TileType.BOULDER_SOLID, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 1);
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(2, 12, 12, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(4, 2, 8, 1);
    ctx.fillRect(2, 4, 12, 9);
    ctx.fillRect(3, 13, 10, 1);
    ctx.fillStyle = '#5c6066';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = '#828a94';
    ctx.fillRect(4, 3, 8, 7);
    ctx.fillStyle = '#b3bac4';
    ctx.fillRect(5, 4, 5, 3);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(5, 4, 2, 1);
  }));

  staticTiles.set(TileType.BOULDER_CRACKED, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.BOULDER_SOLID)!, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(8, 3, 1, 3);
    ctx.fillRect(7, 6, 2, 1);
    ctx.fillRect(6, 7, 1, 3);
    ctx.fillRect(9, 7, 2, 1);
    ctx.fillRect(10, 8, 1, 3);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(9, 4, 1, 1);
    ctx.fillRect(7, 8, 1, 1);
  }));

  // --- SIGN & LORE_STELE ---
  staticTiles.set(TileType.SIGN, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 0);
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(3, 13, 10, 2);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(7, 9, 2, 5);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(2, 2, 12, 8);
    ctx.fillStyle = PALETTE.woodFloor;
    ctx.fillRect(3, 3, 10, 6);
    ctx.fillStyle = PALETTE.woodFloorLight;
    ctx.fillRect(3, 3, 10, 2);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(4, 5, 7, 1);
    ctx.fillRect(4, 7, 5, 1);
  }));

  staticTiles.set(TileType.LORE_STELE, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 2);
    ctx.fillStyle = PALETTE.grassDeep;
    ctx.fillRect(2, 13, 12, 3);
    ctx.drawImage(
      createPixelCanvas(
        [
          '....kkkkkkkk....',
          '...kllllllllk...',
          '..klmmmmmmmmmk..',
          '..klmgggggggmk..',
          '..klmmmmmmmmmk..',
          '..klmgmgmgmgmk..',
          '..klmmmmmmmmmk..',
          '..klmgggggmmmk..',
          '..klmggggggmmk..',
          '..kddddddddddk..',
          '..kddddddddddk..',
          '...kkkkkkkkkk...',
        ],
        {
          k: PALETTE.ink,
          l: PALETTE.dgWallTop,
          m: PALETTE.dgWallMid,
          d: PALETTE.dgWallDark,
          g: PALETTE.emeraldLight,
        },
      ),
      0,
      2,
    );
  }));

  // --- ANVIL (Torin's Forge) ---
  staticTiles.set(TileType.ANVIL, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.DIRT_PATH)!, 0, 0);
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(2, 12, 12, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(2, 5, 12, 4);
    ctx.fillRect(4, 9, 8, 5);
    ctx.fillStyle = '#5c6675';
    ctx.fillRect(3, 6, 10, 2);
    ctx.fillRect(5, 9, 6, 4);
    ctx.fillStyle = '#a0aec2';
    ctx.fillRect(3, 6, 9, 1);
    ctx.fillStyle = PALETTE.torchOrange;
    ctx.fillRect(6, 4, 4, 2);
    ctx.fillStyle = PALETTE.torchYellow;
    ctx.fillRect(7, 4, 2, 1);
  }));

  // --- FENCE ---
  staticTiles.set(TileType.FENCE, makeSolidTile((ctx) => {
    fillGrassRich(ctx, 0);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(0, 5, 16, 2);
    ctx.fillRect(0, 10, 16, 2);
    ctx.fillStyle = PALETTE.woodFloorLight;
    ctx.fillRect(0, 5, 16, 1);
    ctx.fillRect(0, 10, 16, 1);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(2, 2, 4, 12);
    ctx.fillRect(10, 2, 4, 12);
    ctx.fillStyle = PALETTE.woodFloor;
    ctx.fillRect(3, 3, 2, 10);
    ctx.fillRect(11, 3, 2, 10);
  }));

  // --- BUILDINGS (Cottages + Forge) ---
  staticTiles.set(TileType.HOUSE_ROOF_TOP, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.roofDark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.roofMid;
    ctx.fillRect(0, 4, 16, 12);
    ctx.fillStyle = PALETTE.roofLight;
    ctx.fillRect(0, 2, 16, 2);
    ctx.fillStyle = PALETTE.roofDark;
    for (let y = 7; y < 16; y += 4) {
      ctx.fillRect(0, y, 16, 1);
      for (let x = y % 8 === 7 ? 0 : 4; x < 16; x += 8) ctx.fillRect(x, y - 3, 1, 3);
    }
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(0, 0, 16, 2);
  }));

  staticTiles.set(TileType.HOUSE_ROOF, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.roofMid;
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 3; y < 16; y += 4) {
      ctx.fillStyle = PALETTE.roofDark;
      ctx.fillRect(0, y, 16, 1);
      ctx.fillStyle = PALETTE.roofLight;
      ctx.fillRect(0, y - 2, 16, 1);
      ctx.fillStyle = PALETTE.roofDark;
      for (let x = y % 8 === 3 ? 2 : 6; x < 16; x += 8) ctx.fillRect(x, y - 3, 1, 3);
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 14, 16, 2);
  }));

  staticTiles.set(TileType.FORGE_ROOF, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.forgeRoofMid;
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 3; y < 16; y += 4) {
      ctx.fillStyle = PALETTE.forgeRoofDark;
      ctx.fillRect(0, y, 16, 1);
      ctx.fillStyle = PALETTE.forgeRoofLight;
      ctx.fillRect(0, y - 2, 16, 1);
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 14, 16, 2);
  }));

  staticTiles.set(TileType.CHIMNEY, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.HOUSE_ROOF_TOP)!, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(4, 0, 8, 12);
    ctx.fillStyle = '#6e4e46';
    ctx.fillRect(5, 1, 6, 10);
    ctx.fillStyle = '#997167';
    ctx.fillRect(5, 1, 6, 2);
    ctx.fillStyle = '#291e1c';
    ctx.fillRect(6, 0, 4, 2);
  }));

  staticTiles.set(TileType.HOUSE_WALL, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.wallPlaster;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.wallShade;
    ctx.fillRect(0, 0, 16, 2);
    ctx.fillRect(0, 13, 16, 3);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(0, 0, 2, 16);
    ctx.fillRect(14, 0, 2, 16);
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillStyle = PALETTE.barkMid;
    ctx.fillRect(0, 7, 16, 2);
  }));

  staticTiles.set(TileType.HOUSE_WINDOW, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.HOUSE_WALL)!, 0, 0);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = '#ffe994';
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = '#ffbb5c';
    ctx.fillRect(4, 8, 8, 4);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(7, 4, 2, 8);
    ctx.fillRect(4, 7, 8, 2);
  }));

  staticTiles.set(TileType.HOUSE_DOOR, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.HOUSE_WALL)!, 0, 0);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(3, 3, 10, 13);
    ctx.fillStyle = PALETTE.woodFloorDark;
    ctx.fillRect(4, 4, 8, 12);
    ctx.fillStyle = PALETTE.woodFloor;
    ctx.fillRect(5, 5, 6, 10);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(9, 10, 2, 2);
  }));

  staticTiles.set(TileType.SHOP_DOOR, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.HOUSE_WALL)!, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(2, 2, 12, 14);
    ctx.fillStyle = '#7a4a1c';
    ctx.fillRect(4, 4, 8, 12);
    ctx.fillStyle = '#c48333';
    ctx.fillRect(5, 6, 6, 10);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(6, 11, 4, 5);
  }));

  staticTiles.set(TileType.SHOP_SIGN, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.HOUSE_WALL)!, 0, 0);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(3, 1, 10, 11);
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(4, 2, 8, 9);
    ctx.fillStyle = PALETTE.dialogBg;
    ctx.fillRect(5, 3, 6, 7);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(7, 4, 2, 5);
    ctx.fillRect(6, 5, 4, 3);
  }));

  // --- RUINS & BIOME TEMPLE PORTALS ---
  staticTiles.set(TileType.RUINS_FLOOR, makeSolidTile((ctx) => {
    ctx.fillStyle = '#8f8c7a';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#aba792';
    ctx.fillRect(1, 1, 6, 6);
    ctx.fillRect(9, 1, 6, 6);
    ctx.fillRect(1, 9, 6, 6);
    ctx.fillRect(9, 9, 6, 6);
    ctx.fillStyle = '#696656';
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(7, 0, 1, 16);
    ctx.fillStyle = PALETTE.grassDark;
    ctx.fillRect(0, 0, 2, 2);
    ctx.fillRect(14, 13, 2, 2);
  }));

  staticTiles.set(TileType.RUINS_PILLAR, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.RUINS_FLOOR)!, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(2, 1, 12, 14);
    ctx.fillStyle = '#6b6d62';
    ctx.fillRect(3, 2, 10, 12);
    ctx.fillStyle = '#9ea695';
    ctx.fillRect(4, 2, 8, 3);
    ctx.fillRect(4, 6, 2, 7);
    ctx.fillRect(7, 6, 2, 7);
    ctx.fillRect(10, 6, 2, 7);
    ctx.fillStyle = '#d4d9c9';
    ctx.fillRect(4, 2, 8, 1);
    ctx.fillStyle = PALETTE.grassDark;
    ctx.fillRect(3, 12, 4, 2);
  }));

  const makePortal = (glowDark: string, glowMid: string) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.dgWallDark;
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = PALETTE.dgWallLight;
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillStyle = '#07090e';
      ctx.fillRect(1, 2, 14, 14);
      ctx.fillStyle = glowDark;
      ctx.fillRect(2, 12, 12, 4);
      ctx.fillStyle = glowMid;
      ctx.fillRect(4, 13, 8, 2);
    });
  staticTiles.set(TileType.DUNGEON_ENTRANCE, makePortal(PALETTE.emeraldDark, PALETTE.emeraldMid));
  staticTiles.set(TileType.DUNGEON_ENTRANCE_TIDES, makePortal(PALETTE.sapphireDark, PALETTE.sapphireMid));
  staticTiles.set(TileType.DUNGEON_ENTRANCE_EMBER, makePortal(PALETTE.rubyDark, PALETTE.torchOrange));
  staticTiles.set(TileType.DUNGEON_ENTRANCE_CITADEL, makePortal('#4d1f40', PALETTE.goldLight));

  staticTiles.set(TileType.CITADEL_SEAL, makeSolidTile((ctx) => {
    ctx.fillStyle = '#141326';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#201e38';
    ctx.fillRect(2, 2, 12, 12);
    // 3 glowing crest sockets (emerald, sapphire, ruby)
    ctx.fillStyle = PALETTE.emeraldMid;
    ctx.fillRect(4, 4, 3, 3);
    ctx.fillStyle = PALETTE.sapphireMid;
    ctx.fillRect(9, 4, 3, 3);
    ctx.fillStyle = PALETTE.rubyMid;
    ctx.fillRect(6, 9, 4, 3);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(5, 5, 1, 1);
    ctx.fillRect(10, 5, 1, 1);
    ctx.fillRect(7, 10, 1, 1);
  }));

  staticTiles.set(TileType.DUNGEON_ARCH_TOP, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.dgWallDark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.dgWallMid;
    ctx.fillRect(0, 2, 16, 12);
    ctx.fillStyle = PALETTE.dgWallTop;
    ctx.fillRect(0, 2, 16, 2);
    ctx.fillStyle = PALETTE.emeraldMid;
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = PALETTE.emeraldLight;
    ctx.fillRect(7, 7, 2, 2);
  }));

  staticTiles.set(TileType.DUNGEON_ARCH_SIDE, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.dgWallDeep;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.dgWallMid;
    ctx.fillRect(1, 0, 14, 16);
    ctx.fillStyle = PALETTE.dgWallLight;
    ctx.fillRect(2, 1, 4, 14);
  }));

  staticTiles.set(TileType.ALTAR_BASE, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.RUINS_FLOOR)!, 0, 0);
    ctx.fillStyle = PALETTE.emeraldDark;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(4, 4, 8, 8);
    ctx.fillStyle = PALETTE.emeraldLight;
    ctx.fillRect(6, 6, 4, 4);
  }));

  // --- SHOP TILES ---
  staticTiles.set(TileType.WOOD_FLOOR, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.woodFloorDark;
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
      ctx.fillStyle = PALETTE.woodFloor;
      ctx.fillRect(0, y, 16, 3);
      ctx.fillStyle = PALETTE.woodFloorLight;
      ctx.fillRect(0, y, 16, 1);
      ctx.fillStyle = PALETTE.woodFloorDark;
      ctx.fillRect(y % 8 === 0 ? 4 : 11, y, 1, 3);
    }
  }));

  staticTiles.set(TileType.WOOD_WALL, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.barkMid;
    ctx.fillRect(1, 1, 14, 12);
    ctx.fillStyle = PALETTE.barkLight;
    ctx.fillRect(1, 1, 14, 2);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(5, 3, 1, 10);
    ctx.fillRect(10, 3, 1, 10);
    ctx.fillRect(0, 13, 16, 3);
  }));

  staticTiles.set(TileType.SHOP_SHELF, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.WOOD_WALL)!, 0, 0);
    ctx.fillStyle = PALETTE.woodFloorDark;
    ctx.fillRect(2, 4, 12, 2);
    ctx.fillRect(2, 9, 12, 2);
    ctx.fillStyle = PALETTE.heartRed;
    ctx.fillRect(3, 1, 2, 3);
    ctx.fillStyle = PALETTE.emeraldMid;
    ctx.fillRect(7, 1, 2, 3);
    ctx.fillStyle = PALETTE.blueCrystal;
    ctx.fillRect(11, 1, 2, 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(4, 6, 3, 3);
    ctx.fillStyle = '#cfab6c';
    ctx.fillRect(9, 6, 3, 3);
  }));

  staticTiles.set(TileType.RUG, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.rugRed;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.rugGold;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = PALETTE.rugRed;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#851e24';
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = PALETTE.rugGold;
    ctx.fillRect(7, 7, 2, 2);
  }));

  staticTiles.set(TileType.COUNTER, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.woodFloorLight;
    ctx.fillRect(0, 1, 16, 6);
    ctx.fillStyle = '#c49662';
    ctx.fillRect(0, 1, 16, 2);
    ctx.fillStyle = PALETTE.woodFloor;
    ctx.fillRect(0, 8, 16, 7);
    ctx.fillStyle = PALETTE.woodFloorDark;
    ctx.fillRect(0, 14, 16, 2);
    ctx.fillRect(7, 8, 1, 6);
  }));

  staticTiles.set(TileType.SHOP_EXIT, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.WOOD_FLOOR)!, 0, 0);
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(1, 2, 14, 12);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(2, 3, 12, 10);
    ctx.fillStyle = PALETTE.woodFloorDark;
    ctx.fillRect(3, 4, 10, 8);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(6, 7, 4, 1);
    ctx.fillRect(7, 8, 2, 1);
  }));

  const makeTorch = (frame: number, base: HTMLCanvasElement) =>
    makeSolidTile((ctx) => {
      ctx.drawImage(base, 0, 0);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(6, 7, 4, 6);
      ctx.fillStyle = '#757e8f';
      ctx.fillRect(7, 8, 2, 4);
      ctx.fillStyle = 'rgba(255, 170, 56, 0.28)';
      ctx.fillRect(3, 1, 10, 8);
      ctx.fillStyle = PALETTE.torchOrange;
      ctx.fillRect(5, 3, 6, 5);
      ctx.fillRect(frame === 0 ? 6 : 7, 1, 3, 3);
      ctx.fillStyle = PALETTE.torchYellow;
      ctx.fillRect(6, 3, 4, 4);
      ctx.fillRect(7, frame === 0 ? 2 : 1, 2, 2);
      ctx.fillStyle = PALETTE.torchCore;
      ctx.fillRect(7, 4, 2, 2);
    });

  animTiles.set(TileType.SHOP_TORCH, [
    makeTorch(0, staticTiles.get(TileType.WOOD_WALL)!),
    makeTorch(1, staticTiles.get(TileType.WOOD_WALL)!),
  ]);

  // --- Biome-aware Dungeon Tile Builders ---
  function getBiomeTile(tile: TileType, biome: DungeonId, animFrame: number): HTMLCanvasElement | null {
    const b: DungeonBiomeColors = DUNGEON_BIOMES[biome];
    const key = `${biome}_${tile}_${animFrame % 2}`;
    const cached = biomeCache.get(key);
    if (cached) return cached;

    let canvas: HTMLCanvasElement | null = null;
    if (tile === TileType.DUNGEON_FLOOR || tile === TileType.DOOR_OPEN) {
      canvas = makeSolidTile((ctx) => {
        ctx.fillStyle = b.floorDark;
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = b.floorMid;
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = b.floorLight;
        ctx.fillRect(1, 1, 14, 1);
        ctx.fillRect(1, 1, 1, 14);
        ctx.fillStyle = b.floorAccent;
        ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = b.floorMid;
        ctx.fillRect(5, 5, 6, 6);
        if (biome === 'roots') {
          ctx.fillStyle = '#2e5938';
          ctx.fillRect(1, 13, 3, 2);
        } else if (biome === 'tides') {
          ctx.fillStyle = '#6ba3cc';
          ctx.fillRect(2, 2, 2, 1);
        } else if (biome === 'citadel') {
          ctx.fillStyle = '#8b84c7';
          ctx.fillRect(7, 7, 2, 2);
        }
      });
    } else if (tile === TileType.DUNGEON_WALL) {
      canvas = makeSolidTile((ctx) => {
        ctx.fillStyle = b.wallDeep;
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = b.wallMid;
        ctx.fillRect(1, 1, 6, 6);
        ctx.fillRect(8, 1, 7, 6);
        ctx.fillRect(1, 8, 10, 7);
        ctx.fillRect(12, 8, 3, 7);
        ctx.fillStyle = b.wallLight;
        ctx.fillRect(1, 1, 6, 1);
        ctx.fillRect(8, 1, 7, 1);
        ctx.fillRect(1, 8, 10, 1);
        ctx.fillRect(12, 8, 3, 1);
        ctx.fillStyle = b.wallDark;
        ctx.fillRect(1, 6, 6, 1);
        ctx.fillRect(8, 6, 7, 1);
        ctx.fillRect(1, 14, 10, 1);
        ctx.fillStyle = b.wallTop;
        ctx.fillRect(1, 1, 2, 1);
        ctx.fillRect(8, 1, 2, 1);
      });
    } else if (tile === TileType.TORCH_WALL) {
      const wall = getBiomeTile(TileType.DUNGEON_WALL, biome, 0)!;
      canvas = makeTorch(animFrame % 2, wall);
    } else if (tile === TileType.DUNGEON_PILLAR) {
      const floor = getBiomeTile(TileType.DUNGEON_FLOOR, biome, 0)!;
      canvas = makeSolidTile((ctx) => {
        ctx.drawImage(floor, 0, 0);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = b.wallMid;
        ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = b.wallTop;
        ctx.fillRect(2, 2, 12, 3);
        ctx.fillStyle = b.wallDark;
        ctx.fillRect(2, 11, 12, 3);
        ctx.fillStyle = b.carpetDark;
        ctx.fillRect(5, 6, 6, 4);
        ctx.fillStyle = b.carpetGem;
        ctx.fillRect(6, 7, 4, 2);
      });
    } else if (tile === TileType.DUNGEON_CARPET) {
      canvas = makeSolidTile((ctx) => {
        ctx.fillStyle = b.carpetDark;
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = PALETTE.goldDark;
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillStyle = b.carpetMid;
        ctx.fillRect(2, 2, 12, 12);
        ctx.fillStyle = b.carpetGem;
        ctx.fillRect(6, 6, 4, 4);
        ctx.fillStyle = PALETTE.goldLight;
        ctx.fillRect(7, 7, 2, 2);
      });
    } else if (tile === TileType.PIT) {
      canvas = makeSolidTile((ctx) => {
        ctx.fillStyle = b.pitColor;
        ctx.fillRect(0, 0, 16, 16);
        ctx.fillStyle = b.pitEdge;
        ctx.fillRect(0, 0, 16, 2);
        ctx.fillRect(0, 0, 1, 16);
        ctx.fillRect(15, 0, 1, 16);
        if (biome === 'ember') {
          ctx.fillStyle = PALETTE.lavaLight;
          ctx.fillRect((2 + (animFrame % 2) * 5), 6, 5, 2);
          ctx.fillStyle = PALETTE.lavaCore;
          ctx.fillRect((3 + (animFrame % 2) * 5), 6, 2, 1);
        } else if (biome === 'tides') {
          ctx.fillStyle = PALETTE.waterLight;
          ctx.fillRect((3 + (animFrame % 2) * 4), 7, 4, 1);
        }
      });
    }

    if (canvas) biomeCache.set(key, canvas);
    return canvas;
  }

  // Fallback generic dungeon tiles
  staticTiles.set(TileType.DUNGEON_FLOOR, getBiomeTile(TileType.DUNGEON_FLOOR, 'roots', 0)!);
  staticTiles.set(TileType.DUNGEON_WALL, getBiomeTile(TileType.DUNGEON_WALL, 'roots', 0)!);
  staticTiles.set(TileType.DUNGEON_PILLAR, getBiomeTile(TileType.DUNGEON_PILLAR, 'roots', 0)!);
  staticTiles.set(TileType.DUNGEON_CARPET, getBiomeTile(TileType.DUNGEON_CARPET, 'roots', 0)!);
  staticTiles.set(TileType.PIT, getBiomeTile(TileType.PIT, 'roots', 0)!);
  staticTiles.set(TileType.DOOR_OPEN, getBiomeTile(TileType.DOOR_OPEN, 'roots', 0)!);
  animTiles.set(TileType.TORCH_WALL, [
    getBiomeTile(TileType.TORCH_WALL, 'roots', 0)!,
    getBiomeTile(TileType.TORCH_WALL, 'roots', 1)!,
  ]);

  // --- New Dungeon Interactive Tiles ---
  staticTiles.set(TileType.ICE_FLOOR, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.iceDark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.iceBase;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = PALETTE.iceLight;
    ctx.fillRect(1, 1, 14, 3);
    ctx.fillRect(3, 6, 5, 2);
    ctx.fillRect(9, 10, 4, 2);
    ctx.fillStyle = PALETTE.iceWhite;
    ctx.fillRect(2, 2, 4, 1);
    ctx.fillRect(10, 10, 2, 1);
  }));

  staticTiles.set(TileType.ICE_BARRIER, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.ICE_FLOOR)!, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(2, 1, 12, 14);
    ctx.fillStyle = '#2d7fb8';
    ctx.fillRect(3, 2, 10, 12);
    ctx.fillStyle = PALETTE.iceBase;
    ctx.fillRect(4, 3, 8, 9);
    ctx.fillStyle = PALETTE.iceWhite;
    ctx.fillRect(5, 3, 2, 6);
    ctx.fillRect(8, 4, 1, 4);
  }));

  staticTiles.set(TileType.GRAPPLE_POST, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(3, 12, 10, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(4, 2, 8, 12);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(5, 3, 6, 10);
    ctx.fillStyle = PALETTE.barkLight;
    ctx.fillRect(5, 3, 2, 9);
    // Bright brass hook target ring
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(4, 4, 8, 3);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(5, 4, 6, 1);
    ctx.fillStyle = PALETTE.emeraldLight;
    ctx.fillRect(7, 7, 2, 2);
  }));

  staticTiles.set(TileType.BRAZIER_UNLIT, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(3, 4, 10, 10);
    ctx.fillStyle = '#3c4047';
    ctx.fillRect(4, 5, 8, 8);
    ctx.fillStyle = '#1b1d21';
    ctx.fillRect(5, 5, 6, 4);
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(3, 8, 10, 2);
  }));

  const makeBrazierLit = (frame: number) =>
    makeSolidTile((ctx) => {
      ctx.drawImage(staticTiles.get(TileType.BRAZIER_UNLIT)!, 0, 0);
      ctx.fillStyle = PALETTE.torchOrange;
      ctx.fillRect(4, 2, 8, 5);
      ctx.fillRect(frame === 0 ? 5 : 6, 0, 4, 3);
      ctx.fillStyle = PALETTE.torchYellow;
      ctx.fillRect(5, 3, 6, 4);
      ctx.fillStyle = PALETTE.torchCore;
      ctx.fillRect(6, 3, 4, 2);
    });
  animTiles.set(TileType.BRAZIER_LIT, [makeBrazierLit(0), makeBrazierLit(1)]);

  staticTiles.set(TileType.BRIDGE_MAGIC, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.pitDark;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(0, 1, 16, 14);
    ctx.fillStyle = '#3875b8';
    ctx.fillRect(1, 2, 14, 12);
    ctx.fillStyle = PALETTE.blueCrystalLight;
    ctx.fillRect(2, 3, 12, 1);
    ctx.fillRect(2, 12, 12, 1);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(6, 6, 4, 4);
    ctx.fillStyle = PALETTE.white;
    ctx.fillRect(7, 7, 2, 2);
  }));

  staticTiles.set(TileType.POT, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(3, 12, 10, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(4, 2, 8, 2);
    ctx.fillRect(2, 5, 12, 8);
    ctx.fillRect(4, 13, 8, 1);
    ctx.fillStyle = '#6e4934';
    ctx.fillRect(3, 5, 10, 7);
    ctx.fillStyle = '#9c6848';
    ctx.fillRect(4, 5, 8, 5);
    ctx.fillStyle = '#c9936d';
    ctx.fillRect(5, 6, 3, 3);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(5, 3, 6, 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(6, 3, 4, 1);
  }));

  staticTiles.set(TileType.POT_BROKEN, makeSolidTile((ctx) => {
    ctx.fillStyle = '#9c6848';
    ctx.fillRect(3, 10, 3, 2);
    ctx.fillRect(10, 11, 3, 2);
    ctx.fillRect(7, 6, 2, 2);
    ctx.fillStyle = '#6e4934';
    ctx.fillRect(5, 12, 2, 1);
  }));

  const drawPushBlock = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#4e5d75';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#8296b5';
    ctx.fillRect(2, 2, 12, 2);
    ctx.fillRect(2, 2, 2, 12);
    ctx.fillStyle = '#333f52';
    ctx.fillRect(2, 12, 12, 2);
    ctx.fillRect(12, 2, 2, 12);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(7, 5, 2, 6);
    ctx.fillRect(5, 7, 6, 2);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(7, 7, 2, 2);
  };
  staticTiles.set(TileType.PUSH_BLOCK, makeSolidTile(drawPushBlock));
  staticTiles.set(TileType.PUSH_BLOCK_OW, makeSolidTile(drawPushBlock));

  staticTiles.set(TileType.FLOOR_SWITCH, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(4, 3, 8, 8);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(5, 4, 6, 2);
    ctx.fillStyle = PALETTE.emeraldMid;
    ctx.fillRect(6, 6, 4, 3);
  }));

  staticTiles.set(TileType.FLOOR_SWITCH_DOWN, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.emeraldDark;
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = PALETTE.emeraldLight;
    ctx.fillRect(5, 5, 6, 6);
  }));

  const makeCrystal = (dark: string, mid: string, light: string) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(3, 11, 10, 4);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(6, 1, 4, 2);
      ctx.fillRect(4, 3, 8, 8);
      ctx.fillStyle = dark;
      ctx.fillRect(5, 4, 6, 7);
      ctx.fillStyle = mid;
      ctx.fillRect(6, 3, 4, 7);
      ctx.fillStyle = light;
      ctx.fillRect(6, 3, 2, 4);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(6, 4, 1, 2);
    });
  staticTiles.set(TileType.CRYSTAL_BLUE, makeCrystal('#174787', PALETTE.blueCrystal, PALETTE.blueCrystalLight));
  staticTiles.set(TileType.CRYSTAL_GOLD, makeCrystal('#8a590c', PALETTE.goldCrystal, PALETTE.goldCrystalLight));

  staticTiles.set(TileType.DUNGEON_EXIT, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(1, 2, 14, 12);
    ctx.fillStyle = PALETTE.emeraldDark;
    ctx.fillRect(2, 3, 12, 10);
    ctx.fillStyle = PALETTE.emeraldLight;
    ctx.fillRect(6, 7, 4, 1);
    ctx.fillRect(7, 8, 2, 2);
  }));

  staticTiles.set(TileType.DOOR_LOCKED, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = PALETTE.goldDark;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = PALETTE.barkDark;
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(6, 5, 4, 4);
    ctx.fillRect(7, 9, 2, 3);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(7, 6, 2, 2);
    ctx.fillRect(7, 8, 2, 3);
  }));

  staticTiles.set(TileType.DOOR_SHUTTER, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, 16, 16);
    for (let x = 2; x < 15; x += 3) {
      ctx.fillStyle = '#6c798f';
      ctx.fillRect(x, 0, 2, 16);
      ctx.fillStyle = '#a0aec4';
      ctx.fillRect(x, 0, 1, 16);
    }
    ctx.fillStyle = '#404857';
    ctx.fillRect(0, 4, 16, 2);
    ctx.fillRect(0, 10, 16, 2);
  }));

  staticTiles.set(TileType.DOOR_BOSS, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#5c1926';
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#38121a';
    ctx.fillRect(3, 3, 10, 10);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(5, 4, 6, 5);
    ctx.fillRect(6, 9, 4, 2);
    ctx.fillStyle = '#eb3446';
    ctx.fillRect(6, 6, 1, 1);
    ctx.fillRect(9, 6, 1, 1);
  }));

  staticTiles.set(TileType.WALL_CRACKED, makeSolidTile((ctx) => {
    ctx.drawImage(staticTiles.get(TileType.DUNGEON_WALL)!, 0, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(7, 1, 2, 4);
    ctx.fillRect(5, 5, 3, 2);
    ctx.fillRect(8, 6, 3, 2);
    ctx.fillRect(6, 8, 2, 4);
    ctx.fillRect(9, 9, 2, 5);
    ctx.fillStyle = PALETTE.goldLight;
    ctx.fillRect(6, 6, 1, 1);
    ctx.fillRect(9, 10, 1, 1);
  }));

  const makeChest = (open: boolean, boss: boolean) =>
    makeSolidTile((ctx) => {
      const bodyDark = boss ? '#7a1f28' : '#254a8a';
      const bodyMid = boss ? '#bd3341' : '#3b73d1';
      const trim = boss ? PALETTE.goldLight : PALETTE.gold;
      ctx.fillStyle = PALETTE.shadow;
      ctx.fillRect(1, 13, 14, 3);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(1, 2, 14, 12);
      if (!open) {
        ctx.fillStyle = bodyDark;
        ctx.fillRect(2, 3, 12, 10);
        ctx.fillStyle = bodyMid;
        ctx.fillRect(2, 4, 12, 4);
        ctx.fillStyle = trim;
        ctx.fillRect(2, 3, 12, 1);
        ctx.fillRect(2, 7, 12, 2);
        ctx.fillRect(2, 3, 1, 10);
        ctx.fillRect(13, 3, 1, 10);
        ctx.fillStyle = PALETTE.goldLight;
        ctx.fillRect(6, 6, 4, 4);
        ctx.fillStyle = PALETTE.ink;
        ctx.fillRect(7, 7, 2, 2);
      } else {
        ctx.fillStyle = '#141921';
        ctx.fillRect(2, 5, 12, 6);
        ctx.fillStyle = bodyMid;
        ctx.fillRect(2, 2, 12, 3);
        ctx.fillRect(2, 9, 12, 4);
        ctx.fillStyle = trim;
        ctx.fillRect(2, 2, 12, 1);
        ctx.fillRect(2, 9, 12, 1);
        ctx.fillRect(2, 12, 12, 1);
      }
    });
  staticTiles.set(TileType.CHEST_CLOSED, makeChest(false, false));
  staticTiles.set(TileType.CHEST_OPEN, makeChest(true, false));
  staticTiles.set(TileType.BOSS_CHEST_CLOSED, makeChest(false, true));
  staticTiles.set(TileType.BOSS_CHEST_OPEN, makeChest(true, true));

  const makeCrestAltar = (dark: string, mid: string, light: string, frame: number) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.goldDark;
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = dark;
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = frame === 0 ? mid : light;
      ctx.fillRect(6, 4, 4, 8);
      ctx.fillRect(4, 6, 8, 4);
      ctx.fillStyle = PALETTE.white;
      ctx.fillRect(7, 6, 2, 3);
    });
  animTiles.set(TileType.EMERALD_ALTAR, [
    makeCrestAltar(PALETTE.emeraldDark, PALETTE.emeraldMid, PALETTE.emeraldLight, 0),
    makeCrestAltar(PALETTE.emeraldDark, PALETTE.emeraldMid, PALETTE.emeraldLight, 1),
  ]);
  animTiles.set(TileType.CREST_ALTAR_ROOTS, [
    makeCrestAltar(PALETTE.emeraldDark, PALETTE.emeraldMid, PALETTE.emeraldLight, 0),
    makeCrestAltar(PALETTE.emeraldDark, PALETTE.emeraldMid, PALETTE.emeraldLight, 1),
  ]);
  animTiles.set(TileType.CREST_ALTAR_TIDES, [
    makeCrestAltar(PALETTE.sapphireDark, PALETTE.sapphireMid, PALETTE.sapphireLight, 0),
    makeCrestAltar(PALETTE.sapphireDark, PALETTE.sapphireMid, PALETTE.sapphireLight, 1),
  ]);
  animTiles.set(TileType.CREST_ALTAR_EMBER, [
    makeCrestAltar(PALETTE.rubyDark, PALETTE.rubyMid, PALETTE.rubyLight, 0),
    makeCrestAltar(PALETTE.rubyDark, PALETTE.rubyMid, PALETTE.rubyLight, 1),
  ]);

  const makePedestal = (frame: number) =>
    makeSolidTile((ctx) => {
      ctx.fillStyle = PALETTE.dgWallDark;
      ctx.fillRect(2, 9, 12, 6);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(3, 8, 10, 4);
      // Glowing Master Emerald Blade embedded vertically
      ctx.fillStyle = frame === 0 ? PALETTE.emeraldLight : PALETTE.white;
      ctx.fillRect(7, 1, 2, 8);
      ctx.fillStyle = PALETTE.goldLight;
      ctx.fillRect(5, 5, 6, 2);
      ctx.fillStyle = '#3388f0';
      ctx.fillRect(7, 2, 2, 1);
    });
  animTiles.set(TileType.MASTER_PEDESTAL, [makePedestal(0), makePedestal(1)]);

  staticTiles.set(TileType.LORE_TABLET, makeSolidTile((ctx) => {
    ctx.fillStyle = PALETTE.shadow;
    ctx.fillRect(2, 12, 12, 3);
    ctx.drawImage(
      createPixelCanvas(
        [
          '....kkkkkkkk....',
          '...kllllllllk...',
          '..klmmmmmmmmmk..',
          '..klmgggggggmk..',
          '..klmmmmmmmmmk..',
          '..klmgmgmgmgmk..',
          '..klmmmmmmmmmk..',
          '..klmgggggmmmk..',
          '..klmmmmmmmmmk..',
          '..kddddddddddk..',
          '..kddddddddddk..',
          '...kkkkkkkkkk...',
        ],
        {
          k: PALETTE.ink,
          l: PALETTE.dgWallTop,
          m: PALETTE.dgWallMid,
          d: PALETTE.dgWallDark,
          g: PALETTE.emeraldLight,
        },
      ),
      0,
      2,
    );
  }));

  const fallback = grassVariants[0];

  return {
    get(tile: TileType, animFrame: number, biome: DungeonId = 'roots', hash = 0): HTMLCanvasElement {
      if (tile === TileType.GRASS) {
        return grassVariants[Math.abs(hash) % 4];
      }
      if (
        tile === TileType.DUNGEON_FLOOR ||
        tile === TileType.DUNGEON_WALL ||
        tile === TileType.DUNGEON_PILLAR ||
        tile === TileType.DUNGEON_CARPET ||
        tile === TileType.TORCH_WALL ||
        tile === TileType.PIT ||
        tile === TileType.DOOR_OPEN
      ) {
        const bTile = getBiomeTile(tile, biome, animFrame);
        if (bTile) return bTile;
      }
      const anim = animTiles.get(tile);
      if (anim) return anim[animFrame % anim.length];
      return staticTiles.get(tile) ?? fallback;
    },
  };
}
