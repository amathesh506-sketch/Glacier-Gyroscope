/**
 * Environment module
 * Renders a 2D side-view alpine glacier world with layered parallax mountains,
 * icy surfaces, crevasses, frozen platforms, and atmospheric snow particles.
 */
export class Environment {
  constructor() {
    this.time = 0;
    this.cameraX = 0;

    // Pre-generate deterministic parallax ridge profiles (normalized 0..1)
    this.mountainLayers = [
      {
        speed: 0.08,
        baseY: 0.56,
        amplitude: 0.22,
        fill: '#0c2338',
        snowCap: 'rgba(185, 228, 255, 0.22)',
        peaks: this.#generatePeaks(14, 1.0, 17)
      },
      {
        speed: 0.2,
        baseY: 0.63,
        amplitude: 0.17,
        fill: '#123352',
        snowCap: 'rgba(205, 240, 255, 0.35)',
        peaks: this.#generatePeaks(12, 1.0, 42)
      },
      {
        speed: 0.38,
        baseY: 0.7,
        amplitude: 0.12,
        fill: '#184469',
        snowCap: 'rgba(225, 248, 255, 0.5)',
        peaks: this.#generatePeaks(10, 1.0, 89)
      }
    ];

    // Frozen platforms in world coordinates (relative to groundY)
    this.platforms = [
      { x: 140, offsetY: -110, width: 150, height: 20 },
      { x: 420, offsetY: -175, width: 180, height: 22 },
      { x: 740, offsetY: -130, width: 140, height: 20 },
      { x: 1020, offsetY: -200, width: 170, height: 22 }
    ];

    // Crevasses along the ground surface
    this.crevasses = [
      { x: 280, width: 95 },
      { x: 650, width: 115 },
      { x: 960, width: 90 }
    ];

    // Fixed-size snow particle pool for zero-GC performance
    this.snowParticles = this.#createSnowPool(90);
  }

