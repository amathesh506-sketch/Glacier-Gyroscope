/**
 * SpotlightSystem module
 * Renders a continuously rotating spotlight cone with an offscreen lightmap
 * to restrict visibility while keeping navigation fair and performance high.
 */
export class SpotlightSystem {
  constructor(width, height) {
    this.angle = -Math.PI * 0.25;
    this.rotationSpeed = 0.55; // radians per second
    this.coneSpread = 0.42; // half-angle of cone (~24 deg)
    this.coneLength = 520;

    // Offscreen canvas for optimized compositing
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.resize(width, height);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.lightCanvas.width = Math.max(1, width);
    this.lightCanvas.height = Math.max(1, height);
    this.coneLength = Math.max(width, height) * 0.75;
  }

  update(dt) {
    this.angle += this.rotationSpeed * dt;
  }

  render(ctx, originX, originY, playerX, playerY) {
    const lctx = this.lightCtx;
    const w = this.width;
    const h = this.height;

    // 1. Fill offscreen mask with deep arctic shadow
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, w, h);
    lctx.fillStyle = 'rgba(4, 12, 22, 0.86)';
    lctx.fillRect(0, 0, w, h);

    // 2. Cut out visible areas using destination-out
    lctx.globalCompositeOperation = 'destination-out';

    // Rotating spotlight cone cutout
    const coneGrad = lctx.createRadialGradient(
      originX,
      originY,
      12,
      originX,
      originY,
      this.coneLength
    );
    coneGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    coneGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.88)');
    coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    lctx.fillStyle = coneGrad;
    lctx.beginPath();
    lctx.moveTo(originX, originY);
    lctx.arc(
      originX,
      originY,
      this.coneLength,
      this.angle - this.coneSpread,
      this.angle + this.coneSpread
    );
    lctx.closePath();
    lctx.fill();

    // Subtle ambient visibility halo around the player for fair navigation
    const playerHalo = lctx.createRadialGradient(playerX, playerY, 16, playerX, playerY, 115);
    playerHalo.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    playerHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    lctx.fillStyle = playerHalo;
    lctx.beginPath();
    lctx.arc(playerX, playerY, 115, 0, Math.PI * 2);
    lctx.fill();

    // 3. Draw the darkness mask onto the main canvas
    ctx.drawImage(this.lightCanvas, 0, 0, w, h);

    // 4. Subtle cyan volumetric beam tint on the main canvas
    ctx.save();
    const beamGrad = ctx.createRadialGradient(
      originX,
      originY,
      10,
      originX,
      originY,
      this.coneLength * 0.85
    );
    beamGrad.addColorStop(0, 'rgba(126, 232, 250, 0.16)');
    beamGrad.addColorStop(1, 'rgba(126, 232, 250, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.arc(
      originX,
      originY,
      this.coneLength * 0.85,
      this.angle - this.coneSpread,
      this.angle + this.coneSpread
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
