import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpDown, Plus } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ReminderCard from '../components/ReminderCard';
import { CATEGORIES } from '../utils/categories';

const selectClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white';

export default function Reminders() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('asc');

  // Wait until the user stops typing for 400ms before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { sort, limit: 100 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (category) params.category = category;
      if (status) params.status = status;
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await api.get('/reminders', { params });
      setReminders(res.data.reminders);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load reminders.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, status, from, to, sort]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const handleToggleComplete = async (reminder) => {
    try {
      await api.patch(`/reminders/${reminder._id}/complete`, {
        completed: reminder.status !== 'completed',
      });
      loadReminders();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not update the reminder.');
    }
  };

  const handleDelete = async (reminder) => {
    if (!window.confirm(`Delete "${reminder.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/reminders/${reminder._id}`);
      loadReminders();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not delete the reminder.');
    }
  };

  const hasFilters = search || category || status || from || to;
  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setStatus('');
    setFrom('');
    setTo('');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Reminders</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Search, filter and manage everything you want to remember.
          </p>
        </div>
        <Link
          to="/reminders/new"
          className="flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus size={18} /> Add
        </Link>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={20} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or description"
            className={`${selectClass} pl-10`}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.emoji} {c.label}
              </option>
            ))}
          </select>

          <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>

          <div>
            <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">From date</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={selectClass} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">To date</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={selectClass} />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <button
            onClick={() => setSort(sort === 'asc' ? 'desc' : 'asc')}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <ArrowUpDown size={16} />
            {sort === 'asc' ? 'Soonest first' : 'Latest first'}
          </button>
          {hasFilters && (
            <button onClick={clearFilters} className="text-sm font-medium text-indigo-600 hover:underline">
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="animate-pulse space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-gray-200 dark:bg-gray-700" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-red-50 p-6 text-center dark:bg-red-900/20">
          <p className="text-red-700 dark:text-red-300">{error}</p>
          <button
            onClick={loadReminders}
            className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Try again
          </button>
        </div>
      ) : reminders.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
          <p className="text-4xl">🔔</p>
          <p className="mt-2 font-medium text-gray-900 dark:text-white">
            {hasFilters ? 'No reminders match your filters' : 'No reminders yet'}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
                       {hasFilters ? 'Try clearing a filter.' : 'Tap the Add button to create your first one.'} {hasFilters ? 'Try clearing a filter.' : 'Add your first reminder in the next step.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reminders.map((r) => (
            <ReminderCard
              key={r._id}
              reminder={r}
              timezone={user.timezone}
              onToggleComplete={handleToggleComplete}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}