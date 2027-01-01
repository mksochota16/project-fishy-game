# Versions 55 to 57: Hall of fame, Breeding helper, Bella's adventures

## Context
The user wants more goals to work towards. A perfect (100%) fish takes about 7 generations to breed, but today it only brings a higher price. The Hall of fame makes perfect fish a long-term goal, and the Breeding helper shows the way there. Bella's adventures add a small daily surprise. All three were chosen by the user from a list of ideas.

They are three separate versions, built in this order. Each is tested and published before the next one starts.

## Version 55: Hall of fame
- **Where:** a second tab in **Goals**, next to the goals. No new button on the main screen.
- **What you see:** a shelf with one place per species: a gold statue for each species you own or have owned at 100%, and a dark outline for the rest. Under each statue: the fish's name and the date. At the top: "7 of N species", and how many are left until the next big prize.
- **What counts:** any fish at 100%, from a hatched egg or already in any of your tanks when the update arrives. The statue stays when the fish is sold.
- **Prize per species,** claimed by tapping the statue:

| Rarity | Prize |
|---|---|
| Common | 300 coins, 3 pearls |
| Uncommon | 500 coins, 4 pearls |
| Rare | 900 coins, 6 pearls |
| Legendary | 2,000 coins, 12 pearls |
| Mythic | 4,000 coins, 20 pearls |

- **Every 10 species:** a big prize that grows each time: 2,000 coins and 15 pearls for the first ten, twice that for 20, three times for 30, and so on. Each also brings 2 portions of every stat food and of Love krill.
- **Fishdex:** a gold frame around species in the hall.
- **Bella** gets a statue too, but without a prize and without counting towards the tens, because she is always perfect.
- The contest goal that is already called "Hall of fame" is renamed "Trophy room".

**Changes**
- `src/sim/hall.js` (new): `checkHall(state)` uses `starValue()` and `allFish()`, and runs when a save loads and on `egg:hatched`. Also the prizes and claiming.
- `src/ui/collection.js`: show the hidden tab row, draw the hall, and include prizes in the badge. Statues are fish portraits from `drawPortrait()`, tinted gold on a stone base.
- `src/ui/fishdex.js` and `styles.css`: the gold frame. `src/data/achievements.js`: the new name.
- `src/save/schema.js`: new field `hall`, checked on loading. Old saves start without it and are filled in on loading.

## Version 56: Breeding helper
- **Where:** a "Best pairs" button in **My fish**.
- **How it works:** choose a species you have both sexes of, and a goal: stars, speed, agility or stamina. You see the **3 best pairs from all tanks**, each with both pictures, their tanks, and what the babies may be like (speed, agility, stamina and star value).
- **It doesn't pair them for you.** Tapping a fish opens its panel, switching tanks if needed. If a fish isn't ready, the reason is shown, such as "resting 12m".
- **Species missing from the hall** come first in the list and are marked with a small statue.
- **Only adults of the same species.** Mixed pairs are left out, because their babies can be either species. Love krill isn't counted, as in today's forecast.

**Changes**
- `src/sim/matchmaker.js` (new): `bestPairs(state, speciesId, goal)` scores pairs with the same maths as `babyForecast()` and `babyRange()`. Only the best 12 males and 12 females are compared in full, so it stays fast with hundreds of fish.
- `src/ui/matchDialog.js` (new) and the button in `src/ui/fishManager.js`. Reasons come from `breedStatus()` and `shortReason()`.

## Version 57: Bella's adventures
- **Once a day,** while you are looking at Bella's tank, she swims off the screen and comes back about 30 seconds later with a parcel. Tap it to open it. It waits for you if you close the game.
- **Presents:** coins (by level), a few pearls, 2 portions of a food, or medicine.
- **Souvenirs:** about every third trip she also brings one of **12 souvenirs**, such as a tennis ball, a sailor's cap or a postcard from the moon. Never one you already have, so the set takes about 5 weeks. The full set brings 5,000 coins and 50 pearls.
- **Where they are kept:** a shelf on Bella's page in the Fishdex.
- One trip a day, however many Bellas you have. Missed days aren't saved up, and nothing is lost. She doesn't leave during games, decorating, or while her panel is open.
- Players without Bella see nothing about this, so she stays a secret.

**Changes**
- `src/sim/bellaTrips.js` (new): the trip, the parcel and the presents. The day comes from `dayKey()` in `src/sim/daily.js`, and the movement uses `m.goal` like courtship does.
- `src/data/souvenirs.js` and `src/render/souvenirArt.js` (new), the shelf in `src/ui/fishdex.js`, and a saved field `bellaTrips`.

## Verification (for each version)
- **Tests in `tests/tests.html`:**
  - Hall: perfect fish in any tank count, also from old saves; each prize can be claimed once; statues stay after selling; damaged saves load; Bella doesn't count towards the tens.
  - Helper: results match a full comparison of all pairs; other tanks are included; no fish is paired with the same sex or itself; quick with 300 fish.
  - Bella: one trip a day; the parcel survives a reload; no souvenir twice; the set prize is paid once; nothing happens without Bella.
- **All tests** in six parallel parts, then again on a clean copy of the commit.
- **Economy simulator** for version 55, before and after, five runs each in parallel. Level 50 should still take 25 to 35 hours. If not, I adjust the prizes and show you the numbers before publishing.
- **Pictures** of each new screen at 667×375 and 844×390.

## Publishing
Each version gets its own number in `src/version.js` and `sw.js`, a section in `game-design.md` and a plan in `docs/`. If everything passes: commit without `bella-export/`, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
