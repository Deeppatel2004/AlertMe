const Reminder = require('../models/Reminder');
const { getTodayInTimezone, getNextOccurrence } = require('../utils/dateUtils');

// Escape special characters so a search text can't break the regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Only these fields can be set by the user (blocks things like "user" or "status" tampering)
const pickFields = (body) => {
  const allowed = [
    'title',
    'description',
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
    filter.$or = [{ title: regex }, { description: regex }];
  }
  if (from || to) {
    filter.eventDate = {};
    if (from) filter.eventDate.$gte = new Date(from);
    if (to) filter.eventDate.$lte = new Date(to);
  }

  const [reminders, total] = await Promise.all([
    Reminder.find(filter)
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

// PATCH /api/reminders/:id/complete   (body: { "completed": true | false })
const toggleComplete = async (req, res) => {
  const reminder = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!reminder) return res.status(404).json({ message: 'Reminder not found' });

    const completed = req.body?.completed !== false; // default: mark as completed
  reminder.status = completed ? 'completed' : 'pending';
  reminder.completedAt = completed ? new Date() : undefined;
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
      Reminder.findOne({ ...pendingOneOff, eventDate: { $gte: today } }).sort({ eventDate: 1 }),
      Reminder.find({ user: userId, status: 'pending', repeat: { $ne: 'none' } }),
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
  getStats,
};