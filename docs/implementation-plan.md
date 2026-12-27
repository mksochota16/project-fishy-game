# Implementation Plan — Cartoon Aquarium

This plan implements `game-design.md`. Numbers here are starting values to tune during playtesting.

## 1. Tech approach
- **Plain JavaScript ES modules, no build step, no dependencies.** It runs from any static server (`python3 -m http.server` for development). JSDoc comments provide editor type hints. Capacitor can wrap the same files into an APK later.
- **Rendering:** one full-screen **Canvas 2D** for the aquarium. Each piece of vector art is drawn once into an offscreen sprite cache at each size it's needed (fish per species, size and variant; decorations; the background). Each frame only draws the cached images plus the animated parts (fins, tail, seaweed sway, bubbles, particles). Device pixel ratio is capped at 2 to keep phones smooth.
- **UI:** a DOM layer over the canvas: HUD, bottom-sheet menus, fish info panel, toasts, tutorial bubbles. Icons are inline SVG in the same flat style as the reference image.
- **World space:** the logical height is fixed at 900 units and the width follows the screen's aspect ratio, so wide phones get a wider tank. In portrait, a "rotate your phone" overlay is shown.

## 2. File layout
```
index.html, styles.css, manifest.webmanifest, sw.js, icons/
src/
  main.js            boot, game loop, visibility handling
  core/              clock.js (play clock vs wall clock), rng.js, events.js, util.js
  data/              species.js, foods.js, decor.js, upgrades.js, themes.js, levels.js, achievements.js
  sim/               fish.js (state + needs), behaviour.js (steering/wander/food seeking),
                     breeding.js, eggs.js, treasures.js, economy.js, progression.js, offline.js
  render/            renderer.js, background.js (water/light bands/sand), plants.js (swaying seaweed),
                     fishArt.js (one draw function per species), decorArt.js, particles.js (bubbles, food, sparkles)
  ui/                hud.js, sheets.js, fishPanel.js, shop.js, inventory.js, decorMode.js, collection.js,
                     manage.js, settings.js, toasts.js, tutorial.js, welcomeBack.js, dialogs.js
  save/              storage.js (IndexedDB + localStorage mirror), backups.js, exportImport.js, migrate.js
  audio/             sfx.js (Web Audio synthesis), music.js (code-generated ambient loop)
tests/               tests.html: a browser test runner for the sim and save logic
```

## 3. Time model (most important rule)
- Two clocks:
  - **Play time** only advances while the page is visible. It drives hunger, health, growth and eggs.
  - **Wall time** (`Date.now()`) drives treasure production and breeding cooldowns.
- Each frame's time step is capped at 250 ms. When the page is hidden, the game loop and play time stop.
- On load or resume: `elapsed = max(0, now - lastSavedWall)`. Only the wall-time systems are advanced, in one analytic step rather than tick by tick. Treasure piles are capped at **8 per fish and 40 per tank**. A negative `elapsed` (the clock moved backwards) counts as 0.
- If the time away is over 5 minutes, the welcome-back summary appears: treasures waiting and breeding pairs that are ready again.

## 4. Starting balance
- **Hunger** (play time only), for an average fish:
  - Hunger goes from 0 to 100. The fish shows as **hungry at 60, about 30 minutes after eating**, and is **fully starving at 100, about 50 minutes after eating**.
  - While hunger is at 100, health drains to 0 over **about 1.5 hours**, and then the fish dies. Warnings get stronger as health falls: a hungry icon, then sad, slow and pale, then a "this fish is starving!" toast.
  - Feeding lowers hunger right away, and health then recovers slowly. A hungry or sick fish stops producing treasures and breeding.
  - **Randomness:** each fish gets a fixed appetite factor of ×0.8–1.2 when it's created, plus a small random wobble of ±10% in its hunger rate every few minutes. Fish in the same tank therefore get hungry at slightly different times.
  - **Size factor:** hunger rate and starvation speed are multiplied by `0.75 + 0.5 · s`, where `s` is the fish's current size (species adult size × growth), scaled from 0 (smallest possible fish) to 1 (largest possible fish).
    - A tiny baby gets hungry after about 40 minutes and survives about 2 hours of starving.
    - A full-grown Pearlback Grouper gets hungry after about 24 minutes and survives about 1.2 hours.
- **Growth stages:** baby (0–30%), juvenile (30–99%), adult (100%). Drawn size goes smoothly from 45% to 100% of the adult size. Growth pauses while health is below 50.
- **Breeding:** both fish must be adults with health ≥ 80 and hunger < 50.
  - A heart icon appears when a fish is ready.
  - Tapping two fish pairs them, and they swim together for a few seconds.
  - Then 1–3 eggs appear, and they hatch after 10–60 minutes of play depending on species.
  - Cooldown is 4–12 hours of wall time. A rare colour variant has a 5% base chance.
- **Treasures:** each adult drops one every 10–45 minutes of wall time, depending on species.
- **Start:** 150 coins, 5 pearls, one baby Sunny Dotfish, two plants. Tank capacity starts at 6 fish and 6 decorations.
- **Levels:** 30 levels. XP to go from level n to n+1 is `12 · n^1.3 + 20` (about 13k XP in total). XP comes from flakes eaten, treasures collected, buying, discovering species, fish growing up and selling. Each level-up gives 2 pearls, plus 5 extra every 5 levels.
- **Treasure values:** a coin drop is worth about sellBase ÷ 7. Items sell for: shell 14, glowstone 30, gem 55, gold nugget 140. Pearls go straight to the wallet.
- **Fish sale price:** sellBase × (0.3 + 0.7 × growth) × (0.5 + 0.5 × health). A shiny fish is worth ×3 plus 2 pearls; a legendary gives +5 pearls.

