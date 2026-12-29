# Version 43: safer games, a tidier screen, joystick settings, vibration and fish that stay clear of buttons

## Context
The user asked what else can be improved or fixed. I looked through the code and the version 42 pictures, and the user picked five points. They then added a sixth: fish should avoid swimming under the buttons, so they are easier to tap. They haven't tried version 42 on a phone yet, so the joystick's default feel stays the same; the new settings let them tune it. Reef Rescue levels, the three small games and breeding were offered but not picked, so they stay unchanged.

## 1. Fish stay clear of the buttons
- **Problem:** fish wander over the whole screen (`pickTarget` in `src/sim/behaviour.js`). The buttons cover much of the bottom and part of the top, and a fish under a button can't be tapped.
- **New `src/ui/uiZones.js`:** measures where the top bar, settings wheel and both button groups really are, converts that to tank coordinates and adds a small margin. It measures again when the screen size or the buttons change, so it fits every phone and tablet.
- **Swimming** (`src/sim/behaviour.js`):
  - New targets and resting places are picked outside these zones, also counting the fish's size.
  - A fish that ends up under a button swims out gently, with no jumps.
  - Fish may still pass behind a button on their way to food, a partner, a toy or prey, and leave afterwards.
- **Fish that live on the sand** may walk behind the buttons, because the sand is where the buttons are, but they stop to rest only in the open part.
- **Crowded tanks:** if there isn't enough open space, fish use the edges of the zones instead of piling up in the middle.
- While the buttons are hidden (games, Decorate, sponge) fish use the whole tank. Side panels don't count as buttons: they open only for a moment.
- Treasure usually falls where the fish is, so less of it lands behind buttons too.

## 2. Tank care pauses during games
- **Problem:** hunger, illness and the harm from a wrong tank go on while a full-screen game hides the fish. Hunting already pauses.
- **Fix:** one check in `src/game.js`, `careHidden` (a running game with `scene = true`). While it is true:
  - `updateNeeds` in `src/sim/fish.js` gets a `rest` option: no hunger, no health loss, no use of the extra time in a wrong tank. **Age and growth go on.** A fish that can't grow now (too weak, or in a wrong tank) still doesn't.
  - `src/sim/illness.js`: no new illness, and sick fish don't get weaker.
- Eggs, treasure and helpers work as before. Light chase, Bubble pop and Fish says happen in the visible tank, so nothing changes there.

## 3. Tidy game bar
- The top bar (level, coins, pearls, happiness, tank) is hidden during games, like in Decorate mode (`styles.css`, `body.minigame`).
- The game bar becomes one row: name, score, time, Stop. The hint moves to a small line of its own under it, without the white box. On narrow phones the name is left out, so nothing wraps.
- Coral garden and Fishing pond sell things, so the bar shows your coins there (`static showCoins = true`). Abyss Expedition already shows them.

## 4. Fewer pop-up messages
All in `src/ui/toasts.js`, so the roughly 135 places that send messages mostly stay as they are:
- **One message at a time.** Others wait in line. With several waiting, each is shown for less time, but at least 1.8 seconds.
- **During games** messages wait until the results card is closed. Two kinds still show at once: messages from the game itself, and warnings about a fish in danger (`now: true`).
- **After a game** similar messages are joined, for example "3 fish are hungry". At most three are shown, warnings first. Waiting messages older than two minutes are dropped, unless they are warnings.
- The line is emptied when you switch tanks or load a save.

## 5. Joystick settings
A new "Joystick" section in Settings (`src/ui/settings.js`), saved in `state.settings` and checked when loading (`src/save/schema.js`):

| Setting | Choices | Default |
|---|---|---|
| Position | under your thumb, always in the corner | under your thumb |
| Side | left, right | left |
| Size | small, medium, large | medium |
| Sensitivity | gentle, normal, quick | normal |

- A small practice area below shows a fish you can steer right away.
- `src/minigames/joystick.js` and `manager.js` read the settings when a game starts. Sensitivity only changes how far you push for full speed, so no choice makes a fish faster.
- **Right side:** the joystick takes the right half, and the buttons move left: the toy fish in Abyss Expedition, the item button in Reef Grand Prix and the ship's plan in Shipwreck. Texts say "left" or "right" to match.

## 6. Vibration
- **New `src/audio/haptics.js`,** connected to game events like the sounds in `src/audio/hookup.js`, using the browser's `navigator.vibrate`:
  - short buzz: bumping into something or missing
  - tiny buzz: a fish bites
  - double buzz: a new record or three stars
  - long buzz: a fish of yours is eaten or dies
- At most one buzz every 150 milliseconds. Coins and ordinary points don't buzz.
- A "Vibration" switch in Settings, on by default. Where vibration isn't supported, such as in the browser on iPhones, the switch is hidden.
- The Android app needs the vibration permission in `android/AndroidManifest.xml`. It only takes effect once the app is built and installed again; the website doesn't need it.

## Docs
`game-design.md`, version 43 in `src/version.js` and `sw.js`, and a copy of this plan in `docs/v43-plan.md`.

## Verification
- **New tests** in `tests/tests.html`:
  - buttons: 5, 15 and 30 fish swim for ten minutes on phone and tablet sizes. I compare how often the middle of a fish is under a button before and after; the goal is under 3% for swimming fish and under 10% for fish on the sand. No jumps, no piles, and fish still reach food behind buttons
  - care: a hungry, a sick and a wrongly housed fish don't change during ten minutes of a full-screen game, while a young one grows; everything goes on afterwards
  - messages: one at a time, waiting during games, joining, warnings at once, emptied on tank switch
  - joystick: every setting, right side with buttons on the left and two thumbs, damaged settings fall back to the defaults, older saves open
  - vibration: right events, the pause between buzzes, off switch, no error where it isn't supported
- **All existing tests** in four parallel parts, and autopilot runs of the six joystick games on both sides.
- **Balance simulator:** level 50 must stay within 25 to 35 hours. If it doesn't, I stop and tell you.
- **Pictures** at 844×390, 667×375 and tablet size: full tanks with the buttons, the bar in all 18 games and trips, the settings, and right-handed and left-handed play.
- I can't feel vibration or try a real phone here, so those two are for you to check.

## Publishing
If everything passes: commit without `bella-export/`, test a clean copy, push to `main` (this updates the website) and check that the live files match. If something fails, I don't push and tell you why.
