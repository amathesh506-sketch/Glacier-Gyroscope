/**
 * Platforms module
 * Dynamic tilting ice platforms driven by gyroscope alignment and external jolts,
 * with smooth physics interpolation and fair player collision detection.
 */
export class TiltingPlatform {
  constructor(x, y, width, height = 18) {
    this.x = x; // Center X
    this.y = y; // Center Y
    this.width = width;
    this.height = height;

    this.angle = 0;
    this.angularVelocity = 0;
    this.joltOffset = 0;
    this.state = 'stable'; // 'stable' | 'unstable'
  }

  /**
   * Apply a temporary external jolt (e.g. glacial tremor) to disturb stability.
   */
  applyJolt(impulse) {
    this.angularVelocity += impulse;
  }

  update(dt, gyroscope) {
    // Target angle follows gyroscope orientation, scaled down for fair platforming
    const maxTilt = 0.28; // ~16 degrees max
    const targetAngle = Math.max(-maxTilt, Math.min(maxTilt, gyroscope.orientation * 0.45));

    // Smooth spring-damper interpolation toward targetAngle
    const stiffness = 14;
    const damping = 0.86;
    const accel = (targetAngle - this.angle) * stiffness;
    this.angularVelocity += accel * dt;
    this.angularVelocity *= Math.pow(damping, dt * 60);
    this.angle += this.angularVelocity * dt;

    // Clamp angle to keep platforming fair
    this.angle = Math.max(-maxTilt, Math.min(maxTilt, this.angle));

    // Determine stable vs unstable state
    const isStable = gyroscope.state === 'aligned' && Math.abs(this.angle) < 0.08;
    this.state = isStable ? 'stable' : 'unstable';
  }

  /**
   * Returns the world Y of the platform's top surface at a given world X,
   * or null if X is outside the platform's horizontal span.
   */
  getSurfaceYAt(worldX) {
    const halfW = this.width / 2;
    const dx = worldX - this.x;
    if (Math.abs(dx) > halfW) return null;

    // Top surface offset rotated by platform angle
    return this.y + dx * Math.tan(this.angle) - this.height / 2;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const halfW = this.width / 2;
    const halfH = this.height / 2;
    const isStable = this.state === 'stable';

    // Ice platform body
    const grad = ctx.createLinearGradient(0, -halfH, 0, halfH);
    grad.addColorStop(0, isStable ? '#7ee8fa' : '#5b8aa8');
    grad.addColorStop(1, '#123e5c');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, this.width, this.height, 6);
    ctx.fill();

    // Snow-white top crust
    ctx.fillStyle = '#ebfbff';
    ctx.beginPath();
    ctx.roundRect(-halfW + 2, -halfH, this.width - 4, 4, 2);
    ctx.fill();

    // State indicator rim (cyan = stable, amber = unstable)
    ctx.strokeStyle = isStable ? 'rgba(126, 232, 250, 0.85)' : 'rgba(255, 184, 108, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, this.width, this.height, 6);
    ctx.stroke();

    ctx.restore();
  }
}

export class PlatformManager {
  constructor(width, groundY, level = 1) {
    this.joltTimer = 0;
    this.joltInterval = level >= 2 ? 3.8 : 5.5; // Tighter tremors in Level 2+
    this.platforms = [
      new TiltingPlatform(width * 0.25, groundY - 95, 150),
      new TiltingPlatform(width * 0.55, groundY - 155, 165),
      new TiltingPlatform(width * 0.8, groundY - 110, 145)
    ];
  }

  update(dt, gyroscope) {
    this.joltTimer += dt;
    if (this.joltTimer >= this.joltInterval) {
      this.joltTimer = 0;
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (const p of this.platforms) {
        p.applyJolt(dir * 0.45);
      }
    }

    for (const p of this.platforms) {
      p.update(dt, gyroscope);
    }
  }

  /**
   * Resolve top-surface landing and standing on tilting platforms.
   */
  resolvePlayerCollision(player, dt) {
    if (player.vy < 0) return; // Allow jumping up through platforms

    const playerBottom = player.y + player.height / 2;

    for (const p of this.platforms) {
      const surfaceY = p.getSurfaceYAt(player.x);
      if (surfaceY === null) continue;

      // Fair landing tolerance
      if (playerBottom >= surfaceY - 6 && playerBottom <= surfaceY + 18) {
        player.y = surfaceY - player.height / 2;
        player.vy = 0;
        player.isGrounded = true;

        // Gentle slope drift when platform is tilted
        if (Math.abs(p.angle) > 0.03) {
          player.x += Math.sin(p.angle) * 95 * dt;
        }
        return;
      }
    }
  }

  render(ctx) {
    for (const p of this.platforms) {
      p.render(ctx);
    }
  }
}
