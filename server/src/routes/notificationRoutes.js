const express = require('express');
const { param } = require('express-validator');
const {
  getNotifications,
  markRead,
  markAllRead,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid notification id');

router.get('/', getNotifications);
router.patch('/read-all', markAllRead); // must come before '/:id/read'
router.patch('/:id/read', idRule, validate, markRead);
router.delete('/:id', idRule, validate, deleteNotification);

module.exports = router;