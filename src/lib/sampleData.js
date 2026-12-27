/**
 * sampleData.js – an invented family for trying out and presenting the app.
 * Dates are calculated from today, so the demo always looks up to date.
 * The phone numbers are reserved for fiction and do not reach anyone.
 */
import * as dates from './dates.js';
import * as schedule from './schedule.js';
import { createEmptyState } from './state.js';

const activity = (id, time, title, category, steps, extra = {}) => ({
  id, time, title, category, steps, repeat: 'daily', days: [], date: '', reminder: true, ...extra
});

function createRoutines(today) {
  return [
    activity('r-wash', '07:45', 'Wash and get dressed', 'care',
      'Wash your face and hands.\nBrush your teeth.\nYour clothes are on the chair.'),
    activity('r-breakfast', '08:15', 'Breakfast', 'meal',
      'The bread is in the wooden box.\nButter and jam are in the fridge.\nMake a cup of tea.'),
    activity('r-walk', '10:00', 'Walk in the park', 'walk',
      'Put on your comfortable shoes.\nTake your keys and phone.\nSara walks with you.'),
    activity('r-lunch', '12:30', 'Lunch', 'meal',
      'Lunch is in the blue bowl in the fridge.\nWarm it for two minutes.\nDrink a glass of water.'),
    activity('r-music', '14:30', 'Listen to music', 'hobby',
      'The radio is next to the window.\nPress the big round button.'),
    activity('r-call', '16:30', 'Phone call with Marko', 'social',
      'Marko calls you on your phone.\nSit somewhere comfortable.'),
    activity('r-dinner', '18:30', 'Dinner with Ana', 'meal', 'Ana cooks today.\nYou can help set the table.'),
    activity('r-doctor', '11:15', 'Visit to Dr. Kos', 'appointment',
      'Ana drives you.\nTake your glasses and health card.', { repeat: 'once', date: dates.addDays(today, 2) }),
    activity('r-garden', '15:30', 'Water the plants', 'hobby',
      'The watering can is on the balcony.', { repeat: 'weekly', days: [1, 3, 5] }),
    activity('r-bed', '21:30', 'Get ready for bed', 'rest',
      'Put on your nightclothes.\nBrush your teeth.\nTurn off the lights.')
  ];
}

function createMemories() {
  const memory = (id, type, title, relationship, photo, description, story) =>
    ({ id, type, title, relationship, photo: `assets/sample/${photo}.svg`, description, story });
  return [
    memory('m-ana', 'person', 'Ana', 'Your daughter', 'ana',
      'Ana lives ten minutes away. She visits you every evening.',
      'When Ana was little, you baked walnut cake together every Sunday. She still uses your recipe.'),
    memory('m-marko', 'person', 'Marko', 'Your son', 'marko',
      'Marko lives in Vienna. He calls you every afternoon.',
      'Marko learned to ride a bicycle in the yard behind the school. You ran next to him the whole way.'),
    memory('m-mia', 'person', 'Mia', 'Your granddaughter', 'mia',
      'Mia is Ana’s daughter. She is nine and loves to draw.',
      'Mia made the drawing that hangs above your kitchen table.'),
    memory('m-sara', 'person', 'Sara', 'Your caregiver', 'sara',
      'Sara comes in the morning and walks with you in the park.', ''),
    memory('m-lake', 'place', 'The lake house', 'Family holidays', 'lake',
      'Your family spent every summer here.',
      'You swam before breakfast, and in the evening everyone played cards on the porch.'),
    memory('m-school', 'moment', 'Your classroom', 'Oak Street School', 'school',
      'You were a teacher for thirty-one years.',
      'Your pupils planted a cherry tree when you retired. It still blooms in front of the school.')
  ];
}

function createContacts() {
  return [
    { id: 'c-ana', name: 'Ana', relationship: 'Your daughter', phone: '+1 202 555 0142', photo: 'assets/sample/ana.svg', isFirst: true },
    { id: 'c-marko', name: 'Marko', relationship: 'Your son', phone: '+1 202 555 0167', photo: 'assets/sample/marko.svg', isFirst: false },
    { id: 'c-sara', name: 'Sara', relationship: 'Your caregiver', phone: '+1 202 555 0183', photo: 'assets/sample/sara.svg', isFirst: false }
  ];
}

