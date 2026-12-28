const express = require('express');
const auth = require('../middleware/auth');
const controller = require('../controllers/botController');

const router = express.Router();

router.use(auth);

router.post('/message', controller.postMessage);
router.get('/conversation', controller.getConversation);
router.post('/undo/:messageId', controller.postUndo);
router.post('/review/:actionId', controller.postReview);
router.get('/usage', controller.getUsage);
router.get('/memory', controller.getMemory);
router.delete('/memory/:id', controller.removeMemory);
router.get('/learning', controller.getLearning);

module.exports = router;
