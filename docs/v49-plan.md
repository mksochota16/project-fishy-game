# Version 49: Cuddly starfish and stat foods

## Context
Petting is done by hand today, one fish at a time. The user wants a helper that does it. They also want foods that boost a fish's stats for a while, and whose boost is passed on **permanently** to babies if the fish breeds in that time. This gives breeding for star value (v48) an active, plannable side.

## Cuddly starfish (new helper, under Creatures)
A soft pink starfish floats from fish to fish and strokes them with one arm. Hearts float up.

| Tier | Price | Level | What it does |
|---|---|---|---|
| 1 | 900 coins | 11 | Pets a fish every 20 seconds |
| 2 | 2,200 coins, 7 pearls | 22 | Pets a fish every 10 seconds |

- **A real pet:** +8 fun and +3 friendship, with the same 90-second wait per fish as your own Pet button.
- It picks the fish with the lowest friendship among those not petted in the last 90 seconds. It skips the fish whose panel is open, so it doesn't use up the pet you are about to give.
- **Bella** pays the full 100 coins each time (your choice). That is up to 4,000 coins an hour while the game is open.
- Its pets **count** for quests and daily tasks (your choice).
- Only Bella's woof makes a sound, otherwise there would be a chime every 10 seconds.
- Like other helpers: belongs to one tank, has an on/off switch, rests during games.
- With it, fun stays high, so the Playful shrimp has less to do in the same tank. The shrimp doesn't change.
- "Fully automated" (own every helper) now needs this one too. Anyone who already has the achievement keeps it.

## Stat foods
| Food | Stat | Level | Pack |
|---|---|---|---|
| Swift plankton | Speed | 5 | 2 portions for 250 coins and 3 pearls |
| Nimble algae | Agility | 7 | same |
| Hearty mussels | Stamina | 9 | same |

- **Boost:** +20 to that stat for 10 minutes of real time, up to the normal maximum of 100. It counts in games and in the speed contest.
- **Giving it:** a new "Boost" button on the fish panel lists the three foods and how many you have. The fish eats it at once, even when full. One portion per fish. With none left, it leads to the Shop.
- **One boost at a time.** A different food replaces the running one, and the game asks first. The same food can't be given again until the boost ends, so nothing is wasted.
- They are not dropped in the water, so the feeding menu and the auto-feeder never use them.
- The panel shows the running boost and the time left, for example "Speed +20 · 8 min".

## What babies inherit
- The boost must still be running **when the eggs are laid**. All eggs of that pair get it.
- Each boosted parent adds **+5** to its boosted stat in every baby. Two parents with the same food give **+10**, two different foods give +5 to each stat.
- It is written into the baby's genes: it is permanent, raises the star value and can be passed on again. The limit of +30 per stat stays.
- The numbers shown while choosing a partner include the boost. The message after laying says what the babies got.
- Customer orders, star value and price of the **boosted parent** don't change, because its own genes stay the same.

Simulated star value (median, 8 babies per generation, always the best two, each parent boosted in its weakest stat):

| | Generation 3 | Generation 5 | First perfect fish |
|---|---|---|---|
| Today | 76% | 88% | more than 12 generations |
| With foods | 89% | 98% | about 7 generations |

## Changes
- **`src/data/helpers.js`**: `starfish` entry (`every: 20 / 10`).
- **`src/sim/helpers.js`**: `updateStarfish()`, modelled on `updateShrimp()`; also `settleIn()` and `drawAbove()`.
- **`src/render/helperArt.js`**: `drawStarfish()` and its icon in `drawHelperIcon()`.
- **`src/sim/wellbeing.js`**: `pet(f, { by })`. From the helper it shows no "just had a cuddle" message; `fish:petted` also carries `by`, which `src/audio/hookup.js` uses to stay silent. `PET_COOLDOWN` is exported and replaces the fixed 90 in `fishPanel.js`.
- **`src/data/upgrades.js`**: new list `STAT_FOODS`, **separate from** `PREMIUM_FOODS`, so the feeding menu, auto-feeder and food likes stay as they are.
- **`src/data/stats.js`**: `boostOf(f, now)`; `fishStats()` adds it last, so it is exactly +20. `ownStats()` stays unboosted because orders use it. `src/sim/contests.js` adds the boost to the speed race.
- **`src/sim/genes.js`**: `inherit()` and `babyRange()` take an optional boost per parent, added to the copy that parent passes on (+10 on one copy = +5 in the baby). This has to happen inside `inherit()`, before `traits()` caches the result.
- **`src/sim/breeding.js`**: `rollOffspring()`, `babyForecast()` and the message in `layEggs()`.
- **`src/sim/tank.js`**: `buyFoodPack()` accepts both lists; new `giveStatFood(fish, id)`, reusing `usePortion()`.
- **`src/save/schema.js`**: fish field `statBoost: { id, until }`, checked on loading; the new foods are allowed in `foods`. Old saves load unchanged. Eggs need nothing new.
- **UI**: `src/ui/fishPanel.js` (button, running boost), `src/ui/shopTabs.js` (Food tab), `src/ui/foodBag.js` ("Choose a fish and tap Boost"), `src/sim/progression.js` (level-up message), `src/ui/tips.js`, `styles.css`.
- **Tests and docs**: starfish in the simulator bot's `HELPER_ORDER` (`tests/sim/bot.js`), `game-design.md`, version 49 in `src/version.js` and `sw.js`, copy of this plan in `docs/v49-plan.md`.

## Verification
- **Starfish tests** (`tests/tests.html`): each tier's pace; the 90-second wait holds together with your own pets; skips the open fish; right fun and friendship; Bella pays exactly 100; quests count; off, in another tank or during a game it does nothing.
- **Food tests:** buying, level lock, empty bag; +20 only in the right stat, never above 100; ends after 10 minutes; replacing asks first; a full fish eats it; saving and loading; damaged values are dropped; the auto-feeder never uses it.
- **Inheritance tests** over many babies: one parent +5, both +10, two foods +5 each, never past +30; an expired boost gives nothing; about 80% of babies fall inside the forecast; a boosted baby's own babies keep the gain on average; without food, everything is as in v48.
- **All tests**, split over parallel pages with `?part=`, run with `tools/wkshot.js` against `tools/devserver.py`.
- **Balance:** economy simulator before and after, several runs each, plus a separate check of breeding with foods and selling the babies, since perfect fish sell for 3x. **If it is out of balance, I don't publish and show you the numbers first.**
- **Pictures** at 667×375 and 844×390: starfish petting, its shop card, Food tab, Bag, fish panel with the button and a running boost, choosing a partner with a boosted pair.

## Publishing
If everything passes: commit without `bella-export/`, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
