/**
 * state.js – the shape of the app data, and functions that check or change it.
 *
 * All data is one object ("state"). The functions here are plain JavaScript:
 * they know nothing about React, so they can be tested on their own.
 * The React part is in context/StoreContext.jsx.
 */
import { config } from './config.js';
import { gameInfo, levels } from './games.js';
import { isPhone } from './validators.js';

export function createEmptyState() {
  return {
    version: config.stateVersion,
    isReady: false,          // becomes true after the welcome screen
    profile: { name: '', address: '', town: '', emergencyNumber: '112' },
    consent: { agreed: false, date: '', confirmedBy: '' },
    settings: {
      pin: null,             // { salt, hash } – never the PIN itself
      isSample: false,       // true while the invented family is loaded
      timeFormat: '12', textSize: 'normal',
      showWeather: false, sound: true, shareActivity: true,
      gameLevel: 'easy', gameSound: false
    },
    routines: [], routineLog: {},
    medications: [], medicationLog: {},
    memories: [], contacts: [], journal: [],
    message: null,           // message from family on the home screen
    nudge: null,             // reminder a caregiver sends right now
    games: {},               // progress: { matching: { attempts, completed, found } }
    activity: []             // newest first: { at, text }
  };
}

/* ---------- Checking data that comes from outside ---------- */

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Photos must be image data or one of our sample pictures, never another website. */
const isPhoto = (value) => value === ''
  || (isText(value) && /^(data:image\/(jpeg|png|webp);base64,|assets\/sample\/[\w-]+\.svg$)/.test(value));

/** What a usable record must contain. Records that fail are left out. */
const recordChecks = {
  routines: (r) => isText(r.title) && isTime(r.time) && r.category in config.categories
    && isText(r.steps) && ['daily', 'weekly', 'once'].includes(r.repeat) && Array.isArray(r.days),
  medications: (r) => isText(r.name) && isText(r.dose) && isDate(r.startDate)
    && Array.isArray(r.times) && r.times.length > 0 && r.times.every(isTime),
  memories: (r) => isText(r.title) && isText(r.description) && r.type in config.memoryTypes
    && isPhoto(r.photo),
  contacts: (r) => isText(r.name) && isPhone(r.phone) && isPhoto(r.photo),
  journal: (r) => isDate(r.date) && r.mood in config.moods && r.appetite in config.appetites
    && Number.isFinite(r.sleep) && isText(r.notes) && isText(r.activities)
};

/** Keeps only known games, and only whole numbers of 0 or more. */
function normaliseGames(games) {
  const count = (value) => (Number.isInteger(value) && value >= 0 ? value : 0);
  return Object.fromEntries(Object.keys(gameInfo)
    .filter((id) => isObject(games?.[id]))
    .map((id) => [id, {
      attempts: count(games[id].attempts), completed: count(games[id].completed), found: count(games[id].found)
    }]));
}

/**
 * Builds a complete, safe state from saved or imported data. Missing parts
 * get their default value, so an old or damaged file cannot crash the app.
 */
export function normalise(data) {
  if (!isObject(data) || data.version !== config.stateVersion) {
    throw new Error('This is not an EveryDayAble backup file.');
  }
  const clean = createEmptyState();
  clean.isReady = data.isReady === true;
  ['profile', 'consent', 'settings'].forEach((part) => {
    if (isObject(data[part])) Object.assign(clean[part], data[part]);
  });
  ['routineLog', 'medicationLog'].forEach((part) => {
    if (isObject(data[part])) clean[part] = data[part];
  });
  Object.entries(recordChecks).forEach(([part, isValid]) => {
    if (!Array.isArray(data[part])) return;
    clean[part] = data[part].filter((r) => isObject(r) && isText(r.id) && isValid(r));
  });
  if (!(clean.settings.gameLevel in levels)) clean.settings.gameLevel = 'easy';
  clean.games = normaliseGames(data.games);
  if (isObject(data.message) && isText(data.message.text)) clean.message = data.message;
  if (isObject(data.nudge) && isText(data.nudge.key)) clean.nudge = data.nudge;
  if (Array.isArray(data.activity)) {
    clean.activity = data.activity.filter((item) => isObject(item) && isText(item.text) && isText(item.at));
  }
  return clean;
}

