/**
 * GyroscopeAssembly module
 * Mechanical crevasse-bridge gyroscope with multiple gimbal rings,
 * central rotating core, alignment indicators, and a connected bridge platform.
 */
export class GyroscopeAssembly {
  constructor(x, y, bridgeX, bridgeWidth = 130) {
    this.x = x;
    this.y = y;
    this.radius = 44;

    // Connected bridge platform over crevasse
    this.bridgeX = bridgeX;
    this.bridgeWidth = bridgeWidth;
    this.bridgeProgress = 0; // 0 = retracted, 1 = extended & locked

    // 3 concentric gimbal rings with initial offset angles
    this.rings = [
      { radius: 42, angle: 1.1, speed: 1.6, aligned: false },
      { radius: 31, angle: 2.4, speed: -2.2, aligned: false },
      { radius: 20, angle: 0.6, speed: 2.9, aligned: false }
    ];

    this.coreAngle = 0;
    this.coreSpeed = 2.0;

    // States: 'idle' | 'aligning' | 'active'
    this.state = 'idle';
    this.pulseTime = 0;
    this.playerNearby = false;
  }

  /**
   * Interact with the gyroscope (e.g. pressing E or clicking it).
   * Cycles between idle -> aligning -> active, or snaps rings closer to alignment.
   */
  interact() {
    if (this.state === 'idle') {
      this.state = 'aligning';
    } else if (this.state === 'aligning') {
      // Snap all rings to aligned state for responsive gameplay
      for (const ring of this.rings) {
        ring.angle = 0;
        ring.aligned = true;
      }
      this.state = 'active';
    } else if (this.state === 'active') {
      // Reset to idle if interacted again
      this.state = 'idle';
      this.rings[0].angle = 1.1;
      this.rings[1].angle = 2.4;
      this.rings[2].angle = 0.6;
      for (const ring of this.rings) ring.aligned = false;
    }
  }

  update(dt, player) {
    this.pulseTime += dt;

    // Check proximity to player
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    this.playerNearby = Math.hypot(dx, dy) < 95;

    if (this.state === 'aligning') {
      let allAligned = true;
      for (const ring of this.rings) {
        // Smoothly rotate toward 0 (aligned)
        const diff = ((0 - ring.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (Math.abs(diff) < 0.06) {
          ring.angle = 0;
          ring.aligned = true;
        } else {
          ring.angle += Math.sign(diff) * Math.abs(ring.speed) * dt;
          ring.aligned = false;
          allAligned = false;
        }
      }
      if (allAligned) {
        this.state = 'active';
      }
    } else if (this.state === 'idle') {
      for (const ring of this.rings) {
        ring.angle += ring.speed * 0.25 * dt;
        ring.aligned = false;
      }
    }

    // Core spins faster when active
    const targetCoreSpeed = this.state === 'active' ? 8.5 : this.state === 'aligning' ? 4.5 : 1.5;
    this.coreSpeed += (targetCoreSpeed - this.coreSpeed) * Math.min(1, dt * 5);
    this.coreAngle += this.coreSpeed * dt;

    // Extend or retract connected bridge platform
    const targetBridge = this.state === 'active' ? 1 : 0;
    this.bridgeProgress += (targetBridge - this.bridgeProgress) * Math.min(1, dt * 4);
  }

  render(ctx, groundY) {
    this.#renderBridgePlatform(ctx, groundY);
    this.#renderGyroscope(ctx);
  }

  #renderBridgePlatform(ctx, groundY) {
    const extendedW = this.bridgeWidth * this.bridgeProgress;
    if (extendedW <= 2) return;

    ctx.save();
    // Mechanical bridge beam
    const grad = ctx.createLinearGradient(0, groundY - 4, 0, groundY + 14);
    grad.addColorStop(0, this.state === 'active' ? '#9cf0ff' : '#4a8db3');
    grad.addColorStop(1, '#123e5c');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(this.bridgeX, groundY - 2, extendedW, 14, 4);
    ctx.fill();

    // Glowing cyan energy rail when active
    if (this.state === 'active') {
      ctx.strokeStyle = 'rgba(126, 232, 250, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.bridgeX, groundY);
      ctx.lineTo(this.bridgeX + extendedW, groundY);
      ctx.stroke();
    }
    ctx.restore();
  }

  #renderGyroscope(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Active aura
    if (this.state === 'active') {
      const glowRadius = this.radius + 12 + Math.sin(this.pulseTime * 5) * 3;
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, glowRadius);
      aura.addColorStop(0, 'rgba(126, 232, 250, 0.45)');
      aura.addColorStop(1, 'rgba(126, 232, 250, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Target alignment axis (12 o'clock & 6 o'clock ticks)
    ctx.strokeStyle = this.state === 'active' ? '#ffffff' : 'rgba(126, 232, 250, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -this.radius - 7);
    ctx.lineTo(0, -this.radius - 1);
    ctx.moveTo(0, this.radius + 1);
    ctx.lineTo(0, this.radius + 7);
    ctx.stroke();

    // Gimbal rings + alignment indicators
    for (const ring of this.rings) {
      ctx.save();
      ctx.rotate(ring.angle);

      ctx.strokeStyle = ring.aligned ? '#7ee8fa' : 'rgba(180, 225, 250, 0.55)';
      ctx.lineWidth = ring.aligned ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Ring alignment indicator notch at top (0 rad)
      ctx.fillStyle = ring.aligned ? '#ffffff' : '#7ee8fa';
      ctx.beginPath();
      ctx.arc(0, -ring.radius, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Central rotating core
    ctx.save();
    ctx.rotate(this.coreAngle);
    ctx.fillStyle = this.state === 'active' ? '#ffffff' : '#7ee8fa';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Interaction prompt when player is nearby
    if (this.playerNearby) {
      ctx.fillStyle = 'rgba(232, 248, 255, 0.9)';
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const label = this.state === 'active' ? '[E] Reset' : '[E] Engage Gyroscope';
      ctx.fillText(label, 0, -this.radius - 16);
    }

    ctx.restore();
  }
}
