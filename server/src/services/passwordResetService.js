const crypto = require('crypto');
const User = require('../models/User');
const { sendEmail } = require('./emailService');
const { hashToken } = require('./verificationService');

const getAppUrl = () =>
  (process.env.APP_URL || (process.env.CLIENT_URL || '').split(',')[0])
    .trim()
    .replace(/\/$/, '');

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Create a reset token (only its hash is stored) and email the link
const issuePasswordReset = async (user) => {
  const rawToken = crypto.randomBytes(32).toString('hex');

  await User.updateOne(
    { _id: user._id },
    {
      resetTokenHash: hashToken(rawToken),
      resetExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
    }
  );

  const link = `${getAppUrl()}/reset-password?token=${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Reset your AlertMe password',
    text: `Hi ${user.name}, reset your AlertMe password here: ${link} (valid for 1 hour). If you did not ask for this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px">
             <h2>🔔 AlertMe</h2>
             <p>Hi ${escapeHtml(user.name)}, we received a request to reset your password.</p>
             <p><a href="${link}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Choose a new password</a></p>
             <p style="color:#666;font-size:13px">This link is valid for 1 hour. If you did not ask for this, you can ignore this email and your password stays the same.</p>
           </div>`,
  });
};

module.exports = { issuePasswordReset };