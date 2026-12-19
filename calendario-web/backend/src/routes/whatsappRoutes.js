const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/whatsappController');

// /api/whatsapp/* (whatsapp-na-vps): o cartão "WhatsApp do robô". Atrás do
// login e só para o espaço do casal dono do número.
const router = express.Router();

router.use(auth, controller.onlyOwnerTeam);
router.get('/status', controller.status);
router.post('/pair', controller.pair);
router.post('/restart', controller.restart);
router.get('/groups', controller.groups);
router.post('/group', controller.chooseGroup);
router.get('/participants', controller.participants);
router.post('/members', controller.members);
router.post('/app-only', controller.appOnly);
router.post('/robot-name', controller.robotName);
router.post('/group-posts', controller.groupPosts);

module.exports = router;
