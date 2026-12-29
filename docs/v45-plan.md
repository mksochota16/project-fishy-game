# Version 45: stats at the top of the fish panel, and an update button

## Context
When you tap a fish, speed, agility and stamina are almost at the bottom of the panel, so you have to scroll to see them. Since inherited stats decide games, orders and breeding, the user wants the panel to start with the name and then the stats, visible straight away.

They also asked for a button in Settings that checks for a new version and reloads. Today the game looks for updates by itself and reloads at a quiet moment, but you can't see that or start it yourself.

## 1. Fish panel
Only `src/ui/fishPanel.js` (the order of the rows in the template) and `styles.css`:

1. **Name first:** the name moves to the very top, with rename, star and close. The picture sits under it on the left.
2. **Stats next to the picture:** speed, agility and stamina as bars **with their numbers**, reusing `statBarsHtml` from `src/data/stats.js`. This part doesn't scroll, so the stats are always visible. The + and − against the species average stay.
3. **Species, sex and rarity** become one short line under the name.
4. **The scrolling part, most important first:**
   - warnings, only when there are any: illness, wrong home
   - hunger, health, happiness, growth
   - friendship, tricks, personality, likes
   - special looks, treasure, then age, stage, size and home wishes

The action buttons at the bottom stay as they are, and no information is removed. If a stat can't be shown yet, the same text as now appears in its place.

## 2. "Check for updates" button
At the bottom of Settings, next to the version number (`src/ui/settings.js`, with the logic in `src/ui/install.js` beside the existing update code):

- **A tap** reads the newest `src/version.js` from the website, past every cache, and compares it with `APP_VERSION`. The answer appears on the spot, not as a pop-up:

| Result | What you see |
|---|---|
| Newer version | "Version 46 is ready" and an "Update now" button |
| Same version | "You have the newest version" and a small "Reload anyway" button, in case something looks wrong |
| No internet or no answer in 8 seconds | "Couldn't check. Are you online?" Nothing changes |

- **"Update now"** saves the game first (`saves.saveNow()`), fetches the new service worker, and reloads once it has taken over, or after 8 seconds at the latest. If saving fails, it doesn't reload and tells you.
- It never deletes your save, and it keeps the offline copy until the new one is there. `sw.js` leaves the check itself out of its cache.
- The existing automatic update stays, and the two can't reload twice.
- **Android app:** its files are built into the app, so it can't update this way. The button is hidden there.
- You will see this button once version 45 itself has arrived.

## Docs
A line in `game-design.md`, version 45 in `src/version.js` and `sw.js`, and a copy of this plan in `docs/v45-plan.md`.

## Verification
- **New test** in `tests/tests.html`: the order is name, stats, then the rest; stats are outside the scrolling part and show the right numbers; every row from before is still there; a sick fish and one in a wrong tank show their warning first.
- **Update button:** newer, same, older and unreadable version, offline, a slow answer, double taps, saving before the reload, no reload when saving fails, hidden in the Android app. Also once for real in the app: a test server changes from version 45 to 46 while the game is open, and after "Update now" the new version runs with the same save.
- **All existing tests** in four parallel parts. Balance isn't affected, so the simulator isn't needed.
- **Pictures** at 667×375, 844×390 and tablet size: an ordinary fish, a sick one, one with a long name and species, a shiny one with inherited looks, and the button in Settings. At least two rows must still be visible under the stats on the smallest screen.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
