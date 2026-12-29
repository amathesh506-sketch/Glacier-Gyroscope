import { AudioManager } from './audio.js';
import { Environment } from './environment.js';
import { GyroscopeAssembly } from './gyroscope.js';
import { ObstacleManager } from './obstacles.js';
import { Physics } from './physics.js';
import { PlatformManager } from './platforms.js';
import { Player } from './player.js';
import { SpotlightSystem } from './spotlight.js';
import { UI } from './ui.js';

const LEVELS = {
  1: {
    name: '01 • Gyroscope Training',
    objective: 'Align the gyroscope & reach the Beacon',
    bridgeConfig: 'standard',
    spotlightEnabled: false,
    cornicesEnabled: false
  },
  2: {
    name: '02 • Alpine Icefield Challenge',
    objective: 'Stabilize the split bridge & reach the Beacon',
    bridgeConfig: 'split',
    spotlightEnabled: true,
    cornicesEnabled: true
  },
  3: {
    name: '03 • Frozen Gravity Lab',
    objective: 'Master low-gravity jumps & reach the Beacon',
    bridgeConfig: 'elevated',
    spotlightEnabled: true,
    cornicesEnabled: true,
    gravity: 920,
    windForce: 0
  },
  4: {
    name: '04 • Arctic Storm Circuit',
    objective: 'Battle strong winds & reach the Beacon',
    bridgeConfig: 'split',
    spotlightEnabled: true,
    cornicesEnabled: true,
    gravity: 1350,
    windForce: -55
  },
  5: {
    name: '05 • The Last Gyroscope',
    objective: 'Stabilize the central gyroscope & reach the Beacon',
    bridgeConfig: 'elevated',
    spotlightEnabled: true,
    cornicesEnabled: true,
    gravity: 1350,
    windForce: -35,
    requireAlignedGoal: true
  }
};

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = window.devicePixelRatio || 1;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'victory' | 'gameover'
    this.currentLevel = 1;
    this.unlockedLevels = new Set([1]);
    this.completedLevels = new Set();

    this.physics = new Physics();
    this.audio = new AudioManager();
    this.environment = new Environment();
    this.footstepTimer = 0;
    this.player = new Player(this.width * 0.25, this.height * 0.78 - 24);
    this.gyroscope = new GyroscopeAssembly(
      this.width * 0.42,
      Math.floor(this.height * 0.78) - 56,
      this.width * 0.46,
      140
    );
    this.platformManager = new PlatformManager(this.width, Math.floor(this.height * 0.78));
    this.obstacleManager = new ObstacleManager(this.width);
    this.spotlight = new SpotlightSystem(this.width, this.height);

    this.ui = new UI({
      onPlay: () => this.startLevel(this.currentLevel),
      onSelectLevel: (level) => this.startLevel(level),
      onPause: () => this.pause(),
      onResume: () => this.resume(),
      onTogglePause: () => this.togglePause(),
      onRestart: () => this.startLevel(this.currentLevel),
      onNextLevel: () => this.startLevel(Math.min(5, this.currentLevel + 1)),
      onOpenLevels: () => this.ui.updateLevelSelect(this.unlockedLevels, this.completedLevels),
      onMainMenu: () => this.goToMenu()
    });

    this.lastTime = 0;
    this.rafId = null;

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);

    this.tiltKeys = { q: false, e: false };
    this.mouseTorque = 0;
    this.dragStartX = 0;

    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyQ') this.tiltKeys.q = true;
      if (e.code === 'KeyE') this.tiltKeys.e = true;
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyQ') this.tiltKeys.q = false;
      if (e.code === 'KeyE') this.tiltKeys.e = false;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing') return;
      const rect = this.canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (Math.hypot(cx - this.gyroscope.x, cy - this.gyroscope.y) <= this.gyroscope.radius + 24) {
        this.gyroscope.isDragging = true;
        this.dragStartX = cx;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.gyroscope.isDragging) return;
      const rect = this.canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      this.mouseTorque = Math.max(-1, Math.min(1, (cx - this.dragStartX) / 40));
    });

    window.addEventListener('mouseup', () => {
      this.gyroscope.isDragging = false;
      this.mouseTorque = 0;
    });

    document.getElementById('btn-tutorial-close')?.addEventListener('click', () => {
      document.getElementById('tutorial-banner')?.classList.add('hidden');
    });

    document.getElementById('audio-volume')?.addEventListener('input', (e) => {
      this.audio.init();
      this.audio.setVolume(Number(e.target.value));
    });

    const muteBtn = document.getElementById('btn-mute');
    muteBtn?.addEventListener('click', () => {
      this.audio.init();
      const muted = this.audio.toggleMute();
      muteBtn.textContent = muted ? 'Unmute' : 'Mute';
    });
  }

  init() {
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    this.ui.showScreen('menu');
    this.ui.setHudVisible(false);
    this.rafId = requestAnimationFrame(this.loop);
  }

  startLevel(level) {
    try {
      this.audio.init();
    } catch {
      // Audio should never block gameplay
    }
    this.currentLevel = level;
    this.state = 'playing';

    const groundY = Math.floor(this.height * 0.78);
    this.player.setPosition(this.width * 0.2, groundY - this.player.height / 2);
    this.player.vx = 0;
    this.player.vy = 0;

    const info = LEVELS[level] || LEVELS[1];
    this.physics.gravity = info.gravity || 1350;
    this.gyroscope = new GyroscopeAssembly(
      this.width * 0.42,
      groundY - 56,
      this.width * 0.46,
      140,
      info.bridgeConfig
    );
    this.platformManager = new PlatformManager(this.width, groundY, level);
    this.obstacleManager = new ObstacleManager(this.width, level);
    this.checkpointX = this.width * 0.2;

    this.ui.showScreen(null);
    this.ui.setHudVisible(true);
    document.getElementById('tutorial-banner')?.classList.remove('hidden');
    this.ui.updateHud({
      levelLabel: info.name,
      objective: info.objective,
      progress: 0,
      status: 'Active'
    });
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.ui.showScreen('pause');
    this.ui.updateHud({ status: 'Paused' });
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.ui.showScreen(null);
    this.ui.updateHud({ status: 'Active' });
  }

  togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  goToMenu() {
    this.state = 'menu';
    this.ui.setHudVisible(false);
    this.ui.showScreen('menu');
  }

  triggerVictory() {
    this.state = 'victory';
    this.completedLevels.add(this.currentLevel);
    if (this.currentLevel < 5) {
      this.unlockedLevels.add(this.currentLevel + 1);
    }
    this.ui.setHudVisible(false);
    const nextBtn = document.getElementById('btn-victory-next');
    if (nextBtn) {
      if (this.currentLevel < 5) {
        nextBtn.style.display = '';
        nextBtn.textContent = `Continue to Level ${this.currentLevel + 1}`;
      } else {
        nextBtn.style.display = 'none';
      }
    }
    this.ui.showScreen('victory');
  }

  triggerGameOver() {
    this.state = 'gameover';
    this.ui.setHudVisible(false);
    this.ui.showScreen('gameover');
  }

  handleResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = window.devicePixelRatio || 1;

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.spotlight?.resize(this.width, this.height);
  }

  update(dt) {
    if (this.state === 'playing') {
      this.player.update(dt, this.physics, this.width, this.height);
      const keyTorque = (this.tiltKeys.e ? 1 : 0) - (this.tiltKeys.q ? 1 : 0);
      const torqueDir = this.gyroscope.isDragging ? this.mouseTorque : keyTorque;
      this.gyroscope.setTorqueInput(torqueDir);
      const prevGyroState = this.gyroscope.state;
      this.gyroscope.update(dt, this.player);
      if (prevGyroState !== 'aligned' && this.gyroscope.state === 'aligned') {
        this.audio.playStabilized();
      }

      if (this.player.state === 'walking') {
        this.footstepTimer += dt;
        if (this.footstepTimer >= 0.32) {
          this.footstepTimer = 0;
          this.audio.playFootstep();
        }
      } else {
        this.footstepTimer = 0.25;
      }
      this.platformManager.update(dt, this.gyroscope);
      this.platformManager.resolvePlayerCollision(this.player, dt);
      const groundY = Math.floor(this.height * 0.78);
      this.gyroscope.resolveBridgeCollision(this.player, groundY);
      const levelConfig = LEVELS[this.currentLevel] || LEVELS[1];
      if (levelConfig.windForce) {
        this.player.x = Math.max(this.player.width / 2, this.player.x + levelConfig.windForce * dt);
      }

      if (levelConfig.cornicesEnabled) {
        this.obstacleManager.update(
          dt,
          groundY,
          this.player,
          this.platformManager,
          () => this.triggerGameOver()
        );
      }

      // Beginner-friendly step-by-step training messages for Level 1
      if (this.currentLevel === 1) {
        const tutEl = document.querySelector('#tutorial-banner .tutorial-content');
        if (tutEl) {
          if (this.gyroscope.isBridgeSafe()) {
            tutEl.innerHTML =
              '<strong>Step 3:</strong> Bridge stabilized! Walk right (<kbd>D</kbd> / <kbd>&rarr;</kbd>) across the bridge to reach the glowing Beacon.';
          } else if (this.gyroscope.playerNearby || this.gyroscope.isDragging) {
            tutEl.innerHTML =
              '<strong>Step 2:</strong> Hold <kbd>Q</kbd> / <kbd>E</kbd> or <strong>drag</strong> the gyroscope to align it vertically and stabilize the platforms.';
          } else {
            tutEl.innerHTML =
              '<strong>Step 1 (Gyroscope Training):</strong> Move right (<kbd>D</kbd> / <kbd>&rarr;</kbd>) to the spinning gyroscope. Notice how gentle tremors tilt the platforms!';
          }
        }
      }

      // Crevasse falling detection & fair checkpoint recovery
      const overCrevasse =
        this.player.x > this.gyroscope.bridgeX + 10 &&
        this.player.x < this.gyroscope.bridgeX + this.gyroscope.bridgeWidth - 10;
      if (overCrevasse && !this.gyroscope.isBridgeSafe()) {
        this.player.isGrounded = false;
        this.player.y += 220 * dt;
        if (this.player.y > groundY + 70) {
          this.player.setPosition(this.checkpointX, groundY - this.player.height / 2);
          this.player.vx = 0;
          this.player.vy = 0;
          this.ui.updateHud({ status: 'Recovered' });
        }
      }

      // Update forward checkpoint after crossing the crevasse bridge
      if (this.player.x > this.gyroscope.bridgeX + this.gyroscope.bridgeWidth + 15) {
        this.checkpointX = this.gyroscope.bridgeX + this.gyroscope.bridgeWidth + 20;
      }

      // Victory when reaching the Glacier Beacon
      if (this.player.x >= this.width - 65) {
        if (!levelConfig.requireAlignedGoal || this.gyroscope.isBridgeSafe()) {
          this.triggerVictory();
        }
      }
      if (levelConfig.spotlightEnabled) {
        this.spotlight.update(dt);
      }
      this.environment.update(dt, this.player.x);

      const progress = Math.max(0, Math.min(1, this.player.x / Math.max(1, this.width - 40)));
      this.ui.updateHud({ progress });
    } else if (this.state === 'menu') {
      // Gentle ambient background drift on the main menu
      this.environment.update(dt);
    }
  }

  render() {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.environment.render(this.ctx, this.width, this.height);

    if (this.state !== 'menu') {
      const groundY = Math.floor(this.height * 0.78);
      this.gyroscope.render(this.ctx, groundY);
      const levelConfig = LEVELS[this.currentLevel] || LEVELS[1];
      this.platformManager.render(this.ctx);
      if (levelConfig.cornicesEnabled) {
        this.obstacleManager.render(this.ctx, groundY);
      }

      // Glacier Beacon goal on the far right
      this.ctx.save();
      this.ctx.fillStyle = '#7ee8fa';
      this.ctx.beginPath();
      this.ctx.arc(this.width - 50, groundY - 36, 12, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = '#ffffff';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
      this.ctx.restore();

      this.player.render(this.ctx);
      if (levelConfig.spotlightEnabled) {
        this.spotlight.render(
          this.ctx,
          this.gyroscope.x,
          this.gyroscope.y,
          this.player.x,
          this.player.y
        );
      }
    }
  }

  loop(timestamp) {
    if (!this.lastTime) {
      this.lastTime = timestamp;
    }

    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05);
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  }
}

function bootGame() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    console.error('Could not find #game-canvas element.');
    return;
  }

  const game = new Game(canvas);
  game.init();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}
