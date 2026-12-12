import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ListChecks, CalendarClock, CalendarCheck, AlertTriangle, CheckCircle2, Bell } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import { getCategory } from '../utils/categories';
import { formatDate, daysUntil, daysLabel, timeAgo } from '../utils/dateUtils';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, notifRes] = await Promise.all([
        api.get('/reminders/stats'),
        api.get('/notifications', { params: { limit: 5 } }),
      ]);
      setData({ ...statsRes.data, notifications: notifRes.data.notifications });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-gray-200 dark:bg-gray-700" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-gray-200 dark:bg-gray-700" />
          ))}
        </div>
        <div className="h-40 rounded-2xl bg-gray-200 dark:bg-gray-700" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-red-50 p-6 text-center dark:bg-red-900/20">
        <p className="text-red-700 dark:text-red-300">{error}</p>
        <button
          onClick={loadStats}
          className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Try again
        </button>
      </div>
    );
  }

  const { stats, nextEvent, notifications } = data;
  const firstName = user.name.split(' ')[0];

  const cards = [
    { label: 'Total reminders', value: stats.total, icon: ListChecks, color: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300' },
    { label: 'Today', value: stats.today, icon: CalendarCheck, color: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300' },
    { label: 'Upcoming', value: stats.upcoming, icon: CalendarClock, color: 'bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300' },
    { label: 'Expired', value: stats.expired, icon: AlertTriangle, color: 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300' },
    { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'bg-green-100 text-green-600 dark:bg-green-500/20 dark:text-green-300' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Hi, {firstName} 👋</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Here is what's coming up.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Next upcoming event */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Next upcoming event
          </h2>

          {nextEvent ? (
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-3xl dark:bg-indigo-500/20">
                {getCategory(nextEvent.category).emoji}
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold text-gray-900 dark:text-white">
                  {nextEvent.title}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {getCategory(nextEvent.category).label} · {formatDate(nextEvent.eventDate)}
                </p>
                <p className="mt-1 text-sm font-medium text-indigo-600 dark:text-indigo-400">
                  {daysLabel(daysUntil(nextEvent.eventDate, user.timezone))}
                </p>
              </div>
            </div>
          ) : (
            <div className="py-4 text-center">
              <p className="text-gray-500 dark:text-gray-400">No upcoming events yet.</p>
              <Link
                to="/reminders"
                className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Add your first reminder
              </Link>
            </div>
          )}
        </section>

        {/* Recent notifications */}
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Recent notifications
          </h2>

          {notifications.length === 0 ? (
            <div className="py-4 text-center text-gray-500 dark:text-gray-400">
              <Bell className="mx-auto mb-2" size={28} />
              <p>No notifications yet.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {notifications.map((n) => (
                <li key={n._id} className="flex items-start gap-3">
                  <span className="text-xl">{getCategory(n.reminder?.category).emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm text-gray-900 dark:text-white ${
                        n.read ? '' : 'font-semibold'
                      }`}
                    >
                      {n.title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}
                </li>
              ))}
            </ul>
          )}

          <Link
            to="/notifications"
            className="mt-4 inline-block text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            View all
          </Link>
        </section>
      </div>
    </div>
  );
}