class Guard {
  constructor(waypoints, options = {}) {
    this.waypoints = waypoints;
    this.waypointIndex = 0;
    this.x = waypoints[0].x;
    this.y = waypoints[0].y;
    this.radius = 12;
    this.speed = options.speed || 85; // pixels per second
    this.waitDuration = options.waitDuration || 0.7; // seconds at each waypoint
    this.waitTimer = 0;
    this.angle = 0;
    this.walkTime = 0;
    this.isMoving = false;
  }

  update(dt) {
    if (!this.waypoints || this.waypoints.length < 2) {
      this.isMoving = false;
      return;
    }

    if (this.waitTimer > 0) {
      this.waitTimer -= dt;
      this.isMoving = false;
      return;
    }

    const target = this.waypoints[this.waypointIndex];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 3) {
      this.x = target.x;
      this.y = target.y;
      this.waypointIndex = (this.waypointIndex + 1) % this.waypoints.length;
      this.waitTimer = this.waitDuration;
      this.isMoving = false;
      return;
    }

    this.isMoving = true;
    this.angle = Math.atan2(dy, dx);
    const step = Math.min(this.speed * dt, dist);
    this.x += (dx / dist) * step;
    this.y += (dy / dist) * step;
    this.walkTime += dt * 8;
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
    ctx.strokeStyle = '#eb5757';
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
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.roundRect(3, -4.5, 4.5, 9, 2);
    ctx.fill();

    ctx.restore();
  }
}
