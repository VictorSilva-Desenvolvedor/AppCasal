const express = require('express');
const auth = require('../middleware/auth');
const { mark, show } = require('../controllers/checklistController');

const router = express.Router();

router.use(auth);

router.get('/', show);
router.post('/mark', mark);

module.exports = router;
