/**
 * FROSTBITE ALLEY - shared constants for the curling game.
 * Logical world is 1600x900. The sheet is horizontal; stones are thrown
 * left to right. All values are in world pixels unless noted. No imports,
 * named exports only.
 */

export const WORLD = { w: 1600, h: 900 };

// Playing sheet rectangle (x80..1520, y150..750, centre y450).
export const SHEET = { x: 80, y: 150, w: 1440, h: 600 };

// The hack (footing pad) where a throw starts.
export const HACK = { x: 190, y: 450 };

// The house (target) with concentric ring radii, largest to smallest.
export const HOUSE = { x: 1290, y: 450, rings: [150, 104, 58, 24] };

// The hog line: a stone must cross this x to stay in play.
export const HOG_X = 455;

// Line near the back wall past which the sheet ends.
export const BACK_X = 1452;

// Stone body radius in world pixels.
export const STONE_R = 19;

// Number of ends in the match.
export const ENDS = 4;

// Stones each team throws per end.
export const STONES_PER_END = 6;

// Ice deceleration in px/s^2. Used as the friction magnitude.
export const FRICTION = 138;

// Team palette. Team 0 is the player (teal/cyan), team 1 the rival
// (coral/amber). Colors are vivid so they pop on pale ice.
export const TEAMS = [
  {
    name: 'TIDEGLIDE',
    color: '#12c2b0',
    dark: '#0a6f65',
    light: '#7cf2e6',
    handle: '#0b4f48',
  },
  {
    name: 'EMBERLINE',
    color: '#ff7a3d',
    dark: '#a63c14',
    light: '#ffbf8f',
    handle: '#7a2b0d',
  },
];

// Maps aim.power (0..1) to initial launch speed in px/s.
export const POWER_SPEED = { min: 300, max: 700 };
