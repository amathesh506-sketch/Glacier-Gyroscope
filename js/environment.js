/**
 * Environment module
 * Renders the glacier backdrop and icy horizon.
 */
export class Environment {
  constructor() {
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  render(ctx, width, height) {
    // Deep arctic sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#07131f');
    skyGrad.addColorStop(0.65, '#0f2d47');
    skyGrad.addColorStop(1, '#1a4a6e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle glacier horizon line
    const horizonY = height * 0.72;
    ctx.fillStyle = 'rgba(180, 230, 255, 0.08)';
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.strokeStyle = 'rgba(160, 225, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();
  }
}
