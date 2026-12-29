/**
 * GyroscopeAssembly module
 * Precession-driven 2D mechanical gyroscope with smooth gimbal ring response,
 * player-controlled orientation torque, alignment indicators, and bridge stability.
 */
export class GyroscopeAssembly {
  constructor(x, y, bridgeX, bridgeWidth = 140) {
    this.x = x;
    this.y = y;
    this.radius = 44;

    // Connected bridge platform over crevasse
    this.bridgeX = bridgeX;
    this.bridgeWidth = bridgeWidth;
    this.bridgeProgress = 0; // 0 = retracted, 1 = extended & stable

    // Precession & orientation physics (radians)
    this.orientation = 0.65; // Current tilt angle from vertical (0 = aligned)
    this.angularVelocity = 0;
    this.maxAngularVelocity = 2.4; // Prevent sudden unrealistic movements
    this.damping = 0.92;
    this.precessionFreq = 2.6;
    this.spinRate = 5.0; // Core spin sustains precession

    // 3 concentric gimbal rings that follow orientation smoothly
    this.rings = [
      { radius: 42, angle: 0.65, lag: 0.14, aligned: false },
      { radius: 31, angle: 0.65, lag: 0.1, aligned: false },
      { radius: 20, angle: 0.65, lag: 0.07, aligned: false }
    ];

    this.coreAngle = 0;
    this.pulseTime = 0;
    this.playerNearby = false;

    // Stability (0..1) and state ('misaligned' | 'aligned')
    this.stability = 0;
    this.alignmentTolerance = 0.18; // ~10 degrees
    this.state = 'misaligned';

    this.torqueInput = 0; // -1 (left/Q) .. +1 (right/E)
  }

  setTorqueInput(dir) {
    this.torqueInput = Math.max(-1, Math.min(1, dir));
  }

  update(dt, player) {
    this.pulseTime += dt;

    // Check proximity to player
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    this.playerNearby = Math.hypot(dx, dy) < 110;

    // Simplified 2D precession physics:
    // 1. Player torque gently pushes orientation
    const playerTorque = this.playerNearby ? this.torqueInput * 4.2 : 0;

    // 2. Precession restoring/wobble torque proportional to tilt & spin
    const precessionWobble = Math.sin(this.pulseTime * this.precessionFreq) * 0.35 * Math.sin(this.orientation);
    const restoringTorque = -Math.sin(this.orientation) * 1.1;

    this.angularVelocity += (playerTorque + restoringTorque + precessionWobble) * dt;
    this.angularVelocity *= Math.pow(this.damping, dt * 60);

    // Clamp angular velocity to prevent sudden unrealistic movements
    this.angularVelocity = Math.max(
      -this.maxAngularVelocity,
      Math.min(this.maxAngularVelocity, this.angularVelocity)
    );

    this.orientation += this.angularVelocity * dt;
    // Clamp orientation to [-PI/2, PI/2]
    this.orientation = Math.max(-Math.PI * 0.5, Math.min(Math.PI * 0.5, this.orientation));

    // Smoothly interpolate gimbal rings toward target orientation
    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      const wobble = Math.sin(this.pulseTime * (2.0 + i * 0.7)) * 0.04 * (1 - this.stability);
      const target = this.orientation * (1 + i * 0.12) + wobble;
      ring.angle += (target - ring.angle) * Math.min(1, dt / ring.lag);
      ring.aligned = Math.abs(ring.angle) <= this.alignmentTolerance;
    }

    // Compute stability (1.0 when orientation == 0, 0.0 at >= 0.75 rad)
    const absTilt = Math.abs(this.orientation);
    this.stability = Math.max(0, Math.min(1, 1 - absTilt / 0.75));
    this.state = absTilt <= this.alignmentTolerance ? 'aligned' : 'misaligned';

    // Core spins faster when aligned & stable
    const coreSpeed = 2.5 + this.stability * 7.0;
    this.coreAngle += coreSpeed * dt;

    // Connect gyroscope stability to bridge platform extension
    const targetBridge = this.state === 'aligned' ? 1 : this.stability * 0.45;
    this.bridgeProgress += (targetBridge - this.bridgeProgress) * Math.min(1, dt * 4.5);
  }

  render(ctx, groundY) {
    this.#renderBridgePlatform(ctx, groundY);
    this.#renderGyroscope(ctx);
  }

  #renderBridgePlatform(ctx, groundY) {
    const extendedW = this.bridgeWidth * this.bridgeProgress;
    if (extendedW <= 2) return;

    ctx.save();
    const isStable = this.state === 'aligned';
    const grad = ctx.createLinearGradient(0, groundY - 4, 0, groundY + 14);
    grad.addColorStop(0, isStable ? '#9cf0ff' : '#4a7a96');
    grad.addColorStop(1, '#123e5c');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(this.bridgeX, groundY - 2, extendedW, 14, 4);
    ctx.fill();

    ctx.strokeStyle = isStable ? 'rgba(126, 232, 250, 0.95)' : 'rgba(255, 180, 100, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.bridgeX, groundY);
    ctx.lineTo(this.bridgeX + extendedW, groundY);
    ctx.stroke();
    ctx.restore();
  }

  #renderGyroscope(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    const isAligned = this.state === 'aligned';
    const accentColor = isAligned ? '#7ee8fa' : '#ffb86c';

    // Active aura when aligned
    if (isAligned) {
      const glowRadius = this.radius + 12 + Math.sin(this.pulseTime * 5) * 3;
      const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, glowRadius);
      aura.addColorStop(0, 'rgba(126, 232, 250, 0.45)');
      aura.addColorStop(1, 'rgba(126, 232, 250, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Target alignment axis (12 o'clock & 6 o'clock)
    ctx.strokeStyle = isAligned ? '#ffffff' : 'rgba(255, 184, 108, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -this.radius - 8);
    ctx.lineTo(0, -this.radius - 1);
    ctx.moveTo(0, this.radius + 1);
    ctx.lineTo(0, this.radius + 8);
    ctx.stroke();

    // Gimbal rings + alignment notches
    for (const ring of this.rings) {
      ctx.save();
      ctx.rotate(ring.angle);

      ctx.strokeStyle = ring.aligned ? '#7ee8fa' : 'rgba(255, 184, 108, 0.6)';
      ctx.lineWidth = ring.aligned ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = ring.aligned ? '#ffffff' : '#ffb86c';
      ctx.beginPath();
      ctx.arc(0, -ring.radius, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Central rotating core
    ctx.save();
    ctx.rotate(this.coreAngle);
    ctx.fillStyle = isAligned ? '#ffffff' : accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Beginner-friendly alignment & control prompt
    if (this.playerNearby) {
      ctx.fillStyle = 'rgba(232, 248, 255, 0.92)';
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const statusText = isAligned
        ? 'ALIGNED • Bridge Stable'
        : '[Q / E] Tilt to Align';
      ctx.fillText(statusText, 0, -this.radius - 16);
    }

    ctx.restore();
  }
}
