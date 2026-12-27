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
- **Hunger only grows while the game is open.** A fish gets hungry about 30 minutes of play time after eating, and a starving fish dies after about 1.5 hours of play time. Each fish varies a little, and bigger fish get hungry and starve faster.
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
- **Paused while the game is closed:** hunger, health, growth and egg development.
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

