const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// Shape of the user data we send back (never includes the password)
const userResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  timezone: user.timezone,
  emailNotifications: user.emailNotifications,
});

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password, timezone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: 'An account with this email already exists' });
  }

  const user = await User.create({ name, email, password, timezone });

  res.status(201).json({
    user: userResponse(user),
    token: generateToken(user._id),
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  // password has select:false, so we must ask for it explicitly
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({
    user: userResponse(user),
    token: generateToken(user._id),
  });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: userResponse(req.user) });
};

module.exports = { register, login, getMe };