/**
 * UI module
 * Renders minimal HUD and engine status.
 */
export class UI {
  constructor() {
    this.fps = 0;
  }

  update(dt) {
    if (dt > 0) {
      this.fps = Math.round(1 / dt);
    }
  }

  render(ctx, width) {
    ctx.save();
    ctx.fillStyle = 'rgba(230, 244, 255, 0.85)';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('GLACIER GYROSCOPE', 20, 32);

    ctx.fillStyle = 'rgba(180, 220, 245, 0.7)';
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`FPS: ${this.fps}`, 20, 52);

    ctx.textAlign = 'right';
    ctx.fillText('Engine Ready', width - 20, 32);
    ctx.restore();
  }
}
