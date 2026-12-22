import { EMOTIONS } from '../../constants/emotions.js';

// "madrugada" (00:00–04:59) é a quarta faixa, só dentro do app: a folha
// pergunta nela, mas não sai aviso nenhum (emocoes-popup).
export const PERIODS = ['madrugada', 'manha', 'tarde', 'noite'];
export const PERIOD_LABELS = { madrugada: 'Madrugada', manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
export const PERIOD_ICONS = { madrugada: 'moon', manha: 'sunrise', tarde: 'sun', noite: 'moon' };
export const PERIOD_QUESTIONS = {
  madrugada: 'Como você está nesta madrugada?',
  manha: 'Como você está se sentindo nesta manhã?',
  tarde: 'Como foi sua tarde emocionalmente?',
  noite: 'Como você termina o dia?',
};
const PERIOD_SHORT = { madrugada: 'nesta madrugada', manha: 'nesta manhã', tarde: 'nesta tarde', noite: 'nesta noite' };

export function toDayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// 00:00–04:59 madrugada · 05:00–11:59 manhã · 12:00–17:59 tarde · 18:00–23:59 noite
export function currentPeriod(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return 'madrugada';
  if (h < 12) return 'manha';
  if (h < 18) return 'tarde';
  return 'noite';
}

export function groupEntriesByPeriod(entries) {
  const grouped = { madrugada: [], manha: [], tarde: [], noite: [] };
  entries.forEach((entry) => grouped[entry.period]?.push(entry));
  return grouped;
}

export function groupEntriesByDay(entries) {
  const map = new Map();
  entries.forEach((entry) => {
    if (!map.has(entry.day)) map.set(entry.day, []);
    map.get(entry.day).push(entry);
  });
  return Array.from(map.entries())
    .map(([day, dayEntries]) => ({ day, entries: dayEntries }))
    .sort((a, b) => (a.day < b.day ? 1 : -1));
}

// Desempate explícito: contagem, depois soma de intensidade, depois ordem
// alfabética. Antes o empate era resolvido pela ordem de inserção do Map, então
// o mesmo dia podia mostrar "emoção predominante" diferente dependendo da ordem
// em que os registros voltavam da API.
export function predominantEmotion(entries) {
  if (!entries.length) return null;

  const stats = new Map();
  entries.forEach((entry) => {
    const current = stats.get(entry.emotion) || { count: 0, intensity: 0 };
    stats.set(entry.emotion, { count: current.count + 1, intensity: current.intensity + entry.intensity });
  });

  return [...stats.entries()].sort(
    ([keyA, a], [keyB, b]) => b.count - a.count || b.intensity - a.intensity || keyA.localeCompare(keyB)
  )[0][0];
}

// Tamanho da bolinha de prévia da intensidade (folha de registro): raio em
// px, diâmetro 16/22/28/34/40 para intensidade 1–5.
export function radiusForIntensity(intensity) {
  return 5 + intensity * 3;
}

function entryUserId(entry) {
  return String(entry.user?._id ?? entry.user ?? '');
}

// O pote do dia junta as emoções dos dois, mas só abre para quem já marcou a
// sua hoje: quem não marcou recebe `visible: false` e nenhuma emoção do par.
export function todayJar({ entries, userId, dayKey }) {
  const today = entries.filter((entry) => entry.day === dayKey);
  const marked = Boolean(userId) && today.some((entry) => entryUserId(entry) === String(userId));
  return marked ? { visible: true, entries: today } : { visible: false, entries: [] };
}

// Alternativa textual do pote: as bolinhas são só <span> coloridos, então sem
// isto um leitor de tela não tem nada pra anunciar. Ordena por contagem e
// depois por rótulo, pra leitura ser estável.
export function describeJar(entries) {
  if (!entries.length) return 'Pote vazio, nenhum registro hoje';

  const counts = new Map();
  entries.forEach((entry) => counts.set(entry.emotion, (counts.get(entry.emotion) || 0) + 1));

  const parts = [...counts.entries()]
    .map(([key, count]) => ({ count, label: EMOTIONS[key]?.label || key }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .map(({ count, label }) => `${count} de ${label}`);

  const total = `${entries.length} ${entries.length === 1 ? 'registro' : 'registros'} de hoje`;
  return `Pote de vocês dois com ${total}: ${parts.join(', ')}`;
}

export function mostIntenseEntry(entries) {
  if (!entries.length) return null;
  return [...entries].sort((a, b) => b.intensity - a.intensity)[0];
}

// Constrói a partir dos componentes de data (não Date.parse('YYYY-MM-DD'), que
// é interpretado como UTC e viraria o dia anterior em fusos negativos como UTC-3).
export function formatDayLabel(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, m - 1, d, 12).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function formatEntryTime(date) {
  if (!date) return '';
  return new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// ---- Folha que o app abre sozinho (emocoes-popup)

// Dia, faixa e a chave "dia|faixa" de um instante, pelo relógio do aparelho
// (o mesmo que grava o registro).
export function periodSlot(date = new Date()) {
  const day = toDayKey(date);
  const period = currentPeriod(date);
  return { day, period, key: `${day}|${period}` };
}

// Título da folha: "Como você está nesta tarde?".
export function askQuestion(period) {
  return `Como você está ${PERIOD_SHORT[period] || 'agora'}?`;
}

// "Devo perguntar agora?". `alreadyLogged` null (não deu para saber) conta
// como "não pergunta": na dúvida, a folha não aparece.
export function shouldAskEmotion({ slotKey, lastAskedKey, alreadyLogged, openedByNotice, somethingOpen }) {
  if (!slotKey) return false;
  if (lastAskedKey === slotKey) return false;
  if (alreadyLogged !== false) return false;
  if (openedByNotice || somethingOpen) return false;
  return true;
}

const ASKED_PREFIX = 'emocao_perguntada:';
const SLOT_PATTERN = /^\d{4}-\d{2}-\d{2}\|(madrugada|manha|tarde|noite)$/;

// Anotação "já perguntei nesta faixa", no aparelho, por pessoa. `local` é o
// localStorage (ou um falso nos testes). Ilegível ou com falha = ausente.
export function createAskedStore(local) {
  return {
    read(userId) {
      try {
        const raw = local.getItem(`${ASKED_PREFIX}${userId}`);
        return raw && SLOT_PATTERN.test(raw) ? raw : null;
      } catch {
        return null;
      }
    },
    mark(userId, slotKey) {
      try {
        local.setItem(`${ASKED_PREFIX}${userId}`, slotKey);
      } catch {
        // Sem armazenamento: o pior é a folha aparecer uma vez a mais.
      }
    },
  };
}

// Decide e, se for perguntar, anota no mesmo instante (dispensar vale até a
// próxima faixa). Quando não pergunta, não anota: a próxima vinda à frente
// tenta de novo.
export function decideEmotionAsk({ store, userId, slotKey, alreadyLogged, openedByNotice, somethingOpen }) {
  if (!userId) return false;
  const ask = shouldAskEmotion({ slotKey, lastAskedKey: store.read(userId), alreadyLogged, openedByNotice, somethingOpen });
  if (ask) store.mark(userId, slotKey);
  return ask;
}
