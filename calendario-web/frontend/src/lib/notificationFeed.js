// Regras puras da lista do sino (GET /api/notifications/feed).

const TIMEZONE = 'America/Sao_Paulo';

// Junta a página seguinte à lista, sem repetir linha.
export function appendFeedPage(items, page) {
  const seen = new Set(items.map((i) => i.id));
  return [...items, ...page.filter((i) => !seen.has(i.id))];
}

function parts(date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
}

// "19:30" se for hoje (em São Paulo); "17/12 09:05" se for outro dia.
export function feedTimeLabel(at, now = new Date()) {
  if (!at) return '';
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '';
  const p = parts(date);
  const n = parts(now);
  const time = `${p.hour}:${p.minute}`;
  const sameDay = p.day === n.day && p.month === n.month && p.year === n.year;
  return sameDay ? time : `${p.day}/${p.month} ${time}`;
}
