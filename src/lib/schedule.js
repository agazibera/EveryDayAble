/**
 * schedule.js – the "rules" of the app: what happens today, what is next and
 * which medicines are taken or missed.
 *
 * These functions only calculate. They know nothing about React or localStorage,
 * so they can be tested on their own (see tests/logic.test.js).
 */
import { config } from './config.js';
import * as dates from './dates.js';

/** Does this activity happen on this date? */
function occursOn(routine, dateKey) {
  if (routine.repeat === 'once') return routine.date === dateKey;
  if (routine.repeat === 'weekly') {
    return routine.days.includes(dates.fromDateKey(dateKey).getDay());
  }
  return true; // daily
}

const byTime = (a, b) => a.time.localeCompare(b.time);

function routinesFor(state, dateKey) {
  return state.routines.filter((routine) => occursOn(routine, dateKey)).sort(byTime);
}

const isDone = (state, routineId, dateKey) => Boolean(state.routineLog[dateKey]?.[routineId]);

/** Returns 'done', 'now', 'later' or 'earlier' (time passed, not confirmed). */
function routineStatus(state, routine, dateKey, now) {
  if (isDone(state, routine.id, dateKey)) return 'done';
  const today = dates.toDateKey(now);
  if (dateKey !== today) return dateKey < today ? 'earlier' : 'later';

  const minutesPast = dates.nowMinutes(now) - dates.toMinutes(routine.time);
  if (minutesPast < 0) return 'later';
  return minutesPast < config.activityCurrentFor ? 'now' : 'earlier';
}

/**
 * One medicine can be taken several times a day. This turns the medicine
 * list into a flat list of "doses", one for each time.
 */
function dosesFor(state, dateKey) {
  return state.medications
    .filter((medication) => medication.startDate <= dateKey)
    .flatMap((medication) => medication.times.map((time) => ({
      key: `${medication.id}@${time}`,
      time,
      medication
    })))
    .sort(byTime);
}

/** Returns 'taken', 'missed', 'due' (not yet confirmed) or 'upcoming'. */
function doseStatus(state, dose, dateKey, now) {
  const logged = state.medicationLog[dateKey]?.[dose.key];
  if (logged) return logged.status;

  const today = dates.toDateKey(now);
  if (dateKey < today) return 'missed';
  if (dateKey > today) return 'upcoming';

  const minutesPast = dates.nowMinutes(now) - dates.toMinutes(dose.time);
  if (minutesPast < -config.doseOpensBefore) return 'upcoming';
  return minutesPast <= config.doseMissedAfter ? 'due' : 'missed';
}

/** Activities and medicines of one day in a single, sorted list. */
function timelineFor(state, dateKey, now) {
  const activities = routinesFor(state, dateKey).map((routine) => ({
    kind: 'routine', key: routine.id, time: routine.time, title: routine.title,
    icon: config.categories[routine.category].icon,
    status: routineStatus(state, routine, dateKey, now), record: routine
  }));
  const doses = dosesFor(state, dateKey).map((dose) => ({
    kind: 'dose', key: dose.key, time: dose.time, title: dose.medication.name,
    icon: 'pill', status: doseStatus(state, dose, dateKey, now), record: dose.medication
  }));
  return [...activities, ...doses].sort(byTime);
}

/** The activity happening now and the next one after it (either can be null). */
function currentAndNext(state, now) {
  const open = routinesFor(state, dates.toDateKey(now)).map((routine) => ({
    routine, status: routineStatus(state, routine, dates.toDateKey(now), now)
  }));
  const current = open.filter((item) => item.status === 'now').pop()?.routine ?? null;
  const next = open.find((item) => item.status === 'later')?.routine ?? null;
  return { current, next };
}

/** Average of one journal field, or null when there are no entries. */
function average(entries, field) {
  if (entries.length === 0) return null;
  return entries.reduce((sum, entry) => sum + entry[field], 0) / entries.length;
}

/** Compares the last 7 days with the 7 days before, for one journal field. */
function compareWeeks(journal, field, todayKey) {
  const between = (from, to) => journal.filter((entry) =>
    entry.date > dates.addDays(todayKey, -from) && entry.date <= dates.addDays(todayKey, -to));
  const recent = average(between(7, 0), field);
  const previous = average(between(14, 7), field);
  const change = recent === null || previous === null ? null : recent - previous;
  return { recent, previous, change };
}

export {
  occursOn, routinesFor, isDone, routineStatus, dosesFor, doseStatus,
  timelineFor, currentAndNext, average, compareWeeks
};
