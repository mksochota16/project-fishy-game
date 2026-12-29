# Version 29: snails that really clean, up to three of them, and a Playful shrimp

## Context
The user finds the Glass snail too slow and wants several snails, with three cleaning very fast. They also want the "Cleaner shrimp" renamed, because it adds fun and doesn't clean. (Version 28 is finished and live.)

**Why the snail feels useless:** with 15 or more fish, algae grows about 0.9% a minute, but a basic snail eats only 0.6%, so it never catches up. The upgraded one eats 1.2% and needs about 3 hours for a half-green tank. Its trail also disappears, because the algae picture is redrawn without it.

**The user chose:** "Fast" cleaning, up to 3 snails, and the name "Playful shrimp".

## Changes

### 1. Speed (`src/data/helpers.js`)
Each snail eats 7.5% a minute (now 0.6), or 15% when upgraded (now 1.2). Approximate time for a completely green tank with 15 or more fish:

| Snails | Basic | Upgraded |
|---|---|---|
| 1 | 15 min | 7 min |
| 2 | 7 min | 3.5 min |
| 3 | 4.5 min | 2.5 min |

Update the descriptions to match ("Eats algae about as fast as it grows" is wrong).

### 2. Up to three snails
- **Buying:** the snail's card in Shop → Helpers gets a second button, "Add a snail". The second costs 600 coins and the third 1,200. No extra level is needed beyond the first snail's level 5.
- **Upgrade and switch:** the existing upgrade and on/off switch apply to all snails. The card shows "2 of 3 snails".
- **Saving:** a `count` (1 to 3) in the snail's saved record, checked in `normalizeHelpers` (`src/save/schema.js`). Existing saves keep their snail and start with 1.
- **Code:** `src/sim/helpers.js` gets a list of snails instead of one, plus `addSnail()`, which reuses `tank.cannotAfford` and `tank.pay`. The button uses `liveButton` in `src/ui/shopTabs.js`.
- **Look:** each snail has its own shell colour (`drawSnail` already accepts shell colours).

### 3. You can see them clean (`src/render/algae.js`, `src/sim/helpers.js`)
- Snails crawl faster and head for the nearest algae, each to a different patch.
- Algae disappears where a snail is, instead of in a fixed order. New algae still starts in the corners and along the bottom.
- When the glass is clean, they rest.
- The Glass cleaning game itself doesn't change. It will be available less often, because it needs green glass; switching the snails off brings it back.

### 4. Playful shrimp
Rename it in `src/data/helpers.js`, `game-design.md` and code comments. The internal id stays `shrimp`, so owned shrimps, their tier and saves are unaffected. What it does stays the same.

### 5. Also
- Add a v29 section to `game-design.md`, update the helper tip in `src/ui/tips.js`, and set version 29 in `sw.js` and `src/version.js`.
- Let the test player (`tests/sim/bot.js`) buy the extra snails, so the economy check includes them.

## Verification
- **New tests** in `tests/tests.html`:
  - cleaning times for 1, 2 and 3 snails on both tiers, with 6 and 30 fish, within 20% of the table for 15 or more fish
  - buying stops at three, takes the right coins, and is refused without enough coins
  - an older save (`save-v27.json`) loads with one snail, and a wrong count is corrected
  - algae disappears near a snail, and Glass cleaning still works
  - the shrimp has its new name and keeps its tier
- **All tests** in four parts at the same time, plus the economy check (level 50 within 25 to 35 hours).
- **Pictures** at phone and tablet size: three snails on a green tank, the same tank a minute later, and the shop card with both buttons.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy of the commit, push to `main` (this updates the website), and check that the live files match. If something fails, I don't push and say why.
