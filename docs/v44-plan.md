# Version 44: a bell for news instead of pop-ups, and slower growing

## Context
Version 43 made messages come one at a time, but the user still finds them too many: a line of single pop-ups lasts even longer. They suggested a bell next to the settings wheel that opens a list. The game has about 130 places that show a message, and nearly all pop up. Their choices:
- **Only danger pops up by itself.** Everything else goes silently to the list.
- **Answers to taps appear only when needed:** something didn't work, or the player asked for information. Successes stay quiet.
- **Tapping a message leads to the right place.**

They then added: fish should grow 1.3 times slower again, both from baby to juvenile and from juvenile to adult.

## 1. Every message gets a kind
`toasts.show(text, { kind })` in `src/ui/toasts.js`. **Without a kind, a message goes to the bell,** so a forgotten or future one can never pop up by accident.

| Kind | Where it shows | Examples |
|---|---|---|
| `news` (default) | bell only | hungry, grown, hatched, laid eggs, unwell, new level, new in the shop, quests, goals, daily tasks, letters, visitors, tips, records, "tank is full, egg waiting" |
| `danger` | pops up and stays in the bell | starving, wrong tank, eaten, died, save could not be read |
| `answer` | short pop-up only | "Not enough coins", "This tank is full", level and mood info, "Tap a partner for…", "Save file exported" |
| `quiet` | nowhere | sold, bought, upgraded, moved, treat given, theme changed, photo taken |

- I go through all the places one by one. A success that tells you something you can't see becomes news, for example "Stored with your decorations" or a customer's present.
- Pop-ups still come one at a time. During games only danger shows. Lines waiting for the end of a game are no longer needed, so that code goes.
- An answer replaces the previous answer at once, so quick taps never build a line.

## 2. The bell
- **New `src/ui/news.js`,** built on `SidePanel` like the Shop. The button uses the `corner-btn` style, sits left of the settings wheel and hides in the same modes. `src/ui/uiZones.js` includes it, so fish avoid it too.
- A small number shows unread messages ("9+" at most). It turns red if one is about danger. No sound or shaking.
- **The list:** newest first, with icon, text, tank name if you have several, and "5 min ago". Unread ones are highlighted and count as read once the list has been open. A "Clear all" button is at the top.
- **Similar messages share one line,** using `joinSimilar`: "3 fish are getting hungry" is updated instead of adding three lines.
- **Solved things disappear:** a hunger message goes when the fish has eaten, an illness message when it is cured, a visitor when they leave, a task when it is claimed.
- The list is saved (`state.news`, at most 40, nothing older than 3 days), checked when loading in `src/save/schema.js`, and kept when you switch tanks. Existing saves start with an empty list.

## 3. Tapping a message
Messages can carry a target, `go`:
- **a fish:** selects it and opens its panel. If it lives in another tank, the game asks "Go to Tank 2?" first and uses `game.switchTank`. A joined message about several fish opens My fish.
- **a panel or tab:** Shop, Goals, Play → Quests, Daily or Orders, Fishdex, Decorate.
- Messages without a target, such as tips, are only for reading. If the fish is gone, the line has no arrow.

## 4. Growing up takes 1.3 times longer
- `growthMin` of every species in `src/data/species.js` × 1.3. Both steps get longer, because a baby becomes a juvenile at 30% of that time:

| | Now | New |
|---|---|---|
| Fastest species, baby to adult | 6 min | 7.8 min |
| Slowest species, baby to adult | 24 min | 31.2 min |
| Of that, baby to juvenile | 1.8 to 7.2 min | 2.3 to 9.4 min |

- These are minutes of play. Young fish you already have keep their progress, and only the rest takes longer. The growth boost from food still works.
- The times in the shop and Fishdex change by themselves.

## What stays
- Windows that need a decision ("Sell this fish?"), game results, the welcome-back summary and the tutorial.
- Words inside games ("Gulp!", "+5"), the hint under the game bar, and the red dots on the buttons.

## Docs
`game-design.md`, version 44 in `src/version.js` and `sw.js`, and a copy of this plan in `docs/v44-plan.md`.

## Verification
- **New tests** in `tests/tests.html`:
  - every kind lands in the right place, and a message without a kind never pops up
  - a source check that every `toasts.show` with danger wording is marked as danger, so none is lost silently
  - joining, solved messages disappearing, unread number, limits of 40 messages and 3 days, saving and loading, damaged lists, older saves
  - every target: fish here, in another tank or gone, and each panel
- **Before and after:** the same 30 minutes of simulated play with 15 fish, counting pop-ups. The goal is zero without danger.
- **Growing:** every species takes exactly 1.3 times as long in both steps, and a half-grown fish from an older save keeps its progress.
- **All existing tests** in four parallel parts, and the balance simulator (level 50 in 25 to 35 hours; slower growing also means slower sales, so if it falls outside, I stop and tell you). The version 43 message tests are rewritten to match the new rules.
- **Real touches** in the app: open the bell, tap a hungry fish in another tank, clear the list.
- **Pictures** at 844×390, 667×375 and tablet size, also with a long tank name in the top bar, so the bell never covers it.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
