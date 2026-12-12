// Event dates are stored as midnight UTC, so we format them in UTC.
// Otherwise a user west of UTC could see the previous day.
export const formatDate = (isoDate) =>
  new Date(isoDate).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// Whole days from today (in the user's timezone) until the event date
export const daysUntil = (isoDate, timezone = 'UTC') => {
  let todayString;
  try {
    todayString = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    todayString = new Date().toISOString().slice(0, 10);
  }
  const today = new Date(`${todayString}T00:00:00.000Z`);
  return Math.round((new Date(isoDate) - today) / (1000 * 60 * 60 * 24));
};

export const daysLabel = (days) => {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return `In ${days} days`;
  if (days === -1) return '1 day ago';
  return `${Math.abs(days)} days ago`;
};

// Today's date as "YYYY-MM-DD" in the user's timezone
export const getTodayString = (timezone = 'UTC') => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
};

// "5 minutes ago", "2 hours ago", "3 days ago"
export const timeAgo = (isoDate) => {
  const seconds = Math.floor((Date.now() - new Date(isoDate).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const addMonthsUTC = (date, months) => {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const d = date.getUTCDate();
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, lastDay)));
};

// Every occurrence of a reminder between rangeStart and rangeEnd (inclusive, Date objects)
export const getOccurrences = (eventDate, repeat, rangeStart, rangeEnd) => {
  const start = new Date(eventDate);
  if (repeat === 'none') {
    return start >= rangeStart && start <= rangeEnd ? [start] : [];
  }
  const results = [];
  for (let i = 0; i < 5000; i++) {
    let current;
    if (repeat === 'weekly') current = new Date(start.getTime() + i * 7 * DAY_MS);
    else if (repeat === 'monthly') current = addMonthsUTC(start, i);
    else if (repeat === 'yearly') current = addMonthsUTC(start, i * 12);
    else break;
    if (current > rangeEnd) break;
    if (current >= rangeStart) results.push(current);
  }
  return results;
};

// The date to show for a reminder: its next occurrence on or after today
export const getDisplayDate = (reminder, timezone = 'UTC') => {
  const start = new Date(reminder.eventDate);
  if (reminder.repeat === 'none') return start;
  const today = new Date(`${getTodayString(timezone)}T00:00:00.000Z`);
  if (start >= today) return start;
  const next = getOccurrences(reminder.eventDate, reminder.repeat, today, new Date(today.getTime() + 400 * DAY_MS));
  return next[0] || start;
};