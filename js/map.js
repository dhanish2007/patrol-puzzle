// Single-screen environment layout defined in fixed logical coordinates (960x540).
const LEVEL_MAP = {
  spawn: { x: 84, y: 270 },

  exit: { x: 864, y: 228, w: 60, h: 84 },

  // Perimeter and interior walls
  walls: [
    // Outer boundary
    { x: 0, y: 0, w: 960, h: 24 },
    { x: 0, y: 516, w: 960, h: 24 },
    { x: 0, y: 24, w: 24, h: 492 },
    { x: 936, y: 24, w: 24, h: 492 },

    // Interior dividers
    { x: 220, y: 24, w: 28, h: 170 },
    { x: 220, y: 346, w: 28, h: 170 },
    { x: 468, y: 168, w: 28, h: 204 },
    { x: 700, y: 24, w: 28, h: 140 },
    { x: 700, y: 376, w: 28, h: 140 },
  ],

  // Low cover objects / crates
  cover: [
    { x: 330, y: 120, w: 64, h: 48 },
    { x: 330, y: 372, w: 64, h: 48 },
    { x: 564, y: 246, w: 56, h: 48 },
  ],

  // Dark shadow zones where the player can stay hidden
  shadows: [
    { x: 24, y: 24, w: 120, h: 120 },
    { x: 24, y: 396, w: 120, h: 120 },
    { x: 496, y: 24, w: 140, h: 96 },
    { x: 496, y: 420, w: 140, h: 96 },
    { x: 728, y: 396, w: 120, h: 120 },
  ],
};
