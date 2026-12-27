/**
 * dates.js – small helpers for dates and times.
 * Dates are stored as "2026-12-25" and times as "08:30" because these strings
 * sort correctly and match the values of <input type="date"> and type="time".
 */
const pad = (number) => String(number).padStart(2, '0');

/** Date object -> "YYYY-MM-DD" in local time (toISOString would use UTC). */
function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "YYYY-MM-DD" -> Date object at midday, so clock changes cannot shift the day. */
function fromDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function addDays(key, amount) {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

/** "08:30" -> 510 (minutes since midnight). Makes times easy to compare. */
function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

const nowMinutes = (date) => date.getHours() * 60 + date.getMinutes();

function toTime(totalMinutes) {
  const safe = Math.min(Math.max(Math.round(totalMinutes), 0), 1439);
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`;
}

/** "14:05" -> "2:05 pm" or "14:05", depending on the setting. */
function formatTime(time, format = '12') {
  if (format === '24') return time;
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${pad(minutes)} ${hours < 12 ? 'am' : 'pm'}`;
}

const weekday = (date) => date.toLocaleDateString('en-GB', { weekday: 'long' });
const longDate = (date) =>
  date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = (date) =>
  date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** Name of the part of the day. Also selects the colour of the sky panel. */
function partOfDay(date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export {
  toDateKey, fromDateKey, addDays, toMinutes, nowMinutes, toTime,
  formatTime, weekday, longDate, shortDate, partOfDay
};
