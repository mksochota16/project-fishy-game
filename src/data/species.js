/**
 * Species catalogue. Times: growthMin / hatchMin are PLAY minutes; cooldownH and
 * treasure.everyMin are REAL (wall-clock) time. Sizes: adultSize multiplies the
 * base fish length (~100 world units). Values are starting balance; tune freely.
 *
 * `art` names the draw function in render/fishArt.js.
 */
export const RARITY = {
  common:    { label: 'Common',    color: '#7cc96b' },
  uncommon:  { label: 'Uncommon',  color: '#4fb3e8' },
  rare:      { label: 'Rare',      color: '#b07ce0' },
  legendary: { label: 'Legendary', color: '#f5b72e' },
};

export const SPECIES = [
  {
    id: 'sunny_dotfish', name: 'Sunny Dotfish', art: 'sunnyDotfish', rarity: 'common',
    desc: 'A cheerful little round fish freckled with red dots. Always first to the food.',
    price: { coins: 20 }, unlockLevel: 1,
    speed: 58, growthMin: 60, adultSize: 0.9,
    eggs: [1, 3], hatchMin: 10, cooldownH: 4,
    treasure: { kind: 'coin', everyMin: 10 }, sellBase: 30,
  },
  {
    id: 'bubble_puff', name: 'Bubble Puff', art: 'bubblePuff', rarity: 'common',
    desc: 'Soft, round and a little bit shy. Puffs up when startled.',
    price: { coins: 35 }, unlockLevel: 1,
    speed: 40, growthMin: 75, adultSize: 1.0,
    eggs: [1, 2], hatchMin: 12, cooldownH: 4,
    treasure: { kind: 'coin', everyMin: 12 }, sellBase: 45,
  },
  {
    id: 'stripe_dart', name: 'Stripe Dart', art: 'stripeDart', rarity: 'common',
    desc: 'A slim green speedster with bold stripes. Loves zipping across the tank.',
    price: { coins: 50 }, unlockLevel: 2,
    speed: 88, growthMin: 90, adultSize: 0.95,
    eggs: [2, 3], hatchMin: 15, cooldownH: 5,
    treasure: { kind: 'coin', everyMin: 12 }, sellBase: 60,
  },
  {
    id: 'cherry_guppy', name: 'Cherry Guppy', art: 'cherryGuppy', rarity: 'common',
    desc: 'Small cherry-red body, enormous sunny tail. Shows it off constantly.',
    price: { coins: 70 }, unlockLevel: 3,
    speed: 60, growthMin: 100, adultSize: 0.85,
    eggs: [2, 3], hatchMin: 15, cooldownH: 5,
    treasure: { kind: 'shell', everyMin: 15 }, sellBase: 85,
  },
  {
    id: 'ribbon_eel', name: 'Ribbon Eel', art: 'ribbonEel', rarity: 'uncommon', swim: 'eel',
    desc: 'A long purple ribbon that glides in gentle waves along the tank.',
    price: { coins: 140 }, unlockLevel: 5,
    speed: 50, growthMin: 180, adultSize: 1.5,
    eggs: [1, 2], hatchMin: 25, cooldownH: 6,
    treasure: { kind: 'shell', everyMin: 20 }, sellBase: 170,
  },
  {
    id: 'moon_disc', name: 'Moon Disc', art: 'moonDisc', rarity: 'uncommon',
    desc: 'Tall, flat and serene, with a pale crescent on each side.',
    price: { coins: 180 }, unlockLevel: 7,
    speed: 40, growthMin: 240, adultSize: 1.2,
    eggs: [1, 2], hatchMin: 25, cooldownH: 7,
    treasure: { kind: 'coin', everyMin: 18 }, sellBase: 220,
  },
  {
    id: 'lantern_tetra', name: 'Lantern Tetra', art: 'lanternTetra', rarity: 'uncommon', school: true,
    desc: 'Tiny teal fish whose tails glow like little lanterns. Happiest in groups.',
    price: { coins: 120 }, unlockLevel: 8,
    speed: 72, growthMin: 150, adultSize: 0.7,
    eggs: [2, 4], hatchMin: 20, cooldownH: 6,
    treasure: { kind: 'glowstone', everyMin: 18 }, sellBase: 140,
  },
  {
    id: 'fanfin_betta', name: 'Fanfin Betta', art: 'fanfinBetta', rarity: 'uncommon',
    desc: 'Magenta fins that billow like silk scarves with every turn.',
    price: { coins: 260 }, unlockLevel: 10,
    speed: 42, growthMin: 300, adultSize: 1.05,
    eggs: [1, 2], hatchMin: 30, cooldownH: 8,
    treasure: { kind: 'shell', everyMin: 22 }, sellBase: 320,
  },
  {
    id: 'spotted_boxfish', name: 'Spotted Boxfish', art: 'spottedBoxfish', rarity: 'rare',
    desc: 'Charmingly square and covered in spots. Paddles along like a tiny boat.',
    price: { coins: 420 }, unlockLevel: 12,
    speed: 34, growthMin: 420, adultSize: 1.1,
    eggs: [1, 2], hatchMin: 35, cooldownH: 9,
    treasure: { kind: 'gem', everyMin: 25 }, sellBase: 500,
  },
  {
    id: 'zebra_glider', name: 'Zebra Glider', art: 'zebraGlider', rarity: 'rare',
    desc: 'Bold black-and-white stripes and a tall sail fin that catches the current.',
    price: { coins: 560 }, unlockLevel: 15,
    speed: 66, growthMin: 540, adultSize: 1.25,
    eggs: [1, 2], hatchMin: 40, cooldownH: 10,
    treasure: { kind: 'gem', everyMin: 28 }, sellBase: 650,
  },
  {
    id: 'pearlback_grouper', name: 'Pearlback Grouper', art: 'pearlbackGrouper', rarity: 'rare',
    desc: 'A big, gentle blue fish with pearly spots. Sometimes leaves real pearls behind.',
    price: { coins: 700 }, unlockLevel: 18,
    speed: 32, growthMin: 720, adultSize: 1.6,
    eggs: [1, 1], hatchMin: 45, cooldownH: 10,
    treasure: { kind: 'pearl', everyMin: 35 }, sellBase: 850,
  },
  {
    id: 'leafy_drifter', name: 'Leafy Drifter', art: 'leafyDrifter', rarity: 'rare', swim: 'upright',
    desc: 'Drifts upright among the plants, disguised by leafy little fronds.',
    price: { coins: 900, pearls: 10 }, unlockLevel: 22,
    speed: 24, growthMin: 900, adultSize: 1.2,
    eggs: [1, 2], hatchMin: 50, cooldownH: 12,
    treasure: { kind: 'gem', everyMin: 30 }, sellBase: 1100,
  },

  // Breeding-only legendaries
  {
    id: 'golden_dotfish', name: 'Golden Dotfish', art: 'sunnyDotfish', palette: 'golden', rarity: 'legendary',
    breedingOnly: true, parent: 'sunny_dotfish', condition: 'premiumFood',
    hint: 'Sometimes hatches from Sunny Dotfish parents fed premium food.',
    desc: 'A shimmering golden cousin of the Sunny Dotfish. Said to bring good luck.',
    speed: 60, growthMin: 600, adultSize: 1.0,
    eggs: [1, 2], hatchMin: 40, cooldownH: 10,
    treasure: { kind: 'goldNugget', everyMin: 20 }, sellBase: 1500,
  },
  {
    id: 'starlight_ray', name: 'Starlight Ray', art: 'starlightRay', rarity: 'legendary', swim: 'glide',
    breedingOnly: true, parent: 'moon_disc', condition: 'twilightTheme',
    hint: 'Sometimes hatches from Moon Disc parents in the Twilight Deep theme.',
    desc: 'A small ray dusted with constellations that twinkle softly.',
    speed: 45, growthMin: 1200, adultSize: 1.4,
    eggs: [1, 1], hatchMin: 60, cooldownH: 12,
    treasure: { kind: 'pearl', everyMin: 30 }, sellBase: 2200,
  },
  {
    id: 'rainbow_fanfin', name: 'Rainbow Fanfin', art: 'fanfinBetta', palette: 'rainbow', rarity: 'legendary',
    breedingOnly: true, parent: 'fanfin_betta', condition: 'decor10',
    hint: 'Sometimes hatches from Fanfin Betta parents in a tank with 10+ decorations.',
    desc: 'Fins that ripple through every colour of the rainbow.',
    speed: 44, growthMin: 1080, adultSize: 1.1,
    eggs: [1, 1], hatchMin: 60, cooldownH: 12,
    treasure: { kind: 'gem', everyMin: 22 }, sellBase: 2000,
  },
  {
    id: 'crystal_finling', name: 'Crystal Finling', art: 'crystalFinling', rarity: 'legendary', school: true,
    breedingOnly: true, parent: 'lantern_tetra', condition: 'level20',
    hint: 'Sometimes hatches from Lantern Tetra parents once you reach level 20.',
    desc: 'Glass-clear and glowing from within. The rarest fish in the lagoon.',
    speed: 62, growthMin: 1440, adultSize: 0.9,
    eggs: [1, 1], hatchMin: 60, cooldownH: 12,
    treasure: { kind: 'pearl', everyMin: 25 }, sellBase: 2600,
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
