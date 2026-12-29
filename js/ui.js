/**
 * UI module
 * Manages menus, level selection, HUD updates, and pause/victory/game-over screens.
 */
export class UI {
  constructor(handlers = {}) {
    this.handlers = handlers;

    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      pause: document.getElementById('screen-pause'),
      victory: document.getElementById('screen-victory'),
      gameover: document.getElementById('screen-gameover')
    };

    this.hud = document.getElementById('hud');
    this.hudLevel = document.getElementById('hud-level');
    this.hudObjective = document.getElementById('hud-objective');
    this.hudProgressFill = document.getElementById('hud-progress-fill');
    this.hudStatus = document.getElementById('hud-status');

    this.#bindEvents();
  }

  #bindEvents() {
    document.getElementById('btn-play')?.addEventListener('click', () => {
      this.handlers.onPlay?.();
    });

    document.getElementById('btn-levels')?.addEventListener('click', () => {
      this.showScreen('levels');
    });

    document.getElementById('btn-levels-back')?.addEventListener('click', () => {
      this.showScreen('menu');
    });

    document.querySelectorAll('.level-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const level = Number(btn.dataset.level) || 1;
        this.handlers.onSelectLevel?.(level);
      });
    });

    document.getElementById('btn-pause')?.addEventListener('click', () => {
      this.handlers.onPause?.();
    });

    document.getElementById('btn-resume')?.addEventListener('click', () => {
      this.handlers.onResume?.();
    });

    document.getElementById('btn-pause-restart')?.addEventListener('click', () => {
      this.handlers.onRestart?.();
    });

    document.getElementById('btn-pause-menu')?.addEventListener('click', () => {
      this.handlers.onMainMenu?.();
    });

    document.getElementById('btn-victory-next')?.addEventListener('click', () => {
      this.handlers.onNextLevel?.();
    });

    document.getElementById('btn-victory-restart')?.addEventListener('click', () => {
      this.handlers.onRestart?.();
    });

    document.getElementById('btn-victory-menu')?.addEventListener('click', () => {
      this.handlers.onMainMenu?.();
    });

    document.getElementById('btn-gameover-restart')?.addEventListener('click', () => {
      this.handlers.onRestart?.();
    });

    document.getElementById('btn-gameover-menu')?.addEventListener('click', () => {
      this.handlers.onMainMenu?.();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        this.handlers.onTogglePause?.();
      }
    });
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('active', key === name);
    });
    if (name === 'levels') {
      this.handlers.onOpenLevels?.();
    }
  }

  updateLevelSelect(unlockedLevels, completedLevels) {
    document.querySelectorAll('.level-btn').forEach((btn) => {
      const level = Number(btn.dataset.level) || 1;
      const isUnlocked = unlockedLevels.has(level);
      const isCompleted = completedLevels.has(level);

      btn.disabled = !isUnlocked;
      btn.style.opacity = isUnlocked ? '1' : '0.45';
      btn.style.cursor = isUnlocked ? 'pointer' : 'not-allowed';

      const numEl = btn.querySelector('.level-num');
      if (numEl) {
        const baseNum = String(level).padStart(2, '0');
        if (isCompleted) numEl.textContent = `${baseNum} • ✓ Completed`;
        else if (!isUnlocked) numEl.textContent = `${baseNum} • Locked`;
        else numEl.textContent = baseNum;
      }
    });
  }

  setHudVisible(visible) {
    if (!this.hud) return;
    this.hud.classList.toggle('hidden', !visible);
  }

  updateHud({ levelLabel, objective, progress, status }) {
    if (this.hudLevel && levelLabel !== undefined) {
      this.hudLevel.textContent = levelLabel;
    }
    if (this.hudObjective && objective !== undefined) {
      this.hudObjective.textContent = objective;
    }
    if (this.hudProgressFill && progress !== undefined) {
      const pct = Math.max(0, Math.min(100, progress * 100));
      this.hudProgressFill.style.width = `${pct.toFixed(1)}%`;
    }
    if (this.hudStatus && status !== undefined) {
      this.hudStatus.textContent = status;
    }
  }
}
