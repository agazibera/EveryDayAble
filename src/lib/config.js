/**
 * config.js – fixed values and rules, in one place.
 */
export const config = Object.freeze({
  storageKey: 'everydayable.state',
  weatherKey: 'everydayable.weather',
  stateVersion: 1,

  // Medicine rules, in minutes compared with the planned time.
  doseOpensBefore: 30,   // can be confirmed from 30 minutes before
  doseMissedAfter: 120,  // counts as missed 2 hours after

  activityCurrentFor: 60, // an activity is "now" for one hour
  reminderWindow: 30,     // a reminder can still pop up 30 minutes late
  snoozeMinutes: 10,
  weatherMaxAge: 30,      // minutes before the weather is fetched again

  tickSeconds: 5,         // how often the app looks at the clock

  maxPinAttempts: 5,
  pinPauseSeconds: 30,
  photoMaxSize: 800,      // longest side in pixels after resizing
  maxActivityLog: 100,

  // One icon and one label for every kind of activity.
  categories: Object.freeze({
    meal: { label: 'Meal', icon: 'utensils' },
    care: { label: 'Personal care', icon: 'shower-head' },
    walk: { label: 'Walk', icon: 'footprints' },
    appointment: { label: 'Appointment', icon: 'calendar-check' },
    hobby: { label: 'Hobby', icon: 'music' },
    social: { label: 'Family and friends', icon: 'users' },
    rest: { label: 'Rest', icon: 'bed' }
  }),
  memoryTypes: Object.freeze({
    person: { label: 'People', single: 'Person' },
    place: { label: 'Places', single: 'Place' },
    moment: { label: 'Moments', single: 'Moment' }
  }),
  moods: Object.freeze({ 1: 'Very low', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Very good' }),
  appetites: Object.freeze({ 1: 'Ate little', 2: 'Ate some', 3: 'Ate well' }),
  weekdays: Object.freeze(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])
});
