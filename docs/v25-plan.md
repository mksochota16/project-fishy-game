# Overnight: real heredity for fish, and bigger, better games (v25)

## Context
All ten big minigames are live in v24. Each has a good core but limited variety, so they would start to repeat after a few evenings. The user is asleep, asked me to plan improvements myself, and wants every big game to be better and bigger by morning. They also want each fish to be an individual: different from others of its species, with offspring that inherit and mix both parents' features and stats, and sometimes mutate. This replaces the earlier, finished plan.

**Time:** my own estimate is about 2 hours for all of it, checks included, so it fits well within the 5 hours. Spare time goes into balancing and a careful review, not into more features.

## Rules
- Keep today's rules and controls. New things arrive by level, distance or progress, so the first run stays easy.
- Keep the user's earlier choices. Not adding: duo finale, bigger stadiums, peek helper, diner upgrades, timed Reef match, endless Shark escape. Light chase, Glass cleaning, trips stay as they are. Breeding speed also stays the same: this change makes babies worth keeping, and slowing it down is still an open question for the user.
- Game ids, best scores and saves keep working. New save fields are optional and repaired on load (`src/save/schema.js`), save version stays 3.
- Pay per minute stays close to v24, so the whole game stays about 30 h.

## Part 1: heredity (built first, because the games use the stats)
**What makes a fish an individual**
- **Looks:** body colour, fin colour, belly colour, brightness, size, body shape (slim to round) and markings (none, spots, stripes, freckles, patch) with their own colour. Always recognisable as its species.
- **Stats:** its own speed, agility and stamina, above or below the species' normal value: up to about ±10 for shop and wild fish, up to ±30 after generations of good breeding.

**How babies get them**
- Every fish carries **two copies** of each gene, one from each parent, and passes on one of them at random. So babies mix both parents, brothers and sisters differ, and a grandparent's markings can come back.
- Stats, size and colours blend the two copies: two fast parents usually have fast babies. For markings, one copy dominates and the other stays hidden.
- Each gene passed on varies slightly. About 1 in 12 mutates clearly, better or worse, so a baby can beat both parents or be slower than both. New markings can appear this way too.
- Hybrids inherit the same way. Today's colour variants, shiny odds and special hatches keep their rules. Bella keeps her fixed looks.

**What the player sees**
- Fish panel: stats with a + or − against the species' normal value, its special features, both parents' names, and which parent each feature came from. Mutations get a small badge.
- Hatching message, e.g. "Has Coral's stripes and is faster than both parents!"
- When choosing a partner: the likely stat range of the babies.

**How it is built**
- New `src/sim/genes.js`: create, inherit, mutate, read and repair genes. Fish get `genes`; eggs store the baby's genes when laid (`src/sim/breeding.js`).
- `fishStats()` in `src/data/stats.js` adds the fish's own values, so all games and the speed contest use them; swimming speed in the tank does too.
- Drawing: tank (`src/render/renderer.js`), games (`drawFishAt`) and portraits (`src/ui/portrait.js`) share one helper that adjusts the palette (cached, in rounded steps) and adds shape and markings.
- **Old saves:** existing fish and eggs get genes worked out from their id, so they stay the same on every load. Their stats stay close to today's.
- Sale prices don't depend on genes, so the economy is unaffected.

## Part 2: the games

### Shared: medals
- Three one-time goals per big game, 30 in all, e.g. "Reach space" or "Win a cup". Each pays 100 coins; all three in a game pay 2 pearls.
- Shown on the game's card in the Play panel and announced on the results card.
- New `src/data/medals.js` (goals, checks, `normalizeMedals`), save field `medals`. Checked in `end()` in `src/minigames/manager.js`, shown in `renderGames()` in `src/ui/play.js`.

### The games, in build order

