const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reminder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Reminder',
      required: true,
    },
    // Which way this notification is delivered
    channel: {
      type: String,
      enum: ['email', 'push', 'inApp'],
      required: true,
    },
    // The event date this notification is about (matters for repeating reminders)
    occurrenceDate: {
      type: Date,
      required: true,
    },
    // How many days before the event: 30, 15, 7, 3, 1 or 0
    daysBefore: {
      type: Number,
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },

    // Delivery tracking
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
    },
    attempts: { type: Number, default: 0 },
    lastError: String,
    sentAt: Date,

    // Used by the Notification Center
    read: { type: Boolean, default: false },
    readAt: Date,
  },
  { timestamps: true }
);

// THE DUPLICATE BLOCKER: only one notification can exist for the same
// reminder + event date + timing + channel.
notificationSchema.index(
  { reminder: 1, occurrenceDate: 1, daysBefore: 1, channel: 1 },
  { unique: true }
);

// Fast lookups for the Notification Center
notificationSchema.index({ user: 1, channel: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });

// For finding failed notifications that need a retry
notificationSchema.index({ status: 1, attempts: 1 });

module.exports = mongoose.model('Notification', notificationSchema);