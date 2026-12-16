const Reminder = require('../models/Reminder');
const {
  getTodayInTimezone,
  getNextOccurrence,
  getOccurrences,
  addDays,
} = require('../utils/dateUtils');

const MAX_HISTORY = 100;

// Escape special characters so a search text can't break the regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Only these fields can be set by the user (blocks things like "user" or "status" tampering)
const pickFields = (body) => {
  const allowed = [
    'title',
    'description',
    'notes',
    'category',
    'eventDate',
    'eventTime',
    'notifyBefore',
    'channels',
    'repeat',
  ];
  const data = {};
  allowed.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });
  return data;
};

// POST /api/reminders
const createReminder = async (req, res) => {
  const reminder = await Reminder.create({
    ...pickFields(req.body),
    user: req.user._id,
  });
  res.status(201).json({ reminder });
};

// GET /api/reminders?search=&category=&status=&from=&to=&sort=asc|desc&page=&limit=
const getReminders = async (req, res) => {
  const { search, category, status, from, to, sort = 'asc' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);

  const filter = { user: req.user._id };

  if (category) filter.category = category;
  if (status) filter.status = status;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { notes: regex }];
  }
  if (from || to) {
    filter.eventDate = {};
    if (from) filter.eventDate.$gte = new Date(from);
    if (to) filter.eventDate.$lte = new Date(to);
  }

  const [reminders, total] = await Promise.all([
    Reminder.find(filter)
      .select('-history') // the list does not need the history
      .sort({ eventDate: sort === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Reminder.countDocuments(filter),
  ]);

  res.json({ reminders, total, page, pages: Math.ceil(total / limit) });
};

// GET /api/reminders/:id
const getReminder = async (req, res) => {
  const reminder = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
  res.json({ reminder });
};

// PUT /api/reminders/:id
const updateReminder = async (req, res) => {
  const reminder = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

  reminder.set(pickFields(req.body));
  await reminder.save(); // save() runs the model validation again
  res.json({ reminder });
};

// DELETE /api/reminders/:id
const deleteReminder = async (req, res) => {
  const reminder = await Reminder.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found' });
  res.json({ message: 'Reminder deleted' });
};

// PATCH /api/reminders/:id/complete   body: { completed: true | false, note?: string }
//
// Marking done always saves a history entry.
//  - A one-off reminder becomes "completed".
//  - A repeating reminder stays pending and moves to its next date.
const toggleComplete = async (req, res) => {
  const reminder = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

  const completed = req.body?.completed !== false; // default: mark as done
  const note = String(req.body?.note || '').trim();

  if (completed) {
    if (reminder.status === 'completed') return res.json({ reminder }); // already done

    reminder.history.push({ date: reminder.eventDate, doneAt: new Date(), note });
    if (reminder.history.length > MAX_HISTORY) {
      reminder.history.splice(0, reminder.history.length - MAX_HISTORY); // drop the oldest
    }

    let moved = false;
    if (reminder.repeat !== 'none') {
      const next = getOccurrences(
        reminder.eventDate,
        reminder.repeat,
        addDays(reminder.eventDate, 1),
        addDays(reminder.eventDate, 400)
      )[0];
      if (next) {
        reminder.eventDate = next; // jump to the next date
        moved = true;
      }
    }
    if (!moved) {
      reminder.status = 'completed';
      reminder.completedAt = new Date();
    }
  } else if (reminder.status === 'completed') {
    // Undo a one-off completion and remove its history entry
    reminder.status = 'pending';
    reminder.completedAt = undefined;
    const times = reminder.history.map((h) => h.date.getTime());
    const index = times.lastIndexOf(reminder.eventDate.getTime());
    if (index !== -1) reminder.history.splice(index, 1);
  }

  await reminder.save();
  res.json({ reminder });
};

// DELETE /api/reminders/:id/history/:entryId
const deleteHistoryEntry = async (req, res) => {
  const reminder = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

  if (!reminder.history.id(req.params.entryId)) {
    return res.status(404).json({ message: 'History entry not found' });
  }
  reminder.history.pull({ _id: req.params.entryId });
  await reminder.save();
  res.json({ reminder });
};

// GET /api/reminders/stats
const getStats = async (req, res) => {
  const today = getTodayInTimezone(req.user.timezone);
  const userId = req.user._id;
  const pendingOneOff = { user: userId, status: 'pending', repeat: 'none' };

  const [total, completed, todayCount, upcoming, expired, nextOneOff, repeating] =
    await Promise.all([
      Reminder.countDocuments({ user: userId }),
      Reminder.countDocuments({ user: userId, status: 'completed' }),
      Reminder.countDocuments({ ...pendingOneOff, eventDate: today }),
      Reminder.countDocuments({ ...pendingOneOff, eventDate: { $gt: today } }),
      Reminder.countDocuments({ ...pendingOneOff, eventDate: { $lt: today } }),
      Reminder.findOne({ ...pendingOneOff, eventDate: { $gte: today } })
        .select('-history')
        .sort({ eventDate: 1 }),
      Reminder.find({ user: userId, status: 'pending', repeat: { $ne: 'none' } }).select('-history'),
    ]);

  let todayTotal = todayCount;
  let upcomingTotal = upcoming;

  // Candidates for "next event": the nearest one-off, plus every repeating reminder's next date
  let nextEvent = nextOneOff ? nextOneOff.toObject() : null;

  for (const reminder of repeating) {
    const next = getNextOccurrence(reminder.eventDate, reminder.repeat, today);
    if (next.getTime() === today.getTime()) todayTotal++;
    else upcomingTotal++;

    if (!nextEvent || next < new Date(nextEvent.eventDate)) {
      nextEvent = { ...reminder.toObject(), eventDate: next };
    }
  }

  res.json({
    stats: { total, completed, today: todayTotal, upcoming: upcomingTotal, expired },
    nextEvent,
  });
};

module.exports = {
  createReminder,
  getReminders,
  getReminder,
  updateReminder,
  deleteReminder,
  toggleComplete,
  deleteHistoryEntry,
  getStats,
};