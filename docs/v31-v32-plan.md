# Versions 31 and 32: hunters, picky fish and tanks with their own environment

## Context
The user wants fish that prefer, need or must have a separate tank. Sharks and piranhas can share a tank, but they eat other fish. The user also asked for new species and for tanks with different environments (colder, darker and so on). This gives the unlimited 1,000-coin tanks a real purpose. (Version 30 is finished and live.)

**The user's choices**
- Hunters attack **straight away**. **Starred fish and Bella** are never eaten.
- Tanks get **temperature, light, current and depth**, changed with **equipment bought per tank**.
- A special fish in the wrong environment **can die**, after about 30 minutes of play and with warnings first.
- Every hunter and dangerous fish leaves **its own species and some other species** alone.
- About ten existing rarer fish get mild wishes that only affect happiness.

It ships in two releases, so the hunters can be played sooner.

## Version 31: hunters, dangerous neighbours and company

### New fish
| Fish | Level | Behaviour |
|---|---|---|
| Razor Piranha | 16 | Eats fish smaller than itself. Three or more together eat fish of any size, except friends. |
| Volt Eel | 22 | Its shocks hurt tankmates (except friends), but never kill |
| Ghost Glassfish | 24 | Needs a quiet tank: at most 6 fish. Can die in a busier one. |
| Silver Barracuda | 26 | Eats small fish |
| Stone Stinger | 28 | Stonefish on the sand; poisons fish that come close (except friends), but never kills |
| Reef Shark | 34 | Eats anything smaller than itself |
| Emperor Arowana | 38 | Unhappy with company; alone it gives double treasure. Never dies from it. |

### Friends: who is always safe
Every hunter and dangerous fish has a few friend species it never attacks, shocks or poisons, whatever their size or number. Their rare variants count too (for example the Pearl Turtle).

| Fish | Its own kind and | Why |
|---|---|---|
| Razor Piranha | Pebble Goby, Spotted Boxfish, Paddle Turtle | Goby cleans its teeth; the other two are too hard to bite |
| Volt Eel | Ribbon Eel, Speckled Moray, Lantern Angler | Other eels and the angler don't mind its shocks |
| Silver Barracuda | Ember Wrasse, Sapphire Tang, Hammer Pup | The wrasse cleans it; the others swim along with it |
| Stone Stinger | Pebble Goby, Thorny Lionet, Paintbox Dragonet | Neighbours on the sand, and used to poison |
| Reef Shark | Ember Wrasse, Hammer Pup, Paddle Turtle, Velvet Manta | Wrasse cleans it, Hammer Pup is family, the others are too big or too hard |

Hunters are not automatically friends with each other: a Reef Shark eats a smaller piranha. The Fishdex, shop card and warning dialog list the friends ("Gets along with: ..."), and the fish panel shows "Among friends" when a tank is safe.

### Hunting rules
- The first attack comes about 5 seconds after a hunter meets fish it can eat, then about one every 20 seconds per hunter. Being well fed or having an auto-feeder doesn't stop it.
- Hunters never eat their own species, their friends, starred fish, Bella or eggs. Size is compared as the fish are now, so a baby shark can only eat smaller fish, and more as it grows.
- Hunting only happens in the tank on screen. It stops during games, decorating and open dialogs. After opening the game or switching tanks there are 20 seconds of peace.
- The look stays cartoonish: a quick chase, a gulp and bubbles, no blood. A message says who ate whom. Eaten fish are gone and pay nothing.
- Shocks and poison never take a fish below 30% health.

### Warnings
- **Buying or moving** a risky fish opens a dialog that names the fish in danger, judged by the hunter's adult size. Choices: put it in another suitable tank, buy a new tank for it (1,000 coins), put it here anyway, or cancel. The same dialog appears when moving a small fish in with a hunter.
- **Eggs:** hatched babies can be eaten too, so the pairing screen warns if a hunter that isn't their friend is in the tank.
- **Shop cards and the Fishdex** show a short label such as "Eats small fish" or "Wants to live alone". The fish panel gets a "Home" line that says what is right or wrong.

### Wishes of existing fish (happiness only, about ±8)
- Dislikes others of its kind: Fanfin Betta, Rainbow Fanfin.
- Prefers few neighbours: Speckled Moray, Lantern Angler, Abyss King, Deep Leviathan.
- Likes calm company, without very fast fish: Moon Disc, Leafy Drifter, Curly Seahorse.
- Wants at least one of its kind: Velvet Manta.

