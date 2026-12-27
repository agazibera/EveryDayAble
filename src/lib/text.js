/** text.js – small helpers for text. */
import * as dates from './dates.js';

/** Does any of the texts contain what was typed in a search field? */
export const matches = (query, ...texts) =>
  texts.join(' ').toLowerCase().includes(query.trim().toLowerCase());

/** One instruction on each line -> list of steps. */
export const splitSteps = (steps) => steps.split('\n').map((step) => step.trim()).filter(Boolean);

/** Time of a saved moment, for example "8:30 am". */
export const momentToTime = (iso, format) =>
  dates.formatTime(dates.toTime(dates.nowMinutes(new Date(iso))), format);
