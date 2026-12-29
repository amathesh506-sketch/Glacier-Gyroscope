/**
 * Physics module
 * Holds world constants and basic integration/boundary helpers.
 */
export class Physics {
  constructor() {
    this.gravity = 980; // px/s^2
    this.friction = 0.98;
  }

  /**
   * Clamp a value between min and max.
   */
  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /**
   * Keep an entity within the logical viewport bounds.
   */
  constrainToBounds(entity, width, height) {
    const r = entity.radius || 0;
    entity.x = this.clamp(entity.x, r, width - r);
    entity.y = this.clamp(entity.y, r, height - r);
  }
}
