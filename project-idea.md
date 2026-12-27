> **Note:** Final, confirmed design decisions are in `game-design.md`, which overrides this file where they disagree.

Build a Modern Cartoon Aquarium Simulator

1. Your task

Create a complete, playable aquarium simulation game inspired by classic casual fish-raising games from the late 2000s, reimagined with a modern, polished presentation.

The game should let the player own an aquarium, purchase fish, feed them manually, watch them grow, breed new fish, collect resources, earn currency, purchase decorations, and gradually develop a beautiful underwater environment.

This is not a realistic aquarium simulator. It is a charming, colourful, relaxing management and collection game.

The goal is to recreate the feeling of those old aquarium games where players enjoyed checking on their fish, feeding them, watching them swim, and discovering new species.

Build the actual game, not just a prototype of its interface or a design document. All visible interactions should work, game mechanics should be connected, and the player should be able to make meaningful progress.

Do not ask questions about technical implementation. Make appropriate technical decisions yourself.

If an important gameplay detail is genuinely ambiguous, ask me before making a decision that would significantly change the game. For smaller details, use sensible game design judgement.

---

2. Visual direction and art style

The attached reference image is the primary visual reference for the aquarium environment.

Reproduce its general visual language and atmosphere, not necessarily its exact composition.

Aquarium appearance

The aquarium should look like a colourful, illustrated underwater world.

Important visual characteristics:

- Bright turquoise and cyan water.
- A soft gradient in the water, with lighter shades near the top and deeper blue shades towards the bottom.
- A sandy seabed along the bottom of the aquarium.
- Colourful underwater plants, seaweed, corals, rocks, shells, and other decorative objects.
- Small bubbles rising through the water.
- Large, open swimming space above the seabed.
- No visible glass walls, tank borders, or realistic aquarium framing.

Fish appearance

Fish should be cute, colourful, and cartoon-like.

Use:

- Simple, rounded and recognisable fish silhouettes.
- Large expressive eyes.
- Bright colours such as orange, yellow, red, green, blue, and purple.
- Distinctive patterns, fins, tails, and body shapes.
- Flat illustrated colouring with subtle shading where appropriate.

Fish should look like individual little characters, not realistic biological models.

Different species should have clearly different appearances. Avoid creating many fish that are simply recoloured copies of the same model.

Environmental details

Include animated bubbles, gently moving plants, subtle underwater particles, and other small ambient animations.

The aquarium should feel alive even when the player is not interacting with it.

Overall aesthetic

The target style is:

- 2D.
- Cartoon and illustration-based.
- Bright and colourful.
- Friendly and slightly whimsical.
- Visually clean and readable.
- Modern in polish, but nostalgic in atmosphere.

Avoid:

- Photorealism.
- Realistic 3D fish.
- Complex realistic water physics.
- Dark or gloomy underwater environments.
- Excessive visual effects.
- Generic mobile-game graphics that do not match the reference.

The aquarium itself should be the main visual attraction.

---

3. Main game screen

The aquarium should occupy most of the available screen.

The player should always be able to see their fish swimming in the aquarium while interacting with the game.

The main screen should contain:

Aquarium

- A large underwater scene.
- Fish swimming freely.
- Underwater plants and decorations.
- Animated bubbles.
- A sandy bottom.
- Visible food particles when feeding.
- Collectible objects when available.

Top interface

Display essential player information:

- Current currency.
- Player level or progression.
- Experience progress.
- Important notifications.

Navigation

Provide clearly accessible controls for:

- Fish shop.
- Inventory.
- Aquarium decorations.
- Fish collection.
- Aquarium management.
- Settings.

The interface should not cover too much of the aquarium.

Use attractive illustrated icons and a friendly, polished interface. Menus should feel like part of the game rather than a generic administrative dashboard.

---

4. Fish collection and species

Fish are the central element of the game.

Create a diverse collection of fish species that players can discover and purchase.

The initial collection should contain at least 12 distinct species, with the possibility of expanding it later.

Each species should have:

- A unique visual design.
- A name.
- A purchase price.
- A characteristic body shape and colour palette.
- A swimming speed.
- A growth duration.
- A maximum adult size.
- Feeding requirements.
- Breeding characteristics.
- A sale value.

Include different types of fish:

- Small, simple colourful fish.
- Round fish.
- Long-bodied fish.
- Fish with distinctive fins or tails.
- Striped and spotted fish.
- Unusual and rare-looking species.

Some species should be common and inexpensive, while others should be more expensive and difficult to obtain.

Fish behaviour

Fish should:

- Swim continuously around the aquarium.
- Move in both directions.
- Change direction naturally.
- Have slightly different swimming speeds.
- Occasionally move vertically.
- React to nearby food.
- Swim towards food when they notice it.
- Stop or slow down briefly when eating.
- Return to normal swimming afterwards.

Avoid making fish move in perfectly repetitive, mechanical patterns.

Each fish should feel like a living creature with its own movement.