| Game | What gets added |
|---|---|
| **1. Reef Rescue** `reefMatch.js`, `reefLevels.js` | 20 more levels (40 in all) in four new places. New obstacles: locked chests opened by matches beside them, and ink that spreads unless cleared. Swapping two special pieces makes a big combined blast. Ease levels 4, 7, 10, 13, 18 and 20. |
| **2. Swim tower** `swimTower.js` | Two places above space: the Moon (200 m, low gravity) and the Galaxy (300 m). UFO lifts, drifting asteroids, black holes that pull sideways, and a glider that slows the fall. Fix the slow-fish stalls. |
| **3. Shark escape** `sharkEscape.js`, `runner.js` | A second, harder route of five places with its own cave at 1,000 m, opened by reaching the first cave. Two new places: icy sea and night city. A second shark on the hard route, a decoy power-up, and six more missions. |
| **4. Current rush** `currentRush.js` | A boss every 750 m (giant squid, then a pirate submarine): survive its attacks for a coin shower. New hazards: whirlpools and jellyfish swarms. Two more rides: dolphin and armoured turtle. |
| **5. Big Gulp** `catchFood.js` | At four sizes, pick one of three perks for that run (faster, bigger mouth, magnet, one-bite shield and so on). Two new seas: glowing night sea and candy wreck. Events: a school of small fry, a passing whale, a strong current. |
| **6. Reef Grand Prix** `race.js`, `raceTracks.js` | Four new tracks (icy, night, temple, storm) and a harder second cup. Three new items: homing jelly, whirlpool, coin magnet. Three new rivals. Bronze, silver and gold times per track. |
| **7. Abyss Expedition** `treasureDive.js`, `abyss.js` | A sixth zone below the kraken, opened by a relic. 12 more relics in sets of six; each full set gives a small permanent bonus. One expedition task per dive, and a new gear type, a decoy that distracts foes. |
| **8. The Salty Snail** `feedingFrenzy.js`, `diner.js` | Six more dishes, a soup pot as a second cooking station, four new guests, and a streak bonus for quick correct orders. Theme days (soup day, rush hour, critic's week) so days past 8 stay different. |
| **9. Splash Show** `hoops.js` | Each show has a programme of three crowd requests, e.g. "loop through fire". New props: beach ball to bump, trampoline, splash target. Full cheer meter starts a 10 s encore with double points. |
| **10. Pirate market** `shellMemory.js` | 15 rounds instead of 10, with new tricks: lights out, three pearls, and a moving counter. Every fifth round is a duel with its own twist. Winning duels fills a six-piece trophy shelf. |

New art goes in each game's existing file in `src/render/`. Reuse `Adventure` (`src/minigames/adventure.js`) for menus, coins and effects, `drawPlace` for backgrounds, and `buildTrack` for tracks. Raise a star limit only where the additions make scoring clearly easier.

## How each part is done
For heredity: tests over thousands of simulated births (babies lie between the parents on average, fast parents give faster babies, mutations go both ways, limits hold, features can skip a generation), old saves, and a picture sheet of families for all 50 species to check that markings fit and eyes stay clear. Also check that drawing 30 fish stays smooth.

For each game:
1. Build it and extend its autopilot in `src/dev/pilots.js` and its scenes in `tests/sim/gameScenes.js`.
2. Add tests in `tests/tests.html`: new rules, old saves, and no unfair or stuck situations.
3. Run all tests, look at screenshots at phone and tablet width, and compare scores and pay with v24.
4. Tick it off in `docs/minigames-plan.md` and make a **local commit**, so each part can be undone separately.

If a game can't be made to work well, I leave out that part, keep the v24 version, and say so in the report.

## At the end
- Play every game with top-bred fish (+30) too: they should feel stronger, not make games trivial.
- Run `tests/economy-sim.html` several times: level 50 must stay within 25 to 35 h. If it doesn't, adjust medal rewards and pay first, `XP_SCALE` last.
- Play all ten games to the results card in the real app, and load a v24 save.
- Review the whole change once for bugs. Update `game-design.md` and set the version to 25 in `sw.js` and `src/version.js`.
- **Publish:** if everything passes, push to `main`, which puts v25 on the website, then check that the live files match. If anything fails, I don't push; v24 stays live and I explain why.
- `bella-export/` is left alone and not committed.
- Morning report: how heredity works, what changed per game, what was left out, and what to try first on the phone.

Swipe feel, sound timing and fun still need the user's own playtest.

## Progress
- [x] Heredity (`src/sim/genes.js`, `src/render/geneArt.js`, `tests/family-gallery.html`)
- [x] Medals (`src/data/medals.js`)
- [x] Reef Rescue (also: a baby turtle can always be swapped straight down, because the turtle levels felt stuck)
- [x] Swim tower (stars now at 30 / 85 / 165 m, because climbs go higher)
- [x] Shark escape (deep route pays 50 extra coins at its cave)
- [x] Current rush (a beaten boss also gives a heart back)
- [x] Big Gulp
- [x] Reef Grand Prix
- [x] Abyss Expedition (the relic "Key to nowhere" opens the hatch)
- [x] The Salty Snail
- [x] Splash Show
- [x] Pirate market (15 rounds, pay 3 instead of 2 because a game is longer)
- [x] Final checks and publishing (134 tests, level 50 at 26.5–27.5 h, a v24 save opens)
