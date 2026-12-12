const { rateLimit } = require('express-rate-limit');

const tooMany = (message) => ({
  windowMs: 15 * 60 * 1000, // 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: { message },
});

// Login and register: 20 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  ...tooMany('Too many attempts. Please try again in 15 minutes.'),
  limit: 20,
});

// Everything else under /api: 300 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  ...tooMany('Too many requests. Please slow down.'),
  limit: 300,
});

module.exports = { authLimiter, apiLimiter };