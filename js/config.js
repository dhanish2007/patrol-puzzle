const GAME_CONFIG = {
  // Fixed logical game resolution (16:9)
  WIDTH: 960,
  HEIGHT: 540,

  // Grid settings (960 / 48 = 20 cols, 540 / 45 = 12 rows)
  TILE_SIZE: 48,
  COLS: 20,
  ROWS: 12,

  // Color palette
  COLORS: {
    floor: '#151a24',
    gridLine: 'rgba(255, 255, 255, 0.035)',
    wallFill: '#242c3c',
    wallBorder: '#3a465e',
    shadowZone: 'rgba(8, 10, 16, 0.65)',
    coverFill: '#333d52',
    coverBorder: '#4c5b78',
    spawnRing: 'rgba(72, 199, 142, 0.55)',
    exitFill: 'rgba(245, 197, 66, 0.18)',
    exitBorder: '#f5c542',
    textMuted: '#8b97ad',
  },
};
