/**
 * validators.js – checks form values before they are saved.
 * Each function gets an object of values and returns an object of messages,
 * for example { phone: 'Enter a phone number…' }. An empty object means valid.
 */
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PIN = /^\d{4}$/;

const isEmpty = (value) => !value || !String(value).trim();

/** Emergency numbers have 3 digits, international numbers at most 15. */
function isPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return /^\+?[\d\s().-]+$/.test(value ?? '') && digits.length >= 3 && digits.length <= 15;
}

/** Removes the keys that have no message, so the caller can count errors. */
const collect = (checks) =>
  Object.fromEntries(Object.entries(checks).filter(([, message]) => message));

function routine(values) {
  return collect({
    title: isEmpty(values.title) && 'Give the activity a name, for example “Breakfast”.',
    time: !TIME.test(values.time) && 'Choose a time.',
    days: values.repeat === 'weekly' && values.days.length === 0 && 'Choose at least one day.',
    date: values.repeat === 'once' && !DATE.test(values.date) && 'Choose a date.'
  });
}

function medication(values) {
  const times = values.times;
  let timesMessage = '';
  if (times.length === 0 || times.some((time) => !TIME.test(time))) {
    timesMessage = 'Fill in every time, or remove the empty one.';
  } else if (new Set(times).size !== times.length) {
    timesMessage = 'The same time is listed twice.';
  }
  return collect({
    name: isEmpty(values.name) && 'Enter the name on the package.',
    dose: isEmpty(values.dose) && 'Enter the amount, for example “1 tablet”.',
    times: timesMessage
  });
}

function memory(values) {
  return collect({
    title: isEmpty(values.title) && 'Enter a name or title.',
    relationship: values.type === 'person' && isEmpty(values.relationship)
      && 'Say who this is, for example “Your daughter”.',
    description: isEmpty(values.description)
      && 'Add a short description. It helps to recognise the photo.'
  });
}

function contact(values) {
  return collect({
    name: isEmpty(values.name) && 'Enter a name.',
    relationship: isEmpty(values.relationship) && 'Enter a relationship, for example “Your son”.',
    phone: !isPhone(values.phone) && 'Enter a phone number using digits, spaces and an optional +.'
  });
}

/** otherDates: dates that already have an entry (without the one being edited). */
function journal(values, todayKey, otherDates) {
  let dateMessage = '';
  if (!DATE.test(values.date)) dateMessage = 'Choose a date.';
  else if (values.date > todayKey) dateMessage = 'The date cannot be in the future.';
  else if (otherDates.includes(values.date)) {
    dateMessage = 'This day already has an entry. Edit that entry instead.';
  }
  const sleep = Number(values.sleep);
  const sleepIsValid = values.sleep !== '' && Number.isFinite(sleep) && sleep >= 0 && sleep <= 24;
  return collect({
    date: dateMessage,
    mood: !values.mood && 'Choose the mood that fits best.',
    sleep: !sleepIsValid && 'Enter the hours of sleep, from 0 to 24.',
    appetite: !values.appetite && 'Choose how the appetite was.',
    author: isEmpty(values.author) && 'Enter your name, so others know who wrote this.'
  });
}

function profile(values) {
  return collect({
    name: isEmpty(values.name) && 'Enter the name this person likes to be called.',
    emergencyNumber: !isPhone(values.emergencyNumber) && 'Enter the emergency number, for example 112.',
    town: values.showWeather && isEmpty(values.town) && 'Enter a town, or turn the weather off.'
  });
}

function pin(values) {
  return collect({
    pin: !PIN.test(values.pin) && 'Use exactly 4 digits.',
    pinRepeat: values.pin !== values.pinRepeat && 'The two PINs are not the same.'
  });
}

export { isPhone, isEmpty, routine, medication, memory, contact, journal, profile, pin };
