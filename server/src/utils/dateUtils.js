const pad = (n) => String(n).padStart(2, '0');

// "Today" in the user's timezone, as a date at midnight UTC.
// Our event dates are stored as midnight UTC, so they compare directly.
const getTodayInTimezone = (timezone = 'UTC') => {
  let dateString;
  try {
    // 'en-CA' formats dates as YYYY-MM-DD
    dateString = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch (error) {
    dateString = new Date().toISOString().slice(0, 10);
  }
  return new Date(`${dateString}T00:00:00.000Z`);
};

const DAY_MS = 24 * 60 * 60 * 1000;

const addDays = (date, days) => new Date(date.getTime() + days * DAY_MS);

// Add months/years while keeping the day (29 Feb becomes 28 Feb in non-leap years)
const addMonths = (date, months) => {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const d = date.getUTCDate();
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, lastDay)));
};

// Given a reminder's date and repeat type, return every occurrence date
// between rangeStart and rangeEnd (inclusive).
const getOccurrences = (eventDate, repeat, rangeStart, rangeEnd) => {
  const results = [];
  const start = new Date(eventDate);

  if (repeat === 'none') {
    if (start >= rangeStart && start <= rangeEnd) results.push(start);
    return results;
  }

  // Safety limit so a bug can never loop forever
  for (let i = 0; i < 5000; i++) {
    let current;
    if (repeat === 'weekly') current = addDays(start, i * 7);
    else if (repeat === 'monthly') current = addMonths(start, i);
    else if (repeat === 'yearly') current = addMonths(start, i * 12);
    else break;

    if (current > rangeEnd) break;
    if (current >= rangeStart) results.push(current);
  }
  return results;
};

const formatDateForMessage = (date) =>
  date.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  // The current hour (0-23) in the user's timezone
const getHourInTimezone = (timezone = 'UTC') => {
  try {
    const hour = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date());
    return Number(hour) % 24;
  } catch (error) {
    return new Date().getUTCHours();
  }
};

// The first occurrence on or after "today". For one-off reminders this is just the stored date.
const getNextOccurrence = (eventDate, repeat, today) => {
  const start = new Date(eventDate);
  if (repeat === 'none' || start >= today) return start;
  const occurrences = getOccurrences(eventDate, repeat, today, addDays(today, 400));
  return occurrences[0] || start;
};

module.exports = {
  getTodayInTimezone,
  getHourInTimezone,
  addDays,
  getOccurrences,
  getNextOccurrence,
  formatDateForMessage,
  DAY_MS,
};