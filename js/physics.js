/**
 * Physics module
 * Holds world constants, gravity integration, and ground collision helpers.
 */
export class Physics {
  constructor() {
    this.gravity = 1350; // px/s^2
    this.groundFriction = 0.82;
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Apply gravity, integrate velocity into position, and resolve ground collision.
   */
  applyMovement(entity, dt, groundY) {
    entity.vy += this.gravity * dt;
    entity.x += entity.vx * dt;
    entity.y += entity.vy * dt;

    const halfH = entity.height / 2;
    if (entity.y + halfH >= groundY) {
      entity.y = groundY - halfH;
      entity.vy = 0;
      entity.isGrounded = true;
    } else {
      entity.isGrounded = false;
    }
  }
}