/** Thirteen past days: [mood, sleep, appetite, activities, notes], newest first. */
function createJournal(today) {
  const rows = [
    [4, 7, 3, 'Walk, music', 'Sang along to three songs on the radio.'],
    [3, 6, 2, 'Walk', 'Asked about the day several times before lunch.'],
    [4, 6.5, 3, 'Drawing with Mia', 'Very happy during the visit.'],
    [2, 5, 2, 'Rested at home', 'Woke up at night and was tired all day.'],
    [3, 5.5, 2, 'Phone call with Marko', ''],
    [3, 6, 3, 'Walk, baking', 'Remembered the whole walnut cake recipe.'],
    [4, 7, 3, 'Watered the plants', ''],
    [4, 7.5, 3, 'Walk in the park', 'Met a former pupil and recognised her.'],
    [4, 8, 3, 'Music', ''],
    [5, 7.5, 3, 'Family lunch', 'Told stories about the lake house.'],
    [4, 7, 2, 'Walk', ''],
    [3, 7, 3, 'Rested at home', 'Rainy day, a little quiet.'],
    [4, 8, 3, 'Walk, music', '']
  ];
  return rows.map(([mood, sleep, appetite, activities, notes], index) => ({
    id: `j-${index}`, date: dates.addDays(today, -(index + 1)), mood, sleep, appetite,
    activities, notes, author: index % 3 === 0 ? 'Ana' : 'Sara'
  }));
}

export function createSampleState(now = new Date()) {
  const today = dates.toDateKey(now);
  const state = createEmptyState();
  Object.assign(state, {
    isReady: true,
    profile: { name: 'Elena', address: '14 Linden Street', town: 'Ljubljana', emergencyNumber: '112' },
    consent: { agreed: true, date: today, confirmedBy: 'Ana' },
    routines: createRoutines(today),
    medications: [
      { id: 'd-morning', name: 'Morning tablet', dose: '1 white tablet', purpose: 'For your blood pressure', instructions: 'Take it with a glass of water.', times: ['08:30'], reminder: true, startDate: dates.addDays(today, -30) },
      { id: 'd-vitamin', name: 'Vitamin D', dose: '1 small capsule', purpose: 'For your bones', instructions: 'Take it with food.', times: ['12:45', '19:00'], reminder: true, startDate: dates.addDays(today, -30) }
    ],
    memories: createMemories(),
    contacts: createContacts(),
    journal: createJournal(today),
    message: { text: 'I am coming at six. I will bring the walnut cake! Love, Ana', author: 'Ana', at: now.toISOString() }
  });
  state.settings.showWeather = true;
  state.settings.isSample = true;

  // Past days: every dose taken except one, so the history shows both cases.
  for (let daysAgo = 1; daysAgo <= 6; daysAgo += 1) {
    const day = dates.addDays(today, -daysAgo);
    state.medicationLog[day] = {};
    schedule.dosesFor(state, day).forEach((dose, index) => {
      if (daysAgo === 3 && index === 2) return;
      state.medicationLog[day][dose.key] = { status: 'taken', at: now.toISOString(), by: 'person' };
    });
  }

  // Today: everything planned more than an hour ago is already done.
  const isPast = (time) => dates.toMinutes(time) < dates.nowMinutes(now) - 60;
  const atTime = (time) => {
    const date = new Date(now);
    date.setHours(...time.split(':').map(Number), 0, 0);
    return date.toISOString();
  };
  state.routineLog[today] = {};
  state.medicationLog[today] = {};
  schedule.timelineFor(state, today, now).filter((item) => isPast(item.time)).forEach((item) => {
    const at = atTime(item.time);
    if (item.kind === 'routine') state.routineLog[today][item.key] = { at, by: 'person' };
    else state.medicationLog[today][item.key] = { status: 'taken', at, by: 'person' };
    state.activity.unshift({
      at,
      text: item.kind === 'routine' ? `Elena marked “${item.title}” as done` : `Elena recorded ${item.title} as taken`
    });
  });
  return state;
}
