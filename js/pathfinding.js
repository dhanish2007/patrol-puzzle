// Lightweight grid-based A* pathfinding for dynamic guard rerouting.
const Pathfinding = (() => {
  const CELL = 24;
  const COLS = Math.floor(GAME_CONFIG.WIDTH / CELL);
  const ROWS = Math.floor(GAME_CONFIG.HEIGHT / CELL);

  function getEnvironmentSignature(levelMap) {
    const crates = levelMap.movableCrates
      .map((c) => `${Math.round(c.x)},${Math.round(c.y)}`)
      .join('|');
    const doors = levelMap.doors.map((d) => (d.isOpen ? '1' : '0')).join('');
    const barriers = levelMap.barriers.map((b) => (b.isOpen ? '1' : '0')).join('');
    return `${crates};${doors};${barriers}`;
  }

  function isCellBlocked(col, row, solids, padding) {
    const cx = col * CELL + CELL / 2;
    const cy = row * CELL + CELL / 2;
    for (const r of solids) {
      if (
        cx >= r.x - padding &&
        cx <= r.x + r.w + padding &&
        cy >= r.y - padding &&
        cy <= r.y + r.h + padding
      ) {
        return true;
      }
    }
    return false;
  }

  function findNearestWalkable(col, row, solids, padding) {
    if (!isCellBlocked(col, row, solids, padding)) {
      return { col, row };
    }
    for (let radius = 1; radius <= 4; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nc = col + dx;
          const nr = row + dy;
          if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
            if (!isCellBlocked(nc, nr, solids, padding)) {
              return { col: nc, row: nr };
            }
          }
        }
      }
    }
    return { col, row };
  }

  function findPath(startX, startY, goalX, goalY, solids, padding = 10) {
    const rawStart = {
      col: Math.max(0, Math.min(COLS - 1, Math.floor(startX / CELL))),
      row: Math.max(0, Math.min(ROWS - 1, Math.floor(startY / CELL))),
    };
    const rawGoal = {
      col: Math.max(0, Math.min(COLS - 1, Math.floor(goalX / CELL))),
      row: Math.max(0, Math.min(ROWS - 1, Math.floor(goalY / CELL))),
    };

    const start = findNearestWalkable(rawStart.col, rawStart.row, solids, padding);
    const goal = findNearestWalkable(rawGoal.col, rawGoal.row, solids, padding);

    const key = (c, r) => r * COLS + c;
    const openSet = [start];
    const cameFrom = new Map();
    const gScore = new Map([[key(start.col, start.row), 0]]);
    const fScore = new Map([
      [key(start.col, start.row), Math.abs(goal.col - start.col) + Math.abs(goal.row - start.row)],
    ]);
    const closed = new Set();

    const dirs = [
      { dc: 1, dr: 0 },
      { dc: -1, dr: 0 },
      { dc: 0, dr: 1 },
      { dc: 0, dr: -1 },
    ];

    let iterations = 0;
    while (openSet.length > 0 && iterations < 1200) {
      iterations++;
      // Pick node with lowest fScore
      let bestIdx = 0;
      let bestF = fScore.get(key(openSet[0].col, openSet[0].row)) ?? Infinity;
      for (let i = 1; i < openSet.length; i++) {
        const f = fScore.get(key(openSet[i].col, openSet[i].row)) ?? Infinity;
        if (f < bestF) {
          bestF = f;
          bestIdx = i;
        }
      }

      const current = openSet.splice(bestIdx, 1)[0];
      const curKey = key(current.col, current.row);

      if (current.col === goal.col && current.row === goal.row) {
        const path = [];
        let node = current;
        while (node) {
          path.unshift({
            x: node.col * CELL + CELL / 2,
            y: node.row * CELL + CELL / 2,
          });
          node = cameFrom.get(key(node.col, node.row));
        }
        // Replace final cell with exact goal coordinates
        if (path.length > 0) {
          path[path.length - 1] = { x: goalX, y: goalY };
        }
        return path;
      }

      closed.add(curKey);

      for (const { dc, dr } of dirs) {
        const nc = current.col + dc;
        const nr = current.row + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;

        const nKey = key(nc, nr);
        if (closed.has(nKey)) continue;
        if (isCellBlocked(nc, nr, solids, padding)) continue;

        const tentativeG = (gScore.get(curKey) ?? Infinity) + 1;
        if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
          cameFrom.set(nKey, current);
          gScore.set(nKey, tentativeG);
          fScore.set(nKey, tentativeG + Math.abs(goal.col - nc) + Math.abs(goal.row - nr));
          if (!openSet.some((n) => n.col === nc && n.row === nr)) {
            openSet.push({ col: nc, row: nr });
          }
        }
      }
    }

    return null; // No path found
  }

  return { getEnvironmentSignature, findPath };
})();
