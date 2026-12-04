const Notification = require('../models/Notification');
const { HttpError, asyncHandler } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const rows = await Notification.find({ user: req.user.id }).sort({ createdAt: -1, _id: -1 }).limit(100)
    .populate('application', 'appCode');
  res.json(rows.map((n) => ({
    id: String(n._id), application_id: n.application ? String(n.application._id) : null, type: n.type, message: n.message,
    is_read: n.isRead, created_at: n.createdAt, app_code: n.application?.appCode ?? null,
  })));
});

exports.unreadCount = asyncHandler(async (req, res) => {
  res.json({ count: await Notification.countDocuments({ user: req.user.id, isRead: false }) });
});

exports.markRead = asyncHandler(async (req, res) => {
  // The filter includes `user`, so nobody can mark someone else's notification.
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { isRead: true });
  if (!n) throw new HttpError(404, 'Notification not found');
  res.json({ message: 'Marked as read' });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user.id, isRead: false }, { isRead: true });
  res.json({ message: 'All notifications marked as read' });
});
