# Version 28: fish that clearly differ, and an auto-feeder you can see working

## Context
The user looked at the fish in v27 and has two complaints:
- **Looks are too subtle.** v25 was too loud (dots like a rash), and v26 went too far the other way. Stripes should vary in number, spread, colour and size, and the other varying parts need bigger differences and more colours. The user chose **"clear and varied"**: easy to see at tank size, with cream, gold, orange, pink, turquoise, blue, violet or dark markings that suit the fish, and species still easy to recognise.
- **The auto-feeder doesn't seem to work.** I simulated 40 minutes with 30 fish on the live version. It does feed: without it every fish ends up starving, with it the average hunger is 22 to 30 out of 100. But:
  - nothing in the tank shows it, unlike the water filter
  - it waits until hunger reaches 55, so the first food falls after about 3 minutes, and by then a fish is already too hungry to breed (limit 50)
  - with the basic feeder one fish reached 99 hunger, because food falls in random places and the amount doesn't grow with the tank

  The user chose **"earlier, and visible"**.

## Part 1: clearer differences between fish

**Why they are hard to see now:** a fish shows the average of its two gene copies, and averages land close to zero. Many fish therefore look the same, and the shading fades out softly on top of that.

**Stripes** get their own inherited genes:

| Trait | Range |
|---|---|
| Number | 2 to 8 |
| Width | thin lines to broad bands |
| Spread | only near the tail, up to the whole body behind the face; close together or far apart |
| Strength | soft to clear, always visible at tank size |
| Colour | see below |

- Edges become crisper, but stripes stay cut to the body outline, under the eye and side fin.
- On species that have stripes of their own, they stay between or behind those, so the pattern doesn't turn messy.

**Colours of markings:** ten instead of six: lighter, darker, cream, gold, orange, pink, turquoise, blue, violet, dark. Each is blended a little with the fish's own colour. If a colour would hardly show on that fish or would look muddy, the nearest one that works is used. Pale belly, dark back and two-tone body use the same colours, with a clearer edge and a varying size.

**Other parts**

| Part | Now | New limit |
|---|---|---|
| Eyes | ±15% | ±25% |
| Fins, tail (each its own) | ±25% | ±45% |
| Body size / shape | ±16% / ±11% | ±22% / ±16% |
| Body colour | ±16° | ±30° |
| Fin colour | ±28° | ±70° |
| Belly colour | ±28° | ±50° |

- The differences a fish shows are stretched, so an ordinary shop fish is already visibly different. Limits stay, so nothing looks broken.
- More fish have a marking: about 3 in 4 instead of 6 in 10.
- **No dots, freckles or blotches.** Stats, prices and breeding speed don't change.

**How it is built**
- `src/sim/genes.js`: add the stripe and marking-size genes at the end of `GENES`; extend `TINTS`; stretch the look values in `traits()`, so fish the player already owns become clearer too; update limits, `LOOKS`, `features()` and `birthNote()` with words such as "five thin gold stripes".
- `normalizeGenes()` accepts the shorter lists from v25 and v26 and fills the new genes from the fish's id. Stats and family stay the same. Save version stays 3.
- `src/render/geneArt.js`: `shadeOf()` picks a colour that shows on that body; `shade()` draws the new stripes, reusing `BODY` and the clipping in `fishKit.js`.
- Bigger fins and tails: check in `src/render/fishArt*.js` that they stay attached, and in `src/ui/portrait.js` that they aren't cut off.

## Part 2: auto-feeder
In `src/sim/helpers.js` (`updateFeeder`, `drawBehind`) and `src/render/helperArt.js`:
- **Visible:** an orange feeder hangs at the top of the tank, clear of the filter and the buttons. It shakes and opens when it feeds, and the food falls from it. With the smart food timer it slides along the top to the hungry fish.
- **Earlier:** feeds from hunger 35 instead of 55, so fish stay ready to breed. The first check comes a few seconds after opening the game or switching tanks.
- **Enough for the tank:** the amount follows how many fish are hungry and how hungry they are, up to a limit so food doesn't rot. The hungriest fish come first, and some food falls within reach of them even without the timer. Leftovers on the sand no longer block feeding.
- **Upgrades stay worthwhile:** higher tiers still check more often. Treats from the bag: one portion every 2 minutes at most (changed while building: with earlier feeding hardly any fish gets "really hungry", so treats would never have been used).
- **Status:** the feeder's card in Shop → Helpers says "Last fed 2 min ago" or "Everyone is full". It also says that fish in your other tanks don't get hungry while you're away.

## Checks
- **Fish:** picture sheets (`tests/family-gallery.html`) of all 50 species: every marking and colour, stripes from 2 thin to 8 broad, both extremes, and typical families. Also a normal tank of 12 shop fish of one species at real phone size: I must be able to tell them apart at a glance, with nothing that looks like a rash. Drawing 30 fish must be no slower than in v27.
- **Feeder:** repeat the 40-minute simulation with 6 and 30 fish on every tier, with and without the timer. Goal: nobody above 65, at most 2% of the time too hungry to breed, and hardly any rotted food. Picture of the feeder at phone and tablet width.
- **Tests** in `tests/tests.html`: stripe genes inherit, mutate and stay within limits; v25 and v26 saves keep stats and family and look the same on every load (new `save-v27.json` fixture made with today's code); the feeder starts early, feeds the hungriest first and stays quiet when switched off or when everyone is full.
- Run all tests in four parts at once, and `tests/economy-sim.html`: level 50 must stay within 25 to 35 h, because better-fed fish are happier.
- Update `game-design.md`, and set version 28 in `sw.js` and `src/version.js`.

## Publishing
If everything passes: commit, push to `main` (which updates the website), and check that the live files match. `bella-export/` is left out. If something fails, I don't push and say why.
