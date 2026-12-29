# Bigger minigames: decisions and progress

The working plan for taking most minigames out of the tank. Decisions were made with the user game by game (December 2026); `game-design.md` has the player-facing summary. Update the progress list whenever something is finished.

## Progress
Order agreed with the user. "Built" means coded, tested and checked in screenshots, not yet playtested on a phone.
- [x] Bubble pop (small fix)
- [x] Fish says (small upgrade)
- [x] Shark escape
- [x] Tanks: double room, cheap and unlimited
- [x] Current rush
- [x] Swim tower: Sea to Stars
- [x] Hoop training: Splash Show
- [x] Catch the food: Big Gulp
- [x] Shell memory: pirate market
- [x] Reef match: Reef Rescue
- [x] Treasure dive: Abyss Expedition
- [x] Fish race: Reef Grand Prix
- [x] Feeding frenzy: The Salty Snail

## Later requests from the user (while building)
- **Bigger pay:** the updated, longer games get big earning buffs. Rule: `static pay = 3` (three times the star coins), and coins picked up on the way are paid for real through `coinBonus()`.
- **Room:** every fish capacity step is doubled: 10 / 14 / 18 / 24 / 30 per tank.
- **Tanks:** every extra tank costs 1,000 coins (no pearls), with no limit on how many and no level needed.
- **The reason:** fish breed so fast that it is hard to get attached to any of them. Breeding speed itself was not changed; ask before touching it.
- **Overnight run:** build as many of the games as possible one after another, without a playtest between them.

## Details chosen by Claude (check with the user)
- Shark escape: stars at 200 m, 400 m and the cave (600 m); one heart more than the short games; missions pay 20 coins + 10 XP, three a day; achievements at 300 and 650.
- XP needed per level is about 2.6 times higher (`XP_SCALE` 0.72 to 1.85), because twice the fish bring twice the XP. The whole game stays about 30 h.
- Current rush: stars at 250, 500 and 900 m; one heart more than the short games; a ride lasts 15 s.
- Sea to Stars: stars at 30, 70 and 130 m (space); a star is worth 8 coins, a squashed crab 3; crabs and storm clouds cost height, never the run; achievements at 60 and 130 m.
- Sea to Stars: used-up platforms come back after 3 s, and a fish that gains no height for 5 s is offered a helper bubble (closer and stronger each time), because about 1 climb in 6 could end up trapped.
- The Salty Snail: days of 90 s; target 60 tips on day 1, 10 more each day up to 150; three stars at 1.65 times the target; star coins count four times, because tips are only the score; food cooks in about 4 s and burns 6 s later; no hearts, an impatient guest just leaves; the day is saved in `dinerDay`.
- Reef Grand Prix: tracks open at levels 1, 6, 12 and 18, the Lagoon Cup at 10; tracks are the same every time, so they can be learned; stars by place (1st three, 2nd two, 3rd one); cup bonus 300, 180, 90 or 40 coins; rivals get quicker with your level and are partly matched to your fish; saved in `gp`. A cup win is counted on its card, there is no trophy decoration.
- Abyss Expedition: five zones, 187 m deep; stars at 80, 200 and 380; a third of the treasure's worth is paid as real coins; gear has three steps each (800, 2,500 and 7,000 coins); 12 relics; out of light, a turtle brings the fish home with a third of the treasure; a woken kraken takes half the bag; achievements at 250 and 600; saved in `abyss`.
- Reef Rescue: 20 levels in four places; stars by moves left (40% = three, 18% = two); every coin piece cleared is a real coin, plus one per move left (at most 12); fish powers charge with 30 pieces; saved in `reefStars`.
- Pirate market: ten rounds; new tricks in rounds 3 (ink), 4 (two pearls), 5 (hats) and 6 (fake moves); a round is worth 10 points plus 2 per round; at most three doubles in a row; stars at 40, 90 and 160; star coins count double, not triple, because rounds are short.
- Big Gulp: stars at 45, 90 and 150 cm; the giant treat turns up after 62 s and needs 80 cm; seas open at levels 1, 9 and 16, chosen from cards at the start.
- Splash Show: 75 s; stars at 150, 350 and 700; the swipe direction picks the trick (right roll, left twirl, up loop, down fin wave, tap wiggle dance), and a trick the fish does not know becomes a plain flip; landing mid-trick is the belly flop.
- Algae grows at the same pace for a full tank as before, although it holds twice the fish.

