/**
 * GyroscopeAssembly module
 * Precession-driven 2D mechanical gyroscope with smooth gimbal ring response,
 * player-controlled orientation torque, alignment indicators, and bridge stability.
 */
export class GyroscopeAssembly {
  constructor(x, y, bridgeX, bridgeWidth = 140, bridgeConfig = 'standard') {
    this.x = x;
    this.y = y;
    this.radius = 44;

    // Connected bridge platform over crevasse
    this.bridgeX = bridgeX;
    this.bridgeWidth = bridgeWidth;
    this.bridgeConfig = bridgeConfig; // 'standard' | 'split' | 'elevated'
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
    this.isDragging = false;
    this.stabilizedTimer = 0;
  }

  setTorqueInput(dir) {
    this.torqueInput = Math.max(-1, Math.min(1, dir));
  }

  update(dt, player) {
    this.pulseTime += dt;
    if (this.stabilizedTimer > 0) {
      this.stabilizedTimer = Math.max(0, this.stabilizedTimer - dt);
    }

    // Check proximity to player
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    this.playerNearby = Math.hypot(dx, dy) < 110;

    // Simplified 2D precession physics:
    // 1. Player torque gently pushes orientation (keyboard when nearby, or mouse drag)
    const canControl = this.playerNearby || this.isDragging;
    const playerTorque = canControl ? this.torqueInput * 4.2 : 0;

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
    const prevState = this.state;
    const absTilt = Math.abs(this.orientation);
    this.stability = Math.max(0, Math.min(1, 1 - absTilt / 0.75));
    this.state = absTilt <= this.alignmentTolerance ? 'aligned' : 'misaligned';

    if (prevState !== 'aligned' && this.state === 'aligned') {
      this.stabilizedTimer = 1.6; // Show "STABILIZED!" feedback
    }

    // Core spins faster when aligned & stable
    const coreSpeed = 2.5 + this.stability * 7.0;
    this.coreAngle += coreSpeed * dt;

    // Connect gyroscope stability to bridge platform extension
    const targetBridge = this.state === 'aligned' ? 1 : this.stability * 0.45;
    this.bridgeProgress += (targetBridge - this.bridgeProgress) * Math.min(1, dt * 4.5);
  }

  isBridgeSafe() {
    return this.state === 'aligned' && this.bridgeProgress >= 0.85;
  }

  /**
   * Resolve player standing on the gyroscope-controlled bridge.
   */
  resolveBridgeCollision(player, groundY) {
    if (!this.isBridgeSafe() || player.vy < 0) return false;

    const bridgeY = this.bridgeConfig === 'elevated' ? groundY - 48 : groundY;
    const withinX = player.x >= this.bridgeX && player.x <= this.bridgeX + this.bridgeWidth;
    if (!withinX) return false;

    const playerBottom = player.y + player.height / 2;
    if (playerBottom >= bridgeY - 6 && playerBottom <= bridgeY + 18) {
      player.y = bridgeY - player.height / 2;
      player.vy = 0;
      player.isGrounded = true;
      return true;
    }
    return false;
  }

  render(ctx, groundY) {
    this.#renderBridgePlatform(ctx, groundY);
    this.#renderGyroscope(ctx);
  }

  #renderBridgePlatform(ctx, groundY) {
    const bridgeY = this.bridgeConfig === 'elevated' ? groundY - 48 : groundY;
    const isStable = this.isBridgeSafe();

    ctx.save();
    // Dashed outline showing where the bridge will lock
    if (!isStable) {
      ctx.strokeStyle = 'rgba(255, 184, 108, 0.45)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.strokeRect(this.bridgeX, bridgeY - 2, this.bridgeWidth, 14);
      ctx.setLineDash([]);
    }

    const extendedW = this.bridgeWidth * this.bridgeProgress;
    if (extendedW > 2) {
      const grad = ctx.createLinearGradient(0, bridgeY - 4, 0, bridgeY + 14);
      grad.addColorStop(0, isStable ? '#9cf0ff' : '#4a7a96');
      grad.addColorStop(1, '#123e5c');

      ctx.fillStyle = grad;
      if (this.bridgeConfig === 'split') {
        const half = extendedW / 2;
        ctx.beginPath();
        ctx.roundRect(this.bridgeX, bridgeY - 2, half, 14, 4);
        ctx.roundRect(this.bridgeX + this.bridgeWidth - half, bridgeY - 2, half, 14, 4);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(this.bridgeX, bridgeY - 2, extendedW, 14, 4);
        ctx.fill();
      }

      ctx.strokeStyle = isStable ? 'rgba(126, 232, 250, 0.95)' : 'rgba(255, 180, 100, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.bridgeX, bridgeY);
      ctx.lineTo(this.bridgeX + extendedW, bridgeY);
      ctx.stroke();
    }

    // Bridge stability indicator label
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isStable ? '#7ee8fa' : '#ffb86c';
    ctx.fillText(
      isStable ? 'BRIDGE SAFE' : 'UNSTABLE • ALIGN GYRO',
      this.bridgeX + this.bridgeWidth / 2,
      bridgeY - 10
    );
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

    // Stability arc indicator around the gyroscope
    const arcRadius = this.radius + 11;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();

    ctx.strokeStyle = isAligned ? '#7ee8fa' : '#ffb86c';
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, -Math.PI * 0.85, -Math.PI * 0.85 + Math.PI * 0.7 * this.stability);
    ctx.stroke();

    // Beginner-friendly alignment & control prompt
    const pct = Math.round(this.stability * 100);
    if (this.stabilizedTimer > 0) {
      ctx.fillStyle = '#7ee8fa';
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STABILIZED! Bridge Locked', 0, -this.radius - 20);
    } else if (this.playerNearby || this.isDragging) {
      ctx.fillStyle = 'rgba(232, 248, 255, 0.92)';
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      const statusText = isAligned
        ? `ALIGNED (${pct}%) • Bridge Stable`
        : `[Q / E] or Drag to Align (${pct}%)`;
      ctx.fillText(statusText, 0, -this.radius - 20);
    }

    ctx.restore();
  }
}
