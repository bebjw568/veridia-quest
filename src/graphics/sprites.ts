import type { BossType, Direction, EnemyType, ItemIconId, SwordTier } from '../types/game.ts';
import { PALETTE } from './palette.ts';
import { createCanvas, createPixelCanvas, flipCanvasHorizontal } from './pixelArt.ts';

export interface BossSpriteSet {
  closed: HTMLCanvasElement;
  open: HTMLCanvasElement;
  stunned: HTMLCanvasElement;
  enraged: HTMLCanvasElement;
  hurt: HTMLCanvasElement;
}

export interface SpriteBank {
  hero: Record<Direction, [HTMLCanvasElement, HTMLCanvasElement]>;
  heroMirror: Record<Direction, [HTMLCanvasElement, HTMLCanvasElement]>;
  heroItemGet: HTMLCanvasElement;
  swords: Record<SwordTier, Record<Direction, HTMLCanvasElement>>;
  enemies: Record<EnemyType, [HTMLCanvasElement, HTMLCanvasElement]>;
  bosses: Record<BossType, BossSpriteSet>;
  npcs: Record<'elder' | 'woodsman' | 'merchant' | 'blacksmith' | 'marin', HTMLCanvasElement>;
  items: {
    heartFull: HTMLCanvasElement;
    heartHalf: HTMLCanvasElement;
    heartEmpty: HTMLCanvasElement;
    heartPickup: HTMLCanvasElement;
    heartContainer: HTMLCanvasElement;
    magicJar: HTMLCanvasElement;
    rupeeGreen: HTMLCanvasElement;
    rupeeBlue: HTMLCanvasElement;
    rupeeRed: HTMLCanvasElement;
    smallKey: HTMLCanvasElement;
    bossKey: HTMLCanvasElement;
    boomerang: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
    bomb: [HTMLCanvasElement, HTMLCanvasElement];
    bow: HTMLCanvasElement;
    hookshot: HTMLCanvasElement;
    lantern: HTMLCanvasElement;
    fireRod: HTMLCanvasElement;
    arrow: Record<Direction, HTMLCanvasElement>;
    swordIcons: Record<SwordTier, HTMLCanvasElement>;
    shieldOak: HTMLCanvasElement;
    shieldMirror: HTMLCanvasElement;
    potion: HTMLCanvasElement;
    boots: HTMLCanvasElement;
    emeraldCrest: HTMLCanvasElement;
    crestRoots: HTMLCanvasElement;
    crestTides: HTMLCanvasElement;
    crestEmber: HTMLCanvasElement;
    rock: HTMLCanvasElement;
    spear: Record<Direction, HTMLCanvasElement>;
  };
}

const HERO_BASE: Record<string, string> = {
  k: PALETTE.ink,
  G: '#28ab52',
  g: '#187035',
  h: '#69eb85',
  s: '#f7cfa2',
  d: '#d49d6a',
  H: '#ebb63f',
  Y: '#ffe07d',
  b: '#6e4526',
  e: '#161b21',
  S: '#4479d4',
  R: '#e0b348',
};

const HERO_MIRROR: Record<string, string> = {
  ...HERO_BASE,
  S: '#e85b6c',
};

function makeHeroDown(frame: number, colors: Record<string, string>): HTMLCanvasElement {
  const feet =
    frame === 0
      ? ['...kbbk..kbbk...', '...kkkk..kkkk...']
      : ['..kbbk....kbbk..', '..kkkk....kkkk..'];
  return createPixelCanvas([
    '......kkkkk.....',
    '....kkGGGGGk....',
    '...kGGhhhhGGk...',
    '..kGgGGGGGGgGk..',
    '.kHHHYssssYHHHk.',
    '..kHssessessHk..',
    '..kHssessessHk..',
    '...kssddddssk...',
    '..kGGGGGGGGGGk..',
    '.kSSGRRRRRRGSSk.',
    '.kSSGgGGGGgGSSk.',
    '..kSkGGGGGGkSk..',
    '...kGGGGGGGGk...',
    '...kggggggggk...',
    ...feet,
  ], colors);
}

function makeHeroUp(frame: number, colors: Record<string, string>): HTMLCanvasElement {
  const feet =
    frame === 0
      ? ['...kbbk..kbbk...', '...kkkk..kkkk...']
      : ['..kbbk....kbbk..', '..kkkk....kkkk..'];
  return createPixelCanvas([
    '......kkkkk.....',
    '....kkGGGGGk....',
    '...kGGhhhhGGk...',
    '..kGGhGGGGGGk...',
    '..kGGGGGGGGGGk..',
    '...kggggggggk...',
    '..kHHHHHHHHHHk..',
    '...kGGGGGGGGk...',
    '.kSSGRRRRRRGSSk.',
    '.kSRSGgGGgGSRSk.',
    '.kSSGgGGGGgGSSk.',
    '..kSkGGGGGGkSk..',
    '...kGGGGGGGGk...',
    '...kggggggggk...',
    ...feet,
  ], colors);
}

function makeHeroRight(frame: number, colors: Record<string, string>): HTMLCanvasElement {
  const legs =
    frame === 0
      ? ['....kbbk.kbbk...', '....kkkk.kkkk...']
      : ['...kbbk...kbbk..', '...kkkk...kkkk..'];
  return createPixelCanvas([
    '..kkkkkkk.......',
    '.kGGGGGGGkk.....',
    'kGGhhhhhGGGk....',
    '.kggGGGGGGgGk...',
    '..kHHHYsssssk...',
    '...kHHsssesk....',
    '...kHHsssddk....',
    '....kssddddk....',
    '...kGGGGGGGk....',
    '..kSSGRRRRRGk...',
    '..kSRSGgGGgGk...',
    '..kSSGGGGGGk....',
    '...kGGGGGGgk....',
    '...kgggggggk....',
    ...legs,
  ], colors);
}