## How to check
- `python3 tools/devserver.py 8765`, then `tests/tests.html`, `tests/games-gallery.html?game=shark`, `tests/economy-sim.html`.
- `/?fresh&level=30&spawn=stripe_dart&minigame=<id>:<seconds>&mgDemo=1` plays a game by itself.
- Headless: `gjs tools/wkshot.js URL OUT.png 844 390 6 "JS to print"`.

## Constraints
- Landscape phone play, touch controls, canvas art drawn in code.
- Fish art is side view only (`drawFishAt` in `src/render/minigameArt.js`), so games use a side view.
- Outside-the-tank games use `static scene = true` (see `src/minigames/currentRush.js`).
- Keep game ids (`shark`, `rush`, ...) so saves, achievements and daily tasks still work. Recheck score thresholds and score-based achievements when scoring changes.

## Decisions

### 1. Shark escape (`src/minigames/sharkEscape.js`): REBUILD (decided)
- Side-view chase in three lanes, shark behind on the left. Swipe up/down = lane, right = dash through breakables, left = brake. Bumps let the shark catch up; clean swimming pulls ahead.
- A run lasts about 90 s and ends at a safe cave.
- Places: reef, shipwreck, kelp forest, volcano vents, sunken city, each with its own obstacles.
- Power-ups: coin magnet, bubble shield, invincible turtle ride.
- Big moments: shark lunges across a lane after a "!" warning; leaps out of the water over boats.
- Run missions, e.g. "dash through 5 clams".
- Stats: speed = pulling away, agility = lane switching, stamina = bumps survived.
- Build details are in section D below.

### 2. Current rush (`src/minigames/currentRush.js`): UPGRADE (decided)
- Jetpack style, one finger: hold to rise on a bubble jet, release to sink.
- Hazards: electric eels between posts, spinning mines, torpedo swordfish with a warning. Coins in patterns (hearts, arrows, fish).
- Endless: speeds up until hearts run out; a flag marks the best distance. Set `duration = 0`.
- Rides, each absorbing one hit: submarine (bubbles clear hazards), manta ray (smooth waves), seahorse (hops).
- Stats: speed = jet strength, agility = change of direction, stamina = hearts.

### 3. Swim tower (`src/minigames/swimTower.js`): UPGRADE to "Sea to Stars" (decided)
- Keep the bouncing, hold-to-steer and wrap-around sides; still endless.
- Places by height (starting values): deep sea 0-40 m, surface and harbour 40-80 m, sky 80-130 m, space 130 m+. Each has its own platforms. Fish wears a water-bubble helmet above the surface.
- Boosters: bubble rocket, spring shell, whale spout (about 20 m).
- Trouble: grumpy crabs (squash from above for a bonus), wind gusts, storm clouds.
- Coins and stars on risky side routes; flag at the best height.
- Follow-up: recheck stars (20/45/80 m), "Climb n m" achievements (25/50) and the daily task, since boosters make climbing faster.

### 4. Treasure dive (`src/minigames/treasureDive.js`): UPGRADE to "Abyss Expedition" (decided)
- Keep the core: deeper = better loot, but you must get back up to bank it. One longer dive per run, no 75 s timer (`duration = 0`).
- A fading lantern replaces air; glowing plankton tops it up. Stamina = lantern life, speed = swimming.
- Zones: sunny reef, sunken galleon, crystal caves, lost temple, abyss; each with its own treasure and creatures.
- Permanent gear bought with coins: brighter lantern, bigger bag, faster fins. New save field.
- Relic collection on a display shelf. New save field.
- Side caves and locked chests with hidden keys.
- Sleeping kraken guards the best treasure; fast swimming wakes it.
- Follow-up: "Pearl diver" achievements (100/250) and stars (50/130/230) need new targets; gear prices go through the economy simulator; old saves must load with empty gear and relics.

### 5. Fish race (`src/minigames/race.js`): REBUILD as "Reef Grand Prix" (decided)
- Kart-style side-view race on scrolling tracks (about 60 s): drag up/down to steer; ramps, tunnels, currents, shortcuts. The green-ring tap stays for the boost start and boost rings.
- Quick single races from level 1; three-race cups with points and a trophy unlock later. First races must be gentle.
- Items from bubbles, used by rivals too: ink cloud, bubble trap, speed shrimp, shield shell.
- Named returning rivals with their own racing styles.
- Tracks: Coral Coast, Wreck Rally, Kelp Slalom, Volcano Dash, unlocked over time.
- Best-time ghost per track. New save field; keep recordings small.
- Keep the `race:finished` event and the `races` / `raceWins` stats.

