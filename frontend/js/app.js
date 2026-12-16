/* ============================================================
   app.js — логика: состояние, обработчики, переходы
   ============================================================ */

function defaultState() {
  return {
    organizer: null,
    inviteCode: null,
    gameCreated: false,
    participants: [],
    assignments: null,
    drawn: false
  };
}

const App = {
  state: null,
  currentRevealParticipantId: null,
  pendingPickId: null,
  MIN_PARTICIPANTS: 3,
  MAX_PARTICIPANTS: 50,

  init() {
    const loaded = Storage.load();
    this.state = loaded || defaultState();
    this.bindEvents();
    UI.init();
    // Сначала заставка, потом главный экран
    Intro.play(() => UI.showScreen('screen-start'));
  },

  persist() {
    Storage.save(this.state);
  },

  generateId() {
    return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  },

  generateInviteCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  },

  /* ---------- Обработчики ---------- */
  bindEvents() {
    document.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      switch (action) {
        case 'go-start':
          this.pendingPickId = null;
          UI.showScreen('screen-start');
          break;
        case 'organizer-login':
          if (this.state.gameCreated) this.openOrganizerPanel();
          else UI.showScreen('screen-organizer-login');
          break;
        case 'participant-login':
          UI.showScreen('screen-participant-code');
          break;
        case 'back-organizer':
          this.openOrganizerPanel();
          break;
        case 'back-to-list':
          this.openParticipantList();
          break;
        case 'new-participant':
          UI.showScreen('screen-participant-register');
          break;
        case 'pick-participant':
          this.handlePickParticipant(target.dataset.id);
          break;
        case 'confirm-participant':
          this.handleConfirmParticipant();
          break;
        case 'break-ice':
          UI.breakIce();
          break;
        case 'gift-given':
          this.handleGiftGiven();
          break;
        case 'pull-countdown':
          // Клики внутри карточки не должны её закрывать
          if (e.target.closest('.countdown-card')) break;
          UI.toggleCountdown();
          break;
      }
    });

    document.getElementById('form-organizer-login').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleOrganizerLogin();
    });

    document.getElementById('form-participant-code').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleCodeSubmit();
    });

    const codeInput = document.getElementById('invite-code-input');
    codeInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase();
    });

    document.getElementById('form-register').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRegister();
    });

    document.getElementById('btn-draw').addEventListener('click', () => this.handleDraw());

    document.getElementById('btn-export-json').addEventListener('click', () => {
      Storage.exportJSON(this.state);
    });
    document.getElementById('btn-export-json-2').addEventListener('click', () => {
      Storage.exportJSON(this.state);
    });

    document.getElementById('btn-reset-all').addEventListener('click', () => this.handleReset());
  },

  /* ---------- Организатор ---------- */
  handleOrganizerLogin() {
    const nick = document.getElementById('organizer-nick').value.trim();
    if (!nick) return;

    this.state.organizer = nick;
    if (!this.state.inviteCode) {
      this.state.inviteCode = this.generateInviteCode();
    }
    this.state.gameCreated = true;
    this.persist();

    document.getElementById('organizer-nick').value = '';
    this.openOrganizerPanel();
  },

  openOrganizerPanel() {
    UI.updateOrganizerUI(this.state);
    UI.showScreen('screen-organizer');
  },

  /* ---------- Участник: код → список ---------- */
  async handleCodeSubmit() {
    const input = document.getElementById('invite-code-input');
    const code = input.value.trim().toUpperCase();
    if (!code) return;

    if (!this.state.gameCreated || !this.state.inviteCode) {
      await UI.alert({
        title: 'Игра ещё не создана',
        message: 'Организатор пока не создал игру. Обратитесь к организатору.'
      });
      return;
    }

    if (code !== this.state.inviteCode) {
      await UI.alert({
        title: 'Неверный код',
        message: 'Проверьте код приглашения и попробуйте ещё раз.'
      });
      return;
    }

    input.value = '';
    this.openParticipantList();
  },

  openParticipantList() {
    this.pendingPickId = null;
    UI.renderPickList(this.state.participants);
    UI.updateParticipantListHint(this.state);
    UI.showScreen('screen-participant-list');
  },

  /* ---------- Регистрация участника ---------- */
  async handleRegister() {
    const nameInput = document.getElementById('register-name');
    const wishInput = document.getElementById('register-wish');
    const name = nameInput.value.trim();
    const wish = wishInput.value.trim();

    if (!name) return;

    if (this.state.drawn) {
      await UI.alert({
        title: 'Жеребьёвка проведена',
        message: 'Новые участники уже не могут присоединиться.'
      });
      return;
    }

    if (this.state.participants.length >= this.MAX_PARTICIPANTS) {
      await UI.alert({
        title: 'Лимит участников',
        message: `Максимум ${this.MAX_PARTICIPANTS} участников.`
      });
      return;
    }

    if (this.state.participants.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      await UI.alert({
        title: 'Имя занято',
        message: 'Участник с таким именем уже есть. Выберите другое имя.'
      });
      return;
    }

    this.state.participants.push({
      id: this.generateId(),
      name,
      wish,
      giftGiven: false
    });

    this.persist();
    nameInput.value = '';
    wishInput.value = '';
    this.openParticipantList();
  },

  /* ---------- Жеребьёвка ---------- */
  async handleDraw() {
    if (this.state.drawn) {
      UI.renderResultsTable(this.state);
      UI.showScreen('screen-results');
      return;
    }

    if (this.state.participants.length < this.MIN_PARTICIPANTS) {
      await UI.alert({
        title: 'Мало участников',
        message: `Нужно минимум ${this.MIN_PARTICIPANTS} участника. Сейчас ${this.state.participants.length}.`
      });
      return;
    }

    const ok = await UI.confirm({
      title: 'Провести жеребьёвку?',
      message: 'После жеребьёвки новые участники уже не смогут присоединиться, а результат нельзя будет изменить.',
      confirmText: 'Провести 🎲',
      cancelText: 'Отмена'
    });
    if (!ok) return;

    try {
      this.state.assignments = Draw.assign(this.state.participants);
      this.state.drawn = true;
      this.persist();
      UI.renderResultsTable(this.state);
      UI.showScreen('screen-results');
    } catch (e) {
      await UI.alert({ title: 'Ошибка жеребьёвки', message: e.message });
    }
  },

  /* ---------- Выбор участника → экран подтверждения ---------- */
  async handlePickParticipant(giverId) {
    if (!this.state.drawn || !this.state.assignments) {
      await UI.alert({
        title: 'Ждём жеребьёвки',
        message: 'Организатор ещё не провёл жеребьёвку. Загляните позже!'
      });
      return;
    }

    const giver = this.state.participants.find(p => p.id === giverId);
    if (!giver) return;

    this.pendingPickId = giverId;
    document.getElementById('confirm-participant-name').textContent = giver.name;
    UI.showScreen('screen-participant-confirm');
  },

  /* ---------- Подтверждение «Это точно вы?» → reveal ---------- */
  async handleConfirmParticipant() {
    if (!this.pendingPickId) return;
    const giverId = this.pendingPickId;
    this.pendingPickId = null;

    const giver = this.state.participants.find(p => p.id === giverId);
    const receiverId = this.state.assignments[giverId];
    const receiver = this.state.participants.find(p => p.id === receiverId);
    if (!giver || !receiver) return;

    this.currentRevealParticipantId = giverId;
    UI.showReveal(receiver.name, receiver.wish, giver.giftGiven);
    UI.showScreen('screen-reveal');
  },

  /* ---------- «Подарок подарен» ---------- */
  handleGiftGiven() {
    if (!this.currentRevealParticipantId) return;
    const p = this.state.participants.find(x => x.id === this.currentRevealParticipantId);
    if (!p || p.giftGiven) return;

    p.giftGiven = true;
    this.persist();
    this.currentRevealParticipantId = null;
    this.openParticipantList();
  },

  /* ---------- Сброс ---------- */
  async handleReset() {
    const ok = await UI.confirm({
      title: 'Сбросить всё?',
      message: 'Все участники, пожелания, код приглашения и жеребьёвка будут удалены безвозвратно.',
      confirmText: 'Сбросить',
      cancelText: 'Отмена'
    });
    if (!ok) return;

    Storage.clear();
    this.state = defaultState();
    this.currentRevealParticipantId = null;
    this.pendingPickId = null;
    UI.showScreen('screen-start');
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());