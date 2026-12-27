/** reminders.js – decides which reminder should appear now. */
import { config } from './config.js';
import * as dates from './dates.js';
import * as schedule from './schedule.js';

export const reminderId = (item, now) => `${dates.toDateKey(now)}|${item.key}`;

/**
 * Finds the first planned item that needs a reminder.
 * shown: Set with reminders that already appeared
 * snoozed: Map from reminder to the time when it may appear again
 */
export function findDueReminder(state, now, shown, snoozed) {
  return schedule.timelineFor(state, dates.toDateKey(now), now).find((item) => {
    const isOpen = item.kind === 'routine' ? ['now', 'earlier'].includes(item.status) : item.status === 'due';
    if (!isOpen || !item.record.reminder) return false;
    const id = reminderId(item, now);
    if (snoozed.has(id)) return now.getTime() >= snoozed.get(id);
    const minutesPast = dates.nowMinutes(now) - dates.toMinutes(item.time);
    return !shown.has(id) && minutesPast >= 0 && minutesPast < config.reminderWindow;
  });
}

/** The item for which a caregiver pressed "Remind", if it is still open. */
export function findNudgedItem(state, now) {
  const item = schedule.timelineFor(state, dates.toDateKey(now), now)
    .find((entry) => entry.key === state.nudge?.key);
  return item && !['done', 'taken', 'missed'].includes(item.status) ? item : null;
}
