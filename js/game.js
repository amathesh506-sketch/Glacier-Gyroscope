import { Environment } from './environment.js';
import { Physics } from './physics.js';
import { Player } from './player.js';
import { UI } from './ui.js';

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = window.devicePixelRatio || 1;

    this.physics = new Physics();
    this.environment = new Environment();
    this.player = new Player(this.width / 2, this.height / 2);
    this.ui = new UI();

    this.lastTime = 0;
    this.rafId = null;

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);
  }

  init() {
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    this.rafId = requestAnimationFrame(this.loop);
  }

  handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = window.devicePixelRatio || 1;

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    // Reset transform and scale for crisp HiDPI rendering
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Keep player centered on resize if needed
    this.player.setPosition(this.width / 2, this.height / 2);
  }

  update(dt) {
    this.environment.update(dt);
    this.player.update(dt, this.physics, this.width, this.height);
    this.ui.update(dt);
  }

  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.environment.render(this.ctx, this.width, this.height);
    this.player.render(this.ctx);
    this.ui.render(this.ctx, this.width);
  }

  loop(timestamp) {
    if (!this.lastTime) {
      this.lastTime = timestamp;
    }

    // Clamp delta time to 50ms max to keep physics stable across tab switches
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Could not find #game-canvas element.');
    return;
  }

  const game = new Game(canvas);
  game.init();
});
