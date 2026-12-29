class Guard {
  constructor(waypoints, options = {}) {
    this.waypoints = waypoints;
    this.waypointIndex = 0;
    this.direction = 1; // 1 = forward, -1 = reverse (for pingpong mode)
    this.patrolMode = options.patrolMode || 'loop'; // 'loop' or 'pingpong'
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;
    this.radius = 12;
    this.speed = options.speed || 85; // pixels per second
    this.turnSpeed = options.turnSpeed || 7; // radians per second
    this.waitDuration = options.waitDuration ?? 0.7; // seconds at each waypoint
    this.waitTimer = 0;
    this.angle = 0;
    this.targetAngle = 0;
    this.walkTime = 0;
    this.isMoving = false;

    // Vision cone settings
    this.visionRange = options.visionRange || 165;
    this.visionAngle = options.visionAngle || Math.PI / 3; // 60° cone
    this.visionRays = 28;
    this.isAlerted = false;
    this.rerouteTimer = 0; // brief indicator when a guard recalculates route
    this.activePath = []; // dynamically calculated A* path to current waypoint

    if (waypoints.length > 1) {
      this.angle = Math.atan2(waypoints[1].y - waypoints[0].y, waypoints[1].x - waypoints[0].x);
      this.targetAngle = this.angle;
      this.waypointIndex = 1;
    }
  }

  advanceWaypoint() {
    if (this.patrolMode === 'pingpong') {
      if (this.waypointIndex >= this.waypoints.length - 1) {
        this.direction = -1;
      } else if (this.waypointIndex <= 0) {
        this.direction = 1;
      }
      this.waypointIndex += this.direction;
    } else {
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
    }

    const next = this.waypoints[this.waypointIndex];
    this.targetAngle = Math.atan2(next.y - this.y, next.x - this.x);
  }

  rotateTowardTarget(dt) {
    let diff = this.targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const maxStep = this.turnSpeed * dt;
    if (Math.abs(diff) <= maxStep) {
      this.angle = this.targetAngle;
    } else {
      this.angle += Math.sign(diff) * maxStep;
    }
  }

  // Returns ray hit distance in [0, maxDist] against an AABB, or maxDist if no hit.
  intersectRayRect(ox, oy, dx, dy, rect, maxDist) {
    let tmin = 0;
    let tmax = maxDist;

    if (Math.abs(dx) < 1e-8) {
      if (ox < rect.x || ox > rect.x + rect.w) return maxDist;
    } else {
      const invD = 1 / dx;
      let t1 = (rect.x - ox) * invD;
      let t2 = (rect.x + rect.w - ox) * invD;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < rect.y || oy > rect.y + rect.h) return maxDist;
    } else {
      const invD = 1 / dy;
      let t1 = (rect.y - oy) * invD;
      let t2 = (rect.y + rect.h - oy) * invD;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return maxDist;
    }

    return tmin >= 0 ? tmin : maxDist;
  }

  getOccluderRects(levelMap) {
    const rects = [...levelMap.walls, ...levelMap.cover, ...levelMap.movableCrates];
    for (const door of levelMap.doors) {
      if (!door.isOpen) {
        rects.push(door);
      }
    }
    return rects;
  }

  getSolidRects(levelMap) {
    const rects = [...levelMap.walls, ...levelMap.cover, ...levelMap.movableCrates];
    for (const door of levelMap.doors) {
      if (!door.isOpen) {
        rects.push(door);
      }
    }
    for (const barrier of levelMap.barriers) {
      if (!barrier.isOpen) {
        rects.push(barrier);
      }
    }
    return rects;
  }

  circleIntersectsRect(cx, cy, r, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  reverseRoute() {
    this.direction *= -1;
    const count = this.waypoints.length;
    if (count >= 2) {
      this.waypointIndex = (this.waypointIndex + this.direction + count) % count;
      const next = this.waypoints[this.waypointIndex];
      this.targetAngle = Math.atan2(next.y - this.y, next.x - this.x);
    }
    this.waitTimer = 0.5;
    this.rerouteTimer = 1.4;
    this.isMoving = false;
  }

  castRay(rayAngle, maxDist, occluders) {
    const dx = Math.cos(rayAngle);
    const dy = Math.sin(rayAngle);
    let closest = maxDist;

    for (const rect of occluders) {
      const d = this.intersectRayRect(this.x, this.y, dx, dy, rect, closest);
      if (d < closest) {
        closest = d;
      }
    }

    return {
      x: this.x + dx * closest,
      y: this.y + dy * closest,
      dist: closest,
    };
  }

  getEffectiveVisionRange(levelMap, player) {
    const lightsOn = levelMap.lightControls.every((c) => c.lightsOn);
    let range = lightsOn ? this.visionRange : this.visionRange * 0.62;
    if (player && player.inShadow) {
      range = Math.min(range, 42);
    }
    return range;
  }

  canSeePlayer(player, levelMap) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);

    // Shadow zones and turned-off lights reduce effective detection range
    const effectiveRange = this.getEffectiveVisionRange(levelMap, player);
    if (dist > effectiveRange) return false;

    let angleDiff = Math.atan2(dy, dx) - this.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    if (Math.abs(angleDiff) > this.visionAngle / 2) return false;

    const occluders = this.getOccluderRects(levelMap);
    const hit = this.castRay(Math.atan2(dy, dx), dist, occluders);

    // Line of sight is clear if nothing blocks before the player
    return hit.dist >= dist - 2;
  }

  recalculatePath(levelMap) {
    if (!levelMap || !this.waypoints || this.waypoints.length < 2) return;
    const goal = this.waypoints[this.waypointIndex];
    const solids = this.getSolidRects(levelMap);
    const path = Pathfinding.findPath(this.x, this.y, goal.x, goal.y, solids, this.radius - 2);

    if (path && path.length > 0) {
      this.activePath = path;
      this.rerouteTimer = 1.0;
    } else {
      // Waypoint unreachable: reverse to previous patrol waypoint and try that
      this.activePath = [];
      this.reverseRoute();
    }
  }

  update(dt, player, levelMap) {
    if (this.rerouteTimer > 0) {
      this.rerouteTimer = Math.max(0, this.rerouteTimer - dt);
    }

    if (!this.waypoints || this.waypoints.length < 2) {
      this.isMoving = false;
    } else if (this.waitTimer > 0) {
      this.waitTimer -= dt;
      this.rotateTowardTarget(dt);
      this.isMoving = false;
    } else {
      const target =
        this.activePath.length > 0 ? this.activePath[0] : this.waypoints[this.waypointIndex];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= 4) {
        this.x = target.x;
        this.y = target.y;
        if (this.activePath.length > 0) {
          this.activePath.shift();
        }
        if (this.activePath.length === 0) {
          this.advanceWaypoint();
          this.waitTimer = this.waitDuration;
          this.isMoving = false;
          if (levelMap) {
            this.recalculatePath(levelMap);
          }
        }
      } else {
        this.isMoving = true;
        this.targetAngle = Math.atan2(dy, dx);
        this.rotateTowardTarget(dt);

        const step = Math.min(this.speed * dt, dist);
        const nextX = this.x + (dx / dist) * step;
        const nextY = this.y + (dy / dist) * step;

        // If newly blocked, recalculate route around the obstacle
        const blocked =
          levelMap &&
          this.getSolidRects(levelMap).some((rect) =>
            this.circleIntersectsRect(nextX, nextY, this.radius, rect)
          );

        if (blocked) {
          this.recalculatePath(levelMap);
        } else {
          this.x = nextX;
          this.y = nextY;
          this.walkTime += dt * 8;
        }
      }
    }

    if (player && levelMap) {
      this.isAlerted = this.canSeePlayer(player, levelMap);
    }
  }

  drawVisionCone(ctx, levelMap) {
    const occluders = this.getOccluderRects(levelMap);
    const halfAngle = this.visionAngle / 2;
    const displayRange = this.getEffectiveVisionRange(levelMap, null);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);

    for (let i = 0; i <= this.visionRays; i++) {
      const t = i / this.visionRays;
      const rayAngle = this.angle - halfAngle + t * this.visionAngle;
      const pt = this.castRay(rayAngle, displayRange, occluders);
      ctx.lineTo(pt.x, pt.y);
    }

    ctx.closePath();

    const grad = ctx.createRadialGradient(this.x, this.y, 12, this.x, this.y, displayRange);
    if (this.isAlerted) {
      grad.addColorStop(0, 'rgba(255, 77, 77, 0.45)');
      grad.addColorStop(1, 'rgba(255, 77, 77, 0.08)');
      ctx.strokeStyle = 'rgba(255, 99, 99, 0.75)';
    } else {
      grad.addColorStop(0, 'rgba(245, 197, 66, 0.28)');
      grad.addColorStop(1, 'rgba(245, 197, 66, 0.04)');
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.35)';
    }

    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx) {
    const bob = this.isMoving ? Math.sin(this.walkTime) * 1.2 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, this.radius, this.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotate sprite to face patrol direction
    ctx.rotate(this.angle);

    // Armored shoulders / uniform
    ctx.fillStyle = '#4a252c';
    ctx.strokeStyle = this.isAlerted ? '#ff4d4d' : '#eb5757';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2, bob * 0.3, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet / head
    ctx.fillStyle = '#2d1a1f';
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Guard visor (facing forward)
    ctx.fillStyle = this.isAlerted ? '#ff3b3b' : '#ff6b6b';
    ctx.beginPath();
    ctx.roundRect(3, -4.5, 4.5, 9, 2);
    ctx.fill();

    ctx.restore();

    // Alert / Reroute indicator above the guard
    if (this.isAlerted) {
      ctx.save();
      ctx.fillStyle = '#ff3b3b';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('!', this.x, this.y - this.radius - 6);
      ctx.restore();
    } else if (this.rerouteTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#f5c542';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('?', this.x, this.y - this.radius - 6);
      ctx.restore();
    }
  }
}
