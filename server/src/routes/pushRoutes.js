const express = require('express');
const { body } = require('express-validator');
const {
  getPublicKey,
  subscribe,
  unsubscribe,
  sendTest,
} = require('../controllers/pushController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/public-key', getPublicKey);

router.post(
  '/subscribe',
  [
    body('endpoint').isURL({ protocols: ['https'], require_protocol: true }).withMessage('Invalid endpoint'),
    body('keys.p256dh').isString().notEmpty().withMessage('Missing key'),
    body('keys.auth').isString().notEmpty().withMessage('Missing key'),
  ],
  validate,
  subscribe
);

router.post(
  '/unsubscribe',
  [body('endpoint').isString().notEmpty().withMessage('Endpoint is required')],
  validate,
  unsubscribe
);

router.post('/test', sendTest);

module.exports = router;