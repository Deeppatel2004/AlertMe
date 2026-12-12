import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getCategory } from '../utils/categories';
import { formatDate, getTodayString, getOccurrences } from '../utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const pad = (n) => String(n).padStart(2, '0');
const toKey = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

export default function Calendar() {
  const { user } = useAuth();
  const todayKey = getTodayString(user.timezone);

  const [view, setView] = useState(() => ({
    year: Number(todayKey.slice(0, 4)),
    month: Number(todayKey.slice(5, 7)) - 1,
  }));
  const [selected, setSelected] = useState(todayKey);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { year, month } = view;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();

  // Load only the reminders in the month being shown
    useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .get('/reminders', { params: { limit: 100, sort: 'asc' } })
      .then((res) => {
        if (!cancelled) setReminders(res.data.reminders);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Could not load the calendar.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Group reminders by date, including every repeat that falls in the visible month
  const byDate = useMemo(() => {
    const map = {};
    const rangeStart = new Date(Date.UTC(year, month, 1));
    const rangeEnd = new Date(Date.UTC(year, month, daysInMonth));
    reminders.forEach((r) => {
      getOccurrences(r.eventDate, r.repeat, rangeStart, rangeEnd).forEach((date) => {
        const key = date.toISOString().slice(0, 10);
        (map[key] = map[key] || []).push(r);
      });
    });
    return map;
  }, [reminders, year, month, daysInMonth]);

  const changeMonth = (delta) => {
    const d = new Date(Date.UTC(year, month + delta, 1));
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };

  const goToday = () => {
    setView({ year: Number(todayKey.slice(0, 4)), month: Number(todayKey.slice(5, 7)) - 1 });
    setSelected(todayKey);
  };

  // Empty cells before day 1, then the real days
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const selectedReminders = byDate[selected] || [];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Calendar</h1>
        <button
          onClick={goToday}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
        >
          Today
        </button>
      </div>

      <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-gray-200 sm:p-5 dark:bg-gray-800 dark:ring-gray-700">
        {/* Month switcher */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <ChevronLeft size={22} />
          </button>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {MONTH_NAMES[month]} {year}
          </h2>
          <button
            onClick={() => changeMonth(1)}
            aria-label="Next month"
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <ChevronRight size={22} />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        {/* Weekday names */}
        <div className="grid grid-cols-7 text-center text-xs font-medium text-gray-500 dark:text-gray-400">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className={`grid grid-cols-7 gap-1 ${loading ? 'opacity-50' : ''}`}>
          {cells.map((day, index) => {
            if (day === null) return <div key={`empty-${index}`} />;

            const key = toKey(year, month, day);
            const items = byDate[key] || [];
            const isToday = key === todayKey;
            const isSelected = key === selected;

            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                className={`flex h-14 flex-col items-center rounded-lg p-1 text-sm transition sm:h-20 ${
                  isSelected
                    ? 'bg-indigo-600 text-white'
                    : isToday
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'text-gray-800 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                <span className="font-medium">{day}</span>
                {items.length > 0 && (
                  <span className="mt-0.5 flex flex-wrap justify-center text-xs leading-tight">
                    {items.slice(0, 2).map((r) => (
                      <span key={r._id}>{getCategory(r.category).emoji}</span>
                    ))}
                    {items.length > 2 && <span className="text-[10px]">+{items.length - 2}</span>}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reminders of the selected day */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          {formatDate(`${selected}T00:00:00.000Z`)}
        </h2>

        {selectedReminders.length === 0 ? (
          <div className="py-2 text-center">
            <p className="text-gray-500 dark:text-gray-400">Nothing scheduled for this day.</p>
            <Link
              to="/reminders/new"
              className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Add a reminder
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {selectedReminders.map((r) => {
              const category = getCategory(r.category);
              return (
                <li key={r._id} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xl dark:bg-indigo-500/20">
                    {category.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-medium text-gray-900 dark:text-white ${
                        r.status === 'completed' ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                      {category.label}
                      {r.eventTime ? ` · ${r.eventTime}` : ''}
                    </p>
                  </div>
                  <Link
                    to={`/reminders/${r._id}/edit`}
                    aria-label="Edit reminder"
                    className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-indigo-600 dark:text-gray-400 dark:hover:bg-gray-700"
                  >
                    <Pencil size={18} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}