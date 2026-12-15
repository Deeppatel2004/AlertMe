const jwt = require('jsonwebtoken');

// "tv" is the user's session number. If it no longer matches the database, the token is rejected.
const generateToken = (userId, tokenVersion = 0) => {
  return jwt.sign({ id: userId, tv: tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = generateToken;