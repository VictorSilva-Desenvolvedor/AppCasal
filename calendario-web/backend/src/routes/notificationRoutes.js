const express = require('express');
const { event, action, list, unreadCount, markRead, markAllRead, feed, markFeedSeen } = require('../controllers/notificationController');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/', list);
router.get('/unread-count', unreadCount);
router.get('/feed', feed);
router.patch('/feed/seen', markFeedSeen);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markRead);
router.post('/:id/action', action);
router.post('/:id/event', event);

module.exports = router;
