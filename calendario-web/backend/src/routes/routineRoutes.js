const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/routineController');

const router = express.Router();

router.use(auth);
router.get('/', controller.list);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);
router.post('/:id/skip', controller.skip);
router.post('/:id/unskip', controller.unskip);

module.exports = router;
