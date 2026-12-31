/**
 * Helpers: creatures, machines and gadgets that take care of chores while
 * you play and, within limits, while you are away. Each has 1–2 tiers and can be switched off any time.
 * `tiers[i].effect` is the plain-words description of tier i+1.
 */
export const HELPER_GROUPS = [
  { id: 'creature', title: 'Creatures', note: 'Little tank-mates that help out. They don\'t take up fish space.' },
  { id: 'machine', title: 'Machines', note: 'Equipment that keeps the tank running.' },
  { id: 'gadget', title: 'Gadgets', note: 'Small tools that make looking after your fish easier.' },
];

export const HELPERS = [
  // ---------- creatures ----------
  {
    id: 'snail', group: 'creature', name: 'Glass snail',
    desc: 'Crawls over the glass and eats the algae. Up to three snails can work together.',
    more: [{ coins: 600 }, { coins: 1200 }], // prices of the second and third snail
    tiers: [
      { price: { coins: 300 }, level: 5, effect: 'Each snail eats algae much faster than it grows', clean: 7.5 },
      { price: { coins: 900, pearls: 3 }, level: 14, effect: 'Every snail eats twice as fast', clean: 15 },
    ],
  },
  {
    id: 'crab', group: 'creature', name: 'Hermit crab',
    desc: 'Scuttles along the sand and collects treasures for you.',
    tiers: [
      { price: { coins: 450 }, level: 7, effect: 'Collects treasures. While you are away: half a sand extra', speed: 45, baskets: 1 },
      { price: { coins: 1200, pearls: 4 }, level: 15, effect: 'Collects much faster. While you are away: 1 full sand extra', speed: 85, baskets: 2 },
      { price: { coins: 4000, pearls: 20 }, level: 42, effect: 'Races across the sand. While you are away: 1½ sands extra', speed: 140, baskets: 3 },
    ],
  },
  {
    id: 'shrimp', group: 'creature', name: 'Playful shrimp',
    desc: 'Visits bored fish to play with them and keeps their fun from running low.',
    tiers: [
      { price: { coins: 700 }, level: 10, effect: 'Keeps fun above 50%', every: 14, upTo: 50 },
      { price: { coins: 1800, pearls: 6 }, level: 20, effect: 'Keeps fun above 75%', every: 9, upTo: 75 },
    ],
  },
  {
    id: 'starfish', group: 'creature', name: 'Cuddly starfish',
    desc: 'Floats from fish to fish and pets them, for fun and friendship. Fish that know you least go first.',
    tiers: [
      { price: { coins: 900 }, level: 11, effect: 'Pets a fish every 20 seconds', every: 20 },
      { price: { coins: 2200, pearls: 7 }, level: 22, effect: 'Pets a fish every 10 seconds', every: 10 },
    ],
  },
  {
    id: 'octopus', group: 'creature', name: 'Matchmaker octopus',
    desc: 'Brings together ready couples of the same species so they lay eggs.',
    options: [
      { id: 'starred', label: 'Only protected fish' },
      { id: 'room', label: 'Keep 2 spaces free in the tank', def: true },
    ],
    tiers: [
      { price: { coins: 1500, pearls: 5 }, level: 18, effect: 'Pairs a couple every 2 minutes', every: 120 },
      { price: { coins: 3000, pearls: 12 }, level: 30, effect: 'Pairs a couple every 45 seconds', every: 45 },
    ],
  },
  {
    id: 'nurse', group: 'creature', name: 'Seahorse nurse',
    desc: 'Treats sick fish using medicine from your bag.',
    tiers: [
      { price: { coins: 1200, pearls: 4 }, level: 21, effect: 'Treats one sick fish at a time' },
    ],
  },
  // ---------- machines ----------
  {
    id: 'feeder', group: 'machine', name: 'Auto-feeder',
    desc: 'Hangs in the tank and drops basic flakes before your fish get hungry. Fish in your other tanks don\'t get hungry while you are away.',
    options: [{ id: 'premium', label: 'Use treats from the bag first (tier 2)', tier: 2 }],
    tiers: [
      { price: { coins: 600 }, level: 8, effect: 'Checks every 20 seconds', every: 20 },
      { price: { coins: 1500, pearls: 5 }, level: 17, effect: 'Checks twice as often, can use treats', every: 10 },
      { price: { coins: 4500, pearls: 22 }, level: 44, effect: 'Checks every 5 seconds', every: 5 },
    ],
  },
  {
    id: 'filter', group: 'machine', name: 'Water filter',
    desc: 'Keeps the water clear so algae grows slower.',
    tiers: [
      { price: { coins: 400 }, level: 6, effect: 'Algae grows at half speed', filter: 0.5 },
      { price: { coins: 1100, pearls: 4 }, level: 16, effect: 'Algae grows at a quarter speed', filter: 0.25 },
      { price: { coins: 3800, pearls: 18 }, level: 38, effect: 'Algae hardly grows at all', filter: 0.1 },
    ],
  },
  {
    id: 'bubbler', group: 'machine', name: 'Bubble toy',
    desc: 'A little diver that puffs out rings of bubbles for your fish to play in.',
    tiers: [
      { price: { coins: 550 }, level: 9, effect: 'Bubble rings every 4 minutes', every: 240, fun: 5 },
      { price: { coins: 1400, pearls: 4 }, level: 19, effect: 'Bigger rings every 2½ minutes', every: 150, fun: 7 },
    ],
  },
  {
    id: 'incubator', group: 'machine', name: 'Egg warmer',
    desc: 'A warm glow under the eggs helps them hatch sooner.',
    tiers: [
      { price: { coins: 900, pearls: 2 }, level: 12, effect: 'Eggs hatch 50% faster', speed: 1.5 },
      { price: { coins: 2000, pearls: 6 }, level: 24, effect: 'Eggs hatch twice as fast', speed: 2 },
    ],
  },
  {
    id: 'sorter', group: 'machine', name: 'Treasure sorter',
    desc: 'Sells the treasure kinds you choose as soon as they\'re collected.',
    options: [
      { id: 'shell', label: 'Sell shells', def: true },
      { id: 'glowstone', label: 'Sell glowstones' },
      { id: 'gem', label: 'Sell sea gems' },
      { id: 'goldNugget', label: 'Sell gold nuggets' },
    ],
    tiers: [{ price: { coins: 1000, pearls: 3 }, level: 14, effect: 'Sells the kinds you tick' }],
  },
  // ---------- gadgets ----------
  {
    id: 'timer', group: 'gadget', name: 'Smart food timer',
    desc: 'Lets the auto-feeder slide along the top and drop food right above the hungriest fish.',
    needs: 'feeder',
    tiers: [{ price: { coins: 500 }, level: 11, effect: 'Aimed feeding' }],
  },
  {
    id: 'lamp', group: 'gadget', name: 'Mood lamp',
    desc: 'A soft, warm light that makes the tank cosier.',
    tiers: [
      { price: { coins: 800, pearls: 3 }, level: 15, effect: 'Comfort +5 for every fish', comfort: 5 },
      { price: { coins: 1800, pearls: 8 }, level: 28, effect: 'Comfort +8 for every fish', comfort: 8 },
      { price: { coins: 5000, pearls: 30 }, level: 49, effect: 'Comfort +12 for every fish', comfort: 12 },
    ],
  },
  {
    id: 'alarm', group: 'gadget', name: 'Egg alarm',
    desc: 'A little chime and a note when an egg is about to hatch.',
    tiers: [{ price: { coins: 250 }, level: 10, effect: 'Tells you before eggs hatch' }],
  },
];

export const HELPER_BY_ID = Object.fromEntries(HELPERS.map((h) => [h.id, h]));
