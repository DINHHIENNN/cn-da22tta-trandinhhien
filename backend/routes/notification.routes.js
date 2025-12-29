const express = require('express');
const router = express.Router();
const notif = require('../controllers/notification.controller');

router.post('/', notif.createNotification);
router.get('/user/:manguoidung', notif.getNotificationsForUser);
router.put('/:mathongbao/read', notif.markAsRead);
router.delete('/:mathongbao', notif.deleteNotification);

module.exports = router;
