// Single-screen environment layout defined in fixed logical coordinates (960x540).
const LEVEL_MAP = {
  timeLimit: 90, // seconds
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

// Level 2 — Increased difficulty with 3 guards, 3 switches, 2 doors, 2 barriers, 3 movable crates, and 2 light controls.
const LEVEL_2_MAP = {
  timeLimit: 120, // seconds
  interactionLimit: 6, // strict cap on switch / light-control interactions
  spawn: { x: 68, y: 462, radius: 18 },
  exit: { x: 868, y: 42, w: 60, h: 84 },

  vents: [
    { x: 132, y: 120, w: 48, h: 24 },
    { x: 380, y: 264, w: 48, h: 24 },
    { x: 560, y: 420, w: 48, h: 24 },
    { x: 780, y: 312, w: 48, h: 24 },
  ],

  shadows: [
    { x: 24, y: 396, w: 108, h: 120 },
    { x: 24, y: 24, w: 112, h: 96 },
    { x: 396, y: 24, w: 120, h: 84 },
    { x: 408, y: 428, w: 116, h: 88 },
    { x: 744, y: 408, w: 108, h: 108 },
  ],

  patrolAreas: [
    {
      id: 'west-wing',
      speed: 88,
      waitDuration: 0.45,
      zone: { x: 180, y: 60, w: 180, h: 420 },
      waypoints: [
        { x: 212, y: 92 },
        { x: 328, y: 92 },
        { x: 328, y: 256 },
        { x: 212, y: 256 },
        { x: 212, y: 444 },
        { x: 328, y: 444 },
      ],
    },
    {
      id: 'central-cross',
      speed: 96,
      waitDuration: 0.4,
      patrolMode: 'pingpong',
      zone: { x: 404, y: 120, w: 224, h: 288 },
      waypoints: [
        { x: 440, y: 156 },
        { x: 588, y: 156 },
        { x: 588, y: 270 },
        { x: 440, y: 270 },
        { x: 440, y: 378 },
        { x: 588, y: 378 },
      ],
    },
    {
      id: 'east-vault',
      speed: 92,
      waitDuration: 0.45,
      zone: { x: 676, y: 60, w: 172, h: 360 },
      waypoints: [
        { x: 716, y: 96 },
        { x: 816, y: 96 },
        { x: 816, y: 384 },
        { x: 716, y: 384 },
      ],
    },
  ],

  walls: [
    // Outer boundary
    { x: 0, y: 0, w: 960, h: 24 },
    { x: 0, y: 516, w: 960, h: 24 },
    { x: 0, y: 24, w: 24, h: 492 },
    { x: 936, y: 24, w: 24, h: 492 },

    // West divider (gap at y: 150..270 with barrier-1)
    { x: 148, y: 24, w: 24, h: 126 },
    { x: 148, y: 270, w: 24, h: 246 },

    // Center-west divider (door-1 at y: 210..310)
    { x: 368, y: 24, w: 24, h: 186 },
    { x: 368, y: 310, w: 24, h: 206 },

    // Center-east divider (barrier-2 at y: 120..220, gap at y: 336..444)
    { x: 644, y: 24, w: 24, h: 96 },
    { x: 644, y: 220, w: 24, h: 116 },
    { x: 644, y: 444, w: 24, h: 72 },

    // Vault exit guard wall (door-2 at y: 24..144)
    { x: 848, y: 144, w: 24, h: 372 },
  ],

  cover: [
    { x: 244, y: 160, w: 48, h: 48 },
    { x: 488, y: 204, w: 56, h: 40 },
    { x: 488, y: 304, w: 56, h: 40 },
    { x: 740, y: 228, w: 48, h: 64 },
  ],

  movableCrates: [
    { x: 248, y: 324, w: 40, h: 40, startX: 248, startY: 324 },
    { x: 428, y: 76, w: 40, h: 40, startX: 428, startY: 76 },
    { x: 748, y: 416, w: 40, h: 40, startX: 748, startY: 416 },
  ],

  barriers: [
    { id: 'l2-barrier-1', x: 155, y: 150, w: 10, h: 120, isOpen: false, switchId: 'l2-sw-b1' },
    { id: 'l2-barrier-2', x: 651, y: 120, w: 10, h: 100, isOpen: false, switchId: 'l2-sw-b2' },
  ],

  lightControls: [
    { id: 'l2-light-1', x: 296, y: 64, radius: 12, lightsOn: true },
    { id: 'l2-light-2', x: 520, y: 468, radius: 12, lightsOn: true },
  ],

  doors: [
    { id: 'l2-door-1', x: 372, y: 210, w: 16, h: 100, isOpen: false, switchId: 'l2-sw-d1' },
    { id: 'l2-door-2', x: 852, y: 24, w: 16, h: 120, isOpen: false, switchId: 'l2-sw-exit' },
  ],

  switches: [
    {
      id: 'l2-sw-b1',
      x: 84,
      y: 210,
      radius: 12,
      activated: false,
      targetDoorId: 'l2-barrier-1',
      targetType: 'barrier',
      label: 'B1',
      wire: [
        { x: 84, y: 210 },
        { x: 160, y: 210 },
      ],
    },
    {
      id: 'l2-sw-d1',
      x: 216,
      y: 472,
      radius: 12,
      activated: false,
      targetDoorId: 'l2-door-1',
      targetType: 'door',
      label: 'DOOR 1',
      wire: [
        { x: 216, y: 472 },
        { x: 380, y: 472 },
        { x: 380, y: 310 },
      ],
    },
    {
      id: 'l2-sw-b2',
      x: 560,
      y: 68,
      radius: 12,
      activated: false,
      targetDoorId: 'l2-barrier-2',
      targetType: 'barrier',
      label: 'B2',
      wire: [
        { x: 560, y: 68 },
        { x: 656, y: 68 },
        { x: 656, y: 120 },
      ],
    },
    {
      id: 'l2-sw-exit',
      x: 760,
      y: 468,
      radius: 12,
      activated: false,
      targetDoorId: 'l2-door-2',
      targetType: 'door',
      label: 'EXIT DOOR',
      wire: [
        { x: 760, y: 468 },
        { x: 860, y: 468 },
        { x: 860, y: 144 },
      ],
    },
  ],
};

const LEVELS = [LEVEL_MAP, LEVEL_2_MAP];