function makeSwordSprite(dir: Direction, tier: SwordTier): HTMLCanvasElement {
  const colors =
    tier === 1
      ? { k: PALETTE.ink, w: '#ffffff', l: '#bfd6f0', R: PALETTE.gold, b: PALETTE.barkMid }
      : tier === 2
        ? { k: PALETTE.ink, w: '#fff9d6', l: '#ffc44d', R: '#eb573d', b: '#7a4526' }
        : { k: PALETTE.ink, w: '#e6fff5', l: '#59f2c4', R: '#e5be60', b: '#2b6cd6' };

  if (dir === 'up') {
    return createPixelCanvas([
      '..kk..',
      '.kwwk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      'kRRRRk',
      'kRRRRk',
      '.kbbk.',
      '.kbbk.',
      '..kk..',
    ], colors);
  }
  if (dir === 'down') {
    return createPixelCanvas([
      '..kk..',
      '.kbbk.',
      '.kbbk.',
      'kRRRRk',
      'kRRRRk',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kllk.',
      '.kwwk.',
      '..kk..',
    ], colors);
  }
  if (dir === 'right') {
    return createPixelCanvas([
      '...kk.........',
      '.kkRRkkkkkkkk.',
      'kbbRRllllllllk',
      'kbbRRwwwwwwwwk',
      '.kkRRkkkkkkkk.',
      '...kk.........',
    ], colors);
  }
  return flipCanvasHorizontal(makeSwordSprite('right', tier));
}

function makeBossBase(
  bodyDark: string,
  bodyMid: string,
  bodyLight: string,
  crownDark: string,
  crownLight: string,
  eyeColor: string,
  eyeGlow: string,
  style: BossType,
): HTMLCanvasElement {
  const [c, ctx] = createCanvas(32, 32);
  ctx.fillStyle = PALETTE.shadow;
  ctx.fillRect(2, 28, 28, 4);

  if (style === 'malakor') {
    // Cloaked Sorcerer-King with horned gold crown & flowing shadow cape
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(9, 1, 14, 5);
    ctx.fillRect(7, 5, 18, 9);
    ctx.fillRect(4, 13, 24, 15);
    ctx.fillRect(2, 16, 4, 12);
    ctx.fillRect(26, 16, 4, 12);
    // Crown
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(10, 2, 2, 3);
    ctx.fillRect(15, 0, 2, 5);
    ctx.fillRect(20, 2, 2, 3);
    ctx.fillRect(9, 4, 14, 2);
    // Robe
    ctx.fillStyle = bodyDark;
    ctx.fillRect(5, 13, 22, 15);
    ctx.fillStyle = bodyMid;
    ctx.fillRect(7, 13, 18, 12);
    ctx.fillStyle = crownDark;
    ctx.fillRect(11, 14, 10, 14);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(10, 13, 12, 2);
    ctx.fillRect(15, 15, 2, 11);
    // Hood & glowing eyes
    ctx.fillStyle = '#0e0a1a';
    ctx.fillRect(9, 6, 14, 7);
    ctx.fillStyle = eyeColor;
    ctx.fillRect(11, 8, 4, 3);
    ctx.fillRect(17, 8, 4, 3);
    ctx.fillStyle = eyeGlow;
    ctx.fillRect(12, 9, 2, 1);
    ctx.fillRect(18, 9, 2, 1);
    // Glowing staff / hands
    ctx.fillStyle = crownLight;
    ctx.fillRect(2, 14, 3, 4);
    ctx.fillRect(27, 14, 3, 4);
    return c;
  }

  // Heavy carapace / leviathan / colossus silhouette
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(6, 2, 20, 4);
  ctx.fillRect(3, 6, 26, 18);
  ctx.fillRect(5, 24, 22, 5);
  ctx.fillStyle = bodyDark;
  ctx.fillRect(5, 4, 22, 23);
  ctx.fillStyle = bodyMid;
  ctx.fillRect(6, 5, 20, 19);
  ctx.fillStyle = bodyLight;
  ctx.fillRect(6, 5, 20, 3);
  ctx.fillRect(6, 5, 3, 18);

  // Arms / fins / volcanic pauldrons
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(1, 9, 5, 13);
  ctx.fillRect(26, 9, 5, 13);
  ctx.fillStyle = bodyDark;
  ctx.fillRect(2, 10, 4, 11);
  ctx.fillRect(26, 10, 4, 11);
  ctx.fillStyle = crownLight;
  ctx.fillRect(2, 10, 3, 3);
  ctx.fillRect(27, 10, 3, 3);

  // Crown / crest detail
  ctx.fillStyle = crownDark;
  ctx.fillRect(5, 2, 22, 5);
  ctx.fillStyle = crownLight;
  ctx.fillRect(7, 2, 6, 2);
  ctx.fillRect(18, 3, 5, 2);
  ctx.fillRect(12, 1, 4, 2);

  if (style === 'cryolux') {
    // Ice spikes
    ctx.fillStyle = PALETTE.iceWhite;
    ctx.fillRect(6, 0, 2, 4);
    ctx.fillRect(15, 0, 2, 3);
    ctx.fillRect(24, 0, 2, 4);
  } else if (style === 'ignis') {
    // Glowing lava cracks across torso
    ctx.fillStyle = PALETTE.lavaCore;
    ctx.fillRect(7, 20, 6, 2);
    ctx.fillRect(19, 20, 6, 2);
    ctx.fillRect(3, 14, 2, 4);
    ctx.fillRect(27, 14, 2, 4);
  } else {
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(6, 22, 20, 2);
  }

  // Feet / tail
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(6, 25, 7, 6);
  ctx.fillRect(19, 25, 7, 6);
  ctx.fillStyle = bodyDark;
  ctx.fillRect(7, 25, 5, 5);
  ctx.fillRect(20, 25, 5, 5);

  // Central Eye
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(9, 10, 14, 10);
  ctx.fillStyle = '#12181c';
  ctx.fillRect(10, 11, 12, 8);
  ctx.fillStyle = eyeColor;
  ctx.fillRect(11, 12, 10, 6);
  ctx.fillStyle = eyeGlow;
  ctx.fillRect(13, 13, 6, 4);
  ctx.fillStyle = PALETTE.white;
  ctx.fillRect(14, 13, 2, 2);
  return c;
}

