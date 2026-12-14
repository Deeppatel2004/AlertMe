const crypto = require('crypto');
const User = require('../models/User');
const { sendEmail } = require('./emailService');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Uses the first address in CLIENT_URL (keep your live site first on Render)
const getAppUrl = () =>
  (process.env.APP_URL || (process.env.CLIENT_URL || '').split(',')[0])
    .trim()
    .replace(/\/$/, '');

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Create a fresh token, store its hash, and email the link
const issueVerification = async (user) => {
  const rawToken = crypto.randomBytes(32).toString('hex');

  await User.updateOne(
    { _id: user._id },
    {
      verificationTokenHash: hashToken(rawToken),
      verificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    }
  );

  const link = `${getAppUrl()}/verify-email?token=${rawToken}`;

  await sendEmail({
    to: user.email,
    subject: 'Confirm your AlertMe email',
    text: `Hi ${user.name}, confirm your email to start using AlertMe: ${link} (valid for 24 hours).`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px">
             <h2>🔔 AlertMe</h2>
             <p>Hi ${escapeHtml(user.name)}, confirm your email to start using AlertMe.</p>
             <p><a href="${link}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Confirm my email</a></p>
             <p style="color:#666;font-size:13px">This link is valid for 24 hours. If you did not sign up, ignore this email.</p>
           </div>`,
  });
};

module.exports = { issueVerification, hashToken };