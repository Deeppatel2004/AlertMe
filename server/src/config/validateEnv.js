const REQUIRED = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];

const validateEnv = () => {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET is too short. Use at least 32 random characters.');
    process.exit(1);
  }

  const smtpReady = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;
  if (!process.env.BREVO_API_KEY && !smtpReady) {
    console.warn('Warning: email not configured (set BREVO_API_KEY), emails will fail.');
  }

  const pushReady =
    process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT;
  if (!pushReady) {
    console.warn('Warning: push (VAPID_*) not configured, push will not work.');
  }
};

module.exports = validateEnv;