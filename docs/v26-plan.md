# Version 26: natural-looking fish traits, and fair walls in Shark escape

## Context
The user played v25 and found two problems:
- **Fish looks:** the inherited dots and patches look like a rash or disease. They must go. Instead, fish should differ by slightly different colours on parts of the body, slightly bigger eyes and fins, soft light stripes and similar. (The game also uses spots as a symptom of illness, so dots were confusing too.)
- **Shark escape:** sometimes all three lanes are blocked with no way out. Full walls are by design (one obstacle has a golden ring to dash through), but there is a real bug: the dash needs 1 s to recharge, while rows arrive about every 0.8 s late in a run. After dashing at one row, the player can meet a wall with no dash. The user chose to keep walls and make them fair.

## Part 1: how fish differ
**Removed:** freckles, spots and patches, the strong marking colours (violet, coral, white…), and the code that places dots.

**New visible traits,** all inherited and mutating like today's:

| Trait | Look |
|---|---|
| Eye size | up to about 15% bigger or smaller |
| Fin size, tail size | up to about 25% bigger or smaller, each its own gene |
| Belly colour | belly turns slightly in colour, separately from the body |
| Body shading (replaces markings) | none, paler belly, darker back, softly two-toned towards the tail, or soft light stripes |

- Shading fades out softly, is cut exactly to the body outline, and lies under the eye and side fin. Its colour is a lighter, darker or slightly warmer/cooler version of the fish's **own body colour**, never a contrasting one.
- Body, fin and brightness differences stay but become a bit smaller, so fish look natural. Mutations of looks shrink to match. **Stats are untouched.**

**How it is built**
- `src/sim/genes.js`: add genes `eye`, `finSize`, `tailSize`, `belly` at the end of `GENES`. Keep the `mark` gene's five values and order but give 1–4 new meanings (`MARKS`, `MARK_NAMES`); `TINTS` become shades relative to the body. Update `LOOKS`, `features()` and `birthNote()`, e.g. "big eyes", "long fins", "soft stripes".
- **Existing fish:** `normalizeGenes()` accepts the shorter v25 gene lists and fills the new genes from the fish's id. Stats, family and other genes stay the same; old dots turn into soft shading on their own. Save version stays 3.
- `src/render/fishKit.js`: small shared settings next to `setEyeScale`: fin and tail size, and a shading step that `clipped()` runs once on the first body shape of each fish. Always reset after drawing, so rivals, Bella and decorations are unaffected.
- `src/render/fishArt.js`, `fishArt2.js`, `fishArt3.js`: scale fins and tails at their joints, where they already rotate, so they stay attached. About 30 drawing functions cover all 50 species. Species without a normal body shape (ribbon eel, leafy drifter, starlight ray, seahorse, jellyfish) get the step added by hand; where a trait can't be shown, the fish panel doesn't mention it.
- `src/render/geneArt.js`: `paintFish()` sets these and draws; the belly gets its own colour turn in `fishPalette()`. Remove `bodyMap`, `drawMarks` and the hidden-canvas measuring.
- Eye size multiplies with the bigger eyes of young fish (`renderer.js`, `minigameArt.js`, `portrait.js`).

## Part 2: Shark escape walls
In `src/minigames/runner.js` (`makeRow`) and `src/minigames/sharkEscape.js` (`fill`, `update`, `updateRows`):
- **Dash always ready:** when a full wall comes near, the dash recharges at once, whatever was dashed before. A dash started a little early lasts until the fish is through the wall.
- **More room:** about 50% more distance before a wall, so the right lane can be reached even from the far side.
- **Clear sign:** a glowing "Dash!" arrow in the breakable lane as the wall approaches. The first-run hint and `howTo` explain it.
- Look for the same kind of trap elsewhere: walls right after a turtle ride, a leap or a shark lunge, and drifting jellyfish.

## Checks
- **Fish:** extend `tests/family-gallery.html` to show each trait at both extremes and typical families for all 50 species. I look at every species: nothing may look like a rash, fins must stay attached, eyes must fit. Also check babies, shiny and sick fish, portraits, and that drawing 30 fish is no slower than in v25.
- **Tests** in `tests/tests.html`: replace the marking tests; new genes blend, mutate and stay within limits; a v25 save keeps its stats and family and gets the same new genes on every load. Make a `save-v25.json` fixture from the current code first.
- **Shark escape:** a test that dashes at the worst moment before thousands of walls, at every speed and with the lowest agility, and always gets through. Then autopilot runs on both routes, comparing distance and coins with v25.
- Run all tests, open the real app with a v25 save, and view the fish panel and a wall at phone and tablet width.
- Update `game-design.md`, and set version 26 in `sw.js` and `src/version.js`.

## Publishing
If everything passes: commit, push to `main` (which updates the website), and check that the live files match. `bella-export/` is left out. If something fails, I don't push and say why.

Breeding speed is not changed here.