## Version 32: environments

### Settings and equipment (Shop → Tank, per tank, from level 16)
| Setting | Levels | Equipment | What you see |
|---|---|---|---|
| Temperature | icy, cool, **normal**, warm | Cooler 900, heater 900 | Frost and drifting ice / golden shimmer |
| Light | dark, dim, **normal**, bright | Light controls 500 | Dark tanks make glowing fish and decorations light up, also by day |
| Current | still, **gentle**, strong | Pump 700 | Plants bend, bubbles drift, fish swim against it |
| Depth | **shallow**, deep | Pressure system 1,500 | Dark blue water with falling "sea snow" |

Bold is how every tank starts, so today's tanks don't change. Once bought, you switch freely. Other fish never get hurt by a setting, but icy, dark, strong or deep water each makes them a little unhappy (about −6).

### New fish
| Fish | Level | Needs |
|---|---|---|
| Sun Dancer | 18 | Warm and bright |
| Frost Finner | 20 | Icy |
| River Racer | 23 | Strong current |
| Glimmer Squid | 25 | Dark or dim |
| Lava Snapper | 28 | Warm |
| Snow Crab Hopper | 30 | Icy; walks on the sand |
| Gulper Ghost | 36 | Dark and deep |

### In the wrong environment
- The fish gets sad, stops growing, breeding and giving treasure, and loses health: from full to dead in about 30 minutes of play. When the tank is right again, it recovers.
- Warnings: before buying or moving it, a sign above the fish, and messages at 60% and 30% health.
- Fish in other tanks are paused, so none die while you're elsewhere or the game is closed. **Starring doesn't protect against this**, only against hunters.
- The dialog also offers "Buy a tank with the right equipment" at the combined price.
- Some existing fish like a setting (happiness only): Lantern Angler dim light, Velvet Manta deep water, Snowdrift Angel cool water, Phoenix Wrasse warm water.

## How it is built
- **Data:** `src/data/species.js` gets `hunts`, `harms`, `friends`, `needs` and `wishes` fields; new `src/data/environment.js`. New fish follow #050 in the Fishdex, so existing numbers stay the same.
- **Rules:** new `src/sim/company.js` with pure functions (who can eat whom, what is wrong with a home, best tank for a fish) and a system for hunting, shocks and poison. It uses the existing `m.goal` steering in `src/sim/behaviour.js`. Happiness goes through `happinessParts`, health through `updateNeeds`.
- **Per tank:** `env` joins `TANK_KEYS` in `src/sim/tanks.js` and is checked in `src/save/schema.js`. Older saves get the defaults.
- **Drawing:** the 14 fish in new `src/render/fishArt4.js`, with body sizes in `geneArt.js` so inherited looks and stripes work. Environment effects in new `src/render/envArt.js`, drawn from kept images for speed; darkness reuses `src/sim/daynight.js`.
- **Screens:** `src/ui/shopTabs.js`, `fishPanel.js`, `collection.js`, and `choiceDialog` for warnings.
- **Kept out of surprises:** the new fish don't appear among pond catches, visitors or gifts.
- **Prices** follow existing fish of similar level, with a payback of 0.8 to 4 hours. Fishdex completion drops at first because there are 64 fish instead of 50; rewards already claimed stay.
- `game-design.md` and the version numbers are updated for each release.

## Verification (each release)
- **New tests:** who eats whom at every size; own kind, every friend species (also tiny ones, and next to three piranhas), starred fish, Bella and eggs are safe; no hunting during games or in other tanks; shocks stop at 30%; every warning appears and every choice in it works; wrong environments kill in 25 to 35 minutes and never the wrong fish; recovery; per-tank settings survive switching, saving and loading; v25, v27 and v30 saves open unchanged.
- **Nothing existing is at risk:** a simulated hour with all 50 current species together shows no losses.
- **Pictures:** all new fish as babies and adults, with stripes, all colours and extreme genes; portraits; each in the big games; every environment setting on phone and tablet; the dialogs, labels and fish panel.
- **Speed:** 30 fish in a dark, icy, deep tank with a strong current must stay within 2 ms per frame of a normal tank on this computer.
- **Balance:** level 50 still within 25 to 35 hours; payback of each new fish.
- All tests in four parts at the same time.

## Publishing
Each release: if everything passes, commit without `bella-export/`, test a clean copy, push to `main` (this updates the website), and check that the live files match. If something fails, I don't push and say why.
