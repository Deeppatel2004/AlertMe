const Notification = require('../models/Notification');

// GET /api/notifications?filter=all|unread|read&page=&limit=
// Only in-app notifications are shown in the Notification Center.
const getNotifications = async (req, res) => {
  const { filter = 'all' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);

  const query = { user: req.user._id, channel: 'inApp' };
  if (filter === 'unread') query.read = false;
  if (filter === 'read') query.read = true;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('reminder', 'title category eventDate status'),
    Notification.countDocuments(query),
    Notification.countDocuments({ user: req.user._id, channel: 'inApp', read: false }),
  ]);

  res.json({ notifications, total, unreadCount, page, pages: Math.ceil(total / limit) });
};

// PATCH /api/notifications/:id/read   (body: { "read": true | false })
const markRead = async (req, res) => {
  const read = req.body?.read !== false;
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, channel: 'inApp' },
    { read, readAt: read ? new Date() : undefined },
    { new: true }
  );
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  res.json({ notification });
};

// PATCH /api/notifications/read-all
const markAllRead = async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.user._id, channel: 'inApp', read: false },
    { read: true, readAt: new Date() }
  );
  res.json({ updated: result.modifiedCount });
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
    channel: 'inApp',
  });
  if (!notification) return res.status(404).json({ message: 'Notification not found' });
  res.json({ message: 'Notification deleted' });
};

module.exports = { getNotifications, markRead, markAllRead, deleteNotification };