Fish should be individually selectable. Clicking a fish should open a small information panel with its name, species, age, growth stage, hunger, health, and other relevant information.

---

5. Fish growth and life cycle

Fish should grow over time.

Newly purchased fish should be small. As time passes, they should gradually become larger until they reach adulthood.

Include the following stages:

1. Baby fish.
2. Juvenile fish.
3. Adult fish.

Growth should be visually noticeable. A fish should not simply change a hidden statistic.

The information panel should show:

- Current age.
- Current growth stage.
- Growth progress.
- Time remaining until the next stage.
- Current size.

Different species should have different growth rates.

Fish should continue growing while the game is closed.

---

6. Feeding mechanics

Manual feeding is one of the most important interactions in the game.

The player should be able to select a food icon and click anywhere inside the aquarium to release food.

Feeding interaction

1. The player selects the feeding tool.
2. The cursor or pointer changes to indicate that feeding mode is active.
3. The player clicks inside the aquarium.
4. Food particles appear at the selected position.
5. Food particles fall downwards through the water.
6. Nearby fish detect the food and swim towards it.
7. Fish eat the food when they reach it.

Food should have a visible physical presence in the aquarium.

The player should be able to enjoy watching fish gather around falling food.

Hunger

Each fish should have an individual hunger level.

Hunger should gradually increase over time. Feeding reduces hunger.

The player should be able to inspect each fish's hunger level.

If fish are neglected:

- Their health should gradually deteriorate.
- They should become visibly less active or show subtle signs of distress.
- They may eventually die if their needs remain unmet for too long.

Death should be a consequence of prolonged neglect, not a sudden punishment for a short absence.

The player should receive appropriate visual or interface warnings when fish need attention.

Food variety

Include at least one basic food type at the beginning.

The game can later introduce additional food types with different effects, nutritional values, or species preferences.

Do not make feeding unnecessarily complicated.

---

7. Fish reproduction and breeding

Fish should be able to reproduce.

When compatible adult fish of the same species are kept together and their needs are sufficiently met, they should have a chance to breed.

Include:

- Breeding conditions.
- A reproduction cooldown.
- A visible indication when fish are ready to reproduce.
- Eggs or another appropriate reproduction stage.
- Baby fish appearing after a period of development.

Newly born fish should be added to the player's collection and grow over time.

Breeding should provide another way to expand the collection and obtain fish without purchasing every individual from the shop.

Consider allowing some rare visual variations or inherited colour patterns.

---

8. Fish shop

Create a dedicated fish shop where players can browse and purchase fish.

The shop should display individual fish in a catalogue or tile-based layout.

Each tile should include:

- An illustration of the fish.
- Its name.
- Its price.
- A short description.
- Relevant characteristics.
- A purchase button.

The shop should contain multiple species with different prices and unlock requirements.

Some fish should only become available after reaching a certain player level or fulfilling specific conditions.

When the player purchases a fish:

- Currency should be deducted.
- The fish should appear in the aquarium.
- The player should be able to immediately observe and select it.

The shop should feel like a collection catalogue, encouraging the player to discover new species.

---

9. Economy and resources

The game should have a simple but meaningful economy.

The player needs currency to purchase:

- Fish.
- Food.
- Decorations.
- Plants.
- Other aquarium upgrades.

Players should be able to earn currency through aquarium-related activities.

Implement a rewarding economic loop.

Potential sources of income include:

- Selling mature fish.
- Collecting objects or resources produced by fish.
- Breeding and selling offspring.
- Completing aquarium-related milestones.

Fish may periodically produce collectible treasures or other valuable objects, depending on their species.

These objects should appear visibly in the aquarium and be collected by clicking on them.

The player should be able to sell collected items for currency.

The economy should encourage players to develop their aquarium, but avoid excessive grinding.

Players should not be forced to spend money constantly just to keep the aquarium functioning.

---

10. Selling fish

The player should be able to sell fish they own.

This should be available through a fish information panel or a dedicated management interface.

When selling a fish:

- Display its sale value.
- Ask for confirmation.
- Remove the fish from the aquarium after confirmation.
- Award the appropriate currency.

The sale value should depend on relevant characteristics such as species, age, growth stage, and rarity.

The player should never accidentally sell a fish through a single unintended click.

---

11. Aquarium customisation

The player should be able to personalise their aquarium.

Include a decoration shop with objects such as:

- Different underwater plants.
- Corals.
- Rocks.
- Shells.
- Decorative structures.
- Small caves and hiding places.
- Other colourful underwater decorations.

Decorations should be placed directly into the aquarium.

The player should be able to:

- Purchase decorations.
- Place them in the aquarium.
- Move existing decorations.
- Remove decorations.
- Rearrange the underwater environment.

Decorations should have a meaningful visual impact.

Allow the aquarium to gradually become richer and more visually interesting as the player progresses.

Avoid making decoration placement overly complicated.

---

