# Version 48: star value, stronger breeding, My fish stays open, treasures clear of buttons

## Context
Every fish inherits its own plus or minus in speed, agility and stamina, but nothing shows at a glance how good a fish is. The user wants a "star value" like the IVs in Pokémon, graded as in Pokémon GO: all three at maximum is perfect, all three at minimum is the worst. It should also be a filter in "My fish".

The user also asked for bulk selling. It already exists (My fish → "Sell several" at the bottom), and the user hadn't found it. Their answer: "just leave it be", so **bulk selling doesn't change**.

Three points added after the first plan: treasures sometimes land under buttons and are hard to tap, tapping a fish in "My fish" shouldn't close the list, and babies' stats should vary more, so that an 85–90% fish is possible in 4–5 generations.

## The star value
- Each stat can be 30 points below to 30 above the species' normal value. That becomes **0 to 15** per stat, as in Pokémon GO. The percentage uses the exact points of all three: all lowest = 0%, all highest = 100%.
- It compares a fish with **its own species**, so a slow species can be perfect too.

| Stars | Star value | Sale price |
|---|---|---|
| 0 | below 50% | as today |
| 1 | from 50% | as today |
| 2 | from 66% | 1.25x |
| 3 | from 82% | 1.6x |
| 4 (perfect) | exactly 100% | 3x |

- The percentage is rounded down, so 100% always means perfect.
- Shop fish land between about 42% and 58%, so they have 0 or 1 star.
- Fish you already own get their value right away, because it comes from what they inherited. Food, mood, age and training don't change it. Nothing is added to the save file.
- Bella has no star value, because she has no inherited stats.
- **Customer orders** pay a multiple of the normal price, so they also pay more for fish with 2 or more stars.

## Babies vary more
Today a baby's stat differs only slightly from the parent's copy it inherits: up to 1.5 points, plus a rare bigger jump. That becomes **up to 14 points**, up or down. The rare jumps stay as they are.

Best fish you can expect when you always breed the two best (simulated, typical result):

| Babies per generation | Generation 3 | Generation 4 | Generation 5 |
|---|---|---|---|
| 4 | 72% | 77% | 82% |
| 6 | 76% | 82% | 87% |
| 10 | 82% | 88% | 93% |
| *10, today* | *68%* | *72%* | *76%* |

- So 85–90% in 4–5 generations works with **about 6 to 10 babies per generation**. With fewer it takes a little longer.
- Perfect 100% stays special: about 11 generations or more.
- Babies can also turn out clearly worse than their parents. Without choosing parents, the average stays at about 50%.
- Only speed, agility and stamina change. Colours, patterns, fins and size are inherited as before. Fish you already have stay the same.
- The forecast shown while choosing a partner gets wider ranges to match.

## My fish stays open
- Tapping a fish keeps the list open. It **slides to the left**, and the fish panel opens beside it on the right. The chosen fish is highlighted, and you can tap the next one right away.
- **Closing the fish panel** slides the list back. Scroll position, sorting and filters stay as they were.
- **To see the tank**, a small arrow folds the list away. A "‹ My fish" button then stays next to the fish panel and brings it back.
- Choosing a partner needs the tank, so the list folds away by itself. After a game or show, the list comes back as you left it.
- If the fish lives in another tank, the game switches to that tank as it does now, but the list stays open.
- After selling or moving a fish from its panel, you are back in the list. The list's own X closes both.
- On a small phone (667 px wide) both fit side by side, with the list in one column.

## Treasures never under buttons
Why it happens today:
- The game measures the buttons once and only again when the screen size changes. Buttons that appear later, such as after a level up, aren't counted.
- On small phones there is almost no free sand between the two groups of buttons. Then a treasure simply stays where it fell.
- The drifting treasure chest doesn't look at the buttons at all.

What changes:
- Treasures use the button positions that fish already avoid, which are measured every second.
- They land on free sand first, spread out so they don't pile up.
- When the free sand is full or too narrow, a treasure **floats in a bubble just above the buttons**, where you can tap it. The bubbles spread over the whole width.
- When buttons appear or the screen changes, treasures already lying there move out by themselves.
- The treasure chest lands in a free place too. The crab still collects everything, including the bubbles.

