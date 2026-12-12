const PushSubscription = require('../models/PushSubscription');
const { sendPushToUser } = require('../services/pushService');

// GET /api/push/public-key
const getPublicKey = async (req, res) => {
  if (!process.env.VAPID_PUBLIC_KEY) {
    return res.status(503).json({ message: 'Push notifications are not configured' });
  }
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
};

// POST /api/push/subscribe
const subscribe = async (req, res) => {
  const { endpoint, keys } = req.body;

  // If this device was saved under another account before, move it to this user
  const subscription = await PushSubscription.findOneAndUpdate(
    { endpoint },
    {
      user: req.user._id,
      endpoint,
      keys: { p256dh: keys.p256dh, auth: keys.auth },
      userAgent: (req.headers['user-agent'] || '').slice(0, 300),
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({ subscribed: true, id: subscription._id });
};

// POST /api/push/unsubscribe
const unsubscribe = async (req, res) => {
  await PushSubscription.deleteOne({ endpoint: req.body.endpoint, user: req.user._id });
  res.json({ subscribed: false });
};

// POST /api/push/test  (sends a test message to the logged-in user's devices)
const sendTest = async (req, res) => {
  try {
    const result = await sendPushToUser(req.user._id, {
      title: '🔔 AlertMe',
      body: 'Push notifications are working!',
      url: '/notifications',
    });
    res.json({ message: 'Test notification sent', ...result });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = { getPublicKey, subscribe, unsubscribe, sendTest };