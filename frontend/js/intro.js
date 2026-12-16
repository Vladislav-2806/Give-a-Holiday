/* ============================================================
   intro.js — новогодняя заставка при запуске сайта
   ============================================================
   Показывает #intro, затем гарантированно скрывает и удаляет
   его через DURATION мс (или по клику), после чего вызывает
   onDone. Защищён от повторного вызова и от ошибок в onDone.
   ============================================================ */

const Intro = {

  DURATION: 2800, // мс
  _done: false,
  _timer: null,

  play(onDone) {
    const intro = document.getElementById('intro');
    const finish = () => {
      if (this._done) return;
      this._done = true;
      if (this._timer) clearTimeout(this._timer);
      if (intro && intro.parentNode) intro.remove();
      if (typeof onDone === 'function') {
        try { onDone(); } catch (e) { console.error('Intro onDone:', e); }
      }
    };

    if (!intro) { finish(); return; }

    this._spawnSnow(intro);

    // Гарантированное скрытие по таймеру
    this._timer = setTimeout(() => {
      intro.classList.add('hidden');
      // Удаляем из DOM после CSS-перехода, но не позже чем через 800 мс
      setTimeout(finish, 800);
    }, this.DURATION);

    // Клик — скрыть досрочно
    intro.addEventListener('click', () => {
      intro.classList.add('hidden');
      setTimeout(finish, 400);
    }, { once: true });
  },

  _spawnSnow(container) {
    const snowLayer = container.querySelector('.intro-snow');
    if (!snowLayer) return;
    snowLayer.innerHTML = '';
    for (let i = 0; i < 40; i++) {
      const flake = document.createElement('span');
      flake.className = 'intro-flake';
      flake.textContent = '❄';
      flake.style.left = Math.random() * 100 + '%';
      flake.style.fontSize = (10 + Math.random() * 22) + 'px';
      flake.style.animationDuration = (2 + Math.random() * 3) + 's';
      flake.style.animationDelay = (Math.random() * 2) + 's';
      flake.style.opacity = 0.4 + Math.random() * 0.6;
      snowLayer.appendChild(flake);
    }
  }
};