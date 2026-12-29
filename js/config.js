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
    floorAlt: '#19202d',
    gridLine: 'rgba(255, 255, 255, 0.04)',
    ventBg: '#10141c',
    ventSlit: '#242d3d',
    wallFill: '#242c3c',
    wallTop: '#2e384d',
    wallBorder: '#3e4c66',
    shadowZone: 'rgba(6, 8, 14, 0.62)',
    coverFill: '#333d52',
    coverHighlight: '#455370',
    coverBorder: '#536485',
    patrolZone: 'rgba(235, 87, 87, 0.07)',
    patrolPath: 'rgba(235, 87, 87, 0.38)',
    patrolDot: 'rgba(235, 87, 87, 0.65)',
    wireColor: 'rgba(86, 204, 242, 0.35)',
    switchIdle: '#56ccf2',
    switchActive: '#48c78e',
    doorClosed: '#e06c75',
    doorClosedFill: 'rgba(224, 108, 117, 0.25)',
    doorOpen: '#48c78e',
    spawnRing: 'rgba(72, 199, 142, 0.7)',
    spawnFill: 'rgba(72, 199, 142, 0.14)',
    exitFill: 'rgba(245, 197, 66, 0.16)',
    exitBorder: '#f5c542',
    textMuted: '#8b97ad',
  },
};
