const mongoose = require('mongoose');

// A fila de avisos (costuras.md, "NotificationJob"): um registro por aviso a
// enviar. Quem agenda é `services/notify/queue.js`; quem envia é a rodada do
// relógio (`runTick`), pelo `deliver`.
const STATUSES = ['pending', 'sent', 'canceled', 'expired', 'answered'];

const notificationJobSchema = new mongoose.Schema(
  {
    team: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Código do tipo no catalog (ex.: 'G.teste', 'A.15min').
    type: { type: String, required: true },
    // Item a que o aviso se refere (pode não haver).
    itemType: { type: String, default: null },
    itemId: { type: mongoose.Schema.Types.ObjectId, default: null },
    // Dados do item usados para calcular a hora (ex.: dia e hora do
    // compromisso). Se ao reler forem outros, o aviso é cancelado.
    basis: { type: mongoose.Schema.Types.Mixed, default: null },
    // Dia (São Paulo) a que o aviso pertence, quando planejado por dia.
    day: { type: String, default: null },

    sendAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    // Chave única: agendar o mesmo aviso duas vezes resulta em um só.
    key: { type: String, required: true, unique: true },
    // Etiqueta: o aviso novo com a mesma etiqueta substitui o velho na tela.
    tag: { type: String, default: '' },
    soundGroup: { type: String, default: 'atencao' },
    // Menor sai primeiro (catalog.PRIORITY).
    priority: { type: Number, required: true },
    link: { type: String, default: '' },

    status: { type: String, enum: STATUSES, default: 'pending' },
    // Motivo de cancelado/vencido (ex.: 'done', 'deleted', 'changed', 'muted', 'no-device').
    reason: { type: String, default: '' },
    // Reserva: a rodada marca a hora antes de enviar, numa operação só, para
    // duas rodadas não enviarem o mesmo aviso.
    claimedAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: '' },

    // O que foi enviado, montado na hora de enviar.
    title: { type: String, default: '' },
    body: { type: String, default: '' },
    bodySource: { type: String, enum: ['fixed', 'ai'], default: 'fixed' },
    // Segunda linha escrita pela IA (texto-por-ia), guardada antes do envio
    // com a assinatura dos fatos que ela usou: na hora de enviar, fatos
    // diferentes jogam a linha fora e sai o texto fixo. `aiReason`: por que
    // não há linha ou por que ela não saiu ('stale', 'check:number', 'repeat',
    // 'no-line', 'cap', 'failing', 'timeout'...).
    aiLine: { type: String, default: '' },
    aiFactsKey: { type: String, default: null },
    aiTone: { type: String, default: null },
    aiReason: { type: String, default: '' },
    aiWrittenAt: { type: Date, default: null },
    via: { type: String, default: null },

    // Fatos do aviso (catalogo-completo; costuras.md "NotificationJob.facts"):
    // nomes, números e horas vindos do banco com que o texto foi montado. O
    // aviso agrupado do parceiro guarda aqui a lista de ações. `factKey` é a
    // assinatura (tipo + fatos): o mesmo fato com o mesmo valor não sai duas
    // vezes no dia.
    facts: { type: mongoose.Schema.Types.Mixed, default: null },
    factKey: { type: String, default: null },

    // Registro do sino antigo (Notification) que corresponde a este aviso,
    // para a lista do sino mostrar uma linha só.
    notification: { type: mongoose.Schema.Types.ObjectId, ref: 'Notification', default: null },

    // Botões (botoes-no-aviso): os códigos que saíram no aviso, a resposta
    // da pessoa e quantas vezes este aviso já é um adiamento.
    actions: { type: [String], default: [] },
    answerAction: { type: String, default: null },
    answerText: { type: String, default: '' },
    answerMessage: { type: String, default: '' },
    snoozeCount: { type: Number, default: 0 },
    // A volta de um aviso de lista depois de marcar um item pelo botão
    // (botoes-no-aviso, 23/12/2026): sai sem som e não espera a distância
    // mínima entre avisos.
    followUp: { type: Boolean, default: false },

    // Medição (medir-avisos, botoes-no-aviso) e sino. Cada marca é gravada
    // uma vez só (services/notify/marks.js). Vazio quer dizer "não sei",
    // nunca "ignorou".
    sentAt: { type: Date, default: null },
    // Tocado no aviso (o corpo, não um botão).
    openedAt: { type: Date, default: null },
    answeredAt: { type: Date, default: null },
    seenAt: { type: Date, default: null },
    // Mostrado na tela e dispensado (arrastado para fora): só o app relata.
    shownAt: { type: Date, default: null },
    dismissedAt: { type: Date, default: null },
    // A pessoa fez o que o aviso pedia em até 30 minutos.
    doneAfterAt: { type: Date, default: null },
    // A pessoa abriu o app em até 10 minutos depois do envio.
    appOpenedAt: { type: Date, default: null },
    // O aviso chegou com o app aberto: fica fora da conta.
    withAppOpen: { type: Boolean, default: false },
    // De onde veio o último relato do aparelho ('android' ou 'web').
    reportedFrom: { type: String, default: null },
    // Medido desde o envio (os enviados antes da medição ficam "não sei").
    tracked: { type: Boolean, default: false },
    // Algum aparelho da pessoa relata "mostrado" (app com versão 3 ou maior).
    canReportShown: { type: Boolean, default: false },
    // O grupo de som em que o aviso saiu de fato (depois das preferências).
    sentGroup: { type: String, default: null },
  },
  { timestamps: true }
);

// Rodada: pendentes que já passaram da hora.
notificationJobSchema.index({ status: 1, sendAt: 1 });
// Lista do sino e distância mínima: enviados da pessoa, do mais novo ao mais antigo.
notificationJobSchema.index({ user: 1, status: 1, sentAt: -1 });
// Mesmo fato já enviado à pessoa.
notificationJobSchema.index({ user: 1, factKey: 1, sentAt: -1 });
// Cancelar os avisos de um item.
notificationJobSchema.index({ itemType: 1, itemId: 1, status: 1 });

module.exports = mongoose.model('NotificationJob', notificationJobSchema);
module.exports.STATUSES = STATUSES;