## Where you see it
- **Fish panel:** four small stars and the percentage near the top, close to the stats. A perfect fish gets a special golden look. Tapping it opens a small **appraisal**: three bars from 0 to 15, the percentage and one sentence, such as "Great! Its speed is as good as it gets."
- **My fish:**
  - stars and percentage on every card
  - new sorting "Star value", best first
  - new filters "0 stars", "1 star", "2 stars", "3 stars" and "Perfect", each with the number of fish. They also work while you sell or move several, together with "All shown".

## The old star becomes a lock
- The star that protects a fish from being sold in bulk, eaten or handed over becomes a **padlock** called "Protected". Closed and coloured means protected, open and grey means not.
- Fish you starred stay protected. What protection does is unchanged.
- The words change everywhere: the "My fish" filter and sign, messages, orders, and the octopus option ("Only protected fish").

## Changes
- **`src/data/stars.js` (new):** `starValue(f)` → `{ pct, stars, parts }` or `null`, based on `traits()` from `src/sim/genes.js`; also the price factors, the star row as HTML and the appraisal sentence.
- **`src/data/economy.js`:** `fishSaleValue()` multiplies the coins by the price factor. Pearls stay the same. Selling, "My fish" and orders all use this function already.
- **`src/ui/fishPanel.js`:** star row, appraisal, padlock button.
- **`src/ui/fishManager.js`:** cards, `SORTS`, `SHOWS`, padlock sign. How selling several works doesn't change, apart from the word "protected".
- **`src/sim/genes.js`:** `jitter` of the three stat genes from 1.5 to 14; `babyRange()` works out the middle 80% from the new spread instead of the fixed 1.5.
- **`src/game.js`:** `select()` and `switchTank()` keep "My fish" open when the tap came from there; `syncPanels()` marks the side-by-side view for the styles. Tapping a fish in the tank or a message in the bell works as before.
- **`src/ui/fishManager.js`** also gets the states "full", "beside" and "folded".
- **`src/sim/treasures.js`:** `blockedSpans()` uses `game.uiZones` (`src/ui/uiZones.js`); a new function picks the resting place, on sand or in a bubble, for new, caught-up and moved treasures, and `hit()` and `draw()` follow it. `src/sim/visitors.js` uses it for the chest. The place in the bubble is worked out again after loading, so the save file doesn't change.
- **`src/ui/icons.js`:** open padlock. **`styles.css`:** star row, appraisal, padlock.
- **Wording only:** `src/sim/orders.js`, `src/data/helpers.js`. The saved field stays `starred`, so old saves keep working.
- `game-design.md`, version 48 in `src/version.js` and `sw.js`, copy of this plan in `docs/v48-plan.md`.

## Verification
- **New tests** in `tests/tests.html`: worst fish 0%, perfect fish 100% and 4 stars, 99% isn't perfect; every step at its exact limit; Bella has none; growth and mood change nothing; price for each number of stars; sorting and filters show the right fish; a filter plus "All shown" ticks only those fish and never protected ones; old starred fish are still protected after loading.
- **Breeding tests:** the typical best fish reaches at least 82% after 4 and 87% after 5 generations with 8 babies each; no stat goes past its limits; without choosing, the average stays near 50%; about 80% of babies fall inside the forecast.
- **My fish tests:** tap a fish, close it, and scroll position and filters are the same; fold and unfold; a fish in another tank; after selling, moving, a game and choosing a partner; no two panels on top of each other at 667×375.
- **Treasure tests:** at 568, 667, 844 and 1024 px width, with few and with all buttons, a full load of treasures and the chest: none under a button, all can be tapped. Also when a button appears later, after a tank switch and after being away; the crab still collects bubbles.
- Existing price tests use fish with random stats, so I give those fish fixed ones where needed.
- **All tests** in four parallel parts.
- **Balance:** I compare the simulator before and after, several runs each. I also check separately what a player earns by breeding and selling only good fish, because the simulator doesn't choose parents by star value. This matters more now that good fish come faster. **If either is out of balance, I don't publish. I tell you the numbers first.**
- **Pictures** at 667×375 and 844×390: a tank full of treasures, fish panel with 0 to 4 stars, appraisal, "My fish" with a filter, beside the fish panel and folded, and selling several.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
