const nodemailer = require('nodemailer');

// "AlertMe <me@gmail.com>" becomes { name: 'AlertMe', email: 'me@gmail.com' }
const parseFrom = (value = '') => {
  const m = value.match(/^\s*(.*?)\s*<(.+?)>\s*$/);
  return m ? { name: m[1] || 'AlertMe', email: m[2] } : { name: 'AlertMe', email: value.trim() };
};

// Brevo's web API (works on Render's free plan)
const sendWithBrevo = async ({ to, subject, text, html }) => {
  const sender = parseFrom(process.env.EMAIL_FROM || process.env.SMTP_USER);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Brevo error ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
};

// Gmail SMTP (still works on your own computer)
let transporter;
const sendWithSmtp = async ({ to, subject, text, html }) => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
};

// Use Brevo if a key is set, otherwise fall back to Gmail SMTP
const sendEmail = (message) =>
  process.env.BREVO_API_KEY ? sendWithBrevo(message) : sendWithSmtp(message);

module.exports = { sendEmail };