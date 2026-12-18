const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/todayController');

const router = express.Router();

router.use(auth);
router.get('/', controller.show);

module.exports = router;
