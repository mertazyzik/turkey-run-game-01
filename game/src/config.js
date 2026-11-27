// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.
// "Gobble Dash": a turkey sprints from the farmyard, through the cornfield and the kitchen,
// to the forest gate 2000 m away, while Farmer Bram chases it with a carving knife.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Distance (metres) the turkey must cover to reach the forest gate and escape. */
export const ESCAPE_DISTANCE = 2000;

/** The farmer starts this far behind (metres). At 0 he grabs the turkey: caught. */
export const FARMER_START_GAP = 55;

/** The farmer never gets further back than this; clean running earns the gap back. */
export const FARMER_MAX_GAP = 90;

export const PLAYER = {
  x: 300,
  width: 64,
  height: 76,
  /** Pixels per second the world scrolls at the start; grows with distance. */
  baseSpeed: 340,
  speedPerMetre: 0.16,
  maxSpeed: 560,
  jumpVelocity: 1020,
  gravity: 2600,
  slideTime: 0.8,
  /** Seconds of mercy after a hit, during which nothing else can hurt the turkey. */
  invulnerable: 1.6,
};

export const LIVES = 3;

/** How far the farmer closes in when the turkey stumbles, and how fast clean running reopens it. */
export const FARMER = {
  stumbleGain: 26,
  recoverPerSecond: 3.2,
  /** The farmer throws a knife when the gap is under this (metres) and the timer is up. */
  throwGap: 48,
  throwInterval: 5.5,
  throwIntervalJitter: 1.5,
};

/** Obstacle kinds. `h` is the hitbox height above the ground; `slide` means it must be slid under. */
export const OBSTACLES = {
  fence: { width: 34, height: 78, kind: 'jump' },
  hay: { width: 74, height: 64, kind: 'jump' },
  pumpkin: { width: 56, height: 44, kind: 'jump' },
  puddle: { width: 80, height: 18, kind: 'jump' },
  branch: { width: 90, height: 46, kind: 'slide', top: 118 },
  oven: { width: 120, height: 150, kind: 'jump', hot: true },
  table: { width: 150, height: 92, kind: 'jump' },
};

/** Seconds between obstacle spawns, shrinking as the run goes on. */
export const SPAWN = { start: 1.15, end: 0.72, atDistance: 1800 };

/** Pickups: corn is points, feather is a rare extra life, chilli pushes the farmer back. */
export const PICKUPS = {
  corn: { size: 26, points: 10, interval: 1.5 },
  feather: { size: 30, interval: 17 },
  chilli: { size: 28, interval: 11, pushBack: 22 },
};

/** The three stages of the escape, by distance. Each has its own palette and obstacle set. */
export const STAGES = [
  { name: 'Farmyard', from: 0, to: 600, obstacles: ['fence', 'hay', 'pumpkin', 'puddle'] },
  { name: 'Cornfield', from: 600, to: 1400, obstacles: ['fence', 'hay', 'branch', 'puddle', 'pumpkin'] },
  { name: 'Kitchen', from: 1400, to: 2000, obstacles: ['oven', 'table', 'branch', 'hay'] },
];

export const SCORE = { perMetre: 1, nearMiss: 15, stageBonus: 100 };

export const PALETTE = {
  skyDay: ['#f7c873', '#f2a35e', '#e07a4e'],
  skyKitchen: ['#e8b06a', '#c97e4a', '#8f5a3a'],
  groundFarm: '#7a9b4e',
  groundDirt: '#a9804f',
  groundKitchen: '#8a5a34',
  barn: '#a83c2a',
  barnRoof: '#7c2a1e',
  fenceWood: '#8a6a42',
  hay: '#e0b64f',
  pumpkin: '#e07b2e',
  oven: '#3d3d46',
  ovenDoor: '#17171c',
  table: '#6e4a26',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#f2c94c'],
  turkeyHead: '#d97b6c',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#33507e',
  farmerSkin: '#e8b48a',
  farmerHat: '#d9c27a',
  corn: '#f2c94c',
  feather: '#f2f2f2',
  chilli: '#d93a2b',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#5a3a22',
  text: '#fff7e8',
  darkText: '#3a2417',
  panel: 'rgba(40, 22, 10, 0.72)',
  hudBar: '#f2c94c',
  danger: '#e5534b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
