# Version 47: males and females look different

## Context
Today only a small symbol in the fish panel shows whether a fish is male or female. The user wants to see it on the fish itself, with one feature that only males and one that only females of each species have.

## The rule
- **Males carry theirs on top or at the tail. Females carry theirs on the face or belly.** Each species does it in its own way.
- **Adults only.** Young fish look alike. Your grown-up fish get their feature right away with the update.
- Features use the fish's own colours, so they fit every colour variant and shiny fish. There are no loose dots, because those looked like a rash before.
- Rare hatch-only fish share a shape with an ordinary species, so they share its features too. That makes 58 shapes. Bella stays as she is.

## All features

**First fish**

| Species | Male | Female |
|---|---|---|
| Sunny Dotfish, Golden Dotfish | curly tuft on the head | rosy cheek |
| Bubble Puff | small three-point mohawk | white bib under the mouth |
| Stripe Dart, Neon Dartling | two long threads on the tail | golden band under the eye |
| Cherry Guppy | long sword on the lower tail | round pale belly |
| Pebble Goby | tall pointed flag on the back | peach-coloured throat |
| Mint Molly | striped edge on a taller sail fin | round belly with a dark edge |
| Ember Wrasse, Phoenix Wrasse | flame-shaped crest | light mask around the eye |
| Tigerstripe Barb | red hump on the forehead | golden belly |

**Uncommon fish**

| Species | Male | Female |
|---|---|---|
| Ribbon Eel | tall feather on the head | two petals on the nose |
| Moon Disc | long thread on the top fin | silver collar under the chin |
| Lantern Tetra | white flag on the top fin | glowing cheek |
| Fanfin Betta, Rainbow Fanfin | long pointed rays on the tail | small egg bump under the belly |
| Puffer Pom, Harlequin Puffer | spiky hairdo | fluffy collar |
| Curly Seahorse, Twin-tail Seahorse | tall crown | round belly |
| Glass Angel, Snowdrift Angel | two crossed top threads | heart on the cheek |
| Jelly Bell, Moonlit Jelly | small antenna with a ball on top | lace edge under the bell |
| Flutterfin | swallow tips on the tail | long eyelashes |

**Reef and rare fish**

| Species | Male | Female |
|---|---|---|
| Spotted Boxfish | two little horns | red lips |
| Zebra Glider | long streamer from the sail | yellow cheek patch |
| Pearlback Grouper, Crowned Grouper | hump behind the head | pearl necklace at the throat |
| Leafy Drifter | leafy antlers | flower on the belly |
| Paddle Turtle, Pearl Turtle | long pointed tail | pink cheek and lashes |
| Sapphire Tang, Royal Tang | blade at the base of the tail | white chin |
| Thorny Lionet | extra-long first spine with a flag | long feathery chin beard |
| Lantern Angler, Abyss King | second, smaller lantern on the back | big painted lips |
| Speckled Moray, Deep Leviathan | spiky mane behind the head | pale throat pouch |
| Paintbox Dragonet, Aurora Dragonet | very tall first fin ray | orange cheek swirl |
| Hammer Pup, Storm Hammer | notched tip on a taller back fin | white spectacles around the eye |
| Giant Sunfloat, Solar Sunfloat | bump on the forehead | wide smile with a blush |
| Velvet Manta, Celestial Manta | two streamers on the tail | light heart on the belly |
| Starlight Ray | star at the end of the tail | half moon on the cheek |
| Crystal Finling, Prismfin | crystal spike on the back | diamond on the cheek |

**Hunters, stingers and fish with special needs**

