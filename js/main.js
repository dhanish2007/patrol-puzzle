(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Lock the internal canvas buffer to the fixed logical resolution.
  canvas.width = GAME_CONFIG.WIDTH;
  canvas.height = GAME_CONFIG.HEIGHT;

  // Keep the canvas aspect ratio intact inside the viewport.
  function resizeCanvasDisplay() {
    const padding = 32;
    const maxWidth = Math.max(320, window.innerWidth - padding);
    const maxHeight = Math.max(180, window.innerHeight - padding);
    const scale = Math.min(maxWidth / GAME_CONFIG.WIDTH, maxHeight / GAME_CONFIG.HEIGHT);

    canvas.style.width = `${Math.floor(GAME_CONFIG.WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(GAME_CONFIG.HEIGHT * scale)}px`;
  }

  let lastTime = 0;

  function update(dt) {
    // Placeholder for player movement, guard AI, stealth checks, etc.
    void dt;
  }

  function drawGrid() {
    const { WIDTH, HEIGHT, TILE_SIZE, COLORS } = GAME_CONFIG;
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = TILE_SIZE; x < WIDTH; x += TILE_SIZE) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
    }

    for (let y = TILE_SIZE; y < HEIGHT; y += TILE_SIZE) {
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
    }

    ctx.stroke();
  }

  function drawEnvironment() {
    const { WIDTH, HEIGHT, COLORS } = GAME_CONFIG;

    // Floor background
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawGrid();

    // Shadow zones
    ctx.fillStyle = COLORS.shadowZone;
    for (const zone of LEVEL_MAP.shadows) {
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    }

    // Exit zone
    const { exit } = LEVEL_MAP;
    ctx.fillStyle = COLORS.exitFill;
    ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
    ctx.strokeStyle = COLORS.exitBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(exit.x, exit.y, exit.w, exit.h);

    ctx.fillStyle = COLORS.exitBorder;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EXIT', exit.x + exit.w / 2, exit.y + exit.h / 2);

    // Spawn marker
    ctx.strokeStyle = COLORS.spawnRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(LEVEL_MAP.spawn.x, LEVEL_MAP.spawn.y, 16, 0, Math.PI * 2);
    ctx.stroke();

    // Cover objects
    for (const block of LEVEL_MAP.cover) {
      ctx.fillStyle = COLORS.coverFill;
      ctx.fillRect(block.x, block.y, block.w, block.h);
      ctx.strokeStyle = COLORS.coverBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(block.x, block.y, block.w, block.h);
    }

    // Walls
    for (const wall of LEVEL_MAP.walls) {
      ctx.fillStyle = COLORS.wallFill;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = COLORS.wallBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    }

    // Subtle resolution badge
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${WIDTH} × ${HEIGHT}`, WIDTH - 32, HEIGHT - 30);
  }

  function render() {
    drawEnvironment();
  }

  function gameLoop(timestamp) {
    const dt = lastTime ? (timestamp - lastTime) / 1000 : 0;
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  window.addEventListener('resize', resizeCanvasDisplay);
  resizeCanvasDisplay();
  requestAnimationFrame(gameLoop);
})();
