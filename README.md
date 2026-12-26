# Veridia: Echoes of the Emerald Crest

A rich SNES (*A Link to the Past*) and GBA (*The Minish Cap*)–inspired top-down action-adventure game built with **TypeScript**, **Vite**, **HTML5 Canvas**, and a **4-voice Web Audio API** synthesizer.

## Highlights

- **SNES / GBA Pixel Art & Atmosphere**: 4-variant grass tiles, context-aware auto-tiling edges, animated shoreline foam, 3/4 wall/cliff drop shadows, additive torch/altar/spell glow halos, darkened room lantern cutouts, and floating biome ambient motes.
- **5-Act Animated Intro Cutscene & Title Splash**: Studio comet intro, Three Spirits crest convergence, Malakor's lightning citadel, Rowan sunrise awakening, and an iconic animated title splash where the Master Emerald Blade drops through the emblem.
- **9-Biome Overworld (`72×54` tiles)**: *Verdant Village*, *Torin's Blacksmith Forge*, *Barnaby's Shop*, *Whispering Glade*, *Fairy Spring*, *Azure Coast*, *Sunlit Meadow*, *Sunken Ruins*, *Ashen Ridge*, *Skybridge Approach*, and the *Three-Crest Citadel Plaza* — packed with Lore Steles, bramble secrets, cracked boulders, and grapple islands.
- **4 Complete Themed Dungeons & Unique Bosses**:
  1. **Sanctum of Roots** (Forest): Push-block & crystal switch puzzles, **Hero's Bow**, boss **Sylvarok** → *Crest of Roots*.
  2. **Tidevault Grotto** (Water/Ice): Sliding ice floors, **Hookshot**, **Ice Barrier** secret heart, boss **Cryolux** → *Crest of Tides*.
  3. **Emberforge Caldera** (Fire/Dark): **Sun Lantern**, darkened brazier crypt, **Fire Rod**, boss **Ignis Rex** → *Crest of Embers*.
  4. **Citadel of Echoes** (Final): Three-Crest seal gate, **Master Emerald Blade** (full-health sword beams!), shadow brazier sanctum, and **Malakor, Lord of Echoes** (deflectable echo-orb duel!).
- **Full Arsenal & Progression**:
  - **Swords**: Hero's Blade → Tempered Sunblade (Blacksmith Torin) → Master Emerald Blade (fires sword beams at full life).
  - **Shields**: Oak Shield → Mirror Aegis (reflects rocks, magic bolts, dark orbs, and boss orbs).
  - **Relics & Tools (`1–6`)**: Gale Boomerang, Bombs, Hero's Bow, Hookshot, Sun Lantern, Fire Rod — plus **Pegasus Boots** dash (`C`/`F`).
- **4-Voice Zelda-Inspired Music & Echo Acoustics**: 11 procedural tracks (`intro`, `title`, `overworld`, `village`, `shop`, `dungeon_roots`, `dungeon_tides`, `dungeon_ember`, `dungeon_citadel`, `boss`, `final_boss`) with slapback reverb echo and 30+ retro SFX.
- **Lore Codex & Foldable Touch PWA**: Dynamic current objective banner, 7 discoverable Lore Stele chapters, `localStorage` save v2, Fullscreen toggle, PWA manifest/icons, and Pixel Fold multi-touch sliding D-pad posture layouts.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `Arrow Keys` or `WASD` |
| Sword / Talk / Open | `Z`, `J`, or `Space` (Hold for Spin Attack) |
| Use Equipped Tool | `X` or `K` |
| Switch Tool | `Q`, `E`, `Tab`, or `1`–`6` |
| Pegasus Dash | `C` or `F` |
| Raise Shield | Hold `Shift` or `L` |
| Mute Audio | `M` |

## Running Locally

```bash
npm install
npm run dev
npm run build
```
