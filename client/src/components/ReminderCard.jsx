import { Link } from 'react-router-dom';
import { Check, Trash2, RotateCcw, Pencil } from 'lucide-react';
import { getCategory } from '../utils/categories';
import { formatDate, daysUntil, daysLabel, getDisplayDate } from '../utils/dateUtils';

export default function ReminderCard({ reminder, timezone, onToggleComplete, onDelete }) {
  const category = getCategory(reminder.category);
  const displayDate = getDisplayDate(reminder, timezone).toISOString();
  const days = daysUntil(displayDate, timezone);
  const completed = reminder.status === 'completed';
  const expired = !completed && days < 0;

  let badge = { text: daysLabel(days), style: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300' };
  if (completed) badge = { text: 'Completed', style: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300' };
  else if (expired) badge = { text: `Expired · ${daysLabel(days)}`, style: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300' };
  else if (days === 0) badge = { text: 'Today', style: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' };

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-2xl dark:bg-indigo-500/20">
        {category.emoji}
      </div>

      <Link to={`/reminders/${reminder._id}`} className="min-w-0 flex-1">
        <p
          className={`truncate font-semibold text-gray-900 dark:text-white ${
            completed ? 'line-through opacity-60' : ''
          }`}
        >
          {reminder.title}
        </p>
        <p className="truncate text-sm text-gray-500 dark:text-gray-400">
          {category.label} · {formatDate(displayDate)}
          {reminder.eventTime ? ` · ${reminder.eventTime}` : ''}
        </p>
        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${badge.style}`}>
          {badge.text}
        </span>
      </Link>

      <div className="flex shrink-0 items-center gap-1">
        <Link
          to={`/reminders/${reminder._id}/edit`}
          aria-label="Edit reminder"
          title="Edit"
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-indigo-600 dark:text-gray-400 dark:hover:bg-gray-700"
        >
          <Pencil size={20} />
        </Link>
        <button
          onClick={() => onToggleComplete(reminder)}
          aria-label={completed ? 'Mark as pending' : 'Mark as done'}
          title={completed ? 'Mark as pending' : 'Mark as done'}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-green-600 dark:text-gray-400 dark:hover:bg-gray-700"
        >
          {completed ? <RotateCcw size={20} /> : <Check size={20} />}
        </button>
        <button
          onClick={() => onDelete(reminder)}
          aria-label="Delete reminder"
          title="Delete"
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-red-600 dark:text-gray-400 dark:hover:bg-gray-700"
        >
          <Trash2 size={20} />
        </button>
      </div>
    </div>
  );
}