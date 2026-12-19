const express = require('express');
const connectDB = require('../config/db');
const inbox = require('../services/whatsapp/inbox');

// POST /api/bot/whatsapp (whatsapp-na-vps): quem chama é a Evolution, não o
// app. Fora do login; protegida pelo segredo do cabeçalho (inbox.js). O
// endereço seguro (Caddy) bloqueia este caminho para quem vem de fora.
const router = express.Router();

router.post(
  '/',
  express.json({ limit: '1mb' }),
  async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch {
      res.status(503).json({ message: 'Indisponível' });
    }
  },
  inbox.receive
);

// Corpo malformado ou grande demais: responde sem registrar o corpo.
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  res.status(err.status && err.status < 500 ? err.status : 400).json({ message: 'Aviso recusado' });
});

module.exports = router;
