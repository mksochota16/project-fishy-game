# Version 33: at least four fish for every need

## Context
Versions 31 and 32 are live, but most special tanks suit only one or two fish, so a dark or fast tank stays nearly empty. The user wants at least 3, preferably 4, fish per need: suitable existing fish where they fit, new ones where they don't.

**The user's choices**
- Suitable older fish become **strict**: they really need the water and can die without it. Fish already owned get a warning and extra time.
- Besides icy, warm, dark, bright, strong current and deep water, **quiet tanks** and **hunters and stingers** also get 4 each. Still and cool water stay optional settings.
- A fish may count for two needs, but at least 2 per need have only that one.

## Who needs what
**Bold** = new (12 fish). *Italic* = older fish that become strict (8 fish).

| Need | Four fish |
|---|---|
| Icy | Frost Finner, Snow Crab Hopper, **Arctic Tuna** (L26), *Snowdrift Angel* (cool is fine too) |
| Warm | Sun Dancer (also bright), Lava Snapper, **Pepper Loach** (L22), *Phoenix Wrasse* |
| Dark | Glimmer Squid, Gulper Ghost (also deep), *Lantern Angler* (dim is fine too), *Abyss King* (also deep) |
| Bright | Sun Dancer (also warm), **Mirror Scaler** (L19), **Painted Parrotfish** (L29), *Solar Sunfloat* |
| Strong current | River Racer, **Storm Marlin** (L33), **Torrent Flyer** (L27, a flying fish), *Zebra Glider* |
| Deep | Gulper Ghost (also dark), **Dumbo Drifter** (L24, a small octopus), *Velvet Manta*, *Abyss King* (also dark) |
| Quiet, at most 6 fish | Ghost Glassfish, **Shy Jawfish** (L20, lives on the sand), **Paper Nautilus** (L31), *Leafy Drifter* |
| Hunters | Razor Piranha, Silver Barracuda, Reef Shark, **Sabre Pike** (L30, eats fish under 80% of its size) |
| Stingers (never kill) | Volt Eel, Stone Stinger, **Veil Stinger** (L25, a jellyfish with poison), **Thunder Ray** (L37, shocks) |

- The three new hunters and stingers get at least three friend species each, like the others:
  - Sabre Pike: Pebble Goby, Spotted Boxfish, Paddle Turtle.
  - Veil Stinger: Jelly Bell, Paddle Turtle, Shy Jawfish.
  - Thunder Ray: Ribbon Eel, Speckled Moray, Velvet Manta.
- Celestial Manta and Deep Leviathan stay safe everywhere, but like deep water (+6 happiness).
- The Fishdex grows from 64 to 76. New fish go last, so existing numbers stay.

## Protecting fish you already own
- **On the first start after the update**, one message lists your fish that now need special water or a quiet tank, which tank each is in, and what it needs.
- **Two hours of play as extra time** for every fish of the 8 older species you own at that moment, in any tank. During it they lose no health and keep growing, breeding and giving treasure. The time only runs while their tank is on screen.
- The fish panel's Home line shows the time left. Warnings repeat at 30 and 10 minutes.
- After that the normal rule applies: full health to dead in about 30 minutes of play, and recovery once the water is right.
- **Babies** that hatch in the wrong water get 10 minutes first. This matters for rare fish such as the Snowdrift Angel and Phoenix Wrasse, whose parents live in ordinary water.
- Starring doesn't protect against wrong water, as now.

## Other rules that change with this
- **Equipment unlocks at level 15** instead of 16, because the Zebra Glider is sold from level 15.
- The 8 strict older fish no longer come as lost babies, mystery eggs or pond catches, so no gift arrives in water that kills it.
- Shop cards, Fishdex, warnings, "Give this tank…" and "Buy a tank with the right equipment" work for them automatically, because they read the same `needs` data.
- The Tank tab lists which fish each setting suits, so the choice is easier.
- Lantern Angler and Leafy Drifter keep their happiness wishes. Old `likesEnv` entries that become needs are removed.

## How it is built
- **Data:** `src/data/species.js` gets the 12 fish and `needs` on the 8 older ones; `ENV_LEVEL` in `src/data/environment.js`. Prices follow fish of similar level, with a payback of 0.8 to 4 hours.
- **Art:** new `src/render/fishArt5.js`, same conventions and helpers as `fishArt4.js` (`fishKit.js`), registered in `fishArt.js`, with body boxes in `geneArt.js` so inherited stripes, eyes and fins work.
- **Extra time:** a saved `grace` value (seconds) per fish, counted down in `updateNeeds` (`src/sim/fish.js`). `wrongHome` in `src/sim/company.js` stays the single source of truth; a small helper decides whether it already hurts. A mark in the save makes sure extra time is given only once (`src/save/schema.js`), also for fish in stored tanks.
- **Gifts:** the filters in `src/sim/visitors.js` and `src/minigames/fishing.js` check `needs` as well as `picky`.
- **Message:** `src/ui/homeDialog.js`, shown after loading. Setting labels in `src/ui/shopTabs.js`.
- `game-design.md`, `README.md`, the Fishdex count and the version numbers are updated. The plan is copied to `docs/v33-plan.md`.

## Verification
- **Coverage test:** every need in the table has at least 4 fish, and at least 2 with only that need.
- **Right fish suffer:** all species checked in all 96 kinds of tank and with 1 to 30 tankmates. No species outside the table can die from its tank.
- **Extra time:** a version 32 save with all 8 older species, on screen and in stored tanks: nothing lost for two hours of play, then death in 25 to 35 minutes. Not granted again after reloading or importing. Newly bought fish get none; hatched ones get 10 minutes.
- **Friends** of the three new hunters and stingers are safe at every size; poison and shocks stop at 30% health.
- Saves from versions 25, 27, 30 and 32 open with all fish, coins and settings unchanged.
- **Pictures:** the 12 new fish as babies and adults, sad, with stripes, all colours and extreme genes; each in the big games; the update message, labels and panel on phone and tablet.
- **Balance and speed:** level 50 still in 25 to 35 hours, payback of every new fish, and 30 fish in the fullest tank within 2 ms per frame of an ordinary one.
- All tests in four parts at the same time.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and say why.
