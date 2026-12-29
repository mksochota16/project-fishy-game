# Versions 34 to 41: know your fish, breed for customers, living tanks and real trips

## Context
The user asked what else to add or improve. Many tanks and fast breeding give lots of fish, but there is no place to see them all, inherited looks and stats have little use outside games, special tanks look alike once set up, and four of the five trips are the same 60-second "find five things" picture. The user picked all of the parts below and wants them published in steps, "fish first".

| Version | Content |
|---|---|
| 34 (done) | Fish manager and family tree |
| 35 (done) | Customer orders |
| 36 (done) | Life in special tanks |
| 37 (done) | Fishing pond: deep-line fishing |
| 38 (done) | Shipwreck: explore the ship |
| 39 (done) | Coral garden: grow your own reef |
| 40 (done) | Kelp forest: maze |
| 41 (done) | Moon grotto: crystal light puzzles |

Each version is built, tested and published before the next one starts. This plan is copied to `docs/v34-v41-plan.md`, with progress ticked off there.

## 34. Fish manager and family tree
**Fish manager** (new "My fish" button in the menu, `src/ui/fishManager.js`)
- Every fish in every tank as a card: picture, name, tank, stats, marking, age, price and signs for hungry, ill, wrong water, ready to breed, starred.
- Sort by name, species, speed, agility, stamina, size, age, price or friendship. Filter by tank, species, sex, adult or young, marking and "needs help".
- Tapping a card opens the fish in its tank. "Select" mode ticks several to move or sell.
- **Selling is safe by default:** starred fish, the best buddy and Bella can't be ticked. The question shows the pictures, the total, and warnings about shiny, legendary or mythic fish and the last male or female of a species.
- **Moving** checks room first, and gives one combined warning about hunters, stingers and wrong water, using `joinRisks` (`src/sim/company.js`).
- Moving and selling must also work for fish in tanks that aren't on screen: `moveFishTo` (`src/sim/tanks.js`) and `sellFish` (`src/game.js`) are extended, not copied.

**Family tree** (button in the fish panel, `src/ui/familyTree.js`)
- Up to **five generations** back (at most 62 ancestors), plus living children. Slide sideways to go further back; tap a relative for its picture, stats and what it passed on.
- New `src/sim/family.js`: a small record per ancestor (species, name, sex, looks, genes, parents), stored once and shared by all descendants. Records no living fish needs within five generations are dropped, so saves don't keep growing.
- Fish sold or lost before this version can't be recovered: they show as a name when known, otherwise as "unknown".
- **Record holders:** fastest, nimblest, toughest, biggest, smallest, longest family line. Records stay after the fish is gone.

## 35. Customer orders
- New tab **Play → Orders**, from level 5. Three orders are always waiting, without a time limit. One can be swapped every 5 minutes. Data in `src/data/customers.js`, rules in `src/sim/orders.js`, screen in `src/ui/ordersTab.js`.
- An order asks for one to three things: species, stat, marking and its colour, number of stripes, size, fins or sex. Words come from `features` and `markText` in `src/sim/genes.js`, so an order says the same as the fish panel.
- Orders are only made for species the player can buy or already owns, and only for values that breeding can reach.
- Each order lists your matching fish in all tanks, best first. Starred fish, the best buddy and Bella are never suggested. Handing one over asks first; the fish leaves for good.
- **Pay:** 2 to 5 times the normal sale value, by difficulty, plus XP. It must always beat selling, but buying a shop fish and handing it straight over must not become a money machine. The simulator checks this.
- **Eight regulars** with their own drawing and taste (for example a captain who loves big striped fish). Deliveries fill up to five hearts; more hearts bring harder, better-paid orders. At five hearts each gives a decoration that can't be bought.
- **Dream order:** one at a time, needs several generations (for example speed 95 with gold stripes), for a very large reward including pearls. It never expires.
- **Letters:** some time after a delivery a customer writes, with a picture of your fish in its new home. The last 30 are kept.

## 36. Life in special tanks
- **Decorations:** about 18, three for each of icy, warm, dark, bright, fast and deep water (ice cave, glowing mushrooms, deep-sea vent, waterwheel and so on). Usable in every tank. Art in a new `src/render/decorArt3.js`.
- **Events,** one per kind of water, every 6 to 12 minutes in the tank on screen: northern lights, golden heat shimmer, glowing plankton, rainbow light, leaping contest, passing whale. Tapping gives a small reward. They follow the same "never during games or open panels" rule as `src/sim/visitors.js`.
- **Bottom dwellers:** tiny animals such as ice shrimp and tube worms move in after the water has suited them for a while. No care, no fish space, never eaten; they leave if the water changes and can return.
- **Happy-home bonus:** +15% treasure while a tank has special water, at least three fish, and every fish there needs or likes that water. Shown in the Tank tab and applied in `src/sim/treasures.js`, also for tanks not on screen.

## 37 to 41. The trips
All keep their game ids, unlock levels, records, first-visit prizes and daily tasks, so events such as `trip:done` and `fishing:caught` still fire. They build on `Adventure` (`src/minigames/adventure.js`). Pay follows the length of the trip, as in the other big games. Star limits and goals are set again; stars already earned stay.

- **37 Fishing pond:** steer the hook down past fish at different depths, hook one, then pull it up without snapping the line. Four rods reach four depths, each with its own fish. A catch book keeps record sizes. Caught fish can still join your tank; fish with special needs are never caught.
- **38 Shipwreck:** swim with your chosen fish through about 12 rooms, revealed bit by bit: keys, doors, chests, moving crates and a grumpy octopus. Rooms and treasures change between visits. Ten diary pages tell the captain's story and stay collected.
- **39 Coral garden:** your own reef that stays. Plant corals, care for them, combine colours into about 20 kinds, and see which of 12 wild animals move in. It grows in real time and never dies while you're away. No timer or stars to chase; it pays through what grows there. It gets its own save data.
- **40 Kelp forest:** lead your fish through a growing maze where currents open and close paths, and bring lost babies home. Mazes are random but always checked to be solvable; they get bigger with each success.
- **41 Moon grotto:** turn mirrors and crystals to guide moonbeams and wake glow creatures. 20 hand-made levels with stars, no time limit, and a hint after a while. A solver proves each level can be done.

## Shared rules
- Every new save field is optional and cleaned in `src/save/schema.js`; older saves open unchanged.
- Buttons and text must fit a landscape phone (844×390). The menu gets one more button, so its layout is checked at small sizes.
- `game-design.md`, `README.md`, tips and version numbers are updated with each version.

## Verification (each version)
- **Tests** in `tests/tests.html` for the new rules, and saves from versions 25, 27, 30, 32 and 33 open with all fish, coins and settings the same.
- **34:** no protected fish can ever be sold in bulk; moving between any two tanks loses nothing; trees are right after five generations of breeding and stay right after sales; the size of a save with 300 fish stays reasonable and is reported.
- **35:** thousands of random orders at every level are all possible to fulfil; no profit loop with shop fish.
- **36:** the bonus only counts when it should; the fullest tank stays within 2 ms per frame of today.
- **37 to 41:** autopilots (`src/dev/pilots.js`) play each trip hundreds of times: no crash, no dead end, sensible stars and pay. The coral garden is run through weeks of simulated time.
- **Balance:** the simulator still reaches level 50 in 25 to 35 hours. If orders or trips push it out of range, I lower their pay rather than change the rest of the game.
- **Pictures** of every new screen on phone and tablet. I can't test on a real phone; that part is yours.

## Publishing (each version)
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push, say why, and don't start the next version on top of it.
