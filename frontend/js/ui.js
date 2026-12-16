/* ============================================================
   ui.js — визуал: снег, сугроб, гирлянда, конфетти, таймер,
   экраны, кастомные confirm/alert, рендер
   ============================================================ */

const UI = {
  snowCtx: null,
  snowParticles: [],
  snowRunning: false,
  confettiRunning: false,
  _confirmResolve: null,
  _countdownTimer: null,

  /* ---------- Инициализация ---------- */
  init() {
    this.initGarland();
    this.initSnow();
    this.initSnowPile();
    this.initConfirmModal();
    this.initCountdown();
  },

  initGarland() {
    const garland = document.getElementById('garland');
    if (!garland) return;
    const colors = ['red', 'gold', 'green', 'blue'];
    const count = 14;
    garland.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('div');
      bulb.className = 'bulb bulb-' + colors[i % colors.length];
      bulb.style.animationDelay = (Math.random() * 2).toFixed(2) + 's';
      garland.appendChild(bulb);
    }
  },

  initSnow() {
    const canvas = document.getElementById('snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    this.snowCtx = ctx;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = 140;
    this.snowParticles = [];
    for (let i = 0; i < count; i++) {
      this.snowParticles.push(this._makeParticle(canvas, true));
    }

    if (this.snowRunning) return;
    this.snowRunning = true;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const landLine = canvas.height - 30;

      for (const p of this.snowParticles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${p.opacity})`;
        ctx.fill();

        p.y += p.speedY;
        p.x += p.speedX;

        if (p.y > landLine) {
          Object.assign(p, this._makeParticle(canvas, false));
        }
        if (p.x < -5) p.x = canvas.width + 5;
        if (p.x > canvas.width + 5) p.x = -5;
      }
      requestAnimationFrame(draw);
    };
    draw();
  },

  _makeParticle(canvas, randomY) {
    return {
      x: Math.random() * canvas.width,
      y: randomY ? Math.random() * canvas.height : -10 - Math.random() * 20,
      r: 1 + Math.random() * 3,
      speedY: 0.5 + Math.random() * 1.6,
      speedX: -0.5 + Math.random() * 1,
      opacity: 0.5 + Math.random() * 0.5
    };
  },

  /* ---------- Сугроб со снежинками ---------- */
  initSnowPile() {
    const pile = document.getElementById('snow-pile');
    if (!pile) return;
    pile.innerHTML = '';
    const count = 38;
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('span');
      flake.className = 'snow-flake-stuck';
      flake.textContent = '❄';
      flake.style.left = (Math.random() * 100) + '%';
      flake.style.fontSize = (10 + Math.random() * 14) + 'px';
      flake.style.bottom = (4 + Math.random() * 60) + 'px';
      flake.style.animationDelay = (Math.random() * 3) + 's';
      flake.style.animationDuration = (2 + Math.random() * 2.5) + 's';
      pile.appendChild(flake);
    }
  },

  /* ---------- Обратный отсчёт до Нового года ---------- */
  initCountdown() {
    this.updateCountdown();
    if (this._countdownTimer) clearInterval(this._countdownTimer);
    this._countdownTimer = setInterval(() => this.updateCountdown(), 1000);
  },

  updateCountdown() {
    const now = new Date();
    const nextNewYear = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
    const diff = Math.max(0, nextNewYear - now);

    const days    = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours   = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    this._setCountdown(days, hours, minutes, seconds);
  },

  _setCountdown(d, h, m, s) {
    const pad = (n) => String(n).padStart(2, '0');
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set('cd-days', d);
    set('cd-hours', pad(h));
    set('cd-minutes', pad(m));
    set('cd-seconds', pad(s));
  },

  toggleCountdown() {
    const card = document.getElementById('countdown-card');
    if (card) card.classList.toggle('open');
  },

  /* ---------- Конфетти ---------- */
  confetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas || this.confettiRunning) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#e63946', '#f4a261', '#ffd166', '#2a9d8f', '#4361ee', '#ff6b6b'];
    const particles = [];
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    for (let i = 0; i < 200; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 11;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 5,
        size: 6 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: -0.2 + Math.random() * 0.4,
        life: 0,
        maxLife: 120 + Math.random() * 60
      });
    }

    this.confettiRunning = true;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of particles) {
        if (p.life > p.maxLife) continue;
        alive++;
        p.life++;
        p.x += p.vx; p.y += p.vy;
        p.vy += 0.25; p.vx *= 0.99;
        p.rot += p.vrot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
      if (alive > 0) requestAnimationFrame(draw);
      else this.confettiRunning = false;
    };
    draw();
  },

  /* ---------- Экраны ---------- */
  showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  },

  /* ---------- Кастомные confirm / alert ---------- */
  initConfirmModal() {
    document.getElementById('confirm-cancel-btn')
      .addEventListener('click', () => this._handleConfirm(false));
    document.getElementById('confirm-accept-btn')
      .addEventListener('click', () => this._handleConfirm(true));
    document.getElementById('confirm-backdrop')
      .addEventListener('click', () => this._handleConfirm(false));
  },

  _handleConfirm(value) {
    if (!this._confirmResolve) return;
    const resolve = this._confirmResolve;
    this._confirmResolve = null;
    document.getElementById('confirm-modal').hidden = true;
    resolve(value);
  },

  confirm({ title, message, confirmText = 'Да', cancelText = 'Отмена' }) {
    return new Promise((resolve) => {
      document.getElementById('confirm-title').textContent = title || 'Подтверждение';
      document.getElementById('confirm-message').textContent = message || '';
      document.getElementById('confirm-accept-btn').textContent = confirmText;
      document.getElementById('confirm-cancel-btn').textContent = cancelText;
      document.getElementById('confirm-cancel-btn').style.display = '';
      this._confirmResolve = resolve;
      document.getElementById('confirm-modal').hidden = false;
    });
  },

  alert({ title, message, confirmText = 'ОК' }) {
    return new Promise((resolve) => {
      document.getElementById('confirm-title').textContent = title || 'Сообщение';
      document.getElementById('confirm-message').textContent = message || '';
      document.getElementById('confirm-accept-btn').textContent = confirmText;
      document.getElementById('confirm-cancel-btn').style.display = 'none';
      this._confirmResolve = resolve;
      document.getElementById('confirm-modal').hidden = false;
    });
  },

  /* ---------- Рендер списка участников (организатор) ---------- */
  renderParticipantsList(participants) {
    const ul = document.getElementById('participants-list');
    if (!ul) return;
    ul.innerHTML = '';

    if (participants.length === 0) {
      const li = document.createElement('li');
      li.className = 'hint';
      li.textContent = 'Пока никто не присоединился. Сообщите участникам код приглашения!';
      ul.appendChild(li);
      return;
    }

    participants.forEach(p => {
      const li = document.createElement('li');
      li.className = 'participant-item';
      li.innerHTML = `
        <span class="name">${escapeHtml(p.name)}${p.giftGiven ? ' ✅' : ''}</span>
        <span class="wish">${p.wish ? '🎁 ' + escapeHtml(p.wish) : '—'}</span>
      `;
      ul.appendChild(li);
    });
  },

  /* ---------- Рендер списка участников (участник) ---------- */
  renderPickList(participants) {
    const container = document.getElementById('participants-pick');
    if (!container) return;
    container.innerHTML = '';

    if (participants.length === 0) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = 'Участников пока нет. Будьте первым!';
      container.appendChild(p);
      return;
    }

    participants.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'pick-btn';
      btn.textContent = p.name + (p.giftGiven ? ' ✅' : '');
      btn.dataset.action = 'pick-participant';
      btn.dataset.id = p.id;
      container.appendChild(btn);
    });
  },

  updateParticipantListHint(state) {
    const el = document.getElementById('participant-list-hint');
    if (!el) return;
    if (state.drawn) {
      el.textContent = 'Нажмите на своё имя, чтобы увидеть задание 🎁';
    } else {
      el.textContent = 'Ждём, когда организатор проведёт жеребьёвку...';
    }

    const newBtn = document.getElementById('btn-new-participant');
    if (newBtn) newBtn.style.display = state.drawn ? 'none' : '';
  },

  /* ---------- Рендер таблицы результатов ---------- */
  renderResultsTable(state) {
    const tbody = document.getElementById('results-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!state.assignments) return;

    const byId = Object.fromEntries(state.participants.map(p => [p.id, p]));
    const santaByReceiver = {};
    for (const [giverId, receiverId] of Object.entries(state.assignments)) {
      santaByReceiver[receiverId] = giverId;
    }

    state.participants.forEach(p => {
      const santa = byId[santaByReceiver[p.id]];
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><b>${escapeHtml(p.name)}</b></td>
        <td>${p.wish ? escapeHtml(p.wish) : '—'}</td>
        <td>${santa ? escapeHtml(santa.name) : '—'}</td>
        <td>${p.giftGiven ? '✅' : '—'}</td>
      `;
      tbody.appendChild(tr);
    });
  },

  /* ---------- Reveal ---------- */
  showReveal(receiverName, wish, giftGiven) {
    document.getElementById('reveal-name').textContent = receiverName;
    document.getElementById('reveal-wish').textContent =
      wish || 'Пожеланий нет, полагайся на фантазию 🎄';

    const stage = document.getElementById('reveal-stage');
    const btn = document.getElementById('btn-gift-given');

    if (giftGiven) {
      stage.dataset.state = 'revealed';
      btn.disabled = true;
      btn.textContent = '✅ Подарок подарен';
    } else {
      stage.dataset.state = 'frozen';
      btn.disabled = false;
      btn.textContent = 'Подарок подарен';
      const ice = document.getElementById('ice-block');
      ice.classList.remove('breaking');
    }

    const card = document.getElementById('reveal-card');
    card.style.animation = 'none';
    void card.offsetHeight;
    card.style.animation = '';

    const nameEl = document.getElementById('reveal-name');
    nameEl.style.animation = 'none';
    void nameEl.offsetHeight;
    nameEl.style.animation = '';
  },

  breakIce() {
    const ice = document.getElementById('ice-block');
    if (!ice || ice.classList.contains('breaking')) return;
    ice.classList.add('breaking');
    setTimeout(() => {
      document.getElementById('reveal-stage').dataset.state = 'revealed';
      this.confetti();
    }, 600);
  },

  /* ---------- Обновление панели организатора ---------- */
  updateOrganizerUI(state) {
    const nameDisplay = document.getElementById('organizer-name-display');
    if (nameDisplay) nameDisplay.textContent = state.organizer || '—';

    const codeEl = document.getElementById('invite-code-display');
    if (codeEl) codeEl.textContent = state.inviteCode || '------';

    const countEl = document.getElementById('participants-count');
    if (countEl) countEl.textContent = state.participants.length;

    const drawBtn = document.getElementById('btn-draw');
    if (drawBtn) {
      if (state.drawn) {
        drawBtn.disabled = false;
        drawBtn.textContent = 'Показать результаты 📋';
      } else if (state.participants.length >= 3) {
        drawBtn.disabled = false;
        drawBtn.textContent = 'Провести жеребьёвку 🎲';
      } else {
        drawBtn.disabled = true;
        const need = 3 - state.participants.length;
        drawBtn.textContent = `Провести жеребьёвку (ещё ${need})`;
      }
    }

    const exportBtn = document.getElementById('btn-export-json');
    if (exportBtn) exportBtn.disabled = !state.drawn;
    const exportBtn2 = document.getElementById('btn-export-json-2');
    if (exportBtn2) exportBtn2.disabled = !state.drawn;

    this.renderParticipantsList(state.participants);
  }
};

/* Экранирование HTML */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}