/* ============================================================
   storage.js — состояние в localStorage + экспорт в HTML
   ============================================================ */

const STORAGE_KEY = 'secret_santa_state_v2';

const Storage = {

  save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Storage.save:', e);
    }
  },

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return null;

      return {
        organizer: data.organizer || null,
        inviteCode: data.inviteCode || null,
        gameCreated: Boolean(data.gameCreated),
        participants: Array.isArray(data.participants)
          ? data.participants.map(p => ({
              id: p.id,
              name: p.name,
              wish: p.wish || '',
              giftGiven: Boolean(p.giftGiven)
            }))
          : [],
        assignments: data.assignments || null,
        drawn: Boolean(data.drawn)
      };
    } catch (e) {
      console.error('Storage.load:', e);
      return null;
    }
  },

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  },

  /* ----------------------------------------------------------
     Экспорт в HTML: красивая таблица со всеми парами
     ---------------------------------------------------------- */
  buildExport(state) {
    const byId = Object.fromEntries(state.participants.map(p => [p.id, p]));
    const assignmentsByName = {};

    for (const [giverId, receiverId] of Object.entries(state.assignments || {})) {
      const giver = byId[giverId];
      const receiver = byId[receiverId];
      if (giver && receiver) {
        assignmentsByName[receiver.name] = giver.name;
      }
    }

    return {
      organizer: state.organizer || '',
      inviteCode: state.inviteCode || '',
      participants: state.participants.map(p => ({
        name: p.name,
        wish: p.wish || '',
        giftGiven: Boolean(p.giftGiven)
      })),
      assignments: assignmentsByName
    };
  },

  exportJSON(state) {
    const data = this.buildExport(state);

    const rows = data.participants.map(p => {
      const santa = data.assignments[p.name] || '—';
      const gift = p.giftGiven ? '✅' : '—';
      const wish = p.wish ? escapeHtml(p.wish) : '—';
      return `
        <tr>
          <td><b>${escapeHtml(p.name)}</b></td>
          <td>${wish}</td>
          <td>${escapeHtml(santa)}</td>
          <td>${gift}</td>
        </tr>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Тайный Санта — результаты</title>
<style>
  body { font-family: 'Trebuchet MS', Arial, sans-serif; background: #f4fbff; color: #1d3557; padding: 40px; }
  h1 { color: #e63946; text-align: center; margin-bottom: 6px; }
  .meta { text-align: center; color: #6b7a8f; margin-bottom: 24px; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 24px rgba(29,53,87,.15); }
  th { background: linear-gradient(180deg, #ff6b6b, #e63946); color: #fff; padding: 14px; font-weight: 800; }
  td { padding: 12px 14px; border-bottom: 1px solid #eef2f7; vertical-align: top; }
  tr:nth-child(even) td { background: #fff8e1; }
  td:nth-child(2) { font-style: italic; color: #5a6878; }
  td:nth-child(3) { color: #2a9d8f; font-weight: 800; }
  td:nth-child(4) { text-align: center; font-size: 18px; }
  .footer { text-align: center; color: #8fa3c2; font-size: 12px; margin-top: 24px; }
</style>
</head>
<body>
  <h1>🎁 Тайный Санта — результаты</h1>
  <p class="meta">Организатор: ${escapeHtml(data.organizer)} · Код: ${escapeHtml(data.inviteCode)} · Участников: ${data.participants.length}</p>
  <table>
    <thead>
      <tr>
        <th>Участник</th>
        <th>Пожелание</th>
        <th>Санта</th>
        <th>Подарок</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="footer">«Подари праздник» · локальный учебный проект 🎄</p>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'secret_santa.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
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