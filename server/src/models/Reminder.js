const mongoose = require('mongoose');

const CATEGORIES = [
  'birthday',
  'vehicle_puc',
  'vehicle_insurance',
  'driving_licence',
  'passport',
  'document_expiry',
  'bill_payment',
  'medical',
  'personal_event',
  'custom',
];

const NOTIFY_OPTIONS = [30, 15, 7, 3, 1, 0]; // days before the event (0 = on the day)

// One entry per time the reminder was marked done
const historySchema = new mongoose.Schema({
  date: { type: Date, required: true }, // the occurrence that was completed
  doneAt: { type: Date, default: Date.now }, // when the user marked it done
  note: { type: String, trim: true, maxlength: [300, 'Note cannot be more than 300 characters'], default: '' },
});

const reminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot be more than 500 characters'],
      default: '',
    },
    // Longer private notes (policy number, who to call...)
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot be more than 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: 'Invalid category' },
      required: [true, 'Category is required'],
    },
    // The calendar date of the event (time of day is stored separately)
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    // Optional, 24-hour format like "09:30"
    eventTime: {
      type: String,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:mm format'],
    },
    // Which days-before the user wants to be notified
    notifyBefore: {
      type: [Number],
      default: [7, 1, 0],
      validate: {
        validator: (arr) =>
          arr.length > 0 && arr.every((n) => NOTIFY_OPTIONS.includes(n)),
        message: 'Choose at least one valid notification timing',
      },
    },
    // Which ways to notify
    channels: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
    },
    repeat: {
      type: String,
      enum: ['none', 'weekly', 'monthly', 'yearly'],
      default: 'none',
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
    },
    completedAt: Date,

    history: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

// Indexes make common searches fast
reminderSchema.index({ user: 1, eventDate: 1 });
reminderSchema.index({ user: 1, category: 1 });
reminderSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.NOTIFY_OPTIONS = NOTIFY_OPTIONS;