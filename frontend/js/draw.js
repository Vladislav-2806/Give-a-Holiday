/* ============================================================
   draw.js — жеребьёвка «Тайного Санты»
   ============================================================
   Правила:
   - минимум 3 участника (без организатора);
   - никто не дарит самому себе;
   - каждый получает ровно одного подопечного;
   - каждый получает подарок ровно от одного человека;
   - результат — один цикл (A→B→C→A), взаимных пар нет.

   Используем Sattolo's algorithm: он генерирует перестановку,
   которая гарантированно является одним циклом длины n —
   а значит, в ней нет неподвижных точек (никто не дарит себе).
   ============================================================ */

const Draw = {

  MIN_PARTICIPANTS: 3,

  /* Провести жеребьёвку. Возвращает { giverId: receiverId }. */
  assign(participants) {
    if (!Array.isArray(participants)) {
      throw new Error('Некорректный список участников');
    }
    if (participants.length < this.MIN_PARTICIPANTS) {
      throw new Error(`Нужно минимум ${this.MIN_PARTICIPANTS} участника`);
    }

    // Защита от дублей id — если что-то пошло не так в UI
    const uniqueIds = new Set(participants.map(p => p.id));
    if (uniqueIds.size !== participants.length) {
      throw new Error('Найдены дублирующиеся участники');
    }

    // 1. Копируем id, чтобы не мутировать исходный массив
    const ids = participants.map(p => p.id);

    // 2. Sattolo's shuffle — single n-cycle derangement
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i); // j ∈ [0, i-1]
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }

    // 3. Формируем пары по кругу: ids[i] дарит ids[(i+1) % n]
    const assignments = {};
    for (let i = 0; i < ids.length; i++) {
      assignments[ids[i]] = ids[(i + 1) % ids.length];
    }

    // 4. На всякий случай проверяем инварианты (не должно сработать)
    if (!this.validate(participants, assignments)) {
      throw new Error('Жеребьёвка не прошла проверку — попробуйте ещё раз');
    }

    return assignments;
  },

  /* Проверка инвариантов жеребьёвки */
  validate(participants, assignments) {
    if (!assignments) return false;

    const ids = participants.map(p => p.id);
    const givers = new Set(Object.keys(assignments));
    const receivers = new Set(Object.values(assignments));

    // Каждый — ровно один раз дарит и ровно один раз получает
    if (givers.size !== ids.length) return false;
    if (receivers.size !== ids.length) return false;

    for (const id of ids) {
      if (!givers.has(id) || !receivers.has(id)) return false;
      if (assignments[id] === id) return false; // никто не дарит себе
    }
    return true;
  }
};