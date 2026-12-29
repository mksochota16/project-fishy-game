# Version 46: every new tank costs more than the last

## Context
Every new tank costs 1,000 coins, however many you own, so tanks stop mattering as a goal once you earn well. The user wants each new tank to cost 1.5 times as much as the last one, and only 1.1 times as much after the 5th tank, so having many stays possible.

## Prices
The first tank you buy still costs 1,000 coins, and each one up to the 5th costs 1.5 times more. From the 6th on, each costs 1.1 times more. Prices are rounded to 50:

| Tank | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th | 9th | 10th |
|---|---|---|---|---|---|---|---|---|---|
| Coins | 1,000 | 1,500 | 2,250 | 3,400 | 3,700 | 4,100 | 4,500 | 4,950 | 5,450 |

- Further on: the 15th costs 8,750 and the 20th 14,100 coins.
- **Tanks you already own count.** With 4 tanks, your next one costs 3,400 coins. You keep everything you have and pay nothing extra for it.
- There is still no limit on the number of tanks, and no level is needed.
- Nothing else changes: room upgrades, equipment and helpers keep their prices.

## Changes
- `src/sim/tanks.js`: replace the fixed `TANK_PRICE` with `tankPrice(owned)`: 1,000 × 1.5 for each step up to the 5th tank, × 1.1 for each step after it, rounded to 50 only at the end. `nextTankOffer(state)` uses it. The shop, `buyTank()` in `src/sim/tank.js` and the simulator already read that offer, so they follow by themselves.
- `src/ui/homeDialog.js`: "Buy a new tank for it" and the version with equipment use `nextTankOffer(st).coins` in all three places, so the price shown is the price paid.
- `src/ui/shopTabs.js`: add "Each new tank costs more than the last." to the shop line.
- `game-design.md`, version 46 in `src/version.js` and `sw.js`, and a copy of this plan in `docs/v46-plan.md`.

## Verification
- **Tests** (`tests/tests.html`): the price list above, including the change after the 5th; every price higher than the last; the existing "always 1,000 coins" check becomes the price for 22 tanks; buying two tanks takes 1,000 and then 1,500 coins; one coin too few is refused; the home dialog shows and takes the same price, with and without equipment.
- **All tests** in four parallel parts.
- **Picture** of the shop's tank list at 667×375.

## Is it balanced?
I measure this with the balance simulator (`tests/economy-sim.html`), which plays the whole game up to level 50. Five runs with the new prices and five with version 45, in parallel, about a minute.

| Question | Balanced when |
|---|---|
| Does progress stay the same? | Level 50 after 25 to 35 hours, and on average at most 5% later than in version 45 |
| How long do you save for a tank? | 10 minutes to 2 hours of play for the 2nd to 10th tank, at the income of the level where a player can fill it |
| Is a tank worth its price? | A tank full of ordinary fish earns its price back within 4 hours, the limit already used for fish |
| Do tanks block other things? | No wait for coins over 2 hours, the limit the simulator already uses |

- The simulated player only buys a tank when all others are full, so it may own just a few. For later tanks I calculate the saving time from the coins per hour it earns at each level. I'll say which numbers are measured and which are calculated.
- The simulator's "no level over 1.5 h" check failed by chance in 1 of 5 runs in versions 43 and 44 alike, so I compare how often it fails in both versions.
- **You get the numbers either way.** If something isn't balanced, I tell you what and suggest other prices, and I don't publish until you decide.

## Publishing
If everything passes and the prices are balanced: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.

## Changed after the balance test
With the prices above, tanks took only 2 to 5 minutes of saving from level 25 on. The user chose: the first 4 bought tanks go up 1.5x, the next 3 double, then 1.1x.

| Tank | 2nd | 3rd | 4th | 5th | 6th | 7th | 8th | 9th | 10th | 20th |
|---|---|---|---|---|---|---|---|---|---|---|
| Coins | 1,000 | 1,500 | 2,250 | 3,400 | 6,750 | 13,500 | 27,000 | 29,700 | 32,650 | 84,750 |
