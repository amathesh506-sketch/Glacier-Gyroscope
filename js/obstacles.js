/**
 * Obstacles module
 * Dynamic overhanging snow cornices with predictable warning indicators,
 * timed activation cycles, platform jolt events, and fair player collision.
 */
export class SnowCornice {
  constructor(x, topY, width = 68, cycleOffset = 0) {
    this.x = x; // Center X
    this.topY = topY; // Overhang anchor Y
    this.y = topY;
    this.width = width;
    this.height = 32;

    this.vy = 0;
    this.gravity = 920;

    // Timed cycle: 'idle' -> 'warning' -> 'falling' -> 'cooldown'
    this.state = 'idle';
    this.timer = cycleOffset;
    this.idleDuration = 3.2;
    this.warningDuration = 1.4;
    this.cooldownDuration = 2.0;

    this.impactedThisCycle = false;
  }

  update(dt, groundY, onImpact) {
    this.timer += dt;

    if (this.state === 'idle') {
      this.y = this.topY;
      this.vy = 0;
      if (this.timer >= this.idleDuration) {
        this.state = 'warning';
        this.timer = 0;
      }
    } else if (this.state === 'warning') {
      // Subtle vibration before breaking loose
      this.y = this.topY + Math.sin(this.timer * 35) * 1.5;
      if (this.timer >= this.warningDuration) {
        this.state = 'falling';
        this.timer = 0;
        this.impactedThisCycle = false;
      }
    } else if (this.state === 'falling') {
      this.vy += this.gravity * dt;
      this.y += this.vy * dt;

      if (this.y + this.height / 2 >= groundY) {
        this.y = groundY - this.height / 2;
        if (!this.impactedThisCycle) {
          this.impactedThisCycle = true;
          onImpact?.(this);
        }
        this.state = 'cooldown';
        this.timer = 0;
      }
    } else if (this.state === 'cooldown') {
      if (this.timer >= this.cooldownDuration) {
        this.state = 'idle';
        this.timer = 0;
        this.y = this.topY;
      }
    }
  }

  checkPlayerCollision(player) {
    if (this.state !== 'falling') return false;

    // Fair, slightly inset hitbox
    const halfW = this.width * 0.4;
    const halfH = this.height * 0.4;
    const pHalfW = player.width * 0.4;
    const pHalfH = player.height * 0.4;

    return (
      Math.abs(player.x - this.x) < halfW + pHalfW &&
      Math.abs(player.y - this.y) < halfH + pHalfH
    );
  }

  render(ctx, groundY) {
    if (this.state === 'cooldown') return;

    ctx.save();

    // Predictable warning indicator zone on the ground & falling trajectory
    if (this.state === 'warning') {
      const pulse = 0.25 + 0.25 * Math.sin(this.timer * 14);
      ctx.fillStyle = `rgba(255, 123, 137, ${pulse})`;
      ctx.fillRect(this.x - this.width / 2, this.topY, this.width, groundY - this.topY);

      ctx.fillStyle = '#ff7b89';
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('! UNSTABLE !', this.x, this.topY - 8);
    }

    // Overhanging snow cornice formation
    const halfW = this.width / 2;
    const halfH = this.height / 2;
    ctx.translate(this.x, this.y);

    ctx.fillStyle = this.state === 'warning' ? '#ffd6dc' : '#e8f8ff';
    ctx.beginPath();
    ctx.moveTo(-halfW, -halfH);
    ctx.lineTo(halfW, -halfH);
    ctx.lineTo(halfW * 0.7, halfH);
    ctx.lineTo(0, halfH * 0.65);
    ctx.lineTo(-halfW * 0.65, halfH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = this.state === 'warning' ? '#ff7b89' : '#7ee8fa';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}

export class ObstacleManager {
  constructor(width, level = 1) {
    const c1 = new SnowCornice(width * 0.34, 48, 66, 0);
    const c2 = new SnowCornice(width * 0.68, 48, 70, 1.8);
    if (level >= 2) {
      c1.idleDuration = 2.2;
      c2.idleDuration = 2.2;
      c1.warningDuration = 1.2;
      c2.warningDuration = 1.2;
    }
    this.cornices = [c1, c2];
  }

  update(dt, groundY, player, platformManager, onPlayerHit) {
    for (const c of this.cornices) {
      c.update(dt, groundY, () => {
        // Connect cornice impact to platform stability challenge
        const dir = Math.random() < 0.5 ? -1 : 1;
        for (const p of platformManager.platforms) {
          p.applyJolt(dir * 0.55);
        }
      });

      if (c.checkPlayerCollision(player)) {
        onPlayerHit?.();
      }
    }
  }

  render(ctx, groundY) {
    for (const c of this.cornices) {
      c.render(ctx, groundY);
    }
  }
}
