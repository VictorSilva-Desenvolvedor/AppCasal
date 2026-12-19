const express = require('express');
const {
  getVapidPublicKey,
  subscribe,
  unsubscribe,
  registerDeviceToken,
  deviceState,
  unregisterDeviceToken,
  testPush,
  testQueuedPush,
} = require('../controllers/pushController');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/vapid-public-key', getVapidPublicKey);
router.post('/subscribe', subscribe);
router.post('/unsubscribe', unsubscribe);
router.post('/device-token', registerDeviceToken);
router.delete('/device-token', unregisterDeviceToken);
router.post('/device-state', deviceState);
router.post('/test', testPush);
router.post('/test-queued', testQueuedPush);

module.exports = router;
