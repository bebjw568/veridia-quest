import type { DungeonId } from '../types/game.ts';

export const PALETTE = {
  // Outlines & Neutrals
  ink: '#101417',
  shadow: 'rgba(10, 14, 18, 0.38)',
  white: '#fcfaf0',
  cream: '#f0e5c8',
  goldLight: '#ffe78a',
  gold: '#e0b348',
  goldDark: '#966818',

  // Overworld Greens (ALTTP / Minish Cap rich cel palette)
  grassLightest: '#92db63',
  grassLight: '#76c44d',
  grassBase: '#5ba83e',
  grassDark: '#41852d',
  grassDeep: '#2c611f',
  flowerRed: '#eb5760',
  flowerYellow: '#fae064',
  flowerBlue: '#6ec4ff',
  flowerPink: '#ff9cc8',

  // Dirt, Sand & Cliffs
  dirtBase: '#cfb074',
  dirtLight: '#e6ce96',
  dirtDark: '#a68249',
  dirtEdge: '#7d5c2b',
  sandBase: '#ebd38e',
  sandLight: '#faeaaf',
  sandDark: '#c9aa5e',
  cliffTop: '#a8906a',
  cliffMid: '#7d6546',
  cliffDark: '#52402a',
  cliffDeep: '#36291a',
  cliffHighlight: '#ccb68d',

  // Volcanic / Ashen Ridge
  volcBase: '#45383d',
  volcMid: '#5c4b50',
  volcLight: '#786368',
  volcDark: '#2c2226',
  lavaDeep: '#a62614',
  lavaBase: '#e8521a',
  lavaLight: '#ffa834',
  lavaCore: '#fff08a',

  // Water & Spring
  waterDeep: '#1d568f',
  waterBase: '#2c7fc7',
  waterMid: '#459ee0',
  waterLight: '#78c7fa',
  waterFoam: '#e0f7ff',
  shallowBase: '#48b2c4',
  shallowLight: '#8be0eb',
  springBase: '#28bfa8',
  springLight: '#7af7e4',
  springGlow: '#dbfff8',

  // Trees & Wood
  treeLeafDark: '#1b4a26',
  treeLeafMid: '#2a7535',
  treeLeafLight: '#4ea845',
  treeLeafHighlight: '#85db65',
  pineDark: '#143629',
  pineMid: '#1f5940',
  pineLight: '#37875d',
  barkDark: '#472e1c',
  barkMid: '#6e492d',
  barkLight: '#966b47',

  // Village Cottages & Forge
  roofDark: '#732720',
  roofMid: '#b04031',
  roofLight: '#d9654d',
  forgeRoofDark: '#2f3a4a',
  forgeRoofMid: '#4c5e75',
  forgeRoofLight: '#788ea8',
  wallPlaster: '#ede3ca',
  wallShade: '#c4b491',
  woodFloor: '#8f6138',
  woodFloorDark: '#694424',
  woodFloorLight: '#ad7d50',
  rugRed: '#a82c32',
  rugGold: '#e8c156',

  // Dungeon Base Accents
  dgFloorDark: '#273140',
  dgFloorMid: '#3a4659',
  dgFloorLight: '#52637d',
  dgFloorAccent: '#30424f',
  dgWallDeep: '#171c26',
  dgWallDark: '#252d3d',
  dgWallMid: '#465269',
  dgWallLight: '#687996',
  dgWallTop: '#8da0bf',
  pitDark: '#080b12',
  pitEdge: '#181f2b',

  // Elemental Crests & Magic
  emeraldDark: '#0f663a',
  emeraldMid: '#24c46d',
  emeraldLight: '#80ffb0',
  emeraldWhite: '#e6fff0',
  sapphireDark: '#18478a',
  sapphireMid: '#3388f0',
  sapphireLight: '#8fd2ff',
  rubyDark: '#871b28',
  rubyMid: '#e83f4f',
  rubyLight: '#ffa3ad',
  magicBar: '#34d47c',
  magicLight: '#a6ffcb',
  blueCrystal: '#3887f0',
  blueCrystalLight: '#8acaff',
  goldCrystal: '#e69f25',
  goldCrystalLight: '#ffe47a',
  torchOrange: '#ff8a24',
  torchYellow: '#ffe56b',
  torchCore: '#fffbe0',

  // Ice
  iceBase: '#8cd6f5',
  iceLight: '#c4eeff',
  iceDark: '#4e9fc9',
  iceWhite: '#f0fbff',

  // UI
  hudBg: '#0e1317',
  hudFrame: '#576b5e',
  hudFrameLight: '#d1b56b',
  dialogBg: '#10203a',
  dialogBgInner: '#172d4f',
  dialogBorder: '#dfb95e',
  heartRed: '#eb3446',
  heartLight: '#ff8794',
  heartDark: '#8a1722',
  heartEmpty: '#3d3439',
} as const;

