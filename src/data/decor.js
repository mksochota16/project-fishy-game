/**
 * Decoration catalogue. `type` names the artwork in render/decorArt.js.
 * Prices in coins (and pearls for special pieces); `level` unlocks it.
 */
export const DECOR_CATEGORIES = [
  { id: 'plants', label: 'Plants' },
  { id: 'corals', label: 'Corals' },
  { id: 'rocks', label: 'Rocks & shells' },
  { id: 'structures', label: 'Structures' },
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
];

export const DECOR_BY_TYPE = Object.fromEntries(DECOR_ITEMS.map((d) => [d.type, d]));

/** Coins returned when selling a stored decoration. */
export const decorRefund = (type) => Math.floor((DECOR_BY_TYPE[type]?.price.coins || 0) * 0.5);

/** XP for placing a newly bought decoration. */
export const XP_DECOR = 5;
