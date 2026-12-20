const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/googleController');
const drive = require('../controllers/driveController');

const router = express.Router();

// O retorno do Google é uma navegação do navegador, sem a sessão do app.
router.get('/callback', controller.callback);

router.use(auth);
router.get('/status', controller.status);
router.post('/connect', controller.connect);
router.post('/disconnect', controller.disconnect);
router.post('/resend', controller.resend);
// O Drive do dono (contexto-no-drive).
router.get('/drive/status', drive.status);
router.post('/drive/connect', drive.connect);
router.post('/drive/disconnect', drive.disconnect);

module.exports = router;
