[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/canbejo/loom-of-fates/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/canbejo/loom-of-fates/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Built for [make.fun](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

# LOOM OF FATES

**Weave Cards, Complete the Row, Rewrite Their Intent.**

*Loom of Fates* is an offline, zero-dependency HTML5 Canvas roguelike deckbuilder with a warm parchment-and-tapestry aesthetic. Every card you play weaves a colored thread onto your Fate Loom; completing a three-thread tapestry row unleashes a pattern bonus and **rewrites an enemy's telegraphed intent** right above their head.

## Core Causal Mechanic

1. **Play a Card -> Add a Thread**: Every card weaves a **Warp (Crimson)**, **Weft (Indigo)**, or **Gold** thread into the active row of the Fate Loom.
2. **Three Threads Complete a Tapestry Row**:
   - **3x Warp (Crimson Salvo)**: Deals 14 AoE damage to all foes, applies Vulnerable, and halves the strongest enemy's attack.
   - **3x Weft (Indigo Aegis)**: Grants +14 Block, draws 2 cards, and softens the strongest enemy's intent into a mild Defend.
   - **3x Gold (Gilded Fate)**: Grants +2 Energy, heals 6 HP, and **Stuns** the strongest enemy.
   - **Mixed Row (Fate Rewrite)**: Rewrites the strongest enemy's intent (crossing out their attack into Stunned or Defend), deals 6 damage, and grants +5 Block.
3. **Enemy Intent Is Rewritten**: Rewritten intents display the original telegraphed move struck through in crimson with an arrow pointing to the new rewritten intent.

## Content Counts

- **36 Distinct Cards** (4 starter definitions forming a 10-card starter deck + 32 draftable Attacks, Skills, and persistent Powers across Warp, Weft, and Gold threads, all upgradeable to `+` versions; supports Damage, Block, Draw, Energy, Thread Manipulation, Row Triggers, Exhaust, Retain, Vulnerable, Weak, Strength, Regen, and Thorns).
- **15 Branching Rooms across 3 Acts** (*Sunlit Spindle*, *Crimson Dyeworks*, *Loom of Unraveling*) featuring Battle, Elite, Rest (Heal or Upgrade+), Shop (Buy Cards/Relics or Snip Card), Event, Treasure, and Boss rooms.
- **9 Original Tapestry Enemies + 1 Boss**: Velvet Moth, Scissors-Crab, Needle-Wasp, Spool-Golem, Dye-Slime, Button-Bat, Thimble-Knight, Yarn-Serpent, Patchwork-Ogre, and **The Unraveler** (Boss).
- **12 Passive Relics/Charms** displayed in the top HUD bar with hover tooltips.
- **Synthesized WebAudio**: Procedural thread plucks, golden row chime arpeggios, card whooshes, impact thuds, and victory/defeat stings (no external audio assets).

## Controls

- **Mouse**: Click a card to select it, then click an enemy to target (AoE, Self, or single-enemy fights fire immediately). Hover cards to preview the next Loom thread and row completion.
- **Keyboard**:
  - `1`–`5`: Select / play card from hand
  - `Tab`: Cycle enemy target
  - `Enter`: Play selected card or End Turn
  - `Esc`: Cancel card selection / close overlay
  - `M`: Toggle synthesized WebAudio sound

## Source Architecture

- `game/index.html` — Responsive 16:10 canvas shell
- `game/src/rng.js` — Deterministic Mulberry32 seeded PRNG
- `game/src/card-catalog.js` — 36 cards, upgrade system, and 12 passive relics
- `game/src/enemy-roster.js` — 9 tapestry foes + The Unraveler boss, intent patterns, encounter tables
- `game/src/loom-system.js` — 3-thread row state, pattern classification, preview, and enemy intent rewriting
- `game/src/combat-engine.js` — Pure turn-based combat engine (runs identically in browser and Node headless tests)
- `game/src/run-map.js` — 15-room branching DAG map generator, Shop/Rest/Event logic, `localStorage` best-run persistence
- `game/src/art-sprites.js` — Procedural canvas vector icons and tapestry-creature illustrations (zero emojis/external images)
- `game/src/renderer.js` — Warm parchment 1280x800 canvas renderer for all screens and modals
- `game/src/audio-synth.js` — Procedural WebAudio synthesizer
- `game/src/input-controls.js` — Pointer hit-testing and keyboard shortcut bindings
- `game/src/shot-presets.js` — Deterministic `?shot=play|map|reward|start&seed=7` state presets
- `game/src/main.js` — Game loop, screen coordinator, and VFX event drain

## Run Locally & Package

```bash
# Play locally at http://localhost:8080
node serve.ts

# Package game/ + screenshots/ + dossier.json
MAKEFUN_OUTPUT_DIR=/tmp/out-rogue node main.ts
```
