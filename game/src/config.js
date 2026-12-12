// Mushroom Grotto: cavern shapes, glow palette and pacing. One job: constants.
export const GAME_NAME = 'MUSHROOM GROTTO';
export const GAME_TAGLINE = 'Light the glow-caps. Gather the spores. Find the way out.';

// Six caverns. Each step up is harder for a stated reason: a wider grotto,
// more glow-spores to gather, more drifting spore clouds, and more
// glow-caps and bounce-shrooms placed farther from the safe route.
export const LEVELS = [
  { cols: 13, rows: 11, spores: 3, clouds: 2, glowcaps: 3, bounce: 2, vitality: 4, seed: 7101, note: 'Learn the grotto: light a glow-cap, dodge the drifting spores.' },
  { cols: 17, rows: 13, spores: 4, clouds: 2, glowcaps: 3, bounce: 2, vitality: 3, seed: 7202, note: 'A wider cavern and a fourth glow-spore.' },
  { cols: 21, rows: 15, spores: 4, clouds: 3, glowcaps: 4, bounce: 3, vitality: 3, seed: 7303, note: 'Three spore clouds drift the long corridors.' },
  { cols: 25, rows: 17, spores: 5, clouds: 3, glowcaps: 4, bounce: 3, vitality: 3, seed: 7404, note: 'Five spores, deep in the dark.' },
  { cols: 29, rows: 19, spores: 5, clouds: 4, glowcaps: 5, bounce: 3, vitality: 3, seed: 7505, note: 'Four clouds — watch the warning halos.' },
  { cols: 31, rows: 21, spores: 6, clouds: 4, glowcaps: 5, bounce: 4, vitality: 2, seed: 7606, note: 'The great grotto: six spores, one glowing exit.' },
];

export const PALETTE = {
  page: '#14091f',
  panel: '#221033',
  panelEdge: '#5b3a86',
  floorA: '#4a3568',
  floorB: '#43305f',
  floorDim: '#2a1b40',
  floorLit: '#5a3f7d',
  wall: '#1a0b28',
  wallTop: '#4c2f6e',
  wallEdge: '#0d0516',
  gridLine: 'rgba(190,140,255,0.10)',
  player: '#ffe9a8',
  playerCap: '#ff5d8f',
  playerEdge: '#7a2440',
  exit: '#7dfcd0',
  exitGlow: 'rgba(125,252,208,0.55)',
  spore: '#a8ff6e',
  sporeGlow: 'rgba(168,255,110,0.55)',
  glowcap: '#ffd23f',
  glowcapStem: '#f3e9d2',
  bounce: '#ff9e5e',
  cloud: '#c084fc',
  cloudHalo: 'rgba(192,132,252,0.35)',
  cloudCore: '#e9d5ff',
  text: '#f6eefc',
  muted: '#c4aede',
  accent: '#a8ff6e',
  danger: '#ff7ab8',
  moss: '#6ee7a0',
};

export const STEP_MS = 120;
export const CLOUD_STEP_MS = 900;
export const REVERSED_MS = 8000;
export const CLOUD_SECONDS_COST = 5;
export const HINT_SECONDS_COST = 5;
export const HINT_FLASH_MS = 2600;
export const GLOW_REVEAL_RADIUS = 2;
export const EXPLORE_RADIUS = 1;
