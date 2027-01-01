# Version 53: give Love krill to a chosen fish

## Context
Love krill only works when dropped in the water, where only hungry fish eat it and you can't choose which one. The user wants to give it to a chosen fish, even a full one, the way stat foods work. Dropping it in the water stays as it is.

## How it works
- **Tap a fish, then Boost:** "Love krill (3)" is listed next to Speed, Agility and Stamina. One portion goes to that fish, hungry or not. Like stat foods, it doesn't change hunger.
- **Same effect as today:** 10 minutes of better odds for rare babies, +5 in a random stat for half of the eggs, and half the rest after breeding. Twice as strong if both parents ate it.
- **Works together with a stat boost.** Neither replaces the other, so there is no "Replace?" question.
- **Not again until it runs out.** The window shows the time left ("Love krill is working for another 7 min") and no portion is used. Krill eaten from the water still adds time, as now.
- **Only for fish that can breed:** it isn't offered to young fish or to Bella, where it would be wasted. The window tells you so for young fish if you own krill.
- **Boost button on the fish panel:**
  - The badge counts the portions this fish can take now, krill included.
  - With a stat boost running, it shows that boost as today. With only krill at work, it shows "Love" and the minutes left, and lights up.
- Shrimp pellets and Golden flakes are still only dropped in the water.

## Changes
- **`src/data/stats.js`:** `loveLeft(f, now)`, the milliseconds of krill left, next to `boostOf()`.
- **`src/sim/tank.js`:** `giveKrill(fish)` beside `giveStatFood()`. It refuses young fish, `noBreed` species and fish with krill at work, then uses `usePortion('krill')` and the existing `applyFoodEffect(fish, 'krill')`, and emits `fish:boosted` (eating sound). The message after buying krill names both ways to use it.
- **`src/ui/boostDialog.js`:** the krill choice, its time left and a short explanation. "You have no special foods" only appears if there is no krill either.
- **`src/ui/fishPanel.js`:** label, badge and highlight in `refreshActions()`.
- **Texts:** krill description in `src/data/upgrades.js`, food section intros in `src/ui/shopTabs.js`, a one-time tip on buying krill in `src/ui/tips.js`. In the Bag, Use still drops krill in the water (`src/ui/foodBag.js`), and its message also mentions Boost.
- `game-design.md`, version 53 in `src/version.js` and `sw.js`, and a copy of this plan in `docs/v53-plan.md`. The save format doesn't change, because `loveUntil` is already saved.

## Verification
- **New tests in `tests/tests.html`**, next to the stat food tests:
  - A full fish takes krill: one portion used, 10 minutes, hunger unchanged.
  - Refused without using a portion: krill already at work, none left, young fish, Bella.
  - Krill and a stat boost run together in either order, and `krillParents()` counts the fish.
  - Krill from the water still works and still adds time.
  - Window: krill is offered, given and then no longer offered. Panel: right badge and label in each case.
- **All tests** in `tests/tests.html`, using `tools/devserver.py`.
- **Pictures** at 667×375 and 844×390 (`?fresh&foods&level=10&select=0`): the Boost window with all four foods, and the panel button with krill only and with both.

## Publishing
If everything passes: commit without `bella-export/`, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