export function drawItemIconSprite(
  ctx: CanvasRenderingContext2D,
  sprites: SpriteBank,
  icon: ItemIconId,
  x: number,
  y: number,
): void {
  switch (icon) {
    case 'boomerang': ctx.drawImage(sprites.items.boomerang[0], x + 2, y + 2); break;
    case 'bombs': ctx.drawImage(sprites.items.bomb[0], x + 2, y + 1); break;
    case 'bow': ctx.drawImage(sprites.items.bow, x + 2, y + 1); break;
    case 'hookshot': ctx.drawImage(sprites.items.hookshot, x + 1, y + 1); break;
    case 'lantern': ctx.drawImage(sprites.items.lantern, x + 2, y + 1); break;
    case 'fire_rod': ctx.drawImage(sprites.items.fireRod, x + 1, y + 1); break;
    case 'small_key': ctx.drawImage(sprites.items.smallKey, x + 2, y + 1); break;
    case 'boss_key': ctx.drawImage(sprites.items.bossKey, x + 2, y + 1); break;
    case 'heart_container': ctx.drawImage(sprites.items.heartContainer, x, y + 1); break;
    case 'magic_jar': ctx.drawImage(sprites.items.magicJar, x + 2, y + 1); break;
    case 'rupee_red': ctx.drawImage(sprites.items.rupeeRed, x + 2, y + 2); break;
    case 'emerald_crest': ctx.drawImage(sprites.items.emeraldCrest, x, y); break;
    case 'crest_roots': ctx.drawImage(sprites.items.crestRoots, x, y); break;
    case 'crest_tides': ctx.drawImage(sprites.items.crestTides, x, y); break;
    case 'crest_ember': ctx.drawImage(sprites.items.crestEmber, x, y); break;
    case 'potion': ctx.drawImage(sprites.items.potion, x + 2, y + 1); break;
    case 'sunblade': ctx.drawImage(sprites.items.swordIcons[2], x + 2, y + 2); break;
    case 'master_blade': ctx.drawImage(sprites.items.swordIcons[3], x + 2, y + 2); break;
    case 'mirror_shield': ctx.drawImage(sprites.items.shieldMirror, x + 2, y + 2); break;
    case 'boots': ctx.drawImage(sprites.items.boots, x + 1, y + 1); break;
  }
}

