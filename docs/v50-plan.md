# Version 50: growing while you're away, stronger Love krill, more shiny babies

## Context
Three requests after version 49:
- Love krill should sometimes also give babies better stats.
- Babies and juveniles should partly grow while the game is closed, up to half of what they have left. Today growth stops completely.
- Shiny parents should have more shiny babies, with double the chance when both are shiny. Today a second shiny parent makes no difference.

## Growing while you're away
- After **4 hours** away, a young fish has grown **half of what it had left**. Shorter breaks give a proportional part: 2 hours give a quarter, 1 hour an eighth. Longer than 4 hours gives no more.
- **Each break counts anew.** A newborn is at 50% after one long break, 75% after the next, then 88%. It never becomes an adult without some play, so growing up is always something you see.
- **All tanks** grow while the game is closed. While you play, only the tank on screen grows, as today.
- **A locked phone or another app in front counts as away too**, even if the game stays open in the background. Otherwise the result would depend on whether the phone happened to close it.
- As in play, a fish doesn't grow if its health is below 50% or it is in a wrong tank whose extra time has run out.
- Unchanged: hunger, health, age and eggs still wait. Shrimp pellets don't speed up growth while you're away.
- **Welcome back** (after 10 minutes or more) gets a line such as "3 young fish grew while you were away. 1 is now a juvenile."
- Restoring a backup or importing a save gives no growth. A clock set back gives none either.

## Love krill
- If at least one parent ate it, **each egg has a 50% chance of +5 in a random stat**, permanently, like the stat foods. If both parents ate it, the chance stays 50%.
- It adds up with stat foods. The limit of +30 per stat stays.
- The message after laying says how many eggs got it, for example "Love krill made 2 of them stronger." The description in the Shop and Bag mentions it.
- The numbers shown while choosing a partner don't include it, because it is luck.
- Its other effects (rarer babies, half the rest) and its price don't change.

Simulated star value (median, 8 babies per generation, always the best two):

| | Generation 3 | Generation 5 | First perfect fish |
|---|---|---|---|
| Without food | 76% | 88% | more than 12 generations |
| Love krill | 79% | 91% | about 12 |
| Stat foods | 88% | 98% | about 7 |
| Both | 91% | 98% | about 6 |

## Shiny babies

| Parents | Today | New | New, very happy pair (x1.5) |
|---|---|---|---|
| None shiny | 5% | 5% | 7.5% |
| One shiny | 25% | 25% | 37.5% |
| Both shiny | 25% | **50%** | **75%** |

- Love krill still adds 5 percentage points.
- Shiny fish sell for 3x plus 2 pearls. Babies of two shiny parents therefore bring in about a third more coins than today (43% more for a very happy pair) and twice the shiny pearls. I check this before publishing.

## Changes
- **`src/sim/fish.js`**: `growAway(f, ms)`: `growth += (1 - growth) * 0.5 * min(1, ms / 4 h)`, only for young, healthy fish. Returns whether it grew and whether it became a juvenile.
- **`src/game.js`**: `growWhileAway(ms)` goes through all tanks, using `wrongHome()` with `tankView()` for tanks not on screen. `applyTimeAway()` calls it and adds the result to the summary. It doesn't send `fish:grew` for each fish; the welcome line covers it.
- **`src/main.js`**: when the page is hidden, remember the time; when it is shown again, call `growWhileAway()`. After 10 minutes or more it also reports what grew in the bell. The full welcome-back dialog still appears only after a real start.
- **`src/save/saveManager.js`**: the 10-second autosave pauses while the page is hidden. Today it keeps moving `savedAt` forward in a background tab, so that time would be lost if the browser then closes it. The save made at the moment of hiding stays.
- **`src/ui/welcomeBack.js`**: the new line.
- **`src/sim/breeding.js`**: `SHINY_CHANCE_BOTH = 0.5` in `rollOffspring()`; the krill roll per egg there too, merged with `boostGift()` and passed to `inherit()` through its existing `gifts`; result flag `krill` for the message in `layEggs()`.
- **`src/data/upgrades.js`**: krill description.
- **Docs**: `game-design.md` (offline rules, shiny odds, new section), version 50 in `src/version.js` and `sw.js`, copy of this plan in `docs/v50-plan.md`.
- The save format doesn't change.

## Verification
- **Growth tests:** 0, 1, 2, 4 and 100 hours give the exact share; several breaks give 50%, 75%, 87.5% and never an adult; two 2-hour breaks never give more than one of 4 hours; unwell, wrong home and extra time; adults unchanged; fish in other tanks grow; hunger, health and eggs don't move; clock set back; import gives nothing.
- **Hide and show:** the time counts once, never twice (hidden, then closed, then opened again); autosave rests while hidden and runs again after.
- **Krill tests** over many eggs: about 50% get it, all three stats equally often, average +2.5 across stats; one or two krill parents the same; adds up with a stat food; never past +30; expired krill gives nothing.
- **Shiny tests:** 5%, 25% and 50%, and 75% for a very happy shiny pair.
- **All tests** in parallel parts, then again on a clean copy of the commit.
- **Balance:** economy simulator for versions 49 and 50, several runs each at the same time. Its days include time away, so it covers the new growth. Plus a separate check of what a shiny pair earns compared with today. **If it is out of balance, I don't publish and show you the numbers first.**
- **Pictures** at 667×375 and 844×390: welcome back with the new line, Shop with the longer krill text.

## Publishing
If everything passes: commit without `bella-export/`, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
