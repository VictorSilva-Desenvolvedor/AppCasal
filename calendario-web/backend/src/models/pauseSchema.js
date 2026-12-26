const mongoose = require('mongoose');

// Um trecho de pausa de hábito ou tarefa (acoes-completas): `from` e `to` em
// AAAA-MM-DD, os dois inclusive. As contas moram em utils/pause.js. O `_id`
// fica: é por ele que o desfazer tira a pausa certa.
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

const pauseSchema = new mongoose.Schema(
  {
    from: { type: String, required: true, match: DAY_KEY },
    to: { type: String, required: true, match: DAY_KEY },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: false }
);

module.exports = { pauseSchema };
