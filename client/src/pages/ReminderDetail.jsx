import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Pencil, RotateCcw, Trash2, History } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getCategory } from '../utils/categories';
import { formatDate, daysUntil, daysLabel, getDisplayDate } from '../utils/dateUtils';

const REPEAT_LABELS = {
  none: 'Does not repeat',
  weekly: 'Every week',
  monthly: 'Every month',
  yearly: 'Every year',
};

const TIMING_LABELS = {
  30: '30 days before',
  15: '15 days before',
  7: '7 days before',
  3: '3 days before',
  1: '1 day before',
  0: 'On the day',
};

const cardClass =
  'rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700';

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ReminderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [reminder, setReminder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/reminders/${id}`);
      setReminder(res.data.reminder);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load this reminder.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const markDone = async () => {
    setBusy(true);
    setMessage('');
    try {
      const wasRepeating = reminder.repeat !== 'none';
      const res = await api.patch(`/reminders/${id}/complete`, {
        completed: true,
        note: note.trim(),
      });
      setReminder(res.data.reminder);
      setShowDone(false);
      setNote('');
      setMessage(
        wasRepeating
          ? `Saved to history. Next date: ${formatDate(res.data.reminder.eventDate)}.`
          : 'Marked as completed and saved to history.'
      );
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not update the reminder.');
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    setBusy(true);
    setMessage('');
    try {
      const res = await api.patch(`/reminders/${id}/complete`, { completed: false });
      setReminder(res.data.reminder);
      setMessage('Moved back to pending.');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not update the reminder.');
    } finally {
      setBusy(false);
    }
  };

  const deleteEntry = async (entry) => {
    if (!window.confirm('Remove this history entry?')) return;
    try {
      const res = await api.delete(`/reminders/${id}/history/${entry._id}`);
      setReminder(res.data.reminder);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not remove the entry.');
    }
  };

  const deleteReminder = async () => {
    if (!window.confirm(`Delete "${reminder.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/reminders/${id}`);
      navigate('/reminders');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not delete the reminder.');
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-gray-200 dark:bg-gray-700" />;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl bg-red-50 p-6 text-center dark:bg-red-900/20">
        <p className="text-red-700 dark:text-red-300">{error}</p>
        <Link
          to="/reminders"
          className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to reminders
        </Link>
      </div>
    );
  }

  const category = getCategory(reminder.category);
  const completed = reminder.status === 'completed';
  const displayDate = getDisplayDate(reminder, user.timezone).toISOString();
  const days = daysUntil(displayDate, user.timezone);
  const expired = !completed && days < 0;
  const history = [...(reminder.history || [])].reverse(); // newest first
  const channels = [
    reminder.channels?.email && 'Email',
    reminder.channels?.push && 'Push',
    reminder.channels?.inApp && 'In-app',
  ].filter(Boolean);

  let badge = {
    text: daysLabel(days),
    style: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  };
  if (completed) badge = { text: 'Completed', style: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300' };
  else if (expired) badge = { text: `Expired · ${daysLabel(days)}`, style: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' };
  else if (days === 0) badge = { text: 'Today', style: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          to="/reminders"
          className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 dark:text-gray-400"
        >
          <ArrowLeft size={16} /> Back to reminders
        </Link>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>
      )}

      {/* Main details */}
      <section className={cardClass}>
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-3xl dark:bg-indigo-500/20">
            {category.emoji}
          </div>
          <div className="min-w-0 flex-1">
            <h1
              className={`text-xl font-bold text-gray-900 dark:text-white ${
                completed ? 'line-through opacity-60' : ''
              }`}
            >
              {reminder.title}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {category.label} · {formatDate(displayDate)}
              {reminder.eventTime ? ` · ${reminder.eventTime}` : ''}
            </p>
            <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.style}`}>
              {badge.text}
            </span>
          </div>
        </div>

        {reminder.description && (
          <p className="mt-4 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
            {reminder.description}
          </p>
        )}

        <dl className="mt-4 grid gap-3 border-t border-gray-100 pt-4 text-sm sm:grid-cols-2 dark:border-gray-700">
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Repeats</dt>
            <dd className="text-gray-900 dark:text-white">{REPEAT_LABELS[reminder.repeat]}</dd>
          </div>
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Notify me by</dt>
            <dd className="text-gray-900 dark:text-white">{channels.join(', ') || 'Nothing'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-gray-500 dark:text-gray-400">Alerts</dt>
            <dd className="text-gray-900 dark:text-white">
              {reminder.notifyBefore.map((n) => TIMING_LABELS[n]).join(', ')}
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap gap-3">
          {completed ? (
            <button
              onClick={undo}
              disabled={busy}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <RotateCcw size={16} /> Undo
            </button>
          ) : (
            <button
              onClick={() => setShowDone(!showDone)}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Check size={16} /> Mark done
            </button>
          )}
          <Link
            to={`/reminders/${id}/edit`}
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <Pencil size={16} /> Edit
          </Link>
          <button
            onClick={deleteReminder}
            className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-900/20"
          >
            <Trash2 size={16} /> Delete
          </button>
        </div>

        {showDone && !completed && (
          <div className="mt-4 space-y-3 rounded-xl bg-gray-50 p-4 dark:bg-gray-700/50">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Add a note to the history (optional)
            </label>
            <input
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Renewed online, paid 4,500"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
            {reminder.repeat !== 'none' && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                This reminder repeats, so it moves to its next date after you save.
              </p>
            )}
            <button
              onClick={markDone}
              disabled={busy}
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save as done'}
            </button>
          </div>
        )}
      </section>

      {/* Notes */}
      <section className={cardClass}>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Notes
        </h2>
        {reminder.notes ? (
          <p className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200">
            {reminder.notes}
          </p>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            No notes yet.{' '}
            <Link to={`/reminders/${id}/edit`} className="font-medium text-indigo-600 hover:underline">
              Add some
            </Link>{' '}
            (policy number, who to call...).
          </p>
        )}
      </section>

      {/* History */}
      <section className={cardClass}>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          <History size={16} /> History
        </h2>
        {history.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Nothing yet. When you mark this reminder done, it is recorded here.
          </p>
        ) : (
          <ul className="space-y-3">
            {history.map((h) => (
              <li key={h._id} className="flex items-start gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-green-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Done for {formatDate(h.date)}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Marked on {shortDate(h.doneAt)}
                  </p>
                  {h.note && (
                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{h.note}</p>
                  )}
                </div>
                <button
                  onClick={() => deleteEntry(h)}
                  aria-label="Remove history entry"
                  title="Remove"
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-700"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}