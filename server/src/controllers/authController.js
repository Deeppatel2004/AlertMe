const User = require('../models/User');
const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const PushSubscription = require('../models/PushSubscription');
const generateToken = require('../utils/generateToken');
const { issueVerification, hashToken } = require('../services/verificationService');
const { issuePasswordReset } = require('../services/passwordResetService');

// Shape of the user data we send back (never includes the password)
const userResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  timezone: user.timezone,
  sendHour: user.sendHour,
  emailNotifications: user.emailNotifications,
  emailVerified: user.emailVerified,
});

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password, timezone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: 'An account with this email already exists' });
  }

  const user = await User.create({ name, email, password, timezone });

  let emailSent = true;
  try {
    await issueVerification(user);
  } catch (error) {
    emailSent = false;
    console.error('Verification email failed:', error.message || error);
  }

  // No login token yet: the user must confirm their email first
  res.status(201).json({
    message: emailSent
      ? 'Account created. Check your email for a confirmation link.'
      : 'Account created, but we could not send the email. Use "Resend link".',
    email: user.email,
    emailSent,
  });
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (!user.emailVerified) {
    return res.status(403).json({
      message: 'Please confirm your email first. Check your inbox for the link.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }

  res.json({
    user: userResponse(user),
    token: generateToken(user._id, user.tokenVersion),
  });
};

// POST /api/auth/verify-email   body: { token }
const verifyEmail = async (req, res) => {
  const user = await User.findOne({
    verificationTokenHash: hashToken(req.body.token),
    verificationExpires: { $gt: new Date() },
  });

  if (!user) {
    return res
      .status(400)
      .json({ message: 'This link is invalid or has expired. Request a new one.' });
  }

  await User.updateOne(
    { _id: user._id },
    {
      $set: { emailVerified: true },
      $unset: { verificationTokenHash: '', verificationExpires: '' },
    }
  );

  res.json({ message: 'Email confirmed. You can now log in.' });
};

// POST /api/auth/resend-verification   body: { email }
const resendVerification = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });

  if (user && !user.emailVerified) {
    try {
      await issueVerification(user);
    } catch (error) {
      console.error('Verification email failed:', error.message || error);
    }
  }

  // Same answer either way, so nobody can use this to discover accounts
  res.json({ message: 'If that account exists and is not confirmed, a new link has been sent.' });
};

// POST /api/auth/forgot-password   body: { email }
const forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });

  if (user) {
    try {
      await issuePasswordReset(user);
    } catch (error) {
      console.error('Password reset email failed:', error.message || error);
    }
  }

  // Same answer either way, so nobody can discover which emails have accounts
  res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
};

// POST /api/auth/reset-password   body: { token, password }
const resetPassword = async (req, res) => {
  const user = await User.findOne({
    resetTokenHash: hashToken(req.body.token),
    resetExpires: { $gt: new Date() },
  });

  if (!user) {
    return res
      .status(400)
      .json({ message: 'This link is invalid or has expired. Request a new one.' });
  }

  user.password = req.body.password; // hashed automatically on save
  user.emailVerified = true; // they proved they own this inbox
  user.resetTokenHash = undefined;
  user.resetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // log out every device
  await user.save();

  res.json({ message: 'Password updated. You can now log in.' });
};

// POST /api/auth/change-password   body: { currentPassword, newPassword }
// Wrong passwords return 400, not 401, because the website logs users out on any 401.
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.matchPassword(currentPassword))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ message: 'New password must be different from the current one' });
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // logs out all other devices
  await user.save();

  // Give this device a fresh token so it stays logged in
  res.json({
    message: 'Password changed. Your other devices have been logged out.',
    token: generateToken(user._id, user.tokenVersion),
  });
};

// POST /api/auth/logout-all
const logoutAll = async (req, res) => {
  req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
  await req.user.save();

  res.json({
    message: 'Logged out on all other devices.',
    token: generateToken(req.user._id, req.user.tokenVersion),
  });
};

// DELETE /api/auth/account   body: { password }
const deleteAccount = async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.matchPassword(req.body.password))) {
    return res.status(400).json({ message: 'Password is incorrect' });
  }

  await Promise.all([
    Reminder.deleteMany({ user: user._id }),
    Notification.deleteMany({ user: user._id }),
    PushSubscription.deleteMany({ user: user._id }),
  ]);
  await User.deleteOne({ _id: user._id });

  res.json({ message: 'Your account and all its data have been deleted.' });
};

const isValidTimezone = (tz) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

// PATCH /api/auth/settings   body: any of { name, timezone, sendHour, emailNotifications }
const updateSettings = async (req, res) => {
  const { name, timezone, sendHour, emailNotifications } = req.body;

  if (timezone !== undefined && !isValidTimezone(timezone)) {
    return res.status(400).json({ message: 'Unknown timezone' });
  }

  if (name !== undefined) req.user.name = name;
  if (timezone !== undefined) req.user.timezone = timezone;
  if (sendHour !== undefined) req.user.sendHour = sendHour;
  if (emailNotifications !== undefined) req.user.emailNotifications = emailNotifications;

  await req.user.save();
  res.json({ user: userResponse(req.user) });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: userResponse(req.user) });
};

module.exports = {
  register,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  logoutAll,
  deleteAccount,
  updateSettings,
  getMe,
};