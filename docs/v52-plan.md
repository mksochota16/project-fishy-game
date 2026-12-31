# Version 52: helpers keep working while you're away

## Context
Helpers only act in the tank on screen while the game is open. The user wants them to work in other tanks and while the game is closed too, or at least to look as if they did: when a tank is shown again, the game works out what its helpers would have done.

## How it works
- A **break** is the time a tank wasn't on screen: another tank was open, the game was closed, or the phone was locked. Each tank has its own break.
- The result is worked out **when you see the tank again**. For tanks you don't open, it simply waits.
- Only helpers that are switched on count, with their tier and options. Breaks under a minute do nothing.
- What waits today still waits: hunger, illness, algae and eggs don't move during a break.

| Helper | During a break |
|---|---|
| Hermit crab | Collects ½, 1 or 1½ sands extra by tier, without XP; what fits on the sand stays there. (Changed after the balance check: first built as 1, 2 or 3 sands with XP, which made level 50 come after 20 h.) |
| Treasure sorter | Sells the kinds you ticked from what the crab collected. |
| Cuddly starfish | Pets for up to 1 hour at its normal pace, with the 90-second wait per fish, lowest friendship first. +8 fun, +3 friendship each. Counts for quests. |
| Bella | Pays 100 coins per pet, for at most 10 pets per break. |
| Playful shrimp, bubble toy | Raise fun for up to 1 hour, to their normal limits. |
| Matchmaker octopus | Pairs at most one couple that is ready when you return, following its options. The eggs are already on the sand. |
| Glass snails | Clean the glass that was dirty when you left, at their normal pace. |
| Seahorse nurse | Treats sick fish while there is medicine. |
| Auto-feeder | Feeds fish that were hungry when you left, with basic flakes only. |

- **No change:** water filter, egg warmer, egg alarm and food timer have nothing to do, because algae and eggs wait. The mood lamp already works all the time.
- **What you see:** after a break of 10 minutes or more, the welcome-back message gets lines such as "The hermit crab collected 96 treasures" and "The starfish petted your fish 90 times". For another tank or a locked phone, the same goes into the bell as one message. Shorter breaks are silent.
- Collected treasures count for quests and daily tasks, without a sound for each one.
- Restoring a backup or importing a save starts all breaks at zero.

## Changes
- **`src/sim/helpersAway.js` (new):** `workAway(game, ms, now)` does the table above for the tank on screen and returns a report, plus `awayLines(report)` for the texts. It reuses `tierDef()`, `opt()`, `activeSnails()` and `FEED_FROM` from `src/sim/helpers.js`, `addFun()` and `addFriendship()`, `hospital.treat()` and `breeding.layEggs()`.
- **`src/sim/helpers.js`:** the choice of a couple moves out of `updateOctopus()` into `findCouple()`, used by both.
- **`src/sim/treasures.js`:**
  - `catchUpTreasures()` takes a number of baskets and a function that collects. Drops are handled in order of time, so all fish get their turn instead of the first ones filling the sand.
  - `collect()` is split, so that treasures can be booked without flying to the top bar.
- **`src/sim/wellbeing.js`:** the part of `pet()` that gives fun, friendship and Bella's coins becomes shared with the away pets.
- **`src/game.js`:**
  - `switchTank()` reads the tank's `leftAt` before `swapTank()` removes it, then calls `workAway()`.
  - `applyTimeAway()` and `cameBack()` call it for the tank on screen.
  - `settle()` only catches up the fish that leaves, so moving one doesn't use up the crab's work in that tank.
  - `loadState({ fresh })` sets `leftAt` of all tanks to now.
- **`src/ui/welcomeBack.js`** (new lines), **`src/audio/hookup.js`** (silent collecting), `src/data/helpers.js` and the shop intro (mention that helpers also work while you're away).
- `game-design.md`, version 52 in `src/version.js` and `sw.js`, copy of this plan in `docs/v52-plan.md`. The save format doesn't change, because `leftAt` is already saved.

## Verification
- **Tests per helper:** right amount for each tier; limits (½, 1, 1½ sands; 1 hour; 10 Bella pets; one couple); switched off or not owned does nothing; options respected (sorter kinds, protected fish, 2 free spaces); nurse stops without medicine.
- **Break tests:** closed, other tank, locked phone, and a mix of them count exactly once; under a minute nothing; clock set back; import; two tanks with different helpers never mix; switching to and fro gives no more than staying away for the same time, apart from the limits starting anew.
- **Treasure tests:** without a crab as many treasures as today; coins, pearls and items add up exactly.
- **All tests** in parallel parts, then again on a clean copy of the commit.
- **Balance:** economy simulator for versions 51 and 52, five runs each at the same time. It has long breaks and several tanks, so it covers this well. The target stays level 50 in 25 to 35 hours. The biggest risk is late tanks full of pearl fish, where three extra sands can mean over 100 pearls per break. **If it is out of balance, I don't publish and show you the numbers first.**
- **Pictures** at 667×375 and 844×390: welcome back with all lines, the bell message after a tank switch.

## Publishing
If everything passes: commit without `bella-export/`, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