/* ---------- Reading and saving ---------- */

/** Reads the saved data. "error" is empty when all is well. */
export function loadState() {
  let saved = null;
  try {
    saved = localStorage.getItem(config.storageKey);
    return { state: saved ? normalise(JSON.parse(saved)) : createEmptyState(), error: '' };
  } catch (error) {
    console.error('Could not read the saved data:', error);
    try {
      // Keep the damaged text, so that nothing is lost for good.
      if (saved) localStorage.setItem(`${config.storageKey}.damaged`, saved);
    } catch { /* storage is blocked or full; nothing more can be done */ }
    return {
      state: createEmptyState(),
      error: 'The saved information could not be read, so the app is starting fresh.'
    };
  }
}

/** Can throw an error when the storage is full. */
export function saveState(state) {
  localStorage.setItem(config.storageKey, JSON.stringify(state));
}

export function eraseSavedState() {
  [config.storageKey, `${config.storageKey}.damaged`, config.weatherKey]
    .forEach((key) => localStorage.removeItem(key));
}

/** Text of a backup file. The PIN stays on this device. */
export function toBackup(state) {
  const settings = { ...state.settings, pin: null };
  return JSON.stringify({ ...state, settings, nudge: null }, null, 2);
}

/** Reads a backup file but keeps the PIN of this device. */
export function fromBackup(text, currentState) {
  const data = normalise(JSON.parse(text));
  data.settings.pin = currentState.settings.pin;
  data.settings.isSample = currentState.settings.isSample;
  data.isReady = true;
  return data;
}

/* ---------- Changes. "draft" is a copy of the state that may be edited. ---------- */

function createId() {
  const numbers = crypto.getRandomValues(new Uint32Array(2));
  return Array.from(numbers, (number) => number.toString(36)).join('');
}

/** Adds a new record, or replaces the record with the same id. Returns the id. */
export function putRecord(draft, collection, record) {
  const index = draft[collection].findIndex((item) => item.id === record.id);
  if (index !== -1) {
    draft[collection][index] = { ...draft[collection][index], ...record };
    return record.id;
  }
  const id = createId();
  draft[collection].push({ ...record, id });
  return id;
}

function addActivity(draft, text) {
  draft.activity.unshift({ at: new Date().toISOString(), text });
  draft.activity.length = Math.min(draft.activity.length, config.maxActivityLog);
}

const whoDid = (draft, by) => (by === 'person' ? draft.profile.name : 'A caregiver');

/** Marks an activity as done or not done. "by" is 'person' or 'caregiver'. */
export function markRoutine(draft, routine, dateKey, done, by) {
  const day = (draft.routineLog[dateKey] ??= {});
  if (done) day[routine.id] = { at: new Date().toISOString(), by };
  else delete day[routine.id];

  // Respect the person's choice not to share daily activities.
  if (!draft.settings.shareActivity) return;
  addActivity(draft, `${whoDid(draft, by)} marked “${routine.title}” as ${done ? 'done' : 'not done'}`);
}

/** status: 'taken', 'missed' or null (null removes the record again). */
export function recordDose(draft, dose, dateKey, status, by) {
  const day = (draft.medicationLog[dateKey] ??= {});
  if (status) day[dose.key] = { status, at: new Date().toISOString(), by };
  else delete day[dose.key];
  addActivity(draft, `${whoDid(draft, by)} ${status
    ? `recorded ${dose.medication.name} as ${status}`
    : `cleared the record for ${dose.medication.name}`}`);
}

/**
 * Adds to the progress of a memory game. There is no score that can go down.
 * change: { attempts, completed, found } – each one is optional
 */
export function recordGame(draft, gameId, { attempts = 0, completed = 0, found = 0 }) {
  const progress = (draft.games[gameId] ??= { attempts: 0, completed: 0, found: 0 });
  progress.attempts += attempts;
  progress.completed += completed;
  progress.found += found;
  if (completed > 0 && draft.settings.shareActivity) {
    addActivity(draft, `${draft.profile.name} finished the game “${gameInfo[gameId].title}”`);
  }
}

/** Contacts with the "show first" person on top. */
export const contactsInOrder = (state) =>
  [...state.contacts].sort((a, b) => Number(b.isFirst) - Number(a.isFirst));
