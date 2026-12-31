# Version 51: Love krill works twice as well when both parents ate it

## Context
In version 50 it makes no difference whether one or both parents ate Love krill. The user wants the effect to double when both did, and wants it changed without playtesting.

## What changes

| Per egg | One parent ate it (as today) | Both parents ate it |
|---|---|---|
| +5 in a random stat, for good | 50% | **100%** |
| Legendary chance, when its conditions are met | +10 points | **+20 points** |
| Mythic chance, when its conditions are met | +3.3 points | **+6.7 points** |
| Shiny chance | +5 points | **+10 points** |

- The happy-pair bonus works as before: it multiplies the legendary and mythic chance including the krill, but not the krill's shiny points.
- The rest after breeding doesn't change: each parent that ate krill rests half as long.
- Two very happy shiny parents that both ate it get 85% shiny babies (80% today).

## Changes
- **`src/sim/breeding.js`**: count how many parents have krill running. In `layEggs()` `boost` becomes 0.1 per parent; in `rollOffspring()` the stat chance becomes `KRILL_STAT_CHANCE` per parent. With two, a random parent's gene copy gets the bonus.
- **`src/data/upgrades.js`**: the description says it works twice as well if both parents eat it.
- **`tests/tests.html`**: the krill test expects 100% for two parents instead of 50%.
- `game-design.md`, version 51 in `src/version.js` and `sw.js`, copy of this plan in `docs/v51-plan.md`.

## Verification
As requested, no playtest: no economy simulator, no breeding simulation, no pictures. I only run the automatic tests once, in parallel (under a minute), so that a typo can't break the live game.

## Publishing
If the tests pass: commit without `bella-export/`, push to `main` (this updates the website) and check that the new version is live.