| Species | Male | Female |
|---|---|---|
| Razor Piranha | jagged comb | dark eyeliner |
| Volt Eel | lightning bolt standing on the head | striped yellow throat |
| Ghost Glassfish | see-through sail | pink glowing belly |
| Silver Barracuda | black tail tips | light band along the jaw |
| Stone Stinger | tall seaweed tuft | small shell on the cheek |
| Reef Shark | second small back fin with a dark tip | light swoosh on the cheek |
| Emperor Arowana | golden crest plate | curled chin whisker |
| Sun Dancer | three extra-long sun rays | orange sun on the cheek |
| Frost Finner | icicle crown | snowflake on the cheek |
| River Racer | high humped back, like a real salmon | rosy belly |
| Glimmer Squid | pointed cap on the cloak tip | curled lashes |
| Lava Snapper | smoking little volcano on the back | glowing ember lips |
| Snow Crab Hopper | tall fluffy tuft | pink bow-shaped fur on the belly |
| Gulper Ghost | second light on the tail | glowing throat stripe |
| Sabre Pike | long swept-back crest | yellow chin stripe |
| Veil Stinger | pointed tip on the bell | veil across the lower face |
| Thunder Ray | double bolt on the tail | yellow cheek flash |
| Mirror Scaler | long back-swept top fin tip | golden mirror scale on the cheek |
| Shy Jawfish | striped fin like a fan on the head | wide blue lips |
| Pepper Loach | small red cap | pale spectacles around the eye |
| Dumbo Drifter | curl on top of the head | blushing cheeks |
| Arctic Tuna | long sickle fin on the back | ice-blue cheek |
| Torrent Flyer | longer lower tail blade | silver belly band |
| Painted Parrotfish | blue hump on the forehead | pink lips |
| Paper Nautilus | pointed tip on the shell | lashes and a pale cheek |
| Storm Marlin | double tip on the sail | pearl-white cheek |

If one of these is hard to see at the size of a fish in the tank, I make it bigger or bolder. If it still doesn't work, I replace it, keep the rule, and tell you which one changed.

## Changes
- **`src/data/sexLooks.js` (new):** for every shape, the male and female feature with its name, building block, position and colour.
- **`src/render/sexArt.js` (new):** a small set of building blocks, such as crest, horns, streamer, hump, cheek, lips, lashes, collar and belly. Drawn with the helpers of `src/render/fishKit.js`.
- **`paintFish()` in `src/render/geneArt.js`:** every real fish already goes through it, so tank, panels, games, family tree and orders follow by themselves. Male features go behind the fish and swing with the tail. Belly features stay inside the body outline, like the inherited markings.
- **`portraitFit()`:** leaves room so tall crests and long threads aren't cut off in pictures.
- **Fishdex** (`src/ui/fishdex.js`): the page of a species you know shows a male and a female side by side, with a line such as "Male: tall crown. Female: round belly".
- **Shop** (`src/ui/shop.js`): choosing Male or Female changes the pictures and names the feature. "Surprise" shows the plain fish.
- Nothing is added to the save file, and speed, price, breeding and tap areas stay the same.
- `game-design.md`, version 47 in `src/version.js` and `sw.js`, and a copy of this plan in `docs/v47-plan.md`.

## Verification
- **Tests** (`tests/tests.html`): every species has both features with different names; no two species share the same pair; adults show theirs, babies, juveniles and Bella don't; a male and a female picture of every species differ clearly from each other and from the plain fish at tank size; male features change only the top or tail, female ones only the face or belly; nothing is cut off in portraits; Fishdex and shop show the right one.
- **All tests** in four parallel parts. Prices don't change, so the balance simulator isn't needed.
- **I look at pictures of all 58 pairs** large and at tank size, plus colour variants, shiny fish, very big and small fins, stripes, sick fish and the wavy eels while moving. Also the Fishdex page and the shop at 667×375.
- **Speed:** a tank with 30 adults must run as smoothly as in version 46.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.

## Changed while drawing
These did not show well enough, or looked like something else: Bubble Puff f pink bib, Ember Wrasse f blue ring around the eye, Flutterfin f pink lashes, Sapphire Tang m white blade, Paintbox Dragonet f yellow swirl, Hammer Pup f dark spectacles, Velvet Manta f pink heart, Volt Eel f dark throat stripes, Silver Barracuda f pink jaw band, Pepper Loach m yellow cap and f golden spectacles, Arctic Tuna f yellow cheek, Torrent Flyer f golden belly band. The rule is unchanged. The final list is in `src/data/sexLooks.js`.
