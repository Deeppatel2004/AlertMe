const express = require('express');
const { body } = require('express-validator');
const {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 50 }),
    body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('timezone').optional().isString(),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post(
  '/verify-email',
  [body('token').isString().isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid link')],
  validate,
  verifyEmail
);

router.post(
  '/resend-verification',
  [body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail()],
  validate,
  resendVerification
);

router.post(
  '/forgot-password',
  [body('email').trim().isEmail().withMessage('Please enter a valid email').normalizeEmail()],
  validate,
  forgotPassword
);

router.post(
  '/reset-password',
  [
    body('token').isString().isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid link'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  resetPassword
);

router.get('/me', protect, getMe);

module.exports = router;