import type { CrestId, PlayerState, StoryVisionState, WorldFlags } from '../types/game.ts';

export interface LoreChapter {
  id: string;
  title: string;
  location: string;
  excerpt: string;
}

export const LORE_CHAPTERS: LoreChapter[] = [
  {
    id: 'lore_creation',
    title: 'I. The Three Spirits',
    location: 'Verdant Village',
    excerpt: 'Before the first dawn, the Spirits of Root, Tide, and Ember forged three Elemental Crests to weave Veridia out of sea, forest, and flame.',
  },
  {
    id: 'lore_malakor',
    title: 'II. The Shadow of Echoes',
    location: 'Sunlit Meadow',
    excerpt: 'Centuries ago Malakor, a jealous keeper of the sky spire, tried to bind all three Crests into one crown. Sealed atop the Citadel, he waits in silence.',
  },
  {
    id: 'lore_roots',
    title: 'III. Sanctum of Roots',
    location: 'Sanctum of Roots',
    excerpt: 'Built beneath ancient oaks, the Sanctum guards the Emerald Crest behind Sylvarok — a mossy guardian stirred only when darkness creeps near.',
  },
  {
    id: 'lore_tides',
    title: 'IV. Tidevault Grotto',
    location: 'Azure Coast',
    excerpt: 'Carved from drowned coral marble, the Tidevault hides the Hookshot relic. Only those who cross its frozen galleries may calm Cryolux.',
  },
  {
    id: 'lore_ember',
    title: 'V. Emberforge Caldera',
    location: 'Ashen Ridge',
    excerpt: 'Deep in volcanic basalt sleeps the Sun Lantern and Fire Rod. Relight the ancient braziers to face Ignis Rex and reclaim the Ruby Crest.',
  },
  {
    id: 'lore_master_blade',
    title: 'VI. The Master Emerald Blade',
    location: 'Citadel of Echoes',
    excerpt: 'Tempered by the three spirits and sealed inside the royal guard hall, the true blade fires emerald light whenever its bearer stands unharmed.',
  },
  {
    id: 'lore_citadel',
    title: 'VII. Throne of Echoes',
    location: 'Throne Antechamber',
    excerpt: 'When Malakor hurls bolts of shadow, strike them back with your blade or the Mirror Aegis to shatter his veil and end the long twilight.',
  },
];

export function getCrestVision(crest: CrestId, onComplete?: () => void): StoryVisionState {
  if (crest === 'roots') {
    return {
      accent: 'emerald',
      icon: 'crest_roots',
      title: 'CREST OF ROOTS AWAKENED',
      pages: [
        'The Spirit of the Forest bows before you, Rowan. Verdant light surges back through the ancient roots of Veridia.',
        'Two Crests remain captive. Journey south-west to the Azure Coast and enter the Tidevault Grotto.',
      ],
      pageIndex: 0,
      charIndex: 0,
      timer: 0,
      onComplete,
    };
  }
  if (crest === 'tides') {
    return {
      accent: 'sapphire',
      icon: 'crest_tides',
      title: 'CREST OF TIDES AWAKENED',
      pages: [
        'The flooded marble stills as the Sapphire Crest sings. Even Torin the Blacksmith senses the rising warmth of legend.',
        'Seek the Ashen Ridge to the east and brave the dark depths of Emberforge Caldera for the final Crest!',
      ],
      pageIndex: 0,
      charIndex: 0,
      timer: 0,
      onComplete,
    };
  }
  return {
    accent: 'ruby',
    icon: 'crest_ember',
    title: 'CREST OF EMBERS AWAKENED',
    pages: [
      'All three Elemental Crests resonate as one! In the far north, a golden pillar pierces the storm above the Citadel of Echoes.',
      'Approach the northern Citadel Gate to shatter Malakor\'s seal and claim destiny!',
    ],
    pageIndex: 0,
    charIndex: 0,
    timer: 0,
    onComplete,
  };
}

export function getCitadelSealVision(onComplete?: () => void): StoryVisionState {
  return {
    accent: 'gold',
    icon: 'citadel_seal',
    title: 'THE THREE-CREST SEAL BREAKS!',
    pages: [
      'Emerald, Sapphire, and Ruby flames converge upon the sky spire. With a thunderous chime, the Citadel of Echoes unseals!',
      'Inside awaits the Master Emerald Blade — and Malakor, Lord of Echoes.',
    ],
    pageIndex: 0,
    charIndex: 0,
    timer: 0,
    onComplete,
  };
}

export function getCurrentObjective(player: PlayerState, flags: WorldFlags): string {
  if (flags.emeraldCrestClaimed) {
    return 'Peace restored! Explore freely for remaining heart containers, treasures, and Lore Steles.';
  }
  if (!player.crests.includes('roots')) {
    return 'Enter the Sanctum of Roots (NW past the Fairy Spring) and claim the Crest of Roots.';
  }
  if (!player.crests.includes('tides')) {
    return 'Explore Azure Coast (SW) to enter Tidevault Grotto, find the Hookshot, and claim the Crest of Tides.';
  }
  if (!player.crests.includes('ember')) {
    return 'Climb Ashen Ridge (East) to brave Emberforge Caldera, light the braziers, and claim the Crest of Embers.';
  }
  if (!flags.citadelUnlocked) {
    return 'Carry all three Crests north to break the Seal at the Citadel of Echoes!';
  }
  if (!flags.masterBladeClaimed) {
    return 'Ascend the Citadel of Echoes (North) and claim the Master Emerald Blade inside the Royal Guard Hall.';
  }
  return 'Defeat Malakor, Lord of Echoes, atop the Throne of Echoes!';
}
