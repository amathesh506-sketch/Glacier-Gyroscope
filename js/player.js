/**
 * Player module
 * Controllable arctic explorer with idle, walking, jumping, and falling animations.
 */
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 30;
    this.height = 48;

    this.vx = 0;
    this.vy = 0;
    this.moveSpeed = 260;
    this.jumpForce = -560;
    this.isGrounded = false;

    this.facing = 1; // 1 = right, -1 = left
    this.state = 'idle'; // 'idle' | 'walking' | 'jumping' | 'falling'
    this.animTime = 0;

    this.keys = {
      left: false,
      right: false,
      jump: false
    };

    this.#bindInput();
  }

  #bindInput() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.keys.jump = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.keys.jump = false;
      }
    });
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
  }

  getPosition() {
    return { x: this.x, y: this.y };
  }

  update(dt, physics, width, height) {
    this.animTime += dt;

    // Horizontal movement
    const moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (moveDir !== 0) {
      this.vx = moveDir * this.moveSpeed;
      this.facing = moveDir;
    } else {
      this.vx *= Math.pow(0.001, dt);
      if (Math.abs(this.vx) < 4) this.vx = 0;
    }

    // Jump
    if (this.keys.jump && this.isGrounded) {
      this.vy = this.jumpForce;
      this.isGrounded = false;
    }

    // Apply gravity & ground collision (matches Environment groundY = 0.78 * height)
    const groundY = Math.floor(height * 0.78);
    physics.applyMovement(this, dt, groundY);

    // Keep player within horizontal screen bounds
    const halfW = this.width / 2;
    this.x = physics.clamp(this.x, halfW, width - halfW);

    // Update animation state
    if (!this.isGrounded) {
      this.state = this.vy < 0 ? 'jumping' : 'falling';
    } else if (Math.abs(this.vx) > 15) {
      this.state = 'walking';
    } else {
      this.state = 'idle';
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.facing, 1);

    // Animation offsets per state
    let bobY = 0;
    let legSwing = 0;
    let armSwing = 0;
    let bodyTilt = 0;

    if (this.state === 'idle') {
      bobY = Math.sin(this.animTime * 3) * 1.5;
    } else if (this.state === 'walking') {
      bobY = Math.abs(Math.sin(this.animTime * 11)) * -3;
      legSwing = Math.sin(this.animTime * 11) * 7;
      armSwing = -legSwing * 0.8;
      bodyTilt = 0.06;
    } else if (this.state === 'jumping') {
      bodyTilt = -0.08;
      legSwing = -4;
      armSwing = -8;
    } else if (this.state === 'falling') {
      bodyTilt = 0.08;
      legSwing = 5;
      armSwing = -10;
    }

    ctx.rotate(bodyTilt);
    ctx.translate(0, bobY);

    // Legs (dark arctic boots)
    ctx.strokeStyle = '#0e2840';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(-5 - legSwing, 22);
    ctx.moveTo(5, 10);
    ctx.lineTo(5 + legSwing, 22);
    ctx.stroke();

    // Parka torso (icy blue with white trim)
    ctx.fillStyle = '#1f5b82';
    ctx.beginPath();
    ctx.roundRect(-11, -10, 22, 22, 6);
    ctx.fill();

    // White fur trim
    ctx.fillStyle = '#e6f8ff';
    ctx.fillRect(-11, 8, 22, 4);

    // Flowing arctic scarf trailing behind
    const scarfWave = Math.sin(this.animTime * 8) * 3;
    ctx.strokeStyle = '#7ee8fa';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.quadraticCurveTo(-16, -6 + scarfWave, -22, -2 - scarfWave * 0.5);
    ctx.stroke();

    // Glowing cyan gyroscope pack on back
    ctx.fillStyle = '#7ee8fa';
    ctx.beginPath();
    ctx.roundRect(-15, -6, 5, 14, 2);
    ctx.fill();

    // Head & hood
    ctx.fillStyle = '#27709e';
    ctx.beginPath();
    ctx.arc(0, -16, 10, 0, Math.PI * 2);
    ctx.fill();

    // Cyan visor / goggles
    ctx.fillStyle = '#7ee8fa';
    ctx.beginPath();
    ctx.roundRect(1, -19, 9, 6, 3);
    ctx.fill();

    // Front arm
    ctx.strokeStyle = '#2a7ba8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(4 + armSwing, 7);
    ctx.stroke();

    ctx.restore();
  }
}
