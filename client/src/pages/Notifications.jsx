import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Check, Trash2 } from 'lucide-react';
import api from '../api/axios';
import { getCategory } from '../utils/categories';
import { formatDate, timeAgo } from '../utils/dateUtils';
import { useNotifications } from '../context/NotificationContext';

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

export default function Notifications() {
  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
    const { refreshUnread } = useNotifications();


  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications', { params: { filter, limit: 50 } });
      setItems(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
            refreshUnread();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, [filter, refreshUnread]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRead = async (n) => {
    try {
      await api.patch(`/notifications/${n._id}/read`, { read: !n.read });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update.');
    }
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update.');
    }
  };

  const remove = async (n) => {
    try {
      await api.delete(`/notifications/${n._id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAll}
            className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <CheckCheck size={16} /> Mark all read
          </button>
        )}
      </div>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setFilter(t.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              filter === t.value
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-600 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="animate-pulse space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-gray-200 dark:bg-gray-700" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-red-50 p-6 text-center dark:bg-red-900/20">
          <p className="text-red-700 dark:text-red-300">{error}</p>
          <button
            onClick={load}
            className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
          <p className="text-4xl">🔕</p>
          <p className="mt-2 font-medium text-gray-900 dark:text-white">No notifications here</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Alerts appear automatically before your reminder dates.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => {
            const category = getCategory(n.reminder?.category);
            return (
              <li
                key={n._id}
                className={`flex items-start gap-3 rounded-2xl p-4 shadow-sm ring-1 ${
                  n.read
                    ? 'bg-white ring-gray-200 dark:bg-gray-800 dark:ring-gray-700'
                    : 'bg-indigo-50 ring-indigo-200 dark:bg-indigo-500/10 dark:ring-indigo-500/40'
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl dark:bg-gray-700">
                  {category.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-gray-900 dark:text-white ${n.read ? '' : 'font-semibold'}`}>
                    {n.title}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {formatDate(n.occurrenceDate)} · {timeAgo(n.createdAt)}
                  </p>
                  {n.reminder && (
                    <Link
                      to={`/reminders/${n.reminder._id}/edit`}
                      className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      View reminder
                    </Link>
                  )}
                </div>
                <div className="flex shrink-0 items-center">
                  <button
                    onClick={() => toggleRead(n)}
                    title={n.read ? 'Mark as unread' : 'Mark as read'}
                    aria-label={n.read ? 'Mark as unread' : 'Mark as read'}
                    className="rounded-lg p-2 text-gray-500 hover:bg-white/60 hover:text-indigo-600 dark:text-gray-400"
                  >
                    <Check size={20} />
                  </button>
                  <button
                    onClick={() => remove(n)}
                    title="Delete"
                    aria-label="Delete notification"
                    className="rounded-lg p-2 text-gray-500 hover:bg-white/60 hover:text-red-600 dark:text-gray-400"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}