12. Aquarium upgrades

Introduce gradual aquarium progression.

Potential upgrades:

- Increased fish capacity.
- Additional decoration capacity.
- New aquarium areas or backgrounds.
- Access to new fish species.
- Additional food types.
- New decoration categories.

The player should feel that their aquarium is becoming more developed over time.

Upgrades should be clearly explained and have visible effects.

---

13. Real-time simulation and offline progression

This is an essential requirement.

The game must use the actual system date and time to simulate the passage of time.

The aquarium should continue progressing even when the player closes the game.

When the player returns, the game should calculate what happened during their absence.

Use elapsed real-world time to update:

- Fish growth.
- Hunger.
- Health.
- Fish reproduction.
- Egg development.
- Resource production.
- Other time-dependent activities.

The simulation should not depend exclusively on the game remaining open.

For example:

- A fish that was a baby when the player left should be larger when they return.
- Fish should become hungrier while the player is away.
- Eggs should continue developing.
- Collectible resources may accumulate over time.

The game should calculate elapsed time accurately using saved timestamps and the current system time.

Do not simply advance the simulation by a fixed amount every time the application starts.

Offline balance

The player should not feel punished for taking a break.

Offline progression should be balanced so that:

- Short absences do not cause serious problems.
- Hunger and health deteriorate gradually.
- Resources can accumulate while the player is away.
- The player can return to meaningful changes in the aquarium.
- Prolonged neglect can still have consequences.

Consider showing a short welcome-back summary describing what happened while the game was closed.

---

14. Player progression

Introduce a player level and experience system.

Experience can be earned through:

- Purchasing fish.
- Feeding fish.
- Breeding fish.
- Discovering new species.
- Collecting resources.
- Completing milestones.
- Developing the aquarium.

Level progression should unlock new content.

Examples:

- New fish species.
- New decorations.
- Additional food types.
- Aquarium upgrades.
- New features.

The player should always have something interesting to work towards.

Avoid overwhelming the player with too many simultaneous objectives.

---

15. Notifications and feedback

The game should provide clear but unobtrusive feedback.

Examples:

- A fish is hungry.
- A fish has grown.
- Fish have reproduced.
- New eggs have appeared.
- Resources are ready to collect.
- A new species has been unlocked.
- An achievement has been completed.

Notifications should be friendly and visually integrated into the game.

Do not use aggressive alerts, excessive pop-ups, or mechanics designed to pressure the player into returning constantly.

---

16. Long-term gameplay and collection goals

The game should offer reasons to continue playing over many sessions.

Include:

- A fish collection catalogue.
- Species discovery.
- Different rarity levels.
- Breeding.
- Aquarium customisation.
- Unlockable content.
- Player levels.
- Achievements or milestones.

The fish collection should clearly indicate:

- Which species the player owns.
- Which species have been discovered.
- Which species are still locked.
- Which fish can be purchased.
- Which species can potentially be obtained through breeding.

Collecting all species should be a meaningful long-term goal.

---

17. Starting experience

The player should begin with a small, attractive aquarium and a few basic resources.

Provide:

- A starting amount of currency.
- One or two basic fish.
- A small selection of food.
- A simple initial aquarium environment.
- Access to the basic fish shop.

Introduce the mechanics gradually through a short interactive tutorial.

The tutorial should teach the player how to:

1. Select a fish.
2. Inspect its information.
3. Feed it manually.
4. Open the fish shop.
5. Purchase a new fish.
6. Collect resources.
7. Use the decoration interface.

Do not overwhelm the player with all mechanics at once.

---

18. Quality requirements

The game should feel like a complete, coherent product.

Prioritise:

- A beautiful aquarium that is enjoyable to look at.
- Distinctive and charming fish designs.
- Smooth and natural fish movement.
- Satisfying feeding interactions.
- Meaningful fish growth.
- A rewarding economy.
- Clear progression.
- Functional menus and controls.
- Consistent visual design.
- Persistent game progress.

Every major feature described above should be functional, not merely decorative.

Do not create buttons that do nothing.

Do not use placeholder fish, generic repeated graphics, or static mockups as substitutes for actual game content.

Make the aquarium visually rich without overcrowding it.

The game should be enjoyable even when the player simply watches their fish swimming.

19. Final creative direction

The most important thing to preserve is the feeling of a charming virtual aquarium.

Imagine opening the game and seeing a bright turquoise underwater world, with colourful little fish swimming between illustrated plants and corals. You click the food tool, drop a few pieces of food into the water, and watch the fish gather around them. Over time, your fish grow, reproduce, produce resources, and your aquarium becomes more diverse and beautiful.

The game should combine:

- The charm and simplicity of classic aquarium games.
- The satisfaction of collecting and raising fish.
- Light economic and management mechanics.
- A sense of gradual development.
- A relaxing, visually rewarding experience.

Use the attached image as the primary reference for the aquarium's visual identity.

Build a complete playable game that delivers this experience.