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

  const optional = {
    'Email (SMTP_*)': ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'],
    'Push (VAPID_*)': ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'],
  };
  Object.entries(optional).forEach(([label, names]) => {
    if (names.some((n) => !process.env[n])) {
      console.warn(`Warning: ${label} not fully configured, that channel will not work.`);
    }
  });
};

module.exports = validateEnv;