# Version 42: playtest fixes (joystick, sponge, pay, growth, algae, settings wheel, helpers per tank)

## Context
The user playtested a version from before the latest changes and sent six points, then a seventh: a snail bought for one tank appeared in both. This plan covers all seven in one version. The earlier plan (versions 34 to 41) is finished and live.

The user's choices:
- The joystick appears under the thumb.
- It is used in Big Gulp, Abyss Expedition, Shipwreck, Kelp forest, Reef Grand Prix and Splash Show. **Fishing pond and Light chase keep dragging.**
- The 15% cut covers all games and trips.
- Scrubbing with the sponge gives fun as the green disappears.
- Helpers belong to one tank. Those already owned stay in the tank that was open at the last save. They can't be moved, and cost the same in every tank.

## 1. Joystick
- **New `src/minigames/joystick.js`:** touch the left half and the joystick appears there. It gives a direction and strength from 0 to 1. A faint one in the bottom left corner shows where to start. If the thumb slides too far, the joystick follows.
- **Two thumbs at once:** `bindInput` in `src/game.js` follows only one finger during games. It will follow each finger by its `pointerId`, and `src/minigames/manager.js` sends the first left-half touch to the joystick and all others to the game.
- Games switch it on with `static joystick = true`. It is off in menus, shops and perk choices, where the whole screen takes taps.

| Game | Left thumb | Right thumb |
|---|---|---|
| Big Gulp, Shipwreck, Kelp forest | swim | – |
| Abyss Expedition | swim | toy fish button |
| Reef Grand Prix | steer up and down | start light, boost rings, items |
| Splash Show | pull down to dive, sideways to aim, let go to leap | – |

- In Splash Show, swipes and taps in the air still do tricks anywhere on the screen.
- Fish speed and turning stay as they are. "How to play" texts change from "drag" to "joystick".
- The autopilots in `src/dev/pilots.js` steer with the joystick too, so the tests check the new controls.

## 2. 15% fewer coins from games and trips
- One number, `GAME_PAY = 0.85` in `src/data/economy.js`, used by `payout` in `manager.js` (star coins and coins picked up).
- Also applied to coins that skip `payout`: the coral garden, and coins for releasing a fish at the pond.
- The results card shows the amounts really paid.
- Contests, orders, medals and treasure from fish stay the same.

## 3. Algae in games
- **Cause:** the old trips were not marked as full-screen, so the tank's algae was drawn over them. The new trips fixed that, but the three games played inside the tank (Light chase, Bubble pop, Fish says) still show it.
- **Fix:** no algae is drawn in any game, and the tank does not get dirtier while you play one.
- Cleanliness is already saved per tank. What is still shared is the "glass is turning green" warning, which becomes per tank. New tests cover switching between a dirty and a clean tank.

## 4. Sponge instead of the cleaning game
- Remove `src/minigames/glassClean.js` and its card, icon and demo code. Old records in saves do no harm. The "three stars in every game" achievement needs 13 games instead of 14 (`GAME_COUNT`).
- **Bag:** a new first row, "Sponge", free and always there, with a "Use" button, built like the food rows in `src/ui/foodBag.js`. On clean glass it says "The glass is sparkling clean".
- **New `src/sim/sponge.js`:** a tank tool (`setTool('sponge')`). Rub algae and it disappears under the sponge, with foam and squeaks. Cleanliness rises at once, so stopping halfway keeps what you did. A "Done" button, opening a panel, switching tanks or starting a game puts the sponge away. It also puts itself away when the glass is clean.
- **Happiness:** fish gather to watch and get fun in proportion to the algae removed, up to 36 for a fully green tank (as much as a two-star game). No coins, stars or timer. Clean glass also lifts their mood, as now.
- Snails work as before. Warnings and tips point to the sponge in the Bag.

## 5. Growing up takes 20% longer
- All `growthMin` values in `src/data/species.js` × 1.2: 6 to 24 minutes of play instead of 5 to 20.
- Young fish you already have keep their progress; only the rest takes longer. Growth food keeps its effect.

## 6. Settings wheel
- `ICONS.gear` in `src/ui/icons.js` is drawn unevenly. I redraw it with eight equal teeth and a round hole, and check it at its real size and enlarged.

## 7. Helpers belong to one tank
- **Cause:** helpers are saved once for the whole game (`state.helpers`), so all of them (creatures, machines and gadgets) follow you to every tank.
- **Fix:** `helpers` joins `TANK_KEYS` in `src/sim/tanks.js`, so it is stored and swapped with each tank, like cleanliness. That covers upgrades, number of snails, on/off switches and options. New tanks start without helpers.
- **Older saves** (`src/save/schema.js`): the tank that was open keeps all helpers with their upgrades; the other tanks start with none. A one-time note explains this and names the tank.
- **Switching tanks** (`src/sim/helpers.js`): snails, crab, shrimp, octopus, nurse, feeder and bubble rings start fresh, so nothing carries over from the last tank.
- **Shop, Helpers tab** (`src/ui/shopTabs.js`): shows which tank you are buying for and says that helpers stay there. Texts that say helpers follow you are corrected.
- The "different helpers" achievements count each kind once across all tanks. Achievements already earned stay.

## Docs
`game-design.md`, tips, texts and the version number (42 in `src/version.js` and `sw.js`). This plan is copied to `docs/v42-plan.md`.

## Verification
- **Tests** (`tests/tests.html`):
  - joystick: direction, strength, letting go, and two fingers at once
  - sponge: cleaning halfway and fully, fun only for algae removed, nothing to gain on clean glass
  - algae: separate per tank, never drawn in games
  - pay: exactly 85% in games, trips and the coral garden; contests and medals unchanged
  - helpers: a snail bought in one tank is missing in the other and still there when you return; upgrades, switches and options are separate; an older save keeps its helpers only in the open tank
  - growth: all times 20% longer; older saves open unchanged
- **Autopilots** play all six joystick games many times. Results must stay close to today's; otherwise I adjust the steering.
- **Balance simulator** (`tests/sim/bot.js`) with the lower pay, slower growth, the sponge and helpers bought for each tank: level 50 must stay within 25 to 35 hours. If it doesn't, I stop and tell you instead of changing other prices.
- **Pictures** on phone (844×390 and 667×375) and tablet: all six games with the joystick, the sponge, the Bag, the settings wheel, the Helpers tab, and two tanks with different helpers.
- I can't test on a real phone, so how the joystick feels is for you to judge.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