  #generatePeaks(count, maxHeight, seed) {
    const peaks = [];
    for (let i = 0; i <= count; i++) {
      // Deterministic pseudo-random height
      const n = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
      const frac = n - Math.floor(n);
      peaks.push(0.25 + frac * 0.75 * maxHeight);
    }
    return peaks;
  }

  #createSnowPool(count) {
    const particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        radius: 1 + Math.random() * 2.4,
        speedY: 0.03 + Math.random() * 0.06,
        speedX: -0.015 - Math.random() * 0.02,
        swayOffset: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.65
      });
    }
    return particles;
  }

  update(dt, cameraX = null) {
    this.time += dt;
    if (cameraX !== null) {
      this.cameraX = cameraX;
    } else {
      // Gentle ambient camera drift so parallax is visible in foundation mode
      this.cameraX += 24 * dt;
    }

    for (let i = 0; i < this.snowParticles.length; i++) {
      const p = this.snowParticles[i];
      p.y += p.speedY * dt;
      p.x += (p.speedX + Math.sin(this.time * 1.4 + p.swayOffset) * 0.008) * dt;

      if (p.y > 1.02) p.y = -0.02;
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;
    }
  }

  render(ctx, width, height) {
    this.#renderSky(ctx, width, height);
    this.#renderParallaxMountains(ctx, width, height);

    const groundY = Math.floor(height * 0.78);
    this.#renderGroundAndCrevasses(ctx, width, height, groundY);
    this.#renderFrozenPlatforms(ctx, width, groundY);
    this.#renderSnow(ctx, width, height);
  }

  #renderSky(ctx, width, height) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#06111d');
    skyGrad.addColorStop(0.5, '#0d263d');
    skyGrad.addColorStop(1, '#184366');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle polar glow near horizon
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.65,
      width * 0.05,
      width * 0.5,
      height * 0.65,
      width * 0.65
    );
    glow.addColorStop(0, 'rgba(110, 220, 255, 0.14)');
    glow.addColorStop(1, 'rgba(110, 220, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Subtle aurora borealis ribbon
    const auroraX = width * (0.5 + Math.sin(this.time * 0.25) * 0.12);
    const auroraGrad = ctx.createLinearGradient(0, height * 0.08, 0, height * 0.38);
    auroraGrad.addColorStop(0, 'rgba(126, 232, 250, 0)');
    auroraGrad.addColorStop(0.5, 'rgba(126, 232, 250, 0.08)');
    auroraGrad.addColorStop(1, 'rgba(126, 232, 250, 0)');
    ctx.fillStyle = auroraGrad;
    ctx.fillRect(auroraX - width * 0.3, height * 0.08, width * 0.6, height * 0.3);
  }

  #renderParallaxMountains(ctx, width, height) {
    for (let l = 0; l < this.mountainLayers.length; l++) {
      const layer = this.mountainLayers[l];
      const peaks = layer.peaks;
      const segCount = peaks.length - 1;
      const span = width * 1.4;
      const segWidth = span / segCount;
      const offset = -((this.cameraX * layer.speed) % span);
      const baseY = height * layer.baseY;
      const amp = height * layer.amplitude;

      // Draw two wrapped copies for seamless horizontal scrolling
      for (let copy = 0; copy < 2; copy++) {
        const startX = offset + copy * span;
        if (startX > width || startX + span < 0) continue;

        ctx.beginPath();
        ctx.moveTo(startX, height);
        for (let i = 0; i <= segCount; i++) {
          const px = startX + i * segWidth;
          const py = baseY - peaks[i] * amp;
          ctx.lineTo(px, py);
        }
        ctx.lineTo(startX + span, height);
        ctx.closePath();
        ctx.fillStyle = layer.fill;
        ctx.fill();

        // Crisp snow-cap ridge highlight
        ctx.beginPath();
        for (let i = 0; i <= segCount; i++) {
          const px = startX + i * segWidth;
          const py = baseY - peaks[i] * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = layer.snowCap;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  #renderGroundAndCrevasses(ctx, width, height, groundY) {
    // Deep glacier ice body
    const iceGrad = ctx.createLinearGradient(0, groundY, 0, height);
    iceGrad.addColorStop(0, '#2a6f97');
    iceGrad.addColorStop(0.35, '#184b6e');
    iceGrad.addColorStop(1, '#081b2b');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(0, groundY, width, height - groundY);

    // Top snow/ice crust for clear playable ground visibility
    ctx.fillStyle = '#d9f4ff';
    ctx.fillRect(0, groundY, width, 6);
    ctx.fillStyle = '#7ee8fa';
    ctx.fillRect(0, groundY + 6, width, 3);

    // Render crevasses as deep dark-cyan chasms cutting through the surface
    const worldWrap = 1200;
    const scrollX = this.cameraX * 0.85;
    for (let i = 0; i < this.crevasses.length; i++) {
      const c = this.crevasses[i];
      let screenX = ((c.x - scrollX) % worldWrap + worldWrap) % worldWrap - 120;
      if (screenX > width || screenX + c.width < 0) continue;

      const crevasseGrad = ctx.createLinearGradient(0, groundY, 0, height);
      crevasseGrad.addColorStop(0, '#040d17');
      crevasseGrad.addColorStop(1, '#0a2236');

      ctx.beginPath();
      ctx.moveTo(screenX, groundY);
      ctx.lineTo(screenX + c.width, groundY);
      ctx.lineTo(screenX + c.width * 0.78, height);
      ctx.lineTo(screenX + c.width * 0.22, height);
      ctx.closePath();
      ctx.fillStyle = crevasseGrad;
      ctx.fill();

      // Glowing cyan ice rim on crevasse edges
      ctx.strokeStyle = 'rgba(126, 232, 250, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(screenX, groundY);
      ctx.lineTo(screenX + c.width * 0.22, height);
      ctx.moveTo(screenX + c.width, groundY);
      ctx.lineTo(screenX + c.width * 0.78, height);
      ctx.stroke();
    }
  }

  #renderFrozenPlatforms(ctx, width, groundY) {
    const worldWrap = 1200;
    const scrollX = this.cameraX * 0.85;

    for (let i = 0; i < this.platforms.length; i++) {
      const p = this.platforms[i];
      const screenX = ((p.x - scrollX) % worldWrap + worldWrap) % worldWrap - 180;
      if (screenX > width || screenX + p.width < 0) continue;

      const y = groundY + p.offsetY;

      // Platform ice body
      const platGrad = ctx.createLinearGradient(0, y, 0, y + p.height);
      platGrad.addColorStop(0, '#7ee8fa');
      platGrad.addColorStop(0.35, '#2b7a9e');
      platGrad.addColorStop(1, '#123e5c');

      ctx.fillStyle = platGrad;
      ctx.beginPath();
      ctx.roundRect(screenX, y, p.width, p.height, 6);
      ctx.fill();

      // Crisp snow-white top edge for high visibility
      ctx.fillStyle = '#ebfbff';
      ctx.beginPath();
      ctx.roundRect(screenX + 2, y, p.width - 4, 5, 3);
      ctx.fill();

      // Subtle cyan rim
      ctx.strokeStyle = 'rgba(180, 245, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(screenX, y, p.width, p.height, 6);
      ctx.stroke();
    }
  }

  #renderSnow(ctx, width, height) {
    ctx.fillStyle = '#e8f8ff';
    for (let i = 0; i < this.snowParticles.length; i++) {
      const p = this.snowParticles[i];
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
