/**
 * Decoration catalogue. `type` names the artwork in render/decorArt.js.
 * Prices in coins (and pearls for special pieces); `level` unlocks it.
 */
export const DECOR_CATEGORIES = [
  { id: 'plants', label: 'Plants' },
  { id: 'corals', label: 'Corals' },
  { id: 'rocks', label: 'Rocks & shells' },
  { id: 'structures', label: 'Structures' },
  { id: 'themed', label: 'Themed sets' },
];

export const DECOR_ITEMS = [
  // plants
  { type: 'grassTuft',    name: 'Sea grass',        category: 'plants', price: { coins: 25 },  level: 1, desc: 'A bright little tuft that sways in the current.' },
  { type: 'seaweedGreen', name: 'Green seaweed',    category: 'plants', price: { coins: 40 },  level: 1, desc: 'Tall wavy ribbons of green.' },
  { type: 'seaweedOlive', name: 'Olive seaweed',    category: 'plants', price: { coins: 40 },  level: 2, desc: 'Two soft olive ribbons.' },
  { type: 'leafyStalk',   name: 'Leafy stalks',     category: 'plants', price: { coins: 55 },  level: 2, desc: 'Slender stems covered in little leaves.' },
  { type: 'seaweedRust',  name: 'Sunset seaweed',   category: 'plants', price: { coins: 70 },  level: 3, desc: 'Rusty-red and olive ribbons, full of colour.' },
  { type: 'redTwig',      name: 'Red twig weed',    category: 'plants', price: { coins: 80 },  level: 4, desc: 'A delicate branching plant in deep red.' },
  { type: 'kelpTall',     name: 'Giant kelp',       category: 'plants', price: { coins: 150 }, level: 7, desc: 'Towers up through the water with golden floats.' },
  // corals
  { type: 'branchCoral',  name: 'Finger coral',     category: 'corals', price: { coins: 60 },  level: 1, desc: 'Cheerful orange fingers reaching upward.' },
  { type: 'lettuceCoral', name: 'Lettuce coral',    category: 'corals', price: { coins: 75 },  level: 3, desc: 'A frilly green dome.' },
  { type: 'anemone',      name: 'Pink anemone',     category: 'corals', price: { coins: 110 }, level: 4, desc: 'Waving pink tentacles on a red base.' },
  { type: 'tubeCoral',    name: 'Tube coral',       category: 'corals', price: { coins: 90 },  level: 5, desc: 'A cluster of pink organ-pipe tubes.' },
  { type: 'brainCoral',   name: 'Brain coral',      category: 'corals', price: { coins: 120 }, level: 6, desc: 'A big purple dome with honeycomb dimples.' },
  { type: 'mushroomCoral',name: 'Mushroom coral',   category: 'corals', price: { coins: 380 }, level: 17, desc: 'Peachy caps on slender stalks.' },
  { type: 'seaFan',       name: 'Purple sea fan',   category: 'corals', price: { coins: 160 }, level: 8, desc: 'A lacy fan that ripples gently.' },
  // rocks & shells
  { type: 'rock',         name: 'Lavender rock',    category: 'rocks', price: { coins: 20 },  level: 1, desc: 'A smooth rock. Every one is a little different.' },
  { type: 'pebbles',      name: 'Pebble pile',      category: 'rocks', price: { coins: 30 },  level: 2, desc: 'A neat pile of blue-grey pebbles.' },
  { type: 'sponges',      name: 'Cup sponges',      category: 'rocks', price: { coins: 45 },  level: 3, desc: 'Three little orange sponges.' },
  { type: 'starfish',     name: 'Big starfish',     category: 'rocks', price: { coins: 65 },  level: 4, desc: 'A sunny orange starfish resting on the sand.' },
  { type: 'conch',        name: 'Spiral conch',     category: 'rocks', price: { coins: 95 },  level: 6, desc: 'A large pink-and-cream spiral shell.' },
  { type: 'crystals',     name: 'Glow crystals',    category: 'rocks', price: { coins: 450, pearls: 4 }, level: 14, desc: 'A cluster of crystals that glows softly.' },
  { type: 'clam',         name: 'Bubbling clam',    category: 'rocks', price: { coins: 220, pearls: 3 }, level: 9, desc: 'Opens now and then to show off a pearl, with a puff of bubbles.' },
  // structures
  { type: 'archRock',     name: 'Rock arch',        category: 'structures', price: { coins: 180 }, level: 5, desc: 'A natural arch fish love to swim past.' },
  { type: 'cave',         name: 'Little cave',      category: 'structures', price: { coins: 200 }, level: 7, desc: 'A cosy hiding place with a dark doorway.' },
  { type: 'chest',        name: 'Treasure chest',   category: 'structures', price: { coins: 260 }, level: 8, desc: 'Its lid creaks open to release bubbles.' },
  { type: 'anchor',       name: 'Old anchor',       category: 'structures', price: { coins: 240 }, level: 10, desc: 'A rusty anchor, half sunk in the sand.' },
  { type: 'shipwreck',    name: 'Little shipwreck', category: 'structures', price: { coins: 900, pearls: 8 }, level: 21, desc: 'A sunken boat with a tattered sail still waving.' },
  { type: 'volcano',      name: 'Bubble volcano',   category: 'structures', price: { coins: 1100, pearls: 10 }, level: 26, desc: 'A tiny glowing volcano that puffs out bubbles.' },
  { type: 'fishStatue',   name: 'Golden fish statue', category: 'structures', price: { coins: 2000, pearls: 25 }, level: 28, desc: 'A shining trophy for a master aquarist.' },
  { type: 'castle',       name: 'Sand castle',      category: 'structures', price: { coins: 600, pearls: 10 }, level: 12, desc: 'A little castle with towers and flags. Bubbles rise from the top.' },
  // 2.0 extras
  { type: 'seaGlass',     name: 'Sea glass',        category: 'rocks', price: { coins: 140 }, level: 15, desc: 'Smooth, frosted pebbles of coloured glass.' },
  { type: 'mossBall',     name: 'Moss balls',       category: 'plants', price: { coins: 160 }, level: 20, desc: 'Three soft, round balls of fuzzy green moss.' },
  { type: 'lighthouse',   name: 'Tiny lighthouse',  category: 'structures', price: { coins: 1800, pearls: 18 }, level: 48, desc: 'Its little lamp turns and glows. Lovely at night.' },
  // themed sets
  { type: 'snowRock',     name: 'Snowy rock',       category: 'themed', theme: 'arctic', price: { coins: 220 }, level: 18, desc: 'A grey boulder wearing a fluffy cap of snow.' },
  { type: 'iceCrystals',  name: 'Ice crystals',     category: 'themed', theme: 'arctic', price: { coins: 480, pearls: 4 }, level: 22, desc: 'Frozen shards that shimmer, and glow at night.' },
  { type: 'iceArch',      name: 'Ice arch',         category: 'themed', theme: 'arctic', price: { coins: 700, pearls: 6 }, level: 24, desc: 'A frozen arch dripping with icicles.' },
  { type: 'lavaRocks',    name: 'Lava rocks',       category: 'themed', theme: 'volcanic', price: { coins: 420 }, level: 25, desc: 'Dark rocks with warm, glowing cracks.' },
  { type: 'vent',         name: 'Bubbling vent',    category: 'themed', theme: 'volcanic', price: { coins: 820, pearls: 6 }, level: 27, desc: 'A tall chimney that puffs warm water and bubbles.' },
  { type: 'basaltColumns',name: 'Basalt columns',   category: 'themed', theme: 'volcanic', price: { coins: 650 }, level: 30, desc: 'Six-sided stone pillars made by cooling lava.' },
  { type: 'amphora',      name: 'Old amphora',      category: 'themed', theme: 'sunken', price: { coins: 520 }, level: 31, desc: 'A clay jar from a long-lost city.' },
  { type: 'column',       name: 'Broken column',    category: 'themed', theme: 'sunken', price: { coins: 760, pearls: 5 }, level: 33, desc: 'A marble pillar that has seen better days.' },
  { type: 'ruinArch',     name: 'Ruined gateway',   category: 'themed', theme: 'sunken', price: { coins: 1100, pearls: 9 }, level: 35, desc: 'What is left of a grand city gate.' },
  { type: 'statueHead',   name: 'Stone head',       category: 'themed', theme: 'sunken', price: { coins: 1300, pearls: 12 }, level: 37, desc: 'A huge, calm stone face, half buried in the sand.' },
  { type: 'gumdrops',     name: 'Gumdrop rocks',    category: 'themed', theme: 'candy', price: { coins: 600 }, level: 38, desc: 'Sugar-dusted gumdrops in every flavour.' },
  { type: 'candyCoral',   name: 'Candy coral',      category: 'themed', theme: 'candy', price: { coins: 900, pearls: 6 }, level: 40, desc: 'Striped sugar branches topped with sweets.' },
  { type: 'lollipopKelp', name: 'Lollipop kelp',    category: 'themed', theme: 'candy', price: { coins: 1200, pearls: 10 }, level: 41, desc: 'Swirly lollipops on bendy stalks.' },
  { type: 'candyCane',    name: 'Candy cane',       category: 'themed', theme: 'candy', price: { coins: 1000, pearls: 8 }, level: 43, desc: 'A giant peppermint cane stuck in the sand.' },
  // contest trophies (won, not bought)
  { type: 'trophyBronze', name: 'Bronze trophy',    category: 'trophies', trophy: true, price: { coins: 200 }, level: 0, desc: 'Won at a fish contest.' },
  { type: 'trophySilver', name: 'Silver trophy',    category: 'trophies', trophy: true, price: { coins: 400 }, level: 0, desc: 'Won at a fish contest.' },
  { type: 'trophyGold',   name: 'Gold trophy',      category: 'trophies', trophy: true, price: { coins: 800 }, level: 0, desc: 'Won at a fish contest.' },
  { type: 'trophyChampion', name: 'Champion cup',   category: 'trophies', trophy: true, price: { coins: 1600 }, level: 0, desc: 'Only the very best fish win this one.' },
  // presents from the regulars (Play → Orders)
  { type: 'shipWheel', name: 'Captain\'s wheel', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Captain Barnaby.' },
  { type: 'gramophone', name: 'Golden gramophone', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Madame Coraline.' },
  { type: 'brassGlobe', name: 'Brass globe', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Professor Finch.' },
  { type: 'mailbox', name: 'Red mailbox', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Zuri the courier.' },
  { type: 'gardenGnome', name: 'Garden gnome', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Old Moss.' },
  { type: 'toyRobot', name: 'Toy robot', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Pip.' },
  { type: 'telescope', name: 'Star telescope', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Stella Nightingale.' },
  { type: 'circusTent', name: 'Little circus', category: 'trophies', trophy: true, price: { coins: 1000 }, level: 0, desc: 'A thank-you from Tumble the acrobat.' },
];

export const DECOR_BY_TYPE = Object.fromEntries(DECOR_ITEMS.map((d) => [d.type, d]));

/** Coins returned when selling a stored decoration. */
export const decorRefund = (type) => Math.floor((DECOR_BY_TYPE[type]?.price.coins || 0) * 0.5);

/** XP for placing a newly bought decoration. */
export const XP_DECOR = 5;
