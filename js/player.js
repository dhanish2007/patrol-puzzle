class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 12;
    this.speed = 190; // pixels per second
    this.angle = 0; // facing direction in radians (0 = right)
    this.walkTime = 0;
    this.isMoving = false;
    this.inShadow = false;
  }

  getSolidRects(levelMap) {
    const solids = [...levelMap.walls, ...levelMap.cover, ...levelMap.movableCrates];
    for (const door of levelMap.doors) {
      if (!door.isOpen) {
        solids.push(door);
      }
    }
    for (const barrier of levelMap.barriers) {
      if (!barrier.isOpen) {
        solids.push(barrier);
      }
    }
    return solids;
  }

  rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  pushCrates(moveX, moveY, dt, levelMap) {
    const pushSpeed = this.speed * 0.55;
    for (const crate of levelMap.movableCrates) {
      const closestX = Math.max(crate.x, Math.min(this.x, crate.x + crate.w));
      const closestY = Math.max(crate.y, Math.min(this.y, crate.y + crate.h));
      const dist = Math.hypot(this.x - closestX, this.y - closestY);

      if (dist <= this.radius + 1.5) {
        const nextX = crate.x + moveX * pushSpeed * dt;
        const nextY = crate.y + moveY * pushSpeed * dt;
        const candidate = { x: nextX, y: nextY, w: crate.w, h: crate.h };

        const blockers = [...levelMap.walls, ...levelMap.cover];
        for (const other of levelMap.movableCrates) {
          if (other !== crate) blockers.push(other);
        }
        for (const door of levelMap.doors) {
          if (!door.isOpen) blockers.push(door);
        }
        for (const barrier of levelMap.barriers) {
          if (!barrier.isOpen) blockers.push(barrier);
        }

        if (!blockers.some((b) => this.rectsOverlap(candidate, b))) {
          crate.x = nextX;
          crate.y = nextY;
        }
      }
    }
  }

  resolveCircleRect(rect) {
    const closestX = Math.max(rect.x, Math.min(this.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(this.y, rect.y + rect.h));
    const dx = this.x - closestX;
    const dy = this.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < this.radius * this.radius) {
      const dist = Math.sqrt(distSq);
      if (dist === 0) {
        // Fallback push out if center is inside rect
        const left = Math.abs(this.x - rect.x);
        const right = Math.abs(rect.x + rect.w - this.x);
        const top = Math.abs(this.y - rect.y);
        const bottom = Math.abs(rect.y + rect.h - this.y);
        const min = Math.min(left, right, top, bottom);
        if (min === left) this.x = rect.x - this.radius;
        else if (min === right) this.x = rect.x + rect.w + this.radius;
        else if (min === top) this.y = rect.y - this.radius;
        else this.y = rect.y + rect.h + this.radius;
      } else {
        const overlap = this.radius - dist;
        this.x += (dx / dist) * overlap;
        this.y += (dy / dist) * overlap;
      }
    }
  }

  update(dt, keys, levelMap) {
    let moveX = 0;
    let moveY = 0;

    if (keys.has('KeyW')) moveY -= 1;
    if (keys.has('KeyS')) moveY += 1;
    if (keys.has('KeyA')) moveX -= 1;
    if (keys.has('KeyD')) moveX += 1;

    this.isMoving = moveX !== 0 || moveY !== 0;

    if (this.isMoving) {
      const len = Math.hypot(moveX, moveY);
      moveX /= len;
      moveY /= len;

      this.x += moveX * this.speed * dt;
      this.y += moveY * this.speed * dt;
      this.angle = Math.atan2(moveY, moveX);
      this.walkTime += dt * 10;

      // Push any movable crate in contact with the player
      this.pushCrates(moveX, moveY, dt, levelMap);
    }

    // Clamp to canvas bounds
    this.x = Math.max(this.radius, Math.min(GAME_CONFIG.WIDTH - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(GAME_CONFIG.HEIGHT - this.radius, this.y));

    // Resolve collisions against walls, cover, and closed doors (2 passes for tight corners)
    const solids = this.getSolidRects(levelMap);
    for (let pass = 0; pass < 2; pass++) {
      for (const rect of solids) {
        this.resolveCircleRect(rect);
      }
    }

    // Check if the player is inside a shadow hiding zone
    this.inShadow = levelMap.shadows.some(
      (z) => this.x >= z.x && this.x <= z.x + z.w && this.y >= z.y && this.y <= z.y + z.h
    );
  }

  draw(ctx) {
    const bob = this.isMoving ? Math.sin(this.walkTime) * 1.5 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, this.radius, this.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotate sprite to face movement direction
    ctx.rotate(this.angle);
    if (this.inShadow) {
      ctx.globalAlpha = 0.65;
    }

    // Shoulders / cloak
    ctx.fillStyle = '#2c3e55';
    ctx.strokeStyle = '#6ce5b1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, bob * 0.3, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hood / head
    ctx.fillStyle = '#1b2638';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing stealth visor (front direction)
    ctx.fillStyle = this.inShadow ? '#48c78e' : '#7ef9c3';
    ctx.beginPath();
    ctx.roundRect(3, -4.5, 4.5, 9, 2);
    ctx.fill();

    ctx.restore();
  }
}