export interface DungeonBiomeColors {
  floorDark: string;
  floorMid: string;
  floorLight: string;
  floorAccent: string;
  wallDeep: string;
  wallDark: string;
  wallMid: string;
  wallLight: string;
  wallTop: string;
  carpetDark: string;
  carpetMid: string;
  carpetGem: string;
  pitColor: string;
  pitEdge: string;
  ambientTint: string;
  particleColors: string[];
}

export const DUNGEON_BIOMES: Record<DungeonId, DungeonBiomeColors> = {
  roots: {
    floorDark: '#26332e',
    floorMid: '#384a42',
    floorLight: '#50695d',
    floorAccent: '#2f453b',
    wallDeep: '#141f19',
    wallDark: '#203027',
    wallMid: '#3b5245',
    wallLight: '#5c7d68',
    wallTop: '#7ea68a',
    carpetDark: '#164a35',
    carpetMid: '#206b4a',
    carpetGem: '#52e092',
    pitColor: '#070e0b',
    pitEdge: '#17261f',
    ambientTint: 'rgba(120, 255, 165, 0.04)',
    particleColors: ['#80ffb0', '#d8ffe4', '#4ee088'],
  },
  tides: {
    floorDark: '#1d364d',
    floorMid: '#2c4f6e',
    floorLight: '#4978a1',
    floorAccent: '#244561',
    wallDeep: '#102133',
    wallDark: '#1a324a',
    wallMid: '#31577a',
    wallLight: '#5282ad',
    wallTop: '#85b6de',
    carpetDark: '#14446e',
    carpetMid: '#22659e',
    carpetGem: '#82d4ff',
    pitColor: '#0f365c',
    pitEdge: '#235e94',
    ambientTint: 'rgba(110, 210, 255, 0.05)',
    particleColors: ['#8fd2ff', '#d9f4ff', '#5cb8ff'],
  },
  ember: {
    floorDark: '#2b2024',
    floorMid: '#403136',
    floorLight: '#5e494f',
    floorAccent: '#36272c',
    wallDeep: '#171012',
    wallDark: '#261b1f',
    wallMid: '#4a353b',
    wallLight: '#6e5058',
    wallTop: '#967178',
    carpetDark: '#691c1e',
    carpetMid: '#992b28',
    carpetGem: '#ff9b42',
    pitColor: '#b82d14',
    pitEdge: '#591a16',
    ambientTint: 'rgba(255, 120, 40, 0.06)',
    particleColors: ['#ffa834', '#ff5924', '#ffe985'],
  },
  citadel: {
    floorDark: '#252440',
    floorMid: '#38375c',
    floorLight: '#545382',
    floorAccent: '#2e2d4f',
    wallDeep: '#141326',
    wallDark: '#201e38',
    wallMid: '#3f3d69',
    wallLight: '#646199',
    wallTop: '#9894d1',
    carpetDark: '#4d1f40',
    carpetMid: '#782c5b',
    carpetGem: '#ffe47a',
    pitColor: '#090717',
    pitEdge: '#211b40',
    ambientTint: 'rgba(180, 150, 255, 0.05)',
    particleColors: ['#ffe47a', '#d2b8ff', '#80ffb0'],
  },
};
