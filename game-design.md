# Game Design — Cartoon Aquarium (confirmed)

> This document is the source of truth. It overrides `project-idea.md` wherever they disagree.

## Confirmed decisions

### Platform & presentation
- **Browser game played mainly on phones**, in **landscape** orientation, with touch controls. It should be easy to wrap as an Android APK later (e.g. with Capacitor). Saves go to local storage.
- **Art drawn in code**: hand-made vector art for fish, plants and decor, and every species gets its own silhouette.
- **Visual reference:** `reference-idea-image.jpg`. Key traits to match: flat vector style with no outlines; cyan-to-turquoise water that gets lighter toward the top, with soft wavy light bands near the surface and faint darker cloud shapes deeper down; a beige sandy floor with subtle cracks and small green starfish/leaf accents; lavender-purple rocks and pebbles; swaying seaweed in green, olive and rust-red; orange branching coral, a pink sea anemone, pink tube coral, a purple brain coral, small orange sponges; columns of light-blue bubbles with highlights; and small round fish with large white eyes, black pupils, dots or stripes, and contrasting fins.
- **One aquarium** that grows through upgrades. Menus open as sheets over the tank, so the fish always stay visible.

### Fish
- **About 16 species**: 12 sold in the shop and about 4 rare ones you can only get by breeding.
- Rarity tiers: common, uncommon, rare, legendary.
- **Growth from baby to adult takes about 1 hour (common) to about 24 hours (rare).** It only advances **while the game is open**.
- No death from old age. Adults live forever if they are cared for.
- Each fish is **male or female**.

### Feeding & needs (changed from spec)
- **Hunger only grows while the game is open.** A fish gets hungry about 10 minutes of play time after eating and is starving at about 15 minutes; a starving fish dies after about 1.5 hours of play time. Each fish varies a little, and bigger fish get hungry and starve faster.
- If a fish starves during play, its health drops and it looks sad, slow and pale, and it stops producing treasures and breeding. It **can die** if left starving for about 1.5 hours of play time.
- **Basic flakes are free and unlimited.** Premium foods are bought in packs and give bonuses such as faster growth, a breeding boost or extra treasure.

### Breeding
- **Started by the player.** A healthy, well-fed adult male and female of the same species each show a heart. The player taps the two to pair them. Eggs then appear on the sand and hatch into babies.
- Eggs only develop **while the game is open**.
- Each fish has a breeding cooldown, and this cooldown keeps ticking while the game is closed.
- **Rare colour variants:** a hatchling has a small chance of a shiny or alternate pattern, which is worth more.
- **Breeding-only species:** certain pairs or conditions have a chance to hatch one of the 4 rare species.

### Offline progression (changed from spec)
- **Advances while the game is closed:** treasure production (with a cap) and breeding cooldowns. Both are worked out from saved timestamps compared with the current system time.
- **Young fish grow a part** of what they have left (since v50, see below).
- **Paused while the game is closed:** hunger, health and egg development.
- A welcome-back summary shows what piled up while you were away.

### Economy
- **Coins** are the main currency, and **pearls** are a rarer one. Both are earned only in the game, with no real money.
- Pearls come from: drops by certain species, level-ups and milestones, and selling rare variants.
- Adult fish drop coins, and some species also drop special treasures (shells, pearls, gems). You tap to collect them and sell them from the inventory.
- **Selling a fish:** the price depends on species, growth stage, rarity and variant. A confirmation dialog appears every time, so one accidental tap can't sell a fish.

### Decorations & upgrades
- **Decorate mode:** drag items freely along the seabed, flip them, or remove them. Categories: plants, corals, rocks, shells, structures and caves.
- **Upgrades:** fish capacity, decoration capacity, tank backgrounds and themes, and an auto-feeder that drops basic food while you play.

### Progression & long-term
- **About 30 levels, roughly 3–4 weeks of casual play.** Each level or two unlocks something new: a species, a decoration, a food, an upgrade or a theme.
- XP comes from buying fish, feeding, breeding, discovering species, collecting treasures, milestones and decorating.
- **Collection catalogue** shows every species as owned, discovered, locked, buyable or breeding-only. There are also achievements and milestones.
- Notifications are friendly toasts and icons over fish (hungry, ready to breed, grown up). Nothing pushy, and no push notifications.

### Start & tutorial
- **Start with 1 baby fish of a common species and a nearly empty tank** (one or two plants), plus some coins. The second fish of the opposite sex has to be bought, which leads into breeding.
- **Guided tutorial you can skip**, with a friendly speech bubble. It covers: select a fish, inspect it, feed it, open the shop, buy a fish, collect a treasure, and use decorate mode.

### Audio
- Sound effects and ambient bubble sounds, plus relaxing background music made in code. Each can be turned on or off in Settings.

