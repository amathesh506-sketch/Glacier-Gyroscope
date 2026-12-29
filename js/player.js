/**
 * Player module
 * Represents the Glacier Gyroscope entity.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 26;
    this.angle = 0;
    this.spinSpeed = 2.2; // radians per second
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  update(dt, physics, width, height) {
    // Gentle idle gyroscope rotation
    this.angle += this.spinSpeed * dt;
    physics.constrainToBounds(this, width, height);
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Outer gyroscope ring
    ctx.strokeStyle = '#7ee8fa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner cross-axis
    ctx.strokeStyle = 'rgba(230, 248, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-this.radius + 4, 0);
    ctx.lineTo(this.radius - 4, 0);
    ctx.moveTo(0, -this.radius + 4);
    ctx.lineTo(0, this.radius - 4);
    ctx.stroke();

    // Core
    ctx.fillStyle = '#e6f9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