export function buildSpriteBank(): SpriteBank {
  const buildHeroSet = (colors: Record<string, string>) => {
    const r0 = makeHeroRight(0, colors);
    const r1 = makeHeroRight(1, colors);
    return {
      down: [makeHeroDown(0, colors), makeHeroDown(1, colors)] as [HTMLCanvasElement, HTMLCanvasElement],
      up: [makeHeroUp(0, colors), makeHeroUp(1, colors)] as [HTMLCanvasElement, HTMLCanvasElement],
      right: [r0, r1] as [HTMLCanvasElement, HTMLCanvasElement],
      left: [flipCanvasHorizontal(r0), flipCanvasHorizontal(r1)] as [HTMLCanvasElement, HTMLCanvasElement],
    };
  };

  const heroItemGet = createPixelCanvas([
    '..kk........kk..',
    '..ksbkkkkkbsk...',
    '..kssGGGGGGsk...',
    '...kGGhhhhGGk...',
    '...kHHHssHHHk...',
    '...kHsessesHk...',
    '...kHsessesHk...',
    '....kssddssk....',
    '...kGGGGGGGGk...',
    '...kGRRRRRRGk...',
    '...kGgGGGGgGk...',
    '...kGGGGGGGGk...',
    '...kggggggggk...',
    '...kbbk..kbbk...',
    '...kkkk..kkkk...',
    '................',
  ], HERO_BASE);

  // --- ENEMIES ---
  const makeSlime = (dark: string, mid: string, light: string, squish: boolean) =>
    createPixelCanvas(
      squish
        ? [
            '................',
            '................',
            '................',
            '....kkkkkkkk....',
            '..kkmmmmmmmmkk..',
            '.kmllmmmmmmmmmk.',
            '.kllmmkmmkmmmmk.',
            'kmmmmmkmwkmwmmmk',
            'kmmmmmmmmmmmmmmk',
            'kdddmmmmmmmmdddk',
            'kddddddddddddddk',
            '.kkddddddddddkk.',
            '...kkkkkkkkkk...',
            '................',
            '................',
            '................',
          ]
        : [
            '................',
            '.....kkkkkk.....',
            '...kkmmmmmmkk...',
            '..kmllmmmmmmmk..',
            '.kllmmmmmmmmmmk.',
            '.kmmmmkmmkmmmmk.',
            '.kmmmmkmwkmwmmk.',
            'kmmmmmmmmmmmmmmk',
            'kmmmmmmmmmmmmmmk',
            'kdddmmmmmmmmdddk',
            'kddddddddddddddk',
            '.kkddddddddddkk.',
            '...kkkkkkkkkk...',
            '................',
            '................',
            '................',
          ],
      { k: PALETTE.ink, d: dark, m: mid, l: light, w: '#ffffff' },
    );

  const makeOctorok = (frame: number) =>
    createPixelCanvas([
      '................',
      '.....kkkkkk.....',
      '...kkrrrrrrkk...',
      '..krllrrrrrrrk..',
      '..krrrrrrrrrrk..',
      '.krrkwwrrwwkrrk.',
      '.krrkwkrrkwkrrk.',
      '.krrrrrrrrrrrrk.',
      '..kddrrkkrrddk..',
      '..kddrrkkrrddk..',
      frame === 0 ? '.kdk.kdk.kdk.kdk' : '..kk.kk...kk.kk.',
      frame === 0 ? '.kk..kk...kk..kk' : '.kdk.kdk.kdk.kdk',
      '................',
      '................',
      '................',
      '................',
    ], { k: PALETTE.ink, r: '#d63e36', l: '#ff8a7a', d: '#8c201b', w: '#ffffff' });

  const makeMoblin = (frame: number) =>
    createPixelCanvas([
      '..kk........kk..',
      '..khk.kkkk.khk..',
      '...kbbBBBBbbk...',
      '...kBBBBBBBBk...',
      '...kBwkBBkwBk...',
      '...kBkksskkBk...',
      '...kBBssssBBk...',
      '....kBBBBBBk....',
      '..kkggRRRRggkk..',
      '.kBkgGGGGGGgkBk.',
      '.kBkggggggggkBk.',
      '..kkGGGGGGGGkk..',
      '...kggk..kggk...',
      frame === 0 ? '...kbbk..kbbk...' : '..kbbk....kbbk..',
      frame === 0 ? '...kkkk..kkkk...' : '..kkkk....kkkk..',
      '................',
    ], {
      k: PALETTE.ink, h: '#e8dec3', B: '#d15a34', b: '#8c3118', s: '#f0b892', G: '#3f5732', g: '#25361d', R: PALETTE.gold, w: '#ffffff',
    });

  const makeKeese = (frame: number, body: string, light: string, eye: string) =>
    createPixelCanvas(
      frame === 0
        ? [
            'kk............kk',
            'kpkk..kkkk..kkpk',
            'kppkkkppppkkkppk',
            '.kpppplpplppppk.',
            '..kpppkwwkpppk..',
            '...kppkrrkppk...',
            '....kkppppkk....',
            '......kkkk......',
            '................',
            '................',
          ]
        : [
            '................',
            '................',
            '......kkkk......',
            '....kkppppkk....',
            '...kppkwwkppk...',
            '..kpppkrrkpppk..',
            '.kpppplpplppppk.',
            'kppkkkppppkkkppk',
            'kpkk........kkpk',
            'kk............kk',
          ],
      { k: PALETTE.ink, p: body, l: light, w: '#f7de68', r: eye },
    );

  const makeStalfos = (frame: number) =>
    createPixelCanvas([
      '....kkkkkkkk....',
      '...kwwwwwwwwk...',
      '..kwlwwwwwwlwk..',
      '..kwkkkwwkkkwk..',
      '..kwkkkwwkkkwk..',
      '...kwwwwwwwwk...',
      '....kdkwwkdk....',
      '..kk..kwwk..kk..',
      '.ksskkwwwwkkssk.',
      '..k.kdkwwkdk.k..',
      '....kwwwwwwk....',
      '...kwwk..kwwk...',
      frame === 0 ? '...kddk..kddk...' : '..kddk....kddk..',
      frame === 0 ? '...kkkk..kkkk...' : '..kkkk....kkkk..',
      '................',
      '................',
    ], { k: PALETTE.ink, w: '#ede8d8', l: '#ffffff', d: '#9c9583', s: '#7289ab' });

  const makeDarknut = (frame: number) =>
    createPixelCanvas([
      '....kkRRRRkk....',
      '...kllllllllk...',
      '..kllaaaaaaalk..',
      '..klaakrrkaalk..',
      '..kllaaaaaaalk..',
      '...kddaaaaaddk..',
      '.kGGkaaaaaakGGk.',
      'kGRRkaRaaRakGGk.',
      'kGRRkaaaaaaksskk',
      'kGGGkddaaaddksk.',
      '.kGGkddddddk..k.',
      '..kk.kdd.ddk....',
      frame === 0 ? '.....kbb.bbk....' : '....kbb...bbk...',
      frame === 0 ? '.....kkk.kkk....' : '....kkk...kkk...',
      '................',
      '................',
    ], { k: PALETTE.ink, R: '#d93d4a', l: '#b3bed1', a: '#6c7c94', d: '#3d4859', G: PALETTE.gold, s: '#d6e5f5', r: '#ff5263', b: '#252b36' });

  const makeWizzrobe = (frame: number) =>
    createPixelCanvas([
      '.....kkkkkk.....',
      '....kppppppk....',
      '...kpplllpppk...',
      '..kppkkkkkkppk..',
      '..kpkkykkykppk..',
      '..kpkkkkkkkkpk..',
      '...kppRRRRppk...',
      '..kppRRRRRRppk..',
      '.kppplppppplppk.',
      '.kpppplllplpppk.',
      '..kppppppppppk..',
      frame === 0 ? '..kdddRRRRdddk..' : '...kddRRRRddk...',
      frame === 0 ? '...kddddddddk...' : '..kddddddddddk..',
      '....kkkkkkkk....',
      '................',
      '................',
    ], { k: PALETTE.ink, p: '#51357a', l: '#9873d4', d: '#311d4d', y: PALETTE.goldLight, R: '#e8573d' });

  // --- NPCs ---
  const npcs = {
    elder: createPixelCanvas([
      '.....kkkkkk.....',
      '....kBBBBBBk....',
      '...kBBssssBBk...',
      '...kBsessesBk...',
      '...kBwwwwwwBk...',
      '...kwwwwwwwwk...',
      '....kwwwwwwk....',
      '..kkBBRRRRBBkk..',
      '.kBkkBBBBBBkkBk.',
      '.kskBBBBBBBBksk.',
      '..kBBBBBBBBBBk..',
      '..kBBRRRRRRBBk..',
      '..kbbBBBBBBbbk..',
      '..kbbBBBBBBbbk..',
      '...kkk....kkk...',
      '................',
    ], { k: PALETTE.ink, B: '#2c5ca8', b: '#1b3869', s: '#f7cc9e', e: '#161b21', w: '#f0ece1', R: PALETTE.gold }),
    woodsman: createPixelCanvas([
      '....kkkkkkkk....',
      '...kGGGGGGGGk...',
      '..kGGhhhhhhGGk..',
      '..kgggGGGGgggk..',
      '...kHHssssHHk...',
      '...kHsessesHk...',
      '...kssddddssk...',
      '..kkbBRRRRBbkk..',
      '.kskbbBBBBbbksk.',
      '..kbbBBBBBBbbk..',
      '..kbbBBBBBBbbk..',
      '...kbbbbbbbbk...',
      '...kddk..kddk...',
      '...kkkk..kkkk...',
      '................',
      '................',
    ], { k: PALETTE.ink, G: '#7a5228', h: '#a8753e', g: '#543517', H: '#543517', s: '#f7cc9e', d: '#d49d6a', e: '#161b21', B: '#b8763e', b: '#7a4920', R: PALETTE.gold }),
    merchant: createPixelCanvas([
      '....kkkkkkkk....',
      '...kRRrrrrRRk...',
      '..kRrrrrrrrrRk..',
      '...ksskkkkssk...',
      '...kskekwkeksk..',
      '...kssmmmmssk...',
      '....kssssssk....',
      '..kkPPWWWWPPkk..',
      '.kskPPWWWWPPksk.',
      '..kPPPWWWWPPPk..',
      '..kPPPWWWWPPPk..',
      '..kpppWWWWpppk..',
      '...kbbk..kbbk...',
      '...kkkk..kkkk...',
      '................',
      '................',
    ], { k: PALETTE.ink, R: '#ab4031', r: '#7a2c24', s: '#f7cc9e', e: '#161b21', w: '#e0ecff', m: '#8c6038', P: '#4d6636', W: '#f0ead8', p: '#334721', b: '#543517' }),
    blacksmith: createPixelCanvas([
      '....kkkkkkkk....',
      '...kbbbbbbbbk...',
      '..kbbBBBBBBbbk..',
      '...ksskkkkssk...',
      '...kssessessk...',
      '...kddbbbbddk...',
      '...kbbbbbbbbk...',
      '..kkGGWWWWGGkk..',
      '.kskGGddddGGksk.',
      '..kGGddddddGGk..',
      '..kGGddddddGGk..',
      '...kddddddddk...',
      '...kbbk..kbbk...',
      '...kkkk..kkkk...',
      '................',
      '................',
    ], { k: PALETTE.ink, b: '#402c22', B: '#6e4e3e', s: '#f0b892', d: '#52403a', e: '#161b21', G: '#ab4031', W: '#e0b348' }),
    marin: createPixelCanvas([
      '....kkkkkkkk....',
      '...kHHHHHHHHk...',
      '..kHHhhhhhhHHk..',
      '..kHHssssssHHk..',
      '..kHHsessesHHk..',
      '...kHsddddsHk...',
      '...kkBBBBBBkk...',
      '..kskBWWWWBksk..',
      '..kBBBBBBBBBBk..',
      '..kbbBBBBBBbbk..',
      '..kbbRRRRRRbbk..',
      '..kBBBBBBBBBBk..',
      '...kddk..kddk...',
      '...kkkk..kkkk...',
      '................',
      '................',
    ], { k: PALETTE.ink, H: '#d97a48', h: '#ffad7a', s: '#f7cc9e', d: '#d49d6a', e: '#161b21', B: '#2a7fd4', W: '#f0f7ff', R: PALETTE.goldLight }),
  };

  // --- BOSSES ---
  const bosses: Record<BossType, BossSpriteSet> = {
    sylvarok: {
      closed: makeBossBase('#2b3632', '#4c5e56', '#7b9488', '#307a42', '#64cc68', '#1e2926', '#334540', 'sylvarok'),
      open: makeBossBase('#2b3632', '#4c5e56', '#7b9488', '#307a42', '#64cc68', PALETTE.emeraldMid, PALETTE.emeraldLight, 'sylvarok'),
      stunned: makeBossBase('#2b3632', '#4c5e56', '#7b9488', '#307a42', '#64cc68', '#5294d6', '#a8d9ff', 'sylvarok'),
      enraged: makeBossBase('#382b2e', '#5c4246', '#8a656a', '#307a42', '#64cc68', '#eb3446', '#ffa3ad', 'sylvarok'),
      hurt: makeBossBase('#b83c3c', '#e06060', '#ffb5b5', '#ffd9d9', '#ffffff', '#ffffff', '#ffe78a', 'sylvarok'),
    },
    cryolux: {
      closed: makeBossBase('#193a5c', '#2e6191', '#5c9ed1', '#2275b5', '#9ee2ff', '#13283d', '#244566', 'cryolux'),
      open: makeBossBase('#193a5c', '#2e6191', '#5c9ed1', '#2275b5', '#9ee2ff', PALETTE.sapphireMid, PALETTE.iceWhite, 'cryolux'),
      stunned: makeBossBase('#193a5c', '#2e6191', '#5c9ed1', '#2275b5', '#9ee2ff', '#e0b348', '#fff099', 'cryolux'),
      enraged: makeBossBase('#24275c', '#3d4194', '#7078d4', '#2275b5', '#9ee2ff', '#eb4d80', '#ffb3cc', 'cryolux'),
      hurt: makeBossBase('#528cd4', '#85c0ff', '#d6efff', '#ffffff', '#ffffff', '#ffffff', '#ffe78a', 'cryolux'),
    },
    ignis: {
      closed: makeBossBase('#361b18', '#5e2c26', '#8f473a', '#a62614', '#ff8c2b', '#2b1210', '#4a1d18', 'ignis'),
      open: makeBossBase('#361b18', '#5e2c26', '#8f473a', '#a62614', '#ff8c2b', PALETTE.lavaBase, PALETTE.lavaCore, 'ignis'),
      stunned: makeBossBase('#361b18', '#5e2c26', '#8f473a', '#a62614', '#ff8c2b', '#4d9ee8', '#b0dcff', 'ignis'),
      enraged: makeBossBase('#521614', '#8a231c', '#cc3e2b', '#ff5924', '#fff08a', '#ffffff', '#ffe78a', 'ignis'),
      hurt: makeBossBase('#e8782b', '#ffad54', '#ffe5a3', '#ffffff', '#ffffff', '#ffffff', '#ffffff', 'ignis'),
    },
    malakor: {
      closed: makeBossBase('#1f1733', '#3b2861', '#654999', '#5e1a44', '#b83d82', '#eb3446', '#ff8794', 'malakor'),
      open: makeBossBase('#1f1733', '#3b2861', '#654999', '#5e1a44', '#b83d82', '#ffe073', '#ffffff', 'malakor'),
      stunned: makeBossBase('#1f1733', '#3b2861', '#654999', '#5e1a44', '#b83d82', '#52f0c4', '#ffffff', 'malakor'),
      enraged: makeBossBase('#361224', '#631d3d', '#9e2e60', '#a61c34', '#ff5768', '#ff3d4e', '#fff099', 'malakor'),
      hurt: makeBossBase('#875cd4', '#b999f7', '#efe5ff', '#ffe78a', '#ffffff', '#ffffff', '#ffffff', 'malakor'),
    },
  };

  // --- ITEMS & PICKUPS ---
  const heartFull = createPixelCanvas([
    '.kk.kk.',
    'krrkrrk',
    'krllrrk',
    'krrrrrk',
    '.krrrk.',
    '..krk..',
    '...k...',
  ], { k: PALETTE.ink, r: PALETTE.heartRed, l: PALETTE.heartLight });

  const heartHalf = createPixelCanvas([
    '.kk.kk.',
    'krrkeek',
    'krlkeek',
    'krrkeek',
    '.krekk.',
    '..kek..',
    '...k...',
  ], { k: PALETTE.ink, r: PALETTE.heartRed, l: PALETTE.heartLight, e: PALETTE.heartEmpty });

  const heartEmpty = createPixelCanvas([
    '.kk.kk.',
    'keekeek',
    'keeeeek',
    'keeeeek',
    '.keeek.',
    '..kek..',
    '...k...',
  ], { k: PALETTE.ink, e: PALETTE.heartEmpty });

  const heartContainer = createPixelCanvas([
    '..kkk..kkk..',
    '.kGGk..kGGk.',
    'kGrlGkkGrlGk',
    'kGrrrGGrrrGk',
    'kGrrrrrrrrGk',
    '.kGrrrrrrGk.',
    '..kGrrrrGk..',
    '...kGrrGk...',
    '....kGGk....',
    '.....kk.....',
  ], { k: PALETTE.ink, G: PALETTE.gold, r: PALETTE.heartRed, l: PALETTE.white });

  const magicJar = createPixelCanvas([
    '..kkkk..',
    '.kGGGGk.',
    '..kggk..',
    '.kglmgk.',
    'kgllmmgk',
    'kgmmmmgk',
    'kgddddgk',
    '.kkkkkk.',
  ], { k: PALETTE.ink, G: PALETTE.gold, g: '#14663c', m: PALETTE.magicBar, l: PALETTE.magicLight, d: '#0d4728' });

  const makeRupee = (dark: string, mid: string, light: string) =>
    createPixelCanvas([
      '...kk...',
      '..kllk..',
      '.klmmmk.',
      '.klmmdk.',
      '.klmmdk.',
      '.kmmddk.',
      '..kddk..',
      '...kk...',
    ], { k: PALETTE.ink, d: dark, m: mid, l: light });

  const makeCrest = (dark: string, mid: string, light: string) =>
    createPixelCanvas([
      '....kkkk....',
      '...kGGGGk...',
      '..kGmlmlGk..',
      '.kGmlmmmlGk.',
      'kGmmmmmmmmGk',
      'kGmlmddmlmGk',
      '.kGmmddmmGk.',
      '..kGGmmGGk..',
      '...kGGGGk...',
      '....kGGk....',
      '.....kk.....',
    ], { k: PALETTE.ink, G: PALETTE.gold, m: mid, l: light, d: dark });

  const smallKey = createPixelCanvas([
    '..kkkk..',
    '.kGllGk.',
    '.kGkkGk.',
    '.kGGGGk.',
    '..kGGk..',
    '..kGGk..',
    '..kGGkk.',
    '..kGGkk.',
    '..kGGk..',
    '...kk...',
  ], { k: PALETTE.ink, G: PALETTE.gold, l: PALETTE.goldLight });

  const bossKey = createPixelCanvas([
    '.kkkkkk.',
    'kGrrllGk',
    'kGrkkrGk',
    'kGrrrrGk',
    '.kkGGkk.',
    '..kGGkk.',
    '..kGGk..',
    '..kGGkk.',
    '..kGGkk.',
    '...kk...',
  ], { k: PALETTE.ink, G: PALETTE.gold, l: PALETTE.goldLight, r: PALETTE.heartRed });

  const makeBoomerang = (rot: number) => {
    const base = createPixelCanvas([
      '..kkk...',
      '.kbbbk..',
      'kbbllbk.',
      'kbk..kkk',
      '.k..kGGk',
      '....kllk',
      '...kbbk.',
      '....kk..',
    ], { k: PALETTE.ink, b: '#3d7be0', l: '#9cd2ff', G: PALETTE.goldLight });
    if (rot === 0) return base;
    const [c, ctx] = createCanvas(base.width, base.height);
    ctx.translate(base.width / 2, base.height / 2);
    ctx.rotate((rot * Math.PI) / 2);
    ctx.drawImage(base, -base.width / 2, -base.height / 2);
    return c;
  };

  const makeBomb = (flash: boolean) =>
    createPixelCanvas([
      '.....yy.',
      '....ykk.',
      '...kk...',
      '..kbbk..',
      '.kbllbk.',
      'kblbbbrk',
      'kbbbbbbk',
      'kbbbbbbk',
      '.kbbbbk.',
      '..kkkk..',
    ], {
      k: PALETTE.ink,
      b: flash ? '#d9483b' : '#2f4566',
      l: flash ? '#ffaba3' : '#6585b8',
      r: flash ? '#ffffff' : '#1b283b',
      y: flash ? '#ff4242' : PALETTE.torchYellow,
    });

  const bow = createPixelCanvas([
    '..kkk...',
    '.kbbbk..',
    'kbkkwwk.',
    'kbk..wk.',
    'kGk..wk.',
    'kbk..wk.',
    'kbkkwwk.',
    '.kbbbk..',
    '..kkk...',
  ], { k: PALETTE.ink, b: '#8f5d32', G: PALETTE.gold, w: '#e6e1d3' });

  const hookshot = createPixelCanvas([
    '.....kkkkk',
    '....kssllk',
    '...kksslk.',
    '..kGGk.kk.',
    '.kbbGk....',
    'kbbbbk....',
    'kbGGk.....',
    '.kkk......',
    '..........',
    '..........',
  ], { k: PALETTE.ink, s: '#8f9eb5', l: '#ffffff', G: PALETTE.gold, b: '#3b73d1' });

  const lantern = createPixelCanvas([
    '...kkkk...',
    '..kGGGGk..',
    '.kGyyyyGk.',
    '.kGywwyGk.',
    '.kGoyyoGk.',
    '.kGGGGGGk.',
    '..kggggk..',
    '...kkkk...',
  ], { k: PALETTE.ink, G: PALETTE.gold, g: PALETTE.goldDark, y: PALETTE.torchYellow, o: PALETTE.torchOrange, w: '#ffffff' });

  const fireRod = createPixelCanvas([
    '......kk..',
    '.....krwk.',
    '....krrok.',
    '...kGGkk..',
    '..krrk....',
    '.kGGk.....',
    'kbbk......',
    '.kk.......',
  ], { k: PALETTE.ink, r: PALETTE.rubyMid, o: PALETTE.torchOrange, w: PALETTE.torchCore, G: PALETTE.gold, b: '#8c3118' });

  const boots = createPixelCanvas([
    '..kkk...',
    '.kwwk...',
    '.kRwwk..',
    '.kRRk...',
    '.kRRkkk.',
    'kRRRRRRk',
    'kGGGGGkk',
    '.kkkkkk.',
  ], { k: PALETTE.ink, w: '#f5f2e6', R: '#d9483b', G: PALETTE.gold });

  const makeArrow = (dir: Direction) => {
    const right = createPixelCanvas([
      '......kk.',
      'wkkkkkllk',
      'wkkkkkllk',
      '......kk.',
    ], { k: '#8f5d32', l: '#d6e5f5', w: '#f5f2e6' });
    if (dir === 'right') return right;
    const [c, ctx] = createCanvas(dir === 'left' ? 9 : 4, dir === 'left' ? 4 : 9);
    if (dir === 'left') { ctx.translate(9, 0); ctx.scale(-1, 1); ctx.drawImage(right, 0, 0); }
    else if (dir === 'down') { ctx.translate(4, 0); ctx.rotate(Math.PI / 2); ctx.drawImage(right, 0, 0); }
    else { ctx.translate(0, 9); ctx.rotate(-Math.PI / 2); ctx.drawImage(right, 0, 0); }
    return c;
  };

  const makeSpear = (dir: Direction) => {
    const right = createPixelCanvas([
      '.......kk.',
      'bbbbbbkllk',
      'bbbbbbkllk',
      '.......kk.',
    ], { k: PALETTE.ink, b: '#8f5d32', l: '#e6c16a' });
    if (dir === 'right') return right;
    const [c, ctx] = createCanvas(dir === 'left' ? 10 : 4, dir === 'left' ? 4 : 10);
    if (dir === 'left') { ctx.translate(10, 0); ctx.scale(-1, 1); ctx.drawImage(right, 0, 0); }
    else if (dir === 'down') { ctx.translate(4, 0); ctx.rotate(Math.PI / 2); ctx.drawImage(right, 0, 0); }
    else { ctx.translate(0, 10); ctx.rotate(-Math.PI / 2); ctx.drawImage(right, 0, 0); }
    return c;
  };

  const makeSwordIcon = (tier: SwordTier) =>
    createPixelCanvas([
      '......kk',
      '.....kwk',
      '....klk.',
      '...klk..',
      '.kkllk..',
      '.kRRk...',
      'kbkRk...',
      'kk..k...',
    ], tier === 1
      ? { k: PALETTE.ink, w: '#ffffff', l: '#bfd6f0', R: PALETTE.gold, b: PALETTE.barkMid }
      : tier === 2
        ? { k: PALETTE.ink, w: '#fff9d6', l: '#ffc44d', R: '#eb573d', b: '#7a4526' }
        : { k: PALETTE.ink, w: '#e6fff5', l: '#59f2c4', R: '#e5be60', b: '#2b6cd6' });

  const shieldOak = createPixelCanvas([
    '.kkkkkk.',
    'kGGGGGGk',
    'kGbbbbGk',
    'kGbGGbGk',
    'kGbbbbGk',
    '.kGbbGk.',
    '..kGGk..',
    '...kk...',
  ], { k: PALETTE.ink, G: PALETTE.gold, b: '#3b73d1' });

  const shieldMirror = createPixelCanvas([
    '.kkkkkk.',
    'kGGGGGGk',
    'kGrrrrGk',
    'kGrwwrGk',
    'kGrwwrGk',
    '.kGrrGk.',
    '..kGGk..',
    '...kk...',
  ], { k: PALETTE.ink, G: PALETTE.goldLight, r: PALETTE.rubyMid, w: '#e6f5ff' });

  const potion = createPixelCanvas([
    '..kkkk..',
    '..kbbk..',
    '...kk...',
    '..kwwk..',
    '.krrrrk.',
    'krrllrrk',
    'krrrrrrk',
    'kddddddk',
    '.kkkkkk.',
  ], { k: PALETTE.ink, b: '#9c6848', w: '#e0f2ff', r: '#e83547', l: '#ff9ca6', d: '#8c1926' });

  const rock = createPixelCanvas([
    '.kkkk.',
    'kllmmk',
    'klmmdk',
    'kmdddk',
    '.kkkk.',
  ], { k: PALETTE.ink, l: '#c4a87e', m: '#947850', d: '#614b2e' });

  const crestRoots = makeCrest(PALETTE.emeraldDark, PALETTE.emeraldMid, PALETTE.emeraldLight);
  const crestTides = makeCrest(PALETTE.sapphireDark, PALETTE.sapphireMid, PALETTE.sapphireLight);
  const crestEmber = makeCrest(PALETTE.rubyDark, PALETTE.rubyMid, PALETTE.rubyLight);

  return {
    hero: buildHeroSet(HERO_BASE),
    heroMirror: buildHeroSet(HERO_MIRROR),
    heroItemGet,
    swords: {
      1: { up: makeSwordSprite('up', 1), down: makeSwordSprite('down', 1), left: makeSwordSprite('left', 1), right: makeSwordSprite('right', 1) },
      2: { up: makeSwordSprite('up', 2), down: makeSwordSprite('down', 2), left: makeSwordSprite('left', 2), right: makeSwordSprite('right', 2) },
      3: { up: makeSwordSprite('up', 3), down: makeSwordSprite('down', 3), left: makeSwordSprite('left', 3), right: makeSwordSprite('right', 3) },
    },
    enemies: {
      slime_green: [makeSlime('#1d6b38', '#31b856', '#8aff9e', false), makeSlime('#1d6b38', '#31b856', '#8aff9e', true)],
      slime_blue: [makeSlime('#1b3f82', '#3176e0', '#8ac4ff', false), makeSlime('#1b3f82', '#3176e0', '#8ac4ff', true)],
      octorok: [makeOctorok(0), makeOctorok(1)],
      moblin: [makeMoblin(0), makeMoblin(1)],
      keese: [makeKeese(0, '#4a3269', '#7a52a8', '#e83547'), makeKeese(1, '#4a3269', '#7a52a8', '#e83547')],
      frost_keese: [makeKeese(0, '#2e7fb8', '#9be2ff', '#ffffff'), makeKeese(1, '#2e7fb8', '#9be2ff', '#ffffff')],
      stalfos: [makeStalfos(0), makeStalfos(1)],
      darknut: [makeDarknut(0), makeDarknut(1)],
      wizzrobe: [makeWizzrobe(0), makeWizzrobe(1)],
    },
    bosses,
    npcs,
    items: {
      heartFull,
      heartHalf,
      heartEmpty,
      heartPickup: heartFull,
      heartContainer,
      magicJar,
      rupeeGreen: makeRupee('#146e36', '#28c760', '#96ffb8'),
      rupeeBlue: makeRupee('#17408a', '#3578f2', '#9cd2ff'),
      rupeeRed: makeRupee('#8a1728', '#e6354a', '#ffa1ac'),
      smallKey,
      bossKey,
      boomerang: [makeBoomerang(0), makeBoomerang(1), makeBoomerang(2), makeBoomerang(3)],
      bomb: [makeBomb(false), makeBomb(true)],
      bow,
      hookshot,
      lantern,
      fireRod,
      arrow: { up: makeArrow('up'), down: makeArrow('down'), left: makeArrow('left'), right: makeArrow('right') },
      swordIcons: { 1: makeSwordIcon(1), 2: makeSwordIcon(2), 3: makeSwordIcon(3) },
      shieldOak,
      shieldMirror,
      potion,
      boots,
      emeraldCrest: crestRoots,
      crestRoots,
      crestTides,
      crestEmber,
      rock,
      spear: { up: makeSpear('up'), down: makeSpear('down'), left: makeSpear('left'), right: makeSpear('right') },
    },
  };
}
