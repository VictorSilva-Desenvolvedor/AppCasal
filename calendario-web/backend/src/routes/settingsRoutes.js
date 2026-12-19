const express = require('express');
const { get, update, adjustments, undoAdjustment } = require('../controllers/settingsController');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/', get);
router.put('/', update);
router.get('/notify/adjustments', adjustments);
router.post('/notify/adjustments/:id/undo', undoAdjustment);

module.exports = router;