## 5. Species roster (16, all original designs)
| # | Name | Look | Rarity | Unlock | Notes |
|---|------|------|--------|--------|-------|
| 1 | Sunny Dotfish | small round yellow-orange fish with red dots | Common | Lv 1 | starter fish |
| 2 | Bubble Puff | spherical blue-white fish with soft nubs and stubby fins | Common | Lv 1 | puffs up when tapped |
| 3 | Stripe Dart | slim green fish with dark stripes, fast | Common | Lv 2 | |
| 4 | Cherry Guppy | red body with a big flowing yellow tail | Common | Lv 3 | |
| 5 | Ribbon Eel | long purple body that moves in waves | Uncommon | Lv 5 | long-bodied |
| 6 | Moon Disc | tall flat disc, lavender with a crescent marking | Uncommon | Lv 7 | |
| 7 | Lantern Tetra | tiny teal fish with a glowing tail spot | Uncommon | Lv 8 | loose schooling |
| 8 | Fanfin Betta | magenta fish with huge trailing fins | Uncommon | Lv 10 | distinctive fins |
| 9 | Spotted Boxfish | boxy yellow fish with black spots | Rare | Lv 12 | spotted |
| 10 | Zebra Glider | black and white stripes, tall sail fin | Rare | Lv 15 | striped |
| 11 | Pearlback Grouper | chunky blue fish with pearly spots | Rare | Lv 18 | drops pearls |
| 12 | Leafy Drifter | seahorse-like, leafy fronds, swims upright | Rare | Lv 22 | unusual |
| 13 | Golden Dotfish | metallic gold Dotfish with a shimmer | Legendary | breeding only | Sunny Dotfish pair fed premium food |
| 14 | Starlight Ray | small ray with constellation spots | Legendary | breeding only | Moon Disc pair in the Twilight Deep theme |
| 15 | Rainbow Fanfin | fins in shifting rainbow colours | Legendary | breeding only | Fanfin Betta pair in a tank with ≥ 10 decorations |
| 16 | Crystal Finling | translucent with a visible glow | Legendary | breeding only | Lantern Tetra pair at Lv 20+ |

**Foods:**
- Basic Flakes: free.
- Shrimp Pellets: growth +50% for a while.
- Love Krill: raises the breeding and variant chance.
- Golden Flakes: speeds up treasure drops.

**Themes:** Lagoon (the default, matching the reference image), Coral Reef, Sunset Shallows, Twilight Deep.

**Decorations:** 29 items across plants, corals, rocks & shells, and structures (e.g. an opening treasure chest, a rock arch, a bubbling clam, a sand castle, a shipwreck, a bubble volcano), unlocked from level 1 to 28.

## 6. Build milestones (each one leaves the game playable)
1. **Living tank:** background, light bands, sand, swaying plants, bubbles, particles, and 3–4 species with natural wander steering.
2. **Feeding and fish panel:** food tool, sinking food, fish seeking and eating it, hunger and health, signs of distress, tap a fish to open its info panel.
3. **Save system:** IndexedDB and localStorage copies, autosave triggers, rolling backups, export and import with validation, preview and migrations.
4. **Economy:** fish shop, coins and pearls, treasures, inventory selling, selling fish with confirmation, all 12 shop species.
5. **Life cycle:** growth stages with visible size change, male and female, breeding by tapping a pair, eggs, hatching, colour variants, breeding-only species.
6. **Decor and upgrades:** decor shop, decorate mode (drag, flip, remove), capacity upgrades, themes, auto-feeder.
7. **Progression:** XP and levels, the unlock table, collection catalogue, achievements.
8. **Feel:** welcome-back summary, toasts, guided tutorial, sound effects and music, settings.
9. **App shell and polish:** manifest, service worker for offline play, add-to-home-screen prompt, backup reminders, performance pass, Safari testing.

**Status (2026-12-27):** all nine milestones are built and committed. Additions made while building:
- The shop has tabs (Fish, Decor, Food, Tank). Premium foods: shrimp pellets (+50% growth for 20 min), love krill (rarer eggs and halved rest for 30 min), golden flakes (double treasure for 30 min, counts as "premium food" for the Golden Dotfish).
- Themes: Sunny Lagoon (free), Coral Reef (L6), Sunset Shallows (L12), Twilight Deep (L16).
- 33 goals in tiers, claimed from the Collection for coins and pearls.
- The welcome-back summary appears after 10+ minutes away; shorter breaks get a toast.
- The service worker is skipped on localhost (opt in with `?sw`) and precaches every file the page loaded, so one visit is enough for offline play.

## 7. Verification
- `tests/tests.html` runs unit tests in the browser for the time model, offline step, breeding rules, sale prices, and save validation and migration.
- Manual checks in a browser at phone landscape size after each milestone:
  - Feed fish and watch them gather.
  - Close and reopen the page: treasures have built up, but growth and hunger haven't changed.
  - Export a save, wipe storage, import it, and check the game is restored exactly.
- Safari and iOS check: install to the home screen, play, kill the app, reopen, and confirm the progress is still there.