### Saving & persistence (must work reliably on Safari/iOS)
- **Installable app (PWA):** includes a web app manifest and a service worker so the game works offline. It gently asks the player to use "Add to Home Screen". Installed web apps are exempt from Safari's 7-day storage wipe.
- **Two copies of the save:** the main save lives in IndexedDB, with a mirror copy in localStorage. On startup the game asks the browser for persistent storage (`navigator.storage.persist()`). When loading, it uses whichever copy is newest and valid.
- **When it saves:** after every key action (buying, selling, breeding, collecting, decorating), every ~10 s, and when the app is hidden or closed (`visibilitychange` / `pagehide`). It saves on `pagehide` because Safari doesn't reliably fire `beforeunload`.
- **One aquarium save plus a few rolling automatic backups** (e.g. the last 3, made at most once an hour). They can be restored from Settings.
- **Export:** downloads a versioned `.json` save file. On iOS it saves through the share sheet or the Files app.
- **Import:** pick a file, then the game checks it (format, version, and that it isn't corrupted), upgrades older save formats, and shows a preview (level, fish count, coins, save date). It asks for confirmation, and it automatically backs up the current save before overwriting it.
- **Backup reminders:** a friendly reminder every few days to export a backup. Settings shows the date of the last export.
- **Clock safety:** if the device clock has moved backwards, the game ignores that negative time and doesn't break.
- No cloud save for now.

### Kept from the spec as written
All other spec content stays the same: the visual style rules, the swimming behaviour (natural, two-way movement that is attracted to food), the info panel fields, the shop tiles, the navigation items, the "no dead buttons" rule, and the quality bar.



## 2.0 expansion (confirmed December 2026)

The user confirmed these additions in three rounds of questions. Where they differ from the sections above, these win.

### Happiness (0–100 per fish; tank average shown in the top bar)
- **Target and drift.** Happiness moves toward a target at about 1 point per play-minute. The target is 50 plus:
  - **care:** hungry −10, starving −30, sick −20, healthy and fed +10
  - **play:** a per-fish `fun` meter, 0–100, adds up to +25. Minigames and petting fill it; it drains to 0 over about 2 h of play.
  - **comfort:**
    - decorations vs. capacity: up to +8
    - a favourite decoration in the tank: +6
    - crowded (over 85% of capacity): −10
    - algae: 0 to −20
  - **social and personality:** schooling species with 3+ of their kind +10, alone −10; personality modifiers below.
- **Personalities** (random per fish; each species has a weighted range shown in the Fishdex):
  - playful: fun drains 1.5× faster, minigames give 1.5× more
  - shy: needs a hiding spot (cave, plants, rocks) +8, dislikes crowding at 2×
  - greedy: hunger penalties are 1.5×, premium food gives +fun
  - lazy: fun drains at 0.5×
  - social: +1 per other fish, up to +10
  - curious: +8 for 30 min after decorations change or a theme switch
  - Each fish also has 1–2 **likes** (a decoration type or a food).
- **Effects:**
  - **happiness 70 and up:** treasures come 25% faster with a better chance of rarer kinds; playful idle behaviour (flips, sparkles).
  - **80 and up:** +1 egg and ×1.5 shiny and rare-fish chance.
  - **below 35:** no breeding, treasures 50% slower, sulks near decorations.
- **Friendship (levels 1–5 per fish):**
  - Points come from time spent at happiness 60+ and from minigames.
  - Level 3 unlocks a trick slot. Level 5 is "Best friend": +25% treasure value and a heart badge.
  - Friendship never drops.
- **Cleanliness (tank, 100 → 0):** drops over about 3 h of play, faster with more fish. It shows as green algae spots and a tint. It feeds into happiness and the risk of illness.

### Minigames: a new "Play" panel (tabs: Games · Daily · Contests)
Each game lasts 30–90 s on the live tank. Rewards: fun and friendship for the fish involved, plus small coins and XP. Playing the same game again within 10 min gives less.
1. **Light chase:** drag a glowing dot and fish chase it. Points when fish touch it.
2. **Bubble pop:** fish blow bubbles in a rhythm; tap them in time for combos.
3. **Glass cleaning:** no longer a game since v42: a sponge in the Bag, used whenever you like (see the end of this document).
4. **Hoop training:** pick a fish, then drag it through the hoops that appear. Clearing a course teaches a **trick** (loop, spin, splash-jump, wave, barrel roll, dance). Fish with friendship 3+ perform learned tricks on their own when happy. Tricks count in contests.
5. **Shell memory:** a fish hides a pearl under one of 3–5 shells that shuffle; find it. Rounds get harder.
6. **Catch the food:** steer a fish left and right to catch falling treats and dodge pebbles.

### Automation: Shop → new "Helpers" tab
Every helper has tiers and an on/off switch. Helpers act in the tank on screen and, since v52, within limits in tanks you aren't watching. Since v42 each belongs to the one tank it was bought for.
- **Creatures** (living and animated in the tank; they don't count toward fish capacity):
  - Hermit crab: walks the sand and collects treasures.
  - Glass snail: eats algae. Up to three (v29).
  - Playful shrimp: plays with idle fish and keeps their fun topped up.
  - Octopus: pairs ready same-species couples. Options: only protected fish; stop when the tank is nearly full.
  - Seahorse nurse: treats sick fish from your medicine stock.
- **Machines:**
  - Auto-feeder (existing): adds tiers and an option to use premium food.
  - Filter: algae builds at ×0.5, or ×0.25 at the next tier.
  - Bubble toy: a small fun boost every few minutes.
  - Incubator: eggs hatch 50% faster.
  - Treasure sorter: auto-sells the treasure kinds you pick.
- **Gadgets:**
  - Food timer: feeds only fish that are actually hungry.
  - Mood lamp: a +5 comfort aura.
  - Egg alarm: a gentle toast when an egg is about to hatch.

### Fish roster: #001–#050 (later fish: see v31)
- **18 new shop fish** (30 in the shop), unlocked across levels 2–46, each with its own silhouette and swim style:
  - **New swim styles:** bottom-hop, jelly-pulse, upright, glide, hide-in-cave.
  - **The fish:**

    | Fish | Rarity | Level | Notes |
    |---|---|---|---|
    | Pebble Goby | common | 2 | sits on the sand and hops |
    | Mint Molly | common | 3 | |
    | Ember Wrasse | common | 4 | |
    | Tigerstripe Barb | common | 6 | |
    | Puffer Pom | uncommon | 8 | puffs up when tapped |
    | Curly Seahorse | uncommon | 9 | upright |
    | Glass Angel | uncommon | 11 | |
    | Jelly Bell | uncommon | 13 | pulses, nocturnal glow |
    | Flutterfin Butterfly | uncommon | 14 | |
    | Paddle Turtle | rare | 16 | |
    | Sapphire Tang | rare | 19 | |
    | Thorny Lionet | rare | 23 | |
    | Lantern Angler | rare | 26 | glowing lure, nocturnal |
    | Speckled Moray | rare | 29 | hides in caves |
    | Paintbox Dragonet | rare | 32 | |
    | Hammer Pup | rare | 36 | |
    | Giant Sunfloat | rare | 40 | |
    | Velvet Manta | rare | 46 | glides |

- **16 new rare fish** (20 breeding-only in total), plus a new top rarity, **Mythic**. Conditions are checked when the eggs are laid, and a matching egg glimmers.
  - Legendary: 15% chance when the conditions are met. Mythic: 5%. Happiness and krill boost both.
  - **Legendary:**

    | Fish | Parents | Conditions |
    |---|---|---|
    | Phoenix Wrasse | Ember Wrasse | Volcano decoration + Volcanic theme |
    | Moonlit Jelly | Jelly Bell | laid at night (22:00–05:00) |
    | Snowdrift Angel | Glass Angel | Arctic theme, in December–February |
    | Twin-tail Seahorse | Curly Seahorse | both parents friendship 4+ |
    | Pearl Turtle | Paddle Turtle | clam + treasure chest in the tank, cleanliness 90+ |
    | Harlequin Puffer | hybrid: Puffer Pom × Spotted Boxfish | — |
    | Neon Dartling | hybrid: Stripe Dart × Lantern Tetra | at night |
    | Royal Tang | Sapphire Tang | both parents happiness 90+, on a weekend |

  - **Mythic:**

    | Fish | Parents | Conditions |
    |---|---|---|
    | Abyss King | Lantern Angler | Twilight theme, new moon, at night |
    | Celestial Manta | Velvet Manta | full moon, both parents happiness 90+ |
    | Aurora Dragonet | Paintbox Dragonet | both parents shiny, at dawn (05:00–07:00) |
    | Deep Leviathan | hybrid: Ribbon Eel × Speckled Moray | Sunken City theme + shipwreck |
    | Solar Sunfloat | Giant Sunfloat | June–August, 11:00–14:00, cleanliness 90+ |
    | Storm Hammer | Hammer Pup | only Hammer Pups in the tank, both parents friendship 5 |
    | Prismfin | hybrid: Rainbow Fanfin × Crystal Finling | — |
    | Crowned Grouper | Pearlback Grouper | both parents friendship 5, level 45+, 20+ decorations |

- **Moon phase** is calculated from the date, so it needs no network.
- **Hybrid pairing:** cross-species pairing is allowed only for listed hybrid pairs. Other cross-species pairs get "Not interested".

### Inherited colours
- Every species has 3 **morphs** (base plus two named ones, e.g. "Sunset" and "Midnight").
- **Shiny** becomes a separate flag that adds sparkle and a palette lift.
- A baby gets one parent's morph (45% each) or mutates to a random morph (10%).
- Shiny chance: 5% normally, 25% if one parent is shiny, 50% if both are (since v50).
- Fishdex variants: 3 morphs × shiny = 6 per species.
- Old saves: the `variant: 'shiny'` value becomes `morph: 0, shiny: true`.

### Fish hospital
- **Illnesses:**
  - Fin rot: from long hunger or a dirty tank.
  - Spotty itch: from a dirty tank.
  - Bubble hiccups: rare and random, and stops treasures.
- **Symptoms are visible:** ragged fins, spots, or hiccup bubbles.
- An untreated illness drains health slowly, down to a minimum of 30. It never kills a fish on its own.
- **Medicine:** bought in Shop → Food (renamed "Food & care"). Use it from the fish panel's "Treat" button, or let the seahorse nurse do it.

### Fishdex (replaces the Collection's Fish tab; nav button "Fishdex")
- **Grid:** numbered cards #001–#050. Undiscovered fish show as silhouettes; states are "seen" (via a visitor or a contest) and "owned".
- **Entry page:**
  - animated portrait and description
  - stats: size, speed, growth time, rarity, temperament (personality range), favourite decorations and food
  - how to get it
  - records: owned now, ever owned, bred, biggest, first found
  - variants grid: 3 morphs × shiny
- **Hints reveal in steps** for rare fish:
  - "???"
  - the parents, once you own an adult of the parent species
  - one condition, at a set level or for pearls
  - the full recipe, for more pearls
- **Completion rewards:** 25 / 50 / 75 / 100% discovered, plus a badge per species with all 6 variants found.

### Extras
- **Day and night:**
  - Lighting follows the device clock: dawn glow, day, warm evening, night.
  - At night most fish sleep (slow, "Zzz") while nocturnal fish glow.
  - A Settings option keeps it always day.
- **Daily tasks:**
  - 3 tasks a day from a pool, e.g. "Play Bubble pop twice" or "Collect 10 shells".
  - They refresh at local midnight and give coins, pearls and XP.
  - No streaks, and nothing is lost by skipping a day.
- **Visitors and events** (every ~8–15 min of play, never during panels, dialogs or the tutorial):
  - travelling merchant fish: rare decorations, medicine, a morph potion, a mystery egg
  - drifting treasure chest
  - wild school passing through: tap fish for coins
  - bubble storm
  - lost baby: a free fish asks to stay
- **Contests** (Play → Contests):
  - Beauty show: scores size, morph and shiny, happiness, friendship.
  - Speed race: animated; scores species speed, friendship and training.
  - Trick show: scores the tricks a fish knows.
  - Bronze → Silver → Gold → Champion tiers, an entry fee, and one entry per contest every 2 h of real time.
  - Prizes: coins, pearls, and **trophy decorations**.
- **More decorations and themes:**
  - 4 new themes: Arctic Shelf, Volcanic Vents, Sunken City, Candy Reef.
  - About 20 new decorations, with themed sets (ice crystals, lava rocks, bubbling vent, columns, statue head, candy coral, lollipop kelp) plus trophies.

### Progression
- MAX_LEVEL rises 30 → 50, with the XP curve retuned to about 2–3 months of casual play.
- The unlock table covers almost every level; the unlock-coverage test allows at most 5 empty levels.
- Capacity goes up to 40 fish and 45 decorations.
- New achievements cover minigames, friendship, the Fishdex, contests, helpers and hybrids.

### As built (2.0 milestones 10–20)

Small decisions made while building, on top of the confirmed design above:
- **Collection → Goals.** The fish list moved into the Fishdex, so the old Collection panel is now called Goals (achievements only).
- **Fishdex hints.** Parents are revealed for free once you own one of the parent species; a clue costs 3 pearls (then 12 for the full recipe, scaled for Mythic). Completion rewards at 25/50/75/100% and a 3-pearl colour badge per species.
- **Day and night.** Dark from about 21:30 to 04:30 with a ramp at dusk and dawn; warm tint around 19:30 and 06:00. Sleepy fish rest near the sand unless hungry or chasing food. Settings → "Day and night follow your clock" turns it off.
- **Themes.** Arctic Shelf (level 22), Volcanic Vents (25), Sunken City (34), Candy Reef (39), each with distant scenery and a themed decoration set (4 per set, 3 for arctic and volcanic), plus sea glass, moss balls and a tiny lighthouse.
- **Daily tasks** give coins scaled by level, XP, and pearls on one task a day; finishing all three adds 2 pearls.
- **Visitors** every 6–12 minutes of play. The merchant sells a decoration from up to 8 levels ahead (25% more), a mystery egg, a colour potion (3 pearls: the next eggs laid get a colour neither parent has) and medicine at 80%.
- **Contests.** Beauty (level 6), Speed (10), Trick show (14, needs a fish with tricks). Fees 40/120/300/600+2 pearls; first prize 150 / 400+3 / 900+6 / 1800+12 and a trophy decoration the first time per tier. Second place gets 40% of the prize, third gets the fee back. Every entry is a fun day out (+fun, +friendship).
- **Tips.** One-time contextual toasts the first time Play, the Fishdex, Helpers, contests, night, algae, illness, eggs, unhappiness and visitors come up.

### Economy balance pass (December 2026)

Tuned with the economy simulator (`tests/economy-sim.html`), which plays the real game code with a bot: 40 min a day, normal care, a minigame every 15 min, sensible buying. Target: level 50 in 2–3 months at 30–45 min a day.
- **Measured.** Level 10 at about 3 h of play, level 20 at about 11 h, level 50 at about 50–57 h (day 75–86 at 40 min a day). By level 50 the bot owns every theme, capacity step and helper.
- **Growth.** At most 6 h of play: common 1–2 h, uncommon about 2.5–3.5 h, rare shop fish about 3.5–5.5 h, legendary about 5–5.5 h, mythic 6 h.
- **Fish income follows price.** An adult earns about 1.25 × price^0.8 coins per hour of play (legendary ×1.5, mythic ×2). It pays itself back in about 1 h (cheapest) to about 4 h (priciest), and a top fish earns about 40× what the cheapest does. Each species keeps its own treasure type; the top ones drop small piles of 2–3. Pearl droppers are balanced at 1 pearl ≈ 200 coins.
- **Away-cap.** Up to 2 treasures per fish slot wait on the sand (at least 40), so a full 40-fish tank collects up to 80 while you're away.
- **Contests.** The tier advances after each win, so repeats only happen at Champion. Once you own a Champion trophy, winning again pays 45% of the coins and 3 pearls.
- **Pearls.** 3 per level (8 every fifth level). The late tank-size steps are cheaper (18 fish: 3000, 35: 8500, 40: 10500).
- **Spending surplus coins.** A **trick lesson** (level 16, from 300 coins, +250 per trick known, needs friendship 3) and a **friendship treat** (level 12, from 150, +90 per treat, +150 friendship) are in each fish's panel. A **spa day** (level 10, 40 coins per fish, once an hour) is in Shop → Food & care and fills every fish's fun. From level 25 the merchant also sells a **trick scroll** (6 pearls) and a **golden egg** (15 pearls, always shiny).

### Fun update (December 2026)

- **Six new minigames** (12 in total). The rewards per star are the same as the other games.
  - **Fish says** (level 5): repeat the order in which four fish light up.
  - **Shark escape** (level 8): steer one fish away from a goofy shark that flashes "!" before each dash. A second shark joins at 25 s; pufferfish get in the way; bubbles give a speed burst.
  - **Feeding frenzy** (level 9): tap the food a fish asks for, then the fish. 3 hearts.
  - **Swim tower** (level 12): a full-screen climber. Bounce up kelp leaves, sponges (extra high), crumbling ledges, jellies and bubbles. The sides wrap around, and the water brightens near the surface.
  - **Current rush** (level 18): a full-screen side-scroller. Dodge rocks, jellies and nets; grab coins and pearls.
  - **Treasure dive** (level 22): dive into a dark trench and bank treasure at the surface before your air runs out. Carried treasure slows the fish; anglerfish and morays knock it loose.
- **Fish picker.** One-fish games (Hoop training, Catch the food, Shark escape, Swim tower, Current rush, Treasure dive) open with a picker that shows each fish's stats and best score. "Train" in the fish panel and "Play again" keep the same fish.
- **Fish stats** (0–100, derived from species data). Speed is the species' own speed. Agility is higher for small, nimble fish. Stamina is higher for big and rare fish. A happy, friendly fish gets up to +10%, and young fish are a bit weaker. Stats show in the Fishdex and the fish panel. They set movement, hearts (1–3) and air in the action games, and are blended into the speed race.
- **Personal bests.** Each fish keeps a best score per game. A new all-time record with at least one star pays 1 pearl, once a day per game.
- **Best buddy.** The fish with the most games played (10 or more) wears a ribbon and gets +25% friendship from games.
- **Goals and daily tasks.**
  - New achievements: Shark escape, Swim tower, Treasure dive and Fish says scores, 10 and 25 games with one fish, and 3 stars in every game.
  - New daily tasks: "Climb 30 m in Swim tower" and "Beat a personal best".
- **Economy check.** In the simulator the bot rotates through all 12 games. Level 50 still takes 49–57 h of play, and record pearls add about 50 over the whole game.

## Playtest update (December 2026)
Decided after a phone playtest. **This section overrides older numbers above where they differ.** Existing saves must keep working, so the save format is now version 3 and every older save is upgraded on load.

### Faster pace, game about 30 h of play
- Every in-game wait is roughly 10× shorter:
  - **Growth:** 5–20 min of play (never over 20). Young fish start at 35% size, with big eyes, pastel colours and a wobbly swim; full colours arrive at adulthood.
  - **Eggs:** hatch in 3–6 min.
  - **Breeding rest:** 20–90 min.
  - **Other timers:** contests every 30 min, spa every 22 min, minigame repeat window 5 min, visitors every 6–12 min.
  - **Other timers:** contests every 20 min, Spa every 15 min, minigame half-reward window 3 min, visitors every 4–8 min of play, premium food effects 5–10 min.
- **Treasures drop about 3× as often, each worth about a third.** Income per hour stays on the same price curve. Shells, glowstones, gems and nuggets sell for 5 / 10 / 18 / 47; old saves get their bag items tripled, so nothing loses value.
- **Hunger stays as before:** hungry after about 30 min of play, death from starving after about 1.5 h. Offline rules are unchanged.
- **Level 50 takes about 30 h of play.** It is tuned with `tests/economy-sim.html`.

### Bigger fish, multiple tanks
- **Fish are drawn twice as big** in the tank (`FISH_SCALE`). Sizes shown in cm are unchanged.
- **Turning:** a turning fish narrows only to about half width, instead of a sliver.
- **Up to 4 tanks.** Each has its own fish, decorations, theme, algae, eggs, treasures and capacity: 5 → 7 → 9 → 12 → 15 fish and 6 → 20 decorations.
  - Extra tanks cost 2,500 coins + 8 pearls (level 8), 7,000 + 20 (level 20) and 15,000 + 40 (level 35). A new tank comes with two plants.
  - Switch tanks with the arrows on the tank pill in the top bar. Tap its name to jump to a tank or rename it.
  - Move a fish from its card ("Move to another tank"). Fish keep everything when moved.
- **A tank you are not looking at rests as if the game were closed:** hunger, growth and eggs pause; treasures (up to the away cap) and breeding rest keep going. Arriving at a tank collects what piled up.
- **Old saves:** the old tank becomes tank 1.
  - If it held more fish (or bought room) than one tank fits, extra tanks are given for free. Each species stays together, room never shrinks, and spare decorations go to the next tank or storage.
  - A one-time notice explains the change.

### Breeding guide
- **When it appears:** the first time a grown-up, healthy, fed, happy, rested male and female of one species are in the tank. It is offered to existing players too.
- **What it does:** Pip walks the player through the four steps: tap a fish, "Find a partner", tap the partner, then eggs.
- It can be skipped, and Settings has "Show the breeding guide".

### Light chase, redesigned
- The tank goes dark and the player carries a lantern that floats about 115 units **above the finger**, so a thumb never hides it.
- **Plankton:** glowing plankton drifts in and fades after 6–7.5 s. Fish only notice plankton inside the lantern's light. Small clusters are worth 1, big ones 3. Different fish eating in a row build a combo.
- **Bonus goal:** each round has one bonus goal worth 5: feed 3 different fish, catch a big cluster, make a ×3 combo, or catch 10.

### Overfeeding
- **Rotting food:** food that rots on the sand uneaten lowers cleanliness by 0.6 per piece (less with the water filter). A one-time tip explains it after 5 pieces rot.
- **Helpers don't count:** food dropped by the auto-feeder never counts as overfeeding.

## Day-one fun update (December 2026)
Eight new activities, all available from level 1 (existing unlock levels are unchanged). Rewards use the normal minigame scale.
- **Tank toys** (Toys button, bottom left): Ball, Mirror and Bubble wand. Free, 2-min rest per toy, 45 s in the tank. Fish play on their own: fun + a little friendship.
- **Feeding tricks:** with the food tool, hold your finger still above a fish and it leaps up for the food. 3/5/8 leaps in a row pay 3/6/10 coins (10 combos a day).
- **Fishing pond** (Play → Trips): cast, hook on the dip, reel in with three taps in the green. Catches: wild common/uncommon fish (keep if the tank has room, or release for 5 coins), junk, coins, treasure items, now and then a pearl or a decoration, and a golden (shiny) fish about 1 in 40. Caught fish show "caught at the pond".
- **Fish race** (Games): your fish vs three reef fish; tap when the shrinking ring is green for a burst. Speed stat sets cruise speed. 1st/2nd/3rd = 3/2/1 stars.
- **Reef match** (Games): 7×6 match-3 with shells, glowstones, gems, pearls and coins; chains score extra.
- **Trips** (Play → Trips): Shipwreck (L1), Coral garden (L6), Kelp forest (L14), Moon grotto (L26). Hidden-object hunt: find 5 listed things in 60 s; sparkles give coins. One visit per spot every 20 min. A 3-star first clear gives the spot's decoration (anchor, sea fan, moss balls, crystals).
- **Camera and album:** the Camera tool photographs a tapped fish. 16 "moments" (baby, sleeping, leaping, playing with each toy, courting, fish party, glowing at night, shiny, rare…). New moment: 15 coins + 5 XP; every 8 moments: 1 pearl.
- **Starter quests** (Play → Quests): 12 one-time quests that teach every activity; each gives a sticker + 20 coins + 10 XP, the full sheet 5 pearls. Earlier progress counts.
- New daily task kinds for races, fishing, photos, Reef match, trips, toys and leaps.
- Saves: new optional fields `album`, `quests`, fish `origin`, and new stats; old saves load with empty ones.

## Playtest fixes (December 2026, v22)
- **Updates on iOS:** the service worker now fetches from the network first (falling back to the cache when offline or slow). The app checks for a new version whenever it comes back to the front and reloads itself at a quiet moment, not during a minigame or dialog. Settings shows the version number.
- **Courtship:** the pair swims together, circles for about 8 s with hearts between them, glides down to the sand, and only then lays eggs. No eggs until they have met.
- **Hunger:** hungry about 10 min after a full meal and starving at about 15 min (bigger fish sooner). Starving still takes about 1.5 h to kill a fish.
- **Earnings ×1.3:** fish treasures, item sale prices, minigame and trip coins, contest prizes, daily tasks, quests, photo moments, feeding-leap combos, visitors and fish sales. Prices and pearl prizes are unchanged.
- **Room upgrades:** the first steps are cheap (fish room 120, decor room 80) and later steps cost more. Upgrades in tanks 2, 3 and 4 cost 1.5×, 2× and 2.5× as much.
- **Minigames start right away:** no 3-2-1 countdown.

## Playtest fixes (December 2026, v23)
- **Rotation:** the tank measures the canvas's real displayed size and checks it again shortly after a rotation (and every frame), so fish no longer stretch after turning the phone.
- **Coins and buttons:** treasures drift to sand that the bottom buttons don't cover. "Collect all" sits just above the button rows, always on top.
- **Secret: Bella.** A male fish named "Paweł" (or "Pawel") and a female named "Ewa" always lay one extra glimmering egg when they breed. It hatches into Bella, a small black Pekingese with brown markings (looks from `bella-export/BELLA.md`, drawn in code).
  - She is always female, can't breed and can't be sold.
  - She has no Fishdex number ("???"), appears only once discovered, and doesn't count toward completion.
  - Petting her makes her woof and pays exactly 100 coins (with the usual pet cooldown).

## Bigger minigames (December 2026, v24)
**This section overrides the older minigame, tank and pace notes above.** Most games now take the fish out of the tank. The full decisions, numbers and what was left out are in `docs/minigames-plan.md`. Game ids are unchanged, so saves, achievements and daily tasks keep working.

### Games
- **Shark escape** (L8): a three-lane chase through three of five places to a safe cave at 600 m. Swipe to change lane, dash or brake. Magnet, shield, turtle ride, leaps over boats, and run missions.
- **Current rush** (L18): an endless jet ride with one finger. Eel gates, mines, swordfish, and rides that soak up a bump.
- **Swim tower: Sea to Stars** (L12): the climb goes through deep sea, harbour (40 m), sky (80 m) and space (130 m), with rockets, spring shells, whale spouts, crabs, wind and storms.
- **Splash Show** (L2, was Hoop training): dive, leap, do tricks and thread hoops for a crowd that loves variety. Two stars teach the next trick.
- **Big Gulp** (L4, was Catch the food): eat smaller, avoid bigger, grow. One bite ends the run. Three seas and a giant treat at the end.
- **Pirate market** (L3, was Shell memory): follow the pearl while Captain Inkbeard cheats. Double or stop with points, never coins.
- **Reef Rescue** (L1, was Reef match): 20 match-3 levels on a map, with special pieces, seaweed, ice, turtles and fish powers.
- **Abyss Expedition** (L22, was Treasure dive): one long dive through five zones with a fading lantern, keys, chests, 12 relics, permanent gear and a sleeping kraken.
- **Reef Grand Prix** (L1, was Fish race): four tracks, five named rivals, items, best-time ghosts and a three-race cup.
- **The Salty Snail** (L9, was Feeding frenzy): a diner run day by day, with a grill, fussy guests and special visitors.
- **Bubble pop:** the beat can be heard, and Perfect means within 12% of it. **Fish says:** each spot has its own note and move. **Light chase** and **Glass cleaning** are unchanged.

### Pay
- The big games pay three times the normal star coins (pirate market two, The Salty Snail four), plus the coins picked up on the way. Short games pay as before.

### Tanks and pace
- Every size step of a tank holds twice as many fish: 10, 14, 18, 24, 30.
- The first new tank costs 1,000 coins (later ones cost more, see v46). There is no limit on how many, and no level is needed.
- XP needed per level is about 2.6 times higher, because twice the fish bring twice the XP. The whole game stays about 30 h (checked with `tests/economy-sim.html`).

### Saves
- New optional fields: `missions`, `reefStars`, `abyss`, `gp`, `dinerDay`. Missing or damaged ones are repaired on load. The save version stays 3.

## Heredity, medals and bigger games (December 2026, v25)
**This section overrides the v24 notes above where they differ.** The plan and progress are in `docs/v25-plan.md`.

### Heredity
- Every fish is an individual: body, fin and brightness colours, size, shape, markings (freckles, patch, spots, stripes) and its own speed, agility and stamina around the normal value of its species. Shop fish differ by about 10 points at most, well-bred fish by up to 30.
- A fish carries two copies of every gene, one from each parent, and passes one of the two on at random. Stats, size and colours show the average of both copies. For markings the stronger copy shows and the other stays hidden, so a grandparent's stripes can come back.
- Copies vary a little each time. About 1 in 12 mutates clearly, for better or worse.
- The fish panel shows the differences, both parents and where each feature came from. Choosing a partner shows the likely stats of the babies.
- Existing fish get genes worked out from their id. Bella has none. Prices, variants, shiny odds and breeding speed are unchanged.

### Medals
- Three one-time goals for each of the ten big games (`src/data/medals.js`): 100 coins each, and 2 pearls for all three of one game.

### Games
- **Reef Rescue:** 40 levels in eight places. Chests, spreading ink, and combined blasts from two special pieces.
- **Swim tower:** the Moon (200 m) and the Galaxy (300 m), with UFOs, asteroids, black holes and a glider.
- **Shark escape:** a deep route to a cave at 1,000 m with two sharks, opened by reaching the first cave. Icy sea, night city, a decoy, and more missions.
- **Current rush:** a boss every 750 m, whirlpools, jellyfish swarms, dolphin and armoured turtle.
- **Big Gulp:** four perks per run, two more seas, and events (school, whale, current).
- **Reef Grand Prix:** eight tracks, a second cup, eight rivals, three more items, and medal times.
- **Abyss Expedition:** the drowned moon under the kraken, opened by the relic "Key to nowhere". 24 relics in four sets with lasting bonuses, one task per dive (40 coins), and a toy fish that lures foes away.
- **The Salty Snail:** a soup pot from day 9, 12 dishes, four more guests, a streak bonus (3% each, up to 24%), and theme days from day 9.
- **Splash Show:** three crowd wishes per show, a beach ball, a trampoline, a target, and a 10-second encore with double points when the cheer meter is full. Three stars now need 1,200 points.
- **Pirate market:** 15 rounds. Lights out, three pearls and a sliding table. Rounds 5, 10 and 15 are duels that fill a six-piece trophy shelf. Star pay is three times instead of two, because a game is longer.

### Saves
- New optional fields: `genes` on fish and eggs, `medals`, `loot`, `gp.cups2`, and `decoy` in the abyss gear. The save version stays 3.

## Natural looks and fair walls (December 2026, v26)
**This section overrides the v25 notes above where they differ.** The plan is in `docs/v26-plan.md`.
- **No dots:** freckles, spots and patches are gone as inherited looks, because they read as a rash. Spots on a fish's skin that are not part of its species only ever mean illness.
- **What differs instead:** eye size (up to 15%), fin and tail size (up to 25% each), a slight turn of the body, fin and belly colours, and soft body shading: pale belly, dark back, two-tone body or soft stripes. Shading is always a shade of the fish's own colour, fades out softly and lies under the species' pattern.
- The new looks are inherited and mutate like the others. Stats are unchanged. Fish from v25 keep stats and family; new genes come from their id. New genes are only ever added at the end of the list in `src/sim/genes.js`.
- The fish panel names the shading and the clearest other looks, five at most.
- **Shark escape walls:** all three lanes can be blocked, with one golden ring to dash through. The dash is always ready when a wall comes near, there is 50% more room before it, and a "Dash!" arrow shows the lane.

## Clear differences and a visible auto-feeder (December 2026, v28)
**This section overrides the v26 notes above where they differ.** The plan is in `docs/v28-plan.md`.
- **Looks are stretched when shown** (`traits()` in `src/sim/genes.js`), because averages of two gene copies land near the middle. Limits: eyes 25%, fins and tail 45%, size 22%, shape 16%, body colour 30°, fin colour 70°, belly colour 50°. A fish's needs depend on its species' size, not on its size gene.
- **Markings:** about 3 in 4 shop fish have one: coloured belly, coloured back, two-tone body, or stripes. Stripes inherit their number (2 to 8), width, spread and strength.
- **Marking colours:** light, deep, cream, gold, orange, pink, turquoise, blue, violet, dark. If the inherited colour would hardly show on a fish, the next one that does is drawn; the panel names the drawn colour. Large dark areas are not used on bright fish.
- **Never dots or blotches.** A species' own dots only turn with the body colour.
- **Auto-feeder:** hangs in the tank and shakes when it feeds. It feeds from hunger 35, the hungriest first and as much as they need (24 pieces a check at most). With the smart timer it slides to each hungry fish. Treats from the bag: one portion every 2 minutes at most. Its shop card shows when it last fed.

## Snails that really clean (December 2026, v29)
The plan is in `docs/v29-plan.md`.
- **Speed:** each snail eats 7.5% a minute, 15% when upgraded. With 15 or more fish, a completely green tank takes one basic snail about 15 minutes and three upgraded ones about 2.5.
- **Up to three snails:** the second costs 600 coins, the third 1,200. The upgrade and the on/off switch apply to all of them.
- **Visible work:** snails head for the nearest algae, and it disappears where they are. They rest on clean glass.
- The **Cleaner shrimp** is now the **Playful shrimp**, because it adds fun and doesn't clean.

## Fish panel with fixed buttons (December 2026, v30)
The plan is in `docs/v30-plan.md`.
- The portrait and name at the top and the **action buttons at the bottom stay put**; only the information between them scrolls.
- Two rows of small icon buttons: Pet, Partner, Train, Show off / Lesson, Treat, Move, Sell. A sick fish has Medicine in place of Show off.
- A button that can't be used now keeps its place, looks dimmed, and says why when tapped. Lesson (level 16), Treat (level 12), Move (two tanks) and Sell (not for Bella) are hidden until they make sense.

## Hunters, dangerous neighbours and company (December 2026, v31)
The plan for v31 and v32 is in `docs/v31-v32-plan.md`.
- **Seven new fish** follow #050 in the Fishdex, so older numbers stay: Razor Piranha (L16), Volt Eel (L22), Ghost Glassfish (L24), Silver Barracuda (L26), Stone Stinger (L28), Reef Shark (L34), Emperor Arowana (L38). They are never pond catches, visitors or gifts.
- **Hunters** attack about 5 seconds after they meet a fish they can eat, then about every 20 seconds. Being well fed doesn't stop them. Piranhas and sharks eat fish smaller than themselves, barracudas fish under 65% of their size, and three or more piranhas together eat any size.
- **Always safe:** the hunter's own kind, its friend species, protected fish, Bella and eggs. Colour variants and rare cousins with the same art count as the same species.
- **When:** only in the tank on screen, never during games, decorating or open dialogs, and not in the first 20 seconds after opening the game or switching tanks.
- **Volt Eel and Stone Stinger** shock or poison tankmates, never below 30% health.
- **Ghost Glassfish** needs a tank with at most 6 fish. In a busier one it goes from full health to dead in 30 minutes of play, with warnings, and gives no treasure, growth or eggs. Starring doesn't protect against this.
- **Emperor Arowana** alone in a tank gives double treasure; with company it is unhappy, never in danger.
- **Wishes** (happiness only, at most ±8) for ten older species: Fanfin Bettas, Moray, Angler, Abyss King, Leviathan, Moon Disc, Leafy Drifter, Curly Seahorse and Velvet Manta.
- **Warnings** before buying or moving name the fish in danger and offer another tank, a new tank or cancel. The fish panel has a "Home" line; shop cards and the Fishdex say who eats whom and who gets along.
- Rules live in `src/sim/company.js`.

## Tanks with their own water (December 2026, v32)
- **Settings per tank** (Shop → Tank, from level 15): temperature (icy, cool, normal, warm), light (dark, dim, normal, bright), current (still, gentle, strong) and depth (shallow, deep). Every tank starts normal, normal, gentle, shallow.
- **Equipment** is bought once per tank: cooler 900, heater 900, light controls 500, current pump 700, pressure system 1,500 coins. After that, levels switch freely.
- **What you see:** frost and ice floes, a golden shimmer, darkness where glowing fish light up, sunbeams, bending plants with fish facing the current, dark blue water with falling sea snow.
- **Ordinary fish** are never harmed; icy, dark, strong and deep water each cost them 6 happiness.
- **Seven new fish:** Sun Dancer (L18, warm and bright), Frost Finner (L20, icy), River Racer (L23, strong current), Glimmer Squid (L25, dark or dim), Lava Snapper (L28, warm), Snow Crab Hopper (L30, icy), Gulper Ghost (L36, dark and deep). The Fishdex now has 64 fish.
- **Wrong water:** the fish gets sad, stops growing, breeding and giving treasure, and dies after 30 minutes of play, with a sign above it and messages at once, at 60% and at 30% health. It recovers when the water is right. Starring doesn't help. Tanks that aren't on screen are paused.
- **Warnings** also offer to change the tank (when nobody there would be harmed) or to buy a tank with the right equipment. Changing a setting asks first when a fish living there needs it.
- **Likes** (+6 happiness): Celestial Manta and Deep Leviathan like deep water.
- Data in `src/data/environment.js`, looks in `src/render/envArt.js`.

## At least four fish for every need (December 2026, v33)
| Need | Fish |
|---|---|
| Icy | Frost Finner, Snow Crab Hopper, Arctic Tuna (L26), Snowdrift Angel (cool is fine too) |
| Warm | Sun Dancer (also bright), Lava Snapper, Pepper Loach (L22), Phoenix Wrasse |
| Dark | Glimmer Squid and Lantern Angler (dim is fine too), Gulper Ghost and Abyss King (also deep) |
| Bright | Sun Dancer (also warm), Mirror Scaler (L19), Painted Parrotfish (L29), Solar Sunfloat |
| Strong current | River Racer, Zebra Glider, Torrent Flyer (L27), Storm Marlin (L33) |
| Deep | Dumbo Drifter (L24), Velvet Manta, Gulper Ghost and Abyss King (also dark) |
| Quiet, at most 6 fish | Ghost Glassfish, Leafy Drifter, Shy Jawfish (L20), Paper Nautilus (L31) |
| Hunters | Razor Piranha, Silver Barracuda, Reef Shark, Sabre Pike (L30, eats fish under 80% of its size) |
| Stingers | Volt Eel, Stone Stinger, Veil Stinger (L25, poison), Thunder Ray (L37, shocks) |

- **Twelve new fish** (#065 to #076), and eight older species that became strict: Zebra Glider, Lantern Angler, Velvet Manta, Leafy Drifter, Snowdrift Angel, Phoenix Wrasse, Abyss King, Solar Sunfloat.
- **Extra time:** fish of those eight species owned before v33 get two hours of play, in every tank, before a wrong home harms them. A message lists them once. Babies that hatch in the wrong tank get ten minutes. Bought fish get none. The time only runs in the tank on screen, and only while the tank is wrong. Warnings come at 30 and 10 minutes, and the fish panel shows what is left.
- **Below level 15** equipment can't be bought, so special water harms nobody until then: the two hours start at level 15.
- **Gifts** (lost babies, mystery eggs, pond) never bring a fish with needs.
- **The Tank tab** lists which fish each setting suits. Drawings are in `src/render/fishArt5.js`.

## My fish and family trees (December 2026, v34)
The plan for v34 to v41 is in `docs/v34-v41-plan.md`.
- **My fish** (menu button): every fish in every tank, with sorting, filters and signs for whoever needs help. A tap goes to the fish in its tank.
- **Move or sell several.** When selling, protected fish, the best buddy and Bella can't be ticked. The question shows pictures, the total, and warns about shiny, legendary and mythic fish and the last male or female of a species. Moving checks for room and warns once about hunters, stingers and wrong water.
- **Family tree** (fish panel): up to five generations of ancestors and the living children. Tap a relative for its picture, stats, looks and what it passed on. Ancestors are kept as short records in `state.family` (at most 2,500), and dropped once no living fish or egg needs them. Fish that left before v34 are only known by name.
- **Records:** fastest, nimblest, toughest, biggest, smallest, longest family line. They stay after the fish is gone.
- Shop and wild fish are generation 0; a baby is one more than its older parent line.
- Rules live in `src/sim/family.js`, screens in `src/ui/fishManager.js` and `src/ui/familyTree.js`.

## Customer orders (December 2026, v35)
- **Play → Orders**, from level 5. Three orders are always waiting, with no time limit. One can be swapped every 5 minutes.
- An order asks for a species and/or a stat, marking, marking colour, number of stripes, a look or a sex. Every wish is copied from a real, randomly made fish, so it can always be fulfilled. Fish that need special water are only asked for if you own a pair.
- **Pay:** 2 to 5 times the fish's normal price, by how rarely an ordinary fish would fit, plus XP. Only grown, healthy fish can be handed over, never protected fish, the best buddy or Bella. The fish leaves for good.
- **Eight regulars**, each with their own taste. More hearts mean harder, better-paid orders. At five hearts (20 points) each gives a decoration that can't be bought.
- **Dream order** (from level 8): one at a time, a stat 18 points above the species plus a coloured marking. It can be swapped once a day. Pays at least ten times the species' price and 15 pearls.
- **Letters** come 8 to 30 minutes after a delivery, with a picture of the fish in its new home. The last 30 are kept.
- Data in `src/data/customers.js`, rules in `src/sim/orders.js`, screen in `src/ui/ordersTab.js`, drawings in `src/render/customerArt.js` and `src/render/giftArt.js`.

## Life in special water (December 2026, v36)
Six kinds of special water: icy, warm, dark, bright, fast and deep (`WATERS` in `src/data/environment.js`).
- **Decorations:** three for each, usable in every tank, in their own shop group. Art in `src/render/decorArt3.js`.
- **Events:** the timer for visitors can now also bring northern lights (icy), a golden shimmer (warm), glowing plankton (dark), a rainbow (bright), a leaping contest (fast) or a passing whale (deep). Tapping pays a few coins.
- **Bottom dwellers:** ice shrimp, hermit crabs, glow snails, sun slugs, feather stars and tube worms. The first moves in after 4 minutes of play in the right water, the fourth after 16. No care, no fish space, never eaten. They leave when the water changes.
- **Happy home:** 15% more treasure while a tank has special water and at least three fish, and every fish needs or likes that water and minds none of it. Bella doesn't count. Shown in Shop → Tank, and it works for tanks not on screen.
- Rules in `src/sim/waterLife.js`, drawings in `src/render/waterArt.js`.

## Fishing pond: deep-line fishing (December 2026, v37)
Replaces the old bobber game. The id `fishing`, the unlock level and old records stay.
- **Five casts.** Tap to cast, then hold and drag to steer the sinking hook past fish you don't want. At the end of the line it comes up again, with one last chance for a bite. Jellyfish stun the hook for a moment.
- **The fight:** hold to reel, let go while the fish pulls. A line that is too tight snaps, a loose one lets the fish slip off. Big fish pull longer, fast fish pull more often, and all of them tire.
- **Four rods** (levels 1, 6, 14, 26; 900, 3,500 and 10,000 coins) reach 10, 25, 50 and 90 metres. Each depth has its own fish. Star limits follow the rod.
- **Catch book:** how many of each kind and the biggest in cm, in `state.pond`. A new record size gives 5 extra points.
- Caught fish can stay if they are at most 3 levels ahead of you. Fish with special needs, hunters and stingers are never in the pond.
- Data in `src/data/pond.js`, drawings in `src/render/pondArt.js`.

## Shipwreck: explore the ship (December 2026, v38)
Replaces the "find five things" picture. The id `wreck`, records and the anchor prize stay; the 20-minute rest is gone, and pay follows the big games.
- **Twelve rooms** in a 4 × 3 plan, different on every visit and dark until you enter. Rooms are built in four stages: a door into a later stage needs that stage's key, which always lies in the stage before, so every plan can be finished.
- **Red, blue and golden keys**, crates to push aside (stamina), eleven chests and loose coins. The captain's cabin with the big chest always comes last.
- **The octopus** naps, wanders and chases what it sees. It is slower than every fish. If it catches you it squirts ink and takes up to 6 coins. Keeping still in a big jar hides you.
- **Three minutes** until the tide turns. Opening every chest early gives extra points.
- **The captain's diary:** ten pages, two per visit, kept in `state.wreck.pages`. The whole diary gives 5 pearls.
- Rules in `src/data/wreck.js`, drawings in `src/render/wreckArt.js`. `src/minigames/trip.js` holds what all trips share (prize, count, event).

## Coral garden: grow your own reef (December 2026, v39)
Replaces the "find five things" picture. The id `coral`, unlock level 6 and the sea fan prize stay. No timer; "Go home" ends a visit.
- **The reef is kept** in `state.coral` and grows in real time, also while the game is closed. Nothing ever dies. It starts with three grown corals and 6 spots; every second new kind opens another, up to 14.
- **Brushing** a green coral keeps it clean for 3 hours: it grows and pays 1.5 times as fast.
- **20 kinds in four tiers** (30 minutes, 3, 9 and 20 hours to grow). Two grown corals combine into a seed; each new kind needs its own pair. Known kinds can be planted again for 15 to 180 coins. The book shows half of a recipe once you know one parent.
- **12 wild animals** move in when their wish comes true, for example two fan corals or ten different kinds. They stay for good; each adds 5% to the reef's coins.
- **Coins:** 2 to 6 an hour per coral, at most 6 hours' worth. New kinds, new animals and the whole collection give a bonus.
- Stars count what you did during a visit. Rules in `src/data/coral.js`, drawings in `src/render/coralArt.js`.

## Kelp forest: the maze (December 2026, v40)
Replaces the "find five things" picture. The id `kelp`, unlock level 14 and the moss ball prize stay; the 20-minute rest is gone.
- **Lead lost babies home.** Touch a baby and it follows; bring it to the nest in the middle. Arrows point to babies that are calling, and swum paths stay lighter.
- **Twelve sizes,** from 7 × 5 cells with 3 babies to 14 × 9 with 6. Bringing everyone home opens the next size (`state.kelp.level`).
- **Gates** of golden kelp open and close (3.4 s and 2.6 s). **Streams** only go one way and are always extra openings, so nothing can be cut off. Every maze is checked before it is used.
- **Jellyfish** from size 3 glow and go dim in turns. A glowing one makes the last baby hide where it is; a dim one is harmless. Their rhythm differs from the gates', and they stay out of the babies' corners.
- Dusk comes after 88 to 231 seconds. Time left gives extra points.
- Rules in `src/data/kelp.js`, drawings in `src/render/kelpArt.js`.

## Moon grotto: crystal light puzzles (December 2026, v41)
Replaces the last "find five things" picture (`visit.js` is gone). The id `grotto`, unlock level 26 and the crystals prize stay.
- **20 hand-made levels** on an 11 × 6 grid, opened one after another. Tap mirrors and splitting crystals to turn them, and wake every sleeper at once.
- **Pieces:** mirrors, crystals that split a beam, red, green and blue crystals, rocks, and pairs of moon pools that pass a beam on. Some sleepers need their own colour. Some pieces already stand right, so turning everything once is not enough in later levels.
- **No timer.** Stars depend on taps: three for the fewest possible plus one. After 40 seconds the Hint button shows a piece to turn, and again every 12 seconds.
- **Pay:** ordinary star coins, plus 15 to 72 coins once for each new star. Waking the whole grotto gives 5 pearls.
- Levels are drawn in their solved state in `src/data/grotto.js`. The tests solve every one, and `solutions()` finds the fewest taps when a level opens. Stars are saved in `state.grotto.stars`.

## Playtest fixes: joystick, sponge and helpers per tank (December 2026, v42)
- **On-screen joystick** (`src/minigames/joystick.js`) in Big Gulp, Abyss Expedition, Shipwreck, Kelp forest, Reef Grand Prix and Splash Show, because a dragging finger covered the fish. It appears under the left thumb anywhere on the left half and follows it. The right thumb taps at the same time. Menus take taps everywhere. Fishing pond and Light chase still use dragging.
- **Games and trips pay 85%** (`GAME_PAY`): star coins, coins picked up, the coral garden's coins and released fish. Contests, orders, medals and treasure are unchanged.
- **Algae belongs to the tank.** No game shows it, and glass doesn't get dirtier during a game. Each tank gives its own warning.
- **The sponge** (`src/sim/sponge.js`) replaces the Glass cleaning game. Take it from the Bag and rub. Cleanliness rises with every patch, and each fish gets up to 36 fun for a fully green tank. No timer, stars or coins.
- **Growing up takes 20% longer:** 6 to 24 minutes of play.
- **Helpers belong to one tank** and can't be moved. Prices are the same everywhere. In older saves they stay in the tank that was open. "Different helpers" goals count each kind once across all tanks.
- The settings wheel has eight equal teeth.

## Safer games, a tidier screen and joystick options (December 2026, v43)
- **Fish stay clear of the buttons** so they are easier to tap. `src/ui/uiZones.js` measures the buttons, and `pickTarget`/`updateMotion` in `src/sim/behaviour.js` keep swimming, sleeping and sulking fish out of those places. Food, partners, toys and prey may still lead behind a button. Sand fish rest in the gap between the buttons or just above their edge. While the buttons are hidden, fish use the whole tank.
- **Tank care waits during full-screen games** (`careHidden`): no hunger, illness, health loss or use of the extra time in a wrong tank. Fish still age and grow, and eggs, treasure and helpers go on. Games inside the visible tank change nothing.
- **Game bar:** one row, with the tank's counters hidden. The hint is a line of text under it. Coral garden and Fishing pond show your coins.
- **Messages come one at a time** (`src/ui/toasts.js`), each for at least 1.8 seconds. An answer to a tap comes at once. During a game they wait until the results card is closed, except those marked `now` (fish in danger, news from the game itself). Then similar ones are joined and at most three are shown, warnings first.
- **Joystick options** in Settings, with a place to try them: under the thumb or fixed in the corner, left or right side, three sizes, three sensitivities (`state.settings.stick`, `src/data/controls.js`). On the right side, the games' buttons and texts change sides too. No option makes a fish faster.
- **Vibration** (`src/audio/haptics.js`) for bumps, bites, records, three stars and the loss of a fish. It can be switched off. Browsers on iPhones don't support it.

## The bell, and slower growing (December 2026, v44)
- **A bell next to the settings wheel** (`src/ui/news.js`, `src/sim/news.js`) lists everything that happens by itself: hungry, grown or sick fish, babies, quests, visitors, tips and so on. A number shows how many are unread, and it is red when a fish is in danger.
- **Every message has a kind** (`toasts.show(text, { kind })`): `news` goes only to the bell and is the default, `danger` also pops up (starving, getting weak in a wrong tank, eaten, died), `answer` is a short pop-up when a tap didn't work or asked for information, and `quiet` shows nowhere. During games only danger pops up. This replaces the waiting line of v43.
- **Topics** (`TOPICS`) put similar news on one line ("3 fish are getting hungry") and remove what is solved: a fish has eaten, a quest is claimed, a visitor has left.
- **Tapping news** leads to the fish, asking first if it lives in another tank, or to the right panel. The newest 40 messages of the last 3 days are saved in `state.news`.
- **Growing up takes 1.3 times longer** in both steps: 7.8 to 31.2 minutes of play. Young fish keep their progress.

## Fish panel order and the update button (December 2026, v45)
- **Fish panel:** the name comes first, then species and rarity, then the picture with speed, agility and stamina next to it. None of that scrolls. Below it: warnings (illness, wrong home), hunger, health, happiness, growth, and then the rest.
- **"Check for updates"** in Settings compares `src/version.js` on the website with the running version. "Update now" saves, lets the new service worker take over and reloads. Without a successful save it doesn't reload. It is hidden in the Android app, whose files are built in. The automatic update stays.

## Tank prices (December 2026, v46)
- **Each new tank costs more than the last** (`tankPrice` in `src/sim/tanks.js`): 1,000 coins for the 2nd, 1.5 times more for each up to the 5th (3,400), double for each of the 6th to 8th (27,000), then 1.1 times more for each. The 10th costs 32,650 and the 20th 84,750. A flatter curve was tested first: from level 25 a tank then took only 2 to 5 minutes of saving. Tanks already owned count. No limit and no level, as before.

## Males and females look different (December 2026, v47)
- **The rule:** adult males carry a feature on top or at the tail, adult females one on the face or belly. Every one of the 58 fish shapes has its own pair, listed with names in `src/data/sexLooks.js`. Babies and juveniles look alike. Bella has none.
- Features are painted by `src/render/sexArt.js` inside `paintFish()`, so they show everywhere a real fish is drawn. They use the fish's own colours where possible. They are not inherited and not saved.
- The Fishdex shows both side by side. In the shop, choosing Male or Female changes the pictures and names the feature.

## Star value, stronger breeding, My fish stays open (December 2026, v48)
- **Star value** (`src/data/stars.js`): the inherited plus or minus in speed, agility and stamina (each -30 to +30), as 0 to 100% of the best possible for the species. 0 stars below 50%, 1 from 50%, 2 from 66%, 3 from 82%, 4 only for exactly 100%. Worked out from the genes, never saved. Bella is always perfect (v54). Shop fish get about 42 to 58%.
- **Price:** 2 stars sell for 1.25x, 3 stars for 1.6x, perfect fish for 3x, also in customer orders.
- It shows in the fish panel (tap for the appraisal, three bars from 0 to 15) and in My fish, with sorting and filters.
- **Babies vary more:** each inherited stat copy changes by up to 14 points (was 1.5). Breeding the best two of 6 to 10 babies reaches 85 to 90% in 4 to 5 generations. Looks are inherited as before.
- **Protected** (padlock) replaces the old star on a fish. The saved field is still `starred`.
- **My fish stays open** next to the fish panel (`view`: full, beside, folded). It folds away behind a "‹ My fish" tab to show the tank, does so by itself while choosing a partner or showing a trick, and comes back after games.
- **Treasures never lie under buttons** (`restSpot` in `src/sim/treasures.js`): free sand first, otherwise in a bubble just above the buttons. Checked every second against `src/ui/uiZones.js`. The drifting chest looks for a free place too.

## Cuddly starfish and stat foods (December 2026, v49)
- **Cuddly starfish** (helper, level 11 and 22): pets a fish every 20 or 10 seconds. Each is a real pet (+8 fun, +3 friendship) and shares the 90-second wait per fish with the Pet button (`petWait` in `src/sim/wellbeing.js`). Lowest friendship first; the fish whose panel is open is left to the player. Its pets count for quests and daily tasks, and Bella pays her full 100 coins. Only her woof makes a sound.
- **Stat foods** (`STAT_FOODS` in `src/data/upgrades.js`): Swift plankton (speed, level 5), Nimble algae (agility, 7) and Hearty mussels (stamina, 9), 2 portions for 250 coins and 3 pearls. +20 to one stat for 10 minutes of real time, in games and the speed race.
- **Given to a chosen fish** with Boost on the fish panel, even when it is full. Never dropped in the water, so the auto-feeder doesn't use them. One boost at a time (`fish.statBoost`); another food replaces it after a question.
- **Babies keep a part:** if the boost runs when the eggs are laid, each boosted parent adds +5 to that stat in every baby, so +10 with the same food twice. It is written into the genes, so it raises the star value and is passed on. The limit of +30 stays. The parent's own genes, price and star value don't change.
- **Pace:** with 8 babies per generation and food for both parents each time, generation 3 reaches about 89% (76% without) and the first perfect fish comes after about 7 generations.

## Growing while away, Love krill and shiny pairs (December 2026, v50)
- **Young fish grow while the game is closed** (`growAway` in `src/sim/fish.js`): half of what they have left after 4 hours, proportionally less for shorter breaks, never more. Each break counts anew, but no fish becomes an adult without play. All tanks count. Unwell fish and fish in a wrong tank without extra time don't grow. Age, hunger, health and eggs still wait.
- **The background counts as away** (`SaveManager.visibility`): a locked phone or another app. Saves made in the background keep the time the page was hidden, so the break counts exactly once, also when the browser closes the page there. Imports and backups give no growth.
- **Love krill:** if a parent ate it, each egg has a 50% chance of +5 in a random stat, for good. It adds up with stat foods, up to the limit of +30. The forecast leaves it out.
- **Two shiny parents** have shiny babies in 50% of eggs, 75% if both are very happy. One shiny parent stays at 25%.

## Love krill for both parents (December 2026, v51)
- The effect doubles when both parents ate it (`krillParents` in `src/sim/breeding.js`): every egg gets +5 in a random stat (50% with one parent), and the added chances are +20 points for legendary (was 10), +6.7 for mythic (3.3) and +10 for shiny (5). The shorter rest stays per parent.

## Helpers work while you're away (December 2026, v52)
- **A break** is the time a tank wasn't on screen: another tank, the game closed or the phone locked. `workAway` in `src/sim/helpersAway.js` works out what its helpers did when the tank is shown again. Under a minute nothing happens. Hunger, illness, algae and eggs still wait.
- **Hermit crab:** when the sand is full it takes half of it, up to 1, 2 or 3 times by tier (`baskets`), so ½, 1 or 1½ sands extra per break. These give no XP: with XP, level 50 came after 20 h instead of 29 h in the simulator. What fits on the sand stays for you. Fish now drop in order of time, so every fish gets its turn. The sorter sells the ticked kinds of what the crab collected.
- **Starfish, shrimp and bubble toy:** up to 1 hour of work. Bella pays for at most 10 pets per break.
- **Octopus:** at most one couple, whose eggs are already laid. **Nurse, feeder and snails** see to what was wrong when you left.
- **Messages:** from 10 minutes on, in the welcome-back dialog, or as one line in the bell after a tank switch or a locked phone.
- **Economy check.** Five simulated runs each: level 50 after 27.9 h on average (29.0 h in v51), with about 22% more coins earned over the whole game.

## Love krill for a chosen fish (January 2027, v53)
- **Boost on the fish panel also gives Love krill** (`giveKrill` in `src/sim/tank.js`), even to a full fish. The effect is the same as from the water, and dropping it in the water still works.
- It runs next to a stat food; neither replaces the other. By hand it can't be given again until it runs out, and only to grown fish that lay eggs, so no portion is wasted.

## Bella is always perfect (January 2027, v54)
- **All stats 100 and four stars (100%)**, at any age and in any mood (`perfect` in `src/data/species.js`). Nothing is saved, so every Bella players already have is perfect too.
- Boost is hidden for her, because nothing goes above 100. How she swims in the tank, her 100 coins per pet, and not being sold, bred or counted in the family records stay the same.

## Hall of fame (January 2027, v55)
- **A gold statue for each species** of which you have had a perfect (100%) fish: the "Hall of fame" tab in Goals (`src/sim/hall.js`, `src/ui/hall.js`). Any perfect fish in any tank counts, also from before this version. The statue stays when the fish is gone.
- **Prizes,** claimed by tapping: 300 coins and 3 pearls (common), 500 and 4, 900 and 6, 2,000 and 12, 4,000 and 20 (mythic). Every 10 species a big one: 2,000 coins and 15 pearls times 1, 2, 3…, with 2 portions of each stat food and Love krill. No XP.
- The Fishdex shows these species in a gold frame. Bella gets a statue, but no prize, and she doesn't count.

## Breeding helper (January 2027, v56)
- **"Best pairs" page in My fish** (`src/sim/matchmaker.js`): choose a species and what to breed for (stars, speed, agility or stamina), and see the three couples from all tanks whose average baby is best, with the forecast, the star value and the chance of a perfect baby.
- Only grown fish of the same species. Species without a gold statue come first, then the ones closest to perfect. It shows who isn't ready and why, and when the two live in different tanks. Pairing stays with the player.
- **The forecast is more honest near the limit:** each of the two gene copies is capped on its own, so two perfect parents have a perfect baby in about 2% of eggs, not 14%. This also corrects the numbers shown while choosing a partner. Breeding itself is unchanged.

## Bella's adventures (January 2027, v57)
- **Once a day,** after about 40 seconds with her tank on screen, Bella swims off and is back half a minute later with a parcel above her head. Tap it to open it (`src/sim/bellaTrips.js`). It is packed and saved when she leaves, so it also waits after closing the game. Never during games, decorating or a dialog, or while her panel is open. Missed days don't add up.
- **Presents:** one of coins (about 150 + 25 per level), 3 to 5 pearls, 2 portions of a food, or 3 doses of medicine.
- **Souvenirs:** in a third of the parcels, and at the latest in the sixth, one of 12 (`src/data/souvenirs.js`), never twice. They stand on her Fishdex page. The full set brings 5,000 coins and 50 pearls. One trip a day, however many Bellas there are.
- Nothing mentions this to players who haven't found her.
