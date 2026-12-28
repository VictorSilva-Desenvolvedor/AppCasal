// Rótulo, emoji e categoria das emoções no servidor (catalogo-completo):
// espelho de frontend/src/constants/emotions.js e emotionReasons.js. O aviso
// de humor do par diz qual foi a emoção; a categoria serve à trava de tom
// (texto-por-ia). Mudou lá, muda aqui.
const EMOTION_LABELS = {
  feliz: { label: 'Feliz', emoji: '😊', category: 'positiva' },
  animado: { label: 'Animado', emoji: '🤩', category: 'positiva' },
  alegre: { label: 'Alegre', emoji: '😄', category: 'positiva' },
  grato: { label: 'Grato', emoji: '🙏', category: 'positiva' },
  motivado: { label: 'Motivado', emoji: '💪', category: 'positiva' },
  calmo: { label: 'Calmo', emoji: '😌', category: 'positiva' },
  confiante: { label: 'Confiante', emoji: '😎', category: 'positiva' },
  esperancoso: { label: 'Esperançoso', emoji: '🌱', category: 'positiva' },
  amado: { label: 'Amado', emoji: '🥰', category: 'positiva' },
  eros: { label: 'Eros', emoji: '🔥', category: 'positiva' },
  orgulhoso: { label: 'Orgulhoso', emoji: '🦁', category: 'positiva' },
  pensativo: { label: 'Pensativo', emoji: '🤔', category: 'neutra' },
  cansado: { label: 'Cansado', emoji: '😴', category: 'neutra' },
  confuso: { label: 'Confuso', emoji: '😵', category: 'neutra' },
  indiferente: { label: 'Indiferente', emoji: '😐', category: 'neutra' },
  surpreso: { label: 'Surpreso', emoji: '😲', category: 'neutra' },
  curioso: { label: 'Curioso', emoji: '🧐', category: 'neutra' },
  nostalgico: { label: 'Nostálgico', emoji: '🌇', category: 'neutra' },
  saudade: { label: 'Saudade', emoji: '🫂', category: 'neutra' },
  triste: { label: 'Triste', emoji: '😢', category: 'dificil' },
  ansioso: { label: 'Ansioso', emoji: '😰', category: 'dificil' },
  estressado: { label: 'Estressado', emoji: '😖', category: 'dificil' },
  irritado: { label: 'Irritado', emoji: '😠', category: 'dificil' },
  frustrado: { label: 'Frustrado', emoji: '😤', category: 'dificil' },
  solitario: { label: 'Solitário', emoji: '🥺', category: 'dificil' },
  preocupado: { label: 'Preocupado', emoji: '😟', category: 'dificil' },
  desanimado: { label: 'Desanimado', emoji: '😞', category: 'dificil' },
  sobrecarregado: { label: 'Sobrecarregado', emoji: '😩', category: 'dificil' },
};

const REASON_LABELS = {
  namorado: 'Namorado(a)',
  trabalho: 'Trabalho',
  familia: 'Família',
  amigos: 'Amigos',
  dinheiro: 'Dinheiro',
  estudos: 'Estudos',
  sono_saude: 'Sono/Saúde',
  outro: 'Outro',
};

// O rótulo no feminino quando a pessoa fala assim: só os que terminam em "o"
// mudam ("Calmo" → "Calma", "Solitário" → "Solitária"); "Feliz", "Saudade"
// ficam como estão.
function emotionLabelFor(emotion, feminine = false) {
  const found = EMOTION_LABELS[emotion];
  if (!found) return emotion;
  return feminine && found.label.endsWith('o') ? `${found.label.slice(0, -1)}a` : found.label;
}

module.exports = { EMOTION_LABELS, REASON_LABELS, emotionLabelFor };
