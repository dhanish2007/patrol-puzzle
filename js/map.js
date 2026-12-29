// Single-screen environment layout defined in fixed logical coordinates (960x540).
const LEVEL_MAP = {
  // Player starting position
  spawn: { x: 84, y: 270, radius: 18 },

  // Exit / extraction point
  exit: { x: 864, y: 222, w: 64, h: 96 },

  // Background architectural details (floor vents & shadow zones)
  vents: [
    { x: 112, y: 210, w: 48, h: 24 },
    { x: 356, y: 258, w: 48, h: 24 },
    { x: 604, y: 120, w: 48, h: 24 },
    { x: 780, y: 258, w: 48, h: 24 },
  ],

  shadows: [
    { x: 24, y: 24, w: 128, h: 124 },
    { x: 24, y: 392, w: 128, h: 124 },
    { x: 496, y: 24, w: 152, h: 96 },
    { x: 496, y: 420, w: 152, h: 96 },
    { x: 736, y: 396, w: 120, h: 120 },
  ],

  // Guard patrol areas and waypoint paths (tuned for easy-medium tutorial pacing)
  patrolAreas: [
    {
      id: 'west-corridor',
      speed: 72,
      waitDuration: 0.9,
      zone: { x: 260, y: 60, w: 196, h: 420 },
      waypoints: [
        { x: 296, y: 100 },
        { x: 416, y: 100 },
        { x: 416, y: 440 },
        { x: 296, y: 440 },
      ],
    },
    {
      id: 'east-hall',
      speed: 68,
      waitDuration: 1.0,
      zone: { x: 520, y: 156, w: 164, h: 228 },
      waypoints: [
        { x: 560, y: 184 },
        { x: 650, y: 184 },
        { x: 650, y: 356 },
        { x: 560, y: 356 },
      ],
    },
  ],

  // Perimeter and interior walls
  walls: [
    // Outer boundary
    { x: 0, y: 0, w: 960, h: 24 },
    { x: 0, y: 516, w: 960, h: 24 },
    { x: 0, y: 24, w: 24, h: 492 },
    { x: 936, y: 24, w: 24, h: 492 },

    // West divider (with doorway gap y: 204..336)
    { x: 220, y: 24, w: 28, h: 180 },
    { x: 220, y: 336, w: 28, h: 180 },

    // Center pillar / baffle wall
    { x: 468, y: 168, w: 28, h: 204 },

    // East security divider (door sits at y: 220..320)
    { x: 700, y: 24, w: 28, h: 196 },
    { x: 700, y: 320, w: 28, h: 196 },
  ],

  // Low cover objects / obstacles (static consoles)
  cover: [
    { x: 564, y: 246, w: 60, h: 48 },
    { x: 120, y: 318, w: 44, h: 44 },
  ],

  // Movable crates that the player can push around for mobile cover
  movableCrates: [
    { x: 324, y: 140, w: 44, h: 44, startX: 324, startY: 140 },
    { x: 324, y: 356, w: 44, h: 44, startX: 324, startY: 356 },
  ],

  // Retractable laser/security barriers controlled by switches
  barriers: [
    {
      id: 'west-barrier',
      x: 229,
      y: 204,
      w: 10,
      h: 132,
      isOpen: false,
      switchId: 'sw-barrier',
    },
  ],

  // Light control terminals (press E near one to toggle facility lights)
  lightControls: [
    {
      id: 'light-ctrl-1',
      x: 520,
      y: 350,
      radius: 12,
      lightsOn: true,
    },
  ],

  // Security doors controlled by switches
  doors: [
    {
      id: 'east-door',
      x: 706,
      y: 220,
      w: 16,
      h: 100,
      isOpen: false,
      switchId: 'sw-1',
    },
  ],

  // Floor / wall switches linked to doors and barriers
  switches: [
    {
      id: 'sw-barrier',
      x: 164,
      y: 204,
      radius: 12,
      activated: false,
      targetDoorId: 'west-barrier',
      targetType: 'barrier',
      label: 'BARRIER',
      wire: [
        { x: 164, y: 204 },
        { x: 234, y: 204 },
      ],
    },
    {
      id: 'sw-1',
      x: 568,
      y: 68,
      radius: 12,
      activated: false,
      targetDoorId: 'east-door',
      targetType: 'door',
      label: 'DOOR',
      wire: [
        { x: 568, y: 68 },
        { x: 714, y: 68 },
        { x: 714, y: 220 },
      ],
    },
  ],
};
