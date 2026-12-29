# Version 30: fish panel with buttons that are always in reach

## Context
In the fish panel, the action buttons are spread through a long scrolling list, so on a phone you must scroll to pet, sell or pair a fish. The user wants the buttons fixed in the panel, with only the info scrolling. They chose: **all actions as small icon buttons**. (Version 29 is finished and live.)

## Changes

### Layout (`src/ui/fishPanel.js`, `styles.css`)
The panel gets three parts:
1. **Top, fixed:** portrait, name, rename, star, species and the close button.
2. **Middle, scrolls:** all the info (age, inherited traits, bars, friendship, tricks, stats, breeding status, treasure). A soft fade at the bottom edge shows there is more. Opening another fish starts at the top again.
3. **Bottom, fixed:** the actions, two rows of four, each an icon with a short label and, where it applies, the price.

| Row 1 | Pet | Partner | Train | Show off |
|---|---|---|---|---|
| **Row 2** | **Lesson** (price) | **Treat** (price) | **Move** | **Sell** (price) |

Only the fish panel changes. Shop, Settings and the other panels share the `.panel` style and must stay as they are.

### How the buttons behave
- **Fixed places:** a button that can't be used right now stays where it is, looks dimmed, and says why when tapped (for example "Needs friendship 3"). Today some buttons disappear instead. This reuses `lessonBlocked`, `treatBlocked`, `breedStatus` and `startPairing`, which already give reasons.
- **Hidden only when they make no sense yet:** Lesson before level 16, Treat before level 12, Move with only one tank, and Sell for fish that can't be sold, such as Bella. The rest close the gap.
- **Pet** shows the seconds left while it recharges.
- **Partner** shows how many partners are ready as a small number.
- **Sick fish:** a highlighted Medicine button takes the place of Show off until the fish is well. The explanation of the illness stays in the info.
- **Selling** still asks for confirmation.

### Connected parts
- `src/sim/breeding.js` (`panelRow`): the breeding status and hints stay in the info; its button moves to the fixed part and keeps the class `fp-pair`, because the breeding guide points at it.
- `src/ui/tutorial.js`: remove the scrolling to that button and update the guide's text.
- `src/sim/breeding.js` (`noPartnerDialog`): "Move to another tank" becomes the new button name, "Move".
- New small icons only where none fits (Lesson, Sell), in `src/ui/icons.js`.
- `game-design.md`: a v30 section. Version 30 in `sw.js` and `src/version.js`.

## Verification
- **New tests** in `tests/tests.html`: all buttons are outside the scrolling part; each one starts its action; unavailable ones give a reason; Medicine appears only for a sick fish; Bella has no Sell button; the breeding guide finds its button.
- **Pictures** at small phone (667×375), phone (844×390) and tablet (1024×768): a new player's fish, a level 50 fish with every button, a sick fish, and the info scrolled to the end. Check that labels and prices fit, buttons are at least 44 px high, and the info keeps at least 40% of the panel's height on the 844×390 phone.
- **Other panels:** pictures of Shop and Settings to confirm they look the same.
- **All tests** in four parts at the same time.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy of the commit, push to `main` (this updates the website), and check that the live files match. If something fails, I don't push and say why.
