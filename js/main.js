(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
  const replayLevelBtn = document.getElementById('replayLevelBtn');
  const loseOverlay = document.getElementById('loseOverlay');
  const loseTitle = document.getElementById('loseTitle');
  const loseReason = document.getElementById('loseReason');
  const retryLevelBtn = document.getElementById('retryLevelBtn');
  const startOverlay = document.getElementById('startOverlay');
  const startGameBtn = document.getElementById('startGameBtn');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseRestartBtn = document.getElementById('pauseRestartBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const restartBtn = document.getElementById('restartBtn');
  const selectLevel1Btn = document.getElementById('selectLevel1Btn');
  const selectLevel2Btn = document.getElementById('selectLevel2Btn');

  // Lock the internal canvas buffer to the fixed logical resolution.
  canvas.width = GAME_CONFIG.WIDTH;
  canvas.height = GAME_CONFIG.HEIGHT;

  // Keep the canvas aspect ratio intact inside the viewport.
  function resizeCanvasDisplay() {
    const paddingX = 32;
    const paddingY = 96; // reserve space for top toolbar
    const maxWidth = Math.max(320, window.innerWidth - paddingX);
    const maxHeight = Math.max(180, window.innerHeight - paddingY);
    const scale = Math.min(maxWidth / GAME_CONFIG.WIDTH, maxHeight / GAME_CONFIG.HEIGHT);

    canvas.style.width = `${Math.floor(GAME_CONFIG.WIDTH * scale)}px`;
    canvas.style.height = `${Math.floor(GAME_CONFIG.HEIGHT * scale)}px`;
  }

  const pressedKeys = new Set();
  let currentLevel = 1;
  let activeMap = LEVELS[0];
  const player = new Player(activeMap.spawn.x, activeMap.spawn.y);
  let guards = activeMap.patrolAreas.map((area) => new Guard(area.waypoints, area));

  function loadLevel(levelNumber) {
    currentLevel = Math.max(1, Math.min(LEVELS.length, levelNumber));
    activeMap = LEVELS[currentLevel - 1];
    guards = activeMap.patrolAreas.map((area) => new Guard(area.waypoints, area));
    resetGame();
  }

  function showVictoryScreen() {
    const titleEl = document.getElementById('victoryTitle');
    const textEl = victoryOverlay.querySelector('.overlay-text');
    if (currentLevel >= LEVELS.length) {
      titleEl.textContent = `Level ${currentLevel} Complete!`;
      textEl.textContent = 'You cleared every level without being detected!';
      nextLevelBtn.style.display = 'none';
      replayLevelBtn.textContent = 'Play Again from Level 1';
    } else {
      titleEl.textContent = `Level ${currentLevel} Complete!`;
      textEl.textContent = 'You reached the exit without being detected.';
      nextLevelBtn.style.display = '';
      replayLevelBtn.textContent = `Replay Level ${currentLevel}`;
    }
    victoryOverlay.classList.remove('hidden');
  }

  function hideVictoryScreen() {
    victoryOverlay.classList.add('hidden');
  }

  nextLevelBtn.addEventListener('click', () => {
    loadLevel(currentLevel + 1);
  });

  replayLevelBtn.addEventListener('click', () => {
    loadLevel(currentLevel >= LEVELS.length ? 1 : currentLevel);
  });

  window.addEventListener('keydown', (e) => {
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      pressedKeys.add(e.code);
    }
  });

  window.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    pressedKeys.clear();
  });

  let hasStarted = false;
  let isPaused = false;
  let isDetected = false;
  let hasEscaped = false;
  let isTimeUp = false;
  let isOutOfResources = false;
  let wasDetectedThisLevel = false;
  let alertFlashTimer = 0;
  let footstepTimer = 0;
  let timeRemaining = activeMap.timeLimit ?? 90;
  let score = 0;
  let lastScoreGain = 0;
  let interactionsLeft = activeMap.interactionLimit ?? Infinity;
  let lastTime = 0;
  let lastEnvSignature = Pathfinding.getEnvironmentSignature(activeMap);

  function showLoseScreen(title, reason) {
    loseTitle.textContent = title;
    loseReason.textContent = reason;
    loseOverlay.classList.remove('hidden');
  }

  function hideLoseScreen() {
    loseOverlay.classList.add('hidden');
  }

  function hasUnfinishedObjectives() {
    return activeMap.doors.some((d) => !d.isOpen);
  }

  function updateLevelButtons() {
    selectLevel1Btn.classList.toggle('active', currentLevel === 1);
    selectLevel2Btn.classList.toggle('active', currentLevel === 2);
  }

  function setPaused(paused) {
    if (!hasStarted || isDetected || hasEscaped || isTimeUp || isOutOfResources) return;
    isPaused = paused;
    pauseOverlay.classList.toggle('hidden', !isPaused);
    pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
  }

  function restartGame(resetScore = true) {
    if (resetScore) score = 0;
    isPaused = false;
    pauseOverlay.classList.add('hidden');
    pauseBtn.textContent = 'Pause';
    guards = activeMap.patrolAreas.map((area) => new Guard(area.waypoints, area));
    resetGame();
    updateLevelButtons();
  }

  startGameBtn.addEventListener('click', () => {
    hasStarted = true;
    startOverlay.classList.add('hidden');
    restartGame(true);
  });

  pauseBtn.addEventListener('click', () => setPaused(!isPaused));
  resumeBtn.addEventListener('click', () => setPaused(false));
  restartBtn.addEventListener('click', () => restartGame(true));
  pauseRestartBtn.addEventListener('click', () => restartGame(true));

  selectLevel1Btn.addEventListener('click', () => {
    hasStarted = true;
    startOverlay.classList.add('hidden');
    loadLevel(1);
    restartGame(true);
  });

  selectLevel2Btn.addEventListener('click', () => {
    hasStarted = true;
    startOverlay.classList.add('hidden');
    loadLevel(2);
    restartGame(true);
  });

  retryLevelBtn.addEventListener('click', () => {
    restartGame(true);
  });

  function resetGame() {
    hideVictoryScreen();
    hideLoseScreen();
    player.x = activeMap.spawn.x;
    player.y = activeMap.spawn.y;
    player.inShadow = false;
    // Automatically recalculate guard paths whenever environment objects change
    const envSignature = Pathfinding.getEnvironmentSignature(activeMap);
    if (envSignature !== lastEnvSignature) {
      lastEnvSignature = envSignature;
      for (const guard of guards) {
        guard.recalculatePath(activeMap);
      }
    }

    isDetected = false;
    hasEscaped = false;
    isTimeUp = false;
    isOutOfResources = false;
    wasDetectedThisLevel = false;
    timeRemaining = activeMap.timeLimit ?? 90;
    interactionsLeft = activeMap.interactionLimit ?? Infinity;

    for (const sw of activeMap.switches) {
      sw.activated = false;
    }
    for (const door of activeMap.doors) {
      door.isOpen = false;
    }
    for (const barrier of activeMap.barriers) {
      barrier.isOpen = false;
    }
    for (const crate of activeMap.movableCrates) {
      crate.x = crate.startX;
      crate.y = crate.startY;
    }
    for (const ctrl of activeMap.lightControls) {
      ctrl.lightsOn = true;
    }
    for (const guard of guards) {
      guard.isAlerted = false;
    }
  }

  function canUseInteraction() {
    return interactionsLeft > 0;
  }

  function consumeInteraction() {
    if (Number.isFinite(interactionsLeft)) {
      interactionsLeft = Math.max(0, interactionsLeft - 1);
    }
  }

  function handleInteract() {
    if (isDetected || hasEscaped || !canUseInteraction()) return;

    // Toggle light control terminals
    for (const ctrl of activeMap.lightControls) {
      const dist = Math.hypot(player.x - ctrl.x, player.y - ctrl.y);
      if (dist <= ctrl.radius + player.radius + 18) {
        ctrl.lightsOn = !ctrl.lightsOn;
        SoundFX.playSwitch();
        consumeInteraction();
        return;
      }
    }

    // Toggle switches manually with E
    for (const sw of activeMap.switches) {
      const dist = Math.hypot(player.x - sw.x, player.y - sw.y);
      if (dist <= sw.radius + player.radius + 14) {
        sw.activated = !sw.activated;
        SoundFX.playSwitch();
        consumeInteraction();
        if (sw.targetType === 'barrier') {
          const barrier = activeMap.barriers.find((b) => b.id === sw.targetDoorId);
          if (barrier) {
            barrier.isOpen = sw.activated;
            SoundFX.playDoor(barrier.isOpen);
          }
        } else {
          const door = activeMap.doors.find((d) => d.id === sw.targetDoorId);
          if (door) {
            door.isOpen = sw.activated;
            SoundFX.playDoor(door.isOpen);
          }
        }
        return;
      }
    }
  }

  function loadLevel(levelNumber) {
    currentLevel = Math.max(1, Math.min(LEVELS.length, levelNumber));
    activeMap = LEVELS[currentLevel - 1];
    guards = activeMap.patrolAreas.map((area) => new Guard(area.waypoints, area));
    resetGame();
  }

  function showVictoryScreen() {
    const titleEl = document.getElementById('victoryTitle');
    const textEl = victoryOverlay.querySelector('.overlay-text');
    if (currentLevel >= LEVELS.length) {
      titleEl.textContent = `Level ${currentLevel} Complete!`;
      textEl.textContent = 'You cleared every level without being detected!';
      nextLevelBtn.style.display = 'none';
      replayLevelBtn.textContent = 'Play Again from Level 1';
    } else {
      titleEl.textContent = `Level ${currentLevel} Complete!`;
      textEl.textContent = 'You reached the exit without being detected.';
      nextLevelBtn.style.display = '';
      replayLevelBtn.textContent = `Replay Level ${currentLevel}`;
    }
    victoryOverlay.classList.remove('hidden');
  }

  function hideVictoryScreen() {
    victoryOverlay.classList.add('hidden');
  }

  nextLevelBtn.addEventListener('click', () => {
    loadLevel(currentLevel + 1);
  });

  replayLevelBtn.addEventListener('click', () => {
    loadLevel(currentLevel >= LEVELS.length ? 1 : currentLevel);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && (isDetected || hasEscaped)) {
      resetGame();
    } else if (e.code === 'KeyE') {
      handleInteract();
    }
  });

  function update(dt) {
    if (!hasStarted || isPaused || isDetected || hasEscaped || isTimeUp || isOutOfResources) {
      return;
    }

    timeRemaining = Math.max(0, timeRemaining - dt);
    if (timeRemaining <= 0) {
      isTimeUp = true;
      SoundFX.playFailure();
      showLoseScreen('Time Up!', 'The timer reached zero before you escaped.');
      return;
    }

    player.update(dt, pressedKeys, activeMap);

    // Subtle footstep sound while moving
    if (player.isMoving) {
      footstepTimer -= dt;
      if (footstepTimer <= 0) {
        SoundFX.playFootstep();
        footstepTimer = 0.28;
      }
    } else {
      footstepTimer = 0;
    }

    // Activate switches when the player walks over them (if interactions remain)
    for (const sw of activeMap.switches) {
      if (!sw.activated && canUseInteraction()) {
        const dist = Math.hypot(player.x - sw.x, player.y - sw.y);
        if (dist <= sw.radius + player.radius) {
          sw.activated = true;
          consumeInteraction();
          if (sw.targetType === 'barrier') {
            const barrier = activeMap.barriers.find((b) => b.id === sw.targetDoorId);
            if (barrier) barrier.isOpen = true;
          } else {
            const door = activeMap.doors.find((d) => d.id === sw.targetDoorId);
            if (door) door.isOpen = true;
          }
        }
      }
    }

    // Check if the player reached the exit
    const { exit } = activeMap;
    if (
      player.x >= exit.x &&
      player.x <= exit.x + exit.w &&
      player.y >= exit.y &&
      player.y <= exit.y + exit.h
    ) {
      hasEscaped = true;
      const speedBonus = Math.round(timeRemaining) * 10;
      const stealthBonus = wasDetectedThisLevel ? 0 : 300;
      lastScoreGain = 500 + speedBonus + stealthBonus;
      score += lastScoreGain;
      SoundFX.playVictory();
      showVictoryScreen();
    }

    // Automatically recalculate guard paths whenever environment objects change
    const envSignature = Pathfinding.getEnvironmentSignature(activeMap);
    if (envSignature !== lastEnvSignature) {
      lastEnvSignature = envSignature;
      for (const guard of guards) {
        guard.recalculatePath(activeMap);
      }
    }

    // Check if the player ran out of resources with required doors still closed
    if (
      Number.isFinite(activeMap.interactionLimit) &&
      interactionsLeft <= 0 &&
      hasUnfinishedObjectives()
    ) {
      isOutOfResources = true;
      SoundFX.playFailure();
      showLoseScreen(
        'Out of Resources!',
        'You ran out of environmental changes with objectives still locked.'
      );
      return;
    }

    isDetected = false;
    for (const guard of guards) {
      guard.update(dt, player, activeMap);
      if (guard.isAlerted) {
        isDetected = true;
        wasDetectedThisLevel = true;
        alertFlashTimer = 0.4;
        SoundFX.playAlert();
        SoundFX.playFailure();
        showLoseScreen(
          'Caught!',
          'A guard detected you before you could reach the exit.'
        );
        return;
      }
    }
  }

  function drawBackground() {
    const { WIDTH, HEIGHT, TILE_SIZE, COLORS } = GAME_CONFIG;

    // Alternating subtle floor tiles
    for (let y = 0; y < HEIGHT; y += TILE_SIZE) {
      for (let x = 0; x < WIDTH; x += TILE_SIZE) {
        const isAlt = ((x / TILE_SIZE) + (y / TILE_SIZE)) % 2 === 0;
        ctx.fillStyle = isAlt ? COLORS.floor : COLORS.floorAlt;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }

    // Subtle tile grid lines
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

    // Floor vents
    for (const vent of activeMap.vents) {
      ctx.fillStyle = COLORS.ventBg;
      ctx.fillRect(vent.x, vent.y, vent.w, vent.h);
      ctx.strokeStyle = COLORS.ventSlit;
      ctx.lineWidth = 1;
      ctx.strokeRect(vent.x, vent.y, vent.w, vent.h);

      for (let sx = vent.x + 8; sx < vent.x + vent.w - 4; sx += 8) {
        ctx.beginPath();
        ctx.moveTo(sx, vent.y + 4);
        ctx.lineTo(sx, vent.y + vent.h - 4);
        ctx.stroke();
      }
    }

    // Shadow hiding zones
    ctx.fillStyle = COLORS.shadowZone;
    for (const zone of activeMap.shadows) {
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    }
  }

  function drawPatrolAreas() {
    const { COLORS } = GAME_CONFIG;

    for (const patrol of activeMap.patrolAreas) {
      const { zone, waypoints } = patrol;

      // Subtle shaded patrol zone
      ctx.fillStyle = COLORS.patrolZone;
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);

      // Dashed patrol path
      if (waypoints.length > 1) {
        ctx.save();
        ctx.strokeStyle = COLORS.patrolPath;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(waypoints[0].x, waypoints[0].y);
        for (let i = 1; i < waypoints.length; i++) {
          ctx.lineTo(waypoints[i].x, waypoints[i].y);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // Waypoint markers
        ctx.fillStyle = COLORS.patrolDot;
        for (const wp of waypoints) {
          ctx.beginPath();
          ctx.arc(wp.x, wp.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawSwitchesAndDoors() {
    const { COLORS } = GAME_CONFIG;

    // Wiring connecting switches to doors
    for (const sw of activeMap.switches) {
      if (sw.wire && sw.wire.length > 1) {
        ctx.save();
        ctx.strokeStyle = sw.activated ? COLORS.switchActive : COLORS.wireColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(sw.wire[0].x, sw.wire[0].y);
        for (let i = 1; i < sw.wire.length; i++) {
          ctx.lineTo(sw.wire[i].x, sw.wire[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Switch pad
      const color = sw.activated ? COLORS.switchActive : COLORS.switchIdle;
      ctx.fillStyle = 'rgba(86, 204, 242, 0.16)';
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius - 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLORS.textMuted;
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(sw.label || 'SWITCH', sw.x, sw.y + sw.radius + 8);
    }

    // Light control terminals
    for (const ctrl of activeMap.lightControls) {
      const dist = Math.hypot(player.x - ctrl.x, player.y - ctrl.y);
      const isNear = dist <= ctrl.radius + player.radius + 18;
      const color = ctrl.lightsOn ? '#f5c542' : '#6c7a96';

      ctx.fillStyle = ctrl.lightsOn ? 'rgba(245, 197, 66, 0.2)' : 'rgba(108, 122, 150, 0.16)';
      ctx.beginPath();
      ctx.arc(ctrl.x, ctrl.y, ctrl.radius + 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.fillRect(ctrl.x - 8, ctrl.y - 8, 16, 16);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = isNear ? 2 : 1;
      ctx.strokeRect(ctrl.x - 8, ctrl.y - 8, 16, 16);

      ctx.fillStyle = isNear ? '#ffffff' : COLORS.textMuted;
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(isNear ? '[E] LIGHTS' : 'LIGHTS', ctrl.x, ctrl.y + ctrl.radius + 8);
    }

    // Retractable barriers
    for (const barrier of activeMap.barriers) {
      if (barrier.isOpen) {
        ctx.strokeStyle = 'rgba(72, 199, 142, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(barrier.x, barrier.y, barrier.w, barrier.h);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(235, 87, 87, 0.35)';
        ctx.fillRect(barrier.x, barrier.y, barrier.w, barrier.h);
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 2;
        ctx.strokeRect(barrier.x, barrier.y, barrier.w, barrier.h);
      }
    }

    // Doors
    for (const door of activeMap.doors) {
      if (door.isOpen) {
        ctx.strokeStyle = COLORS.doorOpen;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(door.x, door.y, door.w, door.h);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = COLORS.doorClosedFill;
        ctx.fillRect(door.x, door.y, door.w, door.h);
        ctx.strokeStyle = COLORS.doorClosed;
        ctx.lineWidth = 2;
        ctx.strokeRect(door.x, door.y, door.w, door.h);
      }
    }
  }

  function drawSpawnAndExit() {
    const { COLORS } = GAME_CONFIG;
    const { spawn, exit } = activeMap;

    // Player starting position
    ctx.fillStyle = COLORS.spawnFill;
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, spawn.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COLORS.spawnRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, spawn.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = COLORS.spawnRing;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('START', spawn.x, spawn.y + spawn.radius + 7);

    // Exit zone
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
  }

  function drawObstaclesAndWalls() {
    const { COLORS } = GAME_CONFIG;

    // Cover objects / static consoles
    for (const block of activeMap.cover) {
      ctx.fillStyle = COLORS.coverFill;
      ctx.fillRect(block.x, block.y, block.w, block.h);
      ctx.fillStyle = COLORS.coverHighlight;
      ctx.fillRect(block.x + 4, block.y + 4, block.w - 8, 6);
      ctx.strokeStyle = COLORS.coverBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(block.x, block.y, block.w, block.h);
    }

    // Movable crates (pushable mobile cover)
    for (const crate of activeMap.movableCrates) {
      ctx.fillStyle = '#5c432b';
      ctx.fillRect(crate.x, crate.y, crate.w, crate.h);
      ctx.strokeStyle = '#c4935c';
      ctx.lineWidth = 2;
      ctx.strokeRect(crate.x, crate.y, crate.w, crate.h);

      // Diagonal wooden brace
      ctx.strokeStyle = 'rgba(196, 147, 92, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(crate.x + 4, crate.y + 4);
      ctx.lineTo(crate.x + crate.w - 4, crate.y + crate.h - 4);
      ctx.moveTo(crate.x + crate.w - 4, crate.y + 4);
      ctx.lineTo(crate.x + 4, crate.y + crate.h - 4);
      ctx.stroke();
    }

    // Walls
    for (const wall of activeMap.walls) {
      ctx.fillStyle = COLORS.wallFill;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.fillStyle = COLORS.wallTop;
      ctx.fillRect(wall.x, wall.y, wall.w, Math.min(6, wall.h));
      ctx.strokeStyle = COLORS.wallBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    }
  }

  function getTutorialHint() {
    if (hasEscaped) return 'LEVEL 1 COMPLETE — You escaped undetected!';
    if (isDetected) return 'Spotted! Press R to retry Level 1';

    const distFromSpawn = Math.hypot(
      player.x - activeMap.spawn.x,
      player.y - activeMap.spawn.y
    );
    const barrierSwitch = activeMap.switches.find((s) => s.id === 'sw-barrier');
    const doorSwitch = activeMap.switches.find((s) => s.id === 'sw-1');
    const crateMoved = activeMap.movableCrates.some(
      (c) => Math.hypot(c.x - c.startX, c.y - c.startY) > 12
    );

    if (distFromSpawn < 36) {
      return 'Step 1/5: Use W, A, S, D to move';
    }
    if (barrierSwitch && !barrierSwitch.activated) {
      return 'Step 2/5: Step on the BARRIER switch (or press E) to open the path';
    }
    if (!crateMoved) {
      return 'Step 3/5: Push a wooden crate to block & reroute the guard';
    }
    if (doorSwitch && !doorSwitch.activated) {
      return 'Step 4/5: Sneak past the guards to hit the DOOR switch';
    }
    return 'Step 5/5: Slip past the east guard and reach the EXIT';
  }

  function drawHudBadge(x, y, w, label, color) {
    ctx.fillStyle = 'rgba(11, 14, 20, 0.86)';
    ctx.fillRect(x, y, w, 28);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, 28);

    ctx.fillStyle = color;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + 14);
  }

  function drawHudOverlay() {
    const { WIDTH, HEIGHT, COLORS } = GAME_CONFIG;

    // Dim the arena when facility lights are turned off
    const lightsOn = activeMap.lightControls.every((c) => c.lightsOn);
    if (!lightsOn) {
      ctx.fillStyle = 'rgba(6, 10, 18, 0.42)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Brief red flash overlay when spotted
    if (alertFlashTimer > 0) {
      alertFlashTimer = Math.max(0, alertFlashTimer - 0.016);
      ctx.fillStyle = `rgba(255, 59, 59, ${alertFlashTimer * 0.65})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    // Subtle ambient vignette around the arena
    const vignette = ctx.createRadialGradient(
      WIDTH / 2,
      HEIGHT / 2,
      HEIGHT * 0.35,
      WIDTH / 2,
      HEIGHT / 2,
      WIDTH * 0.65
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Guard detection status
    const statusText = hasEscaped
      ? 'ESCAPED'
      : isTimeUp
        ? 'TIME UP'
        : isDetected
          ? 'DETECTED'
          : player.inShadow
            ? 'HIDDEN'
            : 'EXPOSED';
    const statusColor = hasEscaped
      ? '#48c78e'
      : isDetected || isTimeUp
        ? '#ff5c5c'
        : player.inShadow
          ? '#56ccf2'
          : '#f5c542';

    const timeColor =
      timeRemaining <= 10 ? '#ff5c5c' : timeRemaining <= 25 ? '#f5c542' : '#d7e2f2';
    const capText = Number.isFinite(activeMap.interactionLimit)
      ? `CHANGES: ${interactionsLeft}/${activeMap.interactionLimit}`
      : 'CHANGES: ∞';
    const capColor =
      Number.isFinite(activeMap.interactionLimit) && interactionsLeft === 0
        ? '#ff5c5c'
        : Number.isFinite(activeMap.interactionLimit) && interactionsLeft <= 2
          ? '#f5c542'
          : '#56ccf2';

    // Top HUD bar: Level | Status | Time | Score | Resources
    drawHudBadge(32, 32, 76, `LVL ${currentLevel}`, '#a3b3cc');
    drawHudBadge(116, 32, 100, statusText, statusColor);
    drawHudBadge(WIDTH - 418, 32, 104, `TIME: ${Math.ceil(timeRemaining)}s`, timeColor);
    drawHudBadge(WIDTH - 306, 32, 128, `SCORE: ${score}`, '#f5c542');
    drawHudBadge(WIDTH - 170, 32, 138, capText, capColor);

    // Detection / Time Up / Escape banner
    if (isDetected || hasEscaped || isTimeUp) {
      const bg = hasEscaped ? 'rgba(46, 160, 106, 0.92)' : 'rgba(224, 62, 62, 0.9)';
      const border = hasEscaped ? '#8ef0c0' : '#ff9e9e';
      const label = hasEscaped
        ? `ESCAPED! +${lastScoreGain} pts`
        : isTimeUp
          ? 'TIME UP! Press R to retry'
          : 'DETECTED! Press R to reset';

      ctx.fillStyle = bg;
      ctx.fillRect(WIDTH / 2 - 125, 32, 250, 34);
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(WIDTH / 2 - 125, 32, 250, 34);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, WIDTH / 2, 49);
    }

    // Level 1 guided tutorial bar (bottom-center)
    const hint = getTutorialHint();
    ctx.fillStyle = 'rgba(11, 14, 20, 0.84)';
    ctx.fillRect(WIDTH / 2 - 255, HEIGHT - 54, 510, 26);
    ctx.strokeStyle = 'rgba(86, 204, 242, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(WIDTH / 2 - 255, HEIGHT - 54, 510, 26);

    ctx.fillStyle = '#d7e2f2';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hint, WIDTH / 2, HEIGHT - 41);

    // Resolution badge
    ctx.fillStyle = COLORS.textMuted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${WIDTH} × ${HEIGHT}`, WIDTH - 32, HEIGHT - 30);
  }

  function render() {
    drawBackground();
    drawPatrolAreas();
    drawSwitchesAndDoors();
    drawSpawnAndExit();
    for (const guard of guards) {
      guard.drawVisionCone(ctx, activeMap);
    }
    drawObstaclesAndWalls();
    for (const guard of guards) {
      guard.draw(ctx);
    }
    player.draw(ctx);
    drawHudOverlay();
  }

  function gameLoop(timestamp) {
    const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.05) : 0;
    lastTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  window.addEventListener('resize', resizeCanvasDisplay);
  resizeCanvasDisplay();
  requestAnimationFrame(gameLoop);
})();