### 6. Hoop training (`src/minigames/hoops.js`): REBUILD as "Splash Show" (decided)
- One water stadium. Drag down to dive, flick up to launch (deeper = higher), swipe in the air to do tricks the fish knows, thread hoops, land nose first; a belly flop breaks the combo.
- Cheer meter: rewards variety, repeats bore the crowd.
- Special hoops: moving, cartoon fire, small bonus hoops.
- Two stars teaches the next trick via `learnNext` (`src/sim/tricks.js`); friendship and slot rules unchanged. Fish with no tricks need a basic jump so they can still reach two stars.
- Not included: duo finale, bigger stadiums.
- Follow-up: update the `hoops` autoplay in `src/main.js` (uses `g.rings`) and the "Train" button text if needed.

### 7. Catch the food (`src/minigames/catchFood.js`): REBUILD as "Big Gulp" (decided)
- Free-roaming eat-and-grow: drag to steer, start tiny, eat smaller things, avoid bigger ones; camera zooms out with growth. About 90 s, final size is the score.
- One bite from a bigger fish ends the run. So: clear size cues (danger outline), a short safe start, and rewards for the size reached.
- Swallowed fish pop back out in a bubble (friendly tone). Treats still feed the real fish a little.
- Gulp frenzy: double growth and a food magnet for a few seconds.
- Several seas, unlocked over time: coral bay, picnic lake, icy sea.
- Boss snack at the end, only edible if big enough.
- Special snacks: chilli (speed), mint (freezes others), balloon sweet (float).

### 8. Light chase (`src/minigames/lightChase.js`): LEAVE AS IT IS (decided)

### 9. Bubble pop (`src/minigames/bubblePop.js`): SMALL FIX, stays in the tank (decided)
- Make the beat audible (play a sound on each beat in `update`; see `src/audio/hookup.js`) and keep the background music from clashing with it.
- Fairer timing: `PERFECT` is a fixed 0.2 s either side (50% of the beat at the start, 80% at the end). Scale it with `beatLen`, about 12% either side.
- Recheck star scores (20/45/75) afterwards.

### 10. Glass cleaning (`src/minigames/glassClean.js`): LEAVE AS IT IS (decided)

### 11. Shell memory (`src/minigames/shellMemory.js`): UPGRADE to the pirate market (decided)
- New scene: a lantern-lit pirate market; the opponent is a sly octopus, Captain Inkbeard, who reacts to wins and losses. Reuse the existing shuffle code.
- Shuffle tricks, introduced one at a time: two pearls, ink puff, hat swaps, fake shuffle.
- Double or stop after a correct guess: points only, never coins. Recheck stars (2/4/7), since the score is no longer just rounds won.
- Not included: peek helper.

### 12. Fish says (`src/minigames/fishSays.js`): SMALL UPGRADE, stays in the tank (decided)
- Own voices: each of the four spots plays its own note (today every flash emits the same `minigame:tick`).
- Little moves: hop, spin, puff or wiggle when a fish lights up.
- Not included: second chance, twist rounds.

### 13. Feeding frenzy (`src/minigames/feedingFrenzy.js`): REBUILD as a reef diner, "The Salty Snail" (decided)
- A diner in a sunken ship; your fish is the waiter (`solo = true`, and no longer needs two fish). Days of about 90 s, each with a target; new dishes and customers arrive day by day. New save field for the current day.
- Cooking steps: combine ingredients; a volcano grill that can burn food.
- Customer habits: impatient crab who tips well, patient turtle, swelling pufferfish that blocks a table, octopus with an eight-item order.
- Special visitors: food critic, birthday party, a shark who only wants salad.
- Not included: diner upgrades. Tips are just the day's score.

### 14. Reef match (`src/minigames/reefMatch.js`): UPGRADE to "Reef Rescue" (decided)
- Levels on a map: each brings a faded patch of reef back to life. About 20 moves per level, no clock (`duration = 0`). New save field for level stars.
- Special pieces: four in a row = swordfish (clears a line), L/T = pufferfish (bursts an area), five = rainbow pearl (clears one kind).
- Goals and obstacles: collect targets, trapped baby turtles, seaweed, ice.
- Fish powers charged by matches: fast fish clear a row, big fish smash an area, rare fish shuffle in your favour.
- Reuse `findMatches`, `collapse`, `hasMove`, `newBoard`; keep the `reef:matched` event and `reefs` stat. Not included: a timed mode.

### Trips (Fishing pond and the four visits): LEAVE FOR NOW (decided)
