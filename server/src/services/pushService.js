const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

const isConfigured = Boolean(
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT
);

if (isConfigured) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
} else {
  console.warn('Push notifications disabled: VAPID keys missing in .env');
}

// Send one push message to every device a user has saved.
// Returns { sent, failed } counts. Throws only if nothing could be attempted.
const sendPushToUser = async (userId, { title, body, url = '/notifications' }) => {
  if (!isConfigured) throw new Error('Push is not configured');

  const subscriptions = await PushSubscription.find({ user: userId });
  if (subscriptions.length === 0) throw new Error('No push devices registered');

  const payload = JSON.stringify({ title, body, url });
  let sent = 0;
  let failed = 0;
  let lastError = '';

  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
        payload
      );
      sent++;
    } catch (error) {
      failed++;
      lastError = error.message;
      // 404/410 mean the device unsubscribed or the browser was reset: remove it
      if (error.statusCode === 404 || error.statusCode === 410) {
        await PushSubscription.deleteOne({ _id: sub._id });
      }
    }
  }

  if (sent === 0) throw new Error(lastError || 'Push delivery failed');
  return { sent, failed };
};

module.exports = { sendPushToUser, isConfigured };