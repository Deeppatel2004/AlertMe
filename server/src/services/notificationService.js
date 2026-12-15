const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const User = require('../models/User');
const PushSubscription = require('../models/PushSubscription');
const { sendEmail } = require('./emailService');
const { sendPushToUser } = require('./pushService');
const {
  getTodayInTimezone,
  getHourInTimezone,
  addDays,
  getOccurrences,
  formatDateForMessage,
} = require('../utils/dateUtils');

const MAX_ATTEMPTS = 3;
// Fallback for any account that has no saved send hour
const NOTIFY_HOUR = Number(process.env.NOTIFY_HOUR ?? 9);

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Build the text that goes in the notification
const buildMessage = (reminder, occurrenceDate, daysBefore) => {
  const when =
    daysBefore === 0 ? 'is today' : daysBefore === 1 ? 'is tomorrow' : `is in ${daysBefore} days`;
  const dateText = formatDateForMessage(occurrenceDate);
  const timeText = reminder.eventTime ? ` at ${reminder.eventTime}` : '';
  return {
    title: `${reminder.title} ${when}`,
    message: `${reminder.title} ${when} (${dateText}${timeText}).`,
  };
};

// Deliver one email or push notification and record the result
const deliver = async (notification, user) => {
  notification.attempts += 1;
  try {
    if (notification.channel === 'email') {
      await sendEmail({
        to: user.email,
        subject: `🔔 ${notification.title}`,
        text: notification.message,
        html: `<div style="font-family:Arial,sans-serif;max-width:480px">
                 <h2>🔔 AlertMe</h2>
                 <p style="font-size:16px">${escapeHtml(notification.message)}</p>
               </div>`,
      });
    } else if (notification.channel === 'push') {
      await sendPushToUser(user._id, {
        title: `🔔 ${notification.title}`,
        body: notification.message,
        url: '/notifications',
      });
    }
    notification.status = 'sent';
    notification.sentAt = new Date();
    notification.lastError = undefined;
  } catch (error) {
    notification.status = 'failed';
    notification.lastError = error.message || error.code || String(error);
    console.error(`${notification.channel} failed for notification ${notification._id}:`, error.message);
  }
  await notification.save();
};

// Create the record. Returns null if it already exists (duplicate).
const createNotification = async (data) => {
  try {
    return await Notification.create(data);
  } catch (error) {
    if (error.code === 11000) return null; // duplicate blocked by the unique index
    throw error;
  }
};

// Main job: find what is due now and create/send notifications
const processDueReminders = async ({ ignoreSendHour = false } = {}) => {
  // CHANGED: also load each user's own send hour
  const users = await User.find({}).select(
    'email timezone sendHour emailNotifications emailVerified'
  );
  let created = 0;

  for (const user of users) {
    // CHANGED: wait until it is THIS user's preferred hour (falls back to NOTIFY_HOUR)
    const sendHour = user.sendHour ?? NOTIFY_HOUR;
    if (!ignoreSendHour && getHourInTimezone(user.timezone) < sendHour) continue;

    const today = getTodayInTimezone(user.timezone);
    const hasPushDevice = (await PushSubscription.countDocuments({ user: user._id })) > 0;

    const reminders = await Reminder.find({ user: user._id, status: 'pending' });

    for (const reminder of reminders) {
      for (const daysBefore of reminder.notifyBefore) {
        // The occurrence that would be "daysBefore" days from today
        const target = addDays(today, daysBefore);
        const occurrences = getOccurrences(reminder.eventDate, reminder.repeat, target, target);
        if (occurrences.length === 0) continue;

        const occurrenceDate = occurrences[0];
        const { title, message } = buildMessage(reminder, occurrenceDate, daysBefore);
        const base = {
          user: user._id,
          reminder: reminder._id,
          occurrenceDate,
          daysBefore,
          title,
          message,
        };

        // In-app
        if (reminder.channels.inApp) {
          const n = await createNotification({
            ...base,
            channel: 'inApp',
            status: 'sent',
            sentAt: new Date(),
          });
          if (n) created++;
        }

        // Email
        if (reminder.channels.email && user.emailNotifications && user.emailVerified) {
          const n = await createNotification({ ...base, channel: 'email' });
          if (n) {
            created++;
            await deliver(n, user);
          }
        }

        // Push (only if the user has at least one registered device)
        if (reminder.channels.push && hasPushDevice) {
          const n = await createNotification({ ...base, channel: 'push' });
          if (n) {
            created++;
            await deliver(n, user);
          }
        }
      }
    }
  }
  return created;
};

// Retry emails and pushes that failed earlier (up to MAX_ATTEMPTS)
const retryFailedDeliveries = async () => {
  const failed = await Notification.find({
    channel: { $in: ['email', 'push'] },
    status: 'failed',
    attempts: { $lt: MAX_ATTEMPTS },
  }).limit(50);

  for (const notification of failed) {
    const user = await User.findById(notification.user).select('email');
    if (!user) continue;
    await deliver(notification, user);
  }
  return failed.length;
};

module.exports = { processDueReminders, retryFailedDeliveries };