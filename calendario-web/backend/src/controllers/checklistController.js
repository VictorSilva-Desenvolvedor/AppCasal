// Listas marcáveis (consultas-do-robo e botoes-no-aviso): a resposta do robô
// e a folha do "Ver todas" do aviso usam as mesmas duas portas.
const User = require('../models/User');
const { appActor } = require('../services/actions/actor');
const { markItem, noticeChecklist } = require('../services/checklist');

// POST /api/checklist/mark { kind: 'task' | 'habit', id, done } -> { done, changed }
async function mark(req, res) {
  const { kind, id, done } = req.body || {};
  if (!['task', 'habit'].includes(kind) || typeof id !== 'string' || !id) {
    return res.status(400).json({ message: 'Item inválido' });
  }
  res.json(await markItem(appActor(req), { kind, id, done: done !== false }));
}

// GET /api/checklist?lista=tarefas|habitos&periodo=manha|tarde|noite
async function show(req, res) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ message: 'Pessoa não encontrada' });
  res.json(await noticeChecklist({ user, lista: req.query.lista, periodo: req.query.periodo || null }));
}

module.exports = { mark, show };
