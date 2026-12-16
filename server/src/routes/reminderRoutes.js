const express = require('express');
const { body, param } = require('express-validator');
const {
  createReminder,
  getReminders,
  getReminder,
  updateReminder,
  deleteReminder,
  toggleComplete,
  deleteHistoryEntry,
  getStats,
} = require('../controllers/reminderController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { CATEGORIES, NOTIFY_OPTIONS } = require('../models/Reminder');

const router = express.Router();

// Every reminder route requires a logged-in user
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid reminder id');
const entryRule = param('entryId').isMongoId().withMessage('Invalid history id');

const reminderRules = (isCreate) => {
  const required = (chain) => (isCreate ? chain : chain.optional());
  return [
    required(body('title').trim().notEmpty().withMessage('Title is required')).isLength({ max: 100 }),
    body('description').optional().isString().isLength({ max: 500 }),
    body('notes').optional().isString().isLength({ max: 2000 }).withMessage('Notes are too long'),
    required(body('category').isIn(CATEGORIES).withMessage('Invalid category')),
    required(body('eventDate').isISO8601().withMessage('Event date must be a valid date')),
    body('eventTime').optional({ values: 'falsy' }).matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Time must be HH:mm'),
    body('notifyBefore').optional().isArray({ min: 1 }).withMessage('Choose at least one notification timing'),
    body('notifyBefore.*').optional().isIn(NOTIFY_OPTIONS).withMessage('Invalid notification timing'),
    body('repeat').optional().isIn(['none', 'weekly', 'monthly', 'yearly']),
  ];
};

// Must come before '/:id' so "stats" is not treated as an id
router.get('/stats', getStats);

router.route('/')
  .get(getReminders)
  .post(reminderRules(true), validate, createReminder);

router.route('/:id')
  .get(idRule, validate, getReminder)
  .put(idRule, reminderRules(false), validate, updateReminder)
  .delete(idRule, validate, deleteReminder);

router.patch(
  '/:id/complete',
  idRule,
  [body('note').optional().isString().isLength({ max: 300 }).withMessage('Note is too long')],
  validate,
  toggleComplete
);

router.delete('/:id/history/:entryId', idRule, entryRule, validate, deleteHistoryEntry);

module.exports = router;