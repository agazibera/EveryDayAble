/** Tests for the calculating parts of the app, without React. Run: npm test */
import assert from 'node:assert/strict';
import test from 'node:test';
import { answer } from '../src/lib/assistant.js';
import { config } from '../src/lib/config.js';
import * as dates from '../src/lib/dates.js';
import * as games from '../src/lib/games.js';
import { findDueReminder, findNudgedItem } from '../src/lib/reminders.js';
import { createSampleState } from '../src/lib/sampleData.js';
import * as schedule from '../src/lib/schedule.js';
import {
  createEmptyState, fromBackup, loadState, markRoutine, normalise, putRecord, recordDose, recordGame, saveState, toBackup
} from '../src/lib/state.js';
import * as v from '../src/lib/validators.js';

// Node has no localStorage, so a Map takes its place.
const saved = new Map();
globalThis.localStorage = {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: (key) => saved.delete(key)
};

const at = (time, day = 25) => new Date(2026, 11, day, ...time.split(':').map(Number));
const TODAY = '2026-12-25'; // a Friday

function stateWith(parts) {
  return Object.assign(createEmptyState(), parts);
}
const med = { id: 'a', name: 'Tablet', dose: '1', times: ['08:00', '20:00'], startDate: '2026-12-01' };

test('dates: keys, month change and time formats', () => {
  assert.equal(dates.toDateKey(at('00:05')), TODAY);
  assert.equal(dates.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(dates.formatTime('00:05'), '12:05 am');
  assert.equal(dates.formatTime('12:00'), '12:00 pm');
  assert.equal(dates.formatTime('14:05', '24'), '14:05');
  assert.equal(dates.partOfDay(at('04:59')), 'night');
  assert.equal(dates.partOfDay(at('12:00')), 'afternoon');
});

test('routines: daily, weekly and once', () => {
  assert.equal(schedule.occursOn({ repeat: 'daily' }, TODAY), true);
  assert.equal(schedule.occursOn({ repeat: 'weekly', days: [5] }, TODAY), true);
  assert.equal(schedule.occursOn({ repeat: 'weekly', days: [1] }, TODAY), false);
  assert.equal(schedule.occursOn({ repeat: 'once', date: '2026-12-26' }, TODAY), false);
});

test('routine status changes with the time', () => {
  const lunch = { id: 'l', time: '12:00', repeat: 'daily' };
  const state = stateWith({ routines: [lunch] });
  const status = (time) => schedule.routineStatus(state, lunch, TODAY, at(time));
  assert.equal(status('11:59'), 'later');
  assert.equal(status('12:00'), 'now');
  assert.equal(status('13:00'), 'earlier');
  state.routineLog[TODAY] = { l: {} };
  assert.equal(status('12:00'), 'done');
});

test('dose status: upcoming, due, missed and taken', () => {
  const state = stateWith({ medications: [med] });
  const [morning] = schedule.dosesFor(state, TODAY);
  const status = (time) => schedule.doseStatus(state, morning, TODAY, at(time));
  assert.equal(status('07:29'), 'upcoming');
  assert.equal(status('07:30'), 'due');
  assert.equal(status('10:00'), 'due');
  assert.equal(status('10:01'), 'missed');
  state.medicationLog[TODAY] = { [morning.key]: { status: 'taken' } };
  assert.equal(status('10:01'), 'taken');
});

test('a new medicine is not shown as missed on days before it started', () => {
  const state = stateWith({ medications: [med] });
  assert.equal(schedule.dosesFor(state, '2026-11-30').length, 0);
  assert.equal(schedule.dosesFor(state, TODAY).length, 2);
});

test('journal: averages and week comparison', () => {
  const journal = [{ date: TODAY, sleep: 6 }, { date: '2026-12-19', sleep: 8 }, { date: '2026-12-18', sleep: 9 }];
  assert.deepEqual(schedule.compareWeeks(journal, 'sleep', TODAY), { recent: 7, previous: 9, change: -2 });
  assert.equal(schedule.compareWeeks([], 'sleep', TODAY).change, null);
});

test('validators find wrong values', () => {
  assert.ok(v.isPhone('112') && v.isPhone('+386 40 123 456'));
  assert.ok(!v.isPhone('12') && !v.isPhone('call me') && !v.isPhone('javascript:1234'));
  assert.deepEqual(Object.keys(v.routine({ title: ' ', time: '', repeat: 'weekly', days: [] })), ['title', 'time', 'days']);
  assert.ok(v.medication({ name: 'A', dose: '1', times: ['08:00', '08:00'] }).times);
  const entry = { date: TODAY, mood: 3, sleep: '0', appetite: 2, author: 'Ana' };
  assert.deepEqual(v.journal(entry, TODAY, []), {});
  assert.ok(v.journal(entry, TODAY, [TODAY]).date);
  assert.ok(v.journal({ ...entry, date: '2026-12-26' }, TODAY, []).date);
  assert.ok(v.journal({ ...entry, sleep: '25' }, TODAY, []).sleep);
  assert.ok(v.pin({ pin: '1234', pinRepeat: '1235' }).pinRepeat);
});

test('state: saved data can be read again, damaged data is kept aside', (t) => {
  t.mock.method(console, 'error', () => {});
  const state = stateWith({ medications: [{ ...med, id: 'x' }] });
  state.profile.name = 'Elena';
  saveState(state);
  assert.deepEqual(loadState(), { state, error: '' });
  saved.set(config.storageKey, '{broken');
  assert.notEqual(loadState().error, '');
  assert.equal(saved.get(`${config.storageKey}.damaged`), '{broken');
});

test('backup: leaves the PIN out, and unsafe records are removed', () => {
  const state = createSampleState(at('13:00'));
  state.settings.pin = { salt: 's', hash: 'h' };
  const backup = JSON.parse(toBackup(state));
  assert.equal(backup.settings.pin, null);
  backup.memories[0].photo = 'https://example.com/track.png';
  backup.contacts[0].phone = 'javascript:alert(1)';
  const restored = fromBackup(JSON.stringify(backup), state);
  assert.equal(restored.memories.length, 5);
  assert.equal(restored.contacts.length, 2);
  assert.equal(restored.settings.pin.hash, 'h');
  assert.throws(() => fromBackup('{"hello":1}', state));
});

test('putRecord adds a new record and replaces an existing one', () => {
  const draft = stateWith({});
  const id = putRecord(draft, 'contacts', { name: 'Ana' });
  assert.equal(putRecord(draft, 'contacts', { id, name: 'Ana K.' }), id);
  assert.deepEqual(draft.contacts, [{ id, name: 'Ana K.' }]);
});

test('sharing switched off: activities are not logged, medicine still is', () => {
  const draft = stateWith({});
  draft.settings.shareActivity = false;
  markRoutine(draft, { id: 'x', title: 'Walk' }, TODAY, true, 'person');
  assert.equal(draft.activity.length, 0);
  assert.ok(draft.routineLog[TODAY].x);
  recordDose(draft, { key: 'a@08:00', medication: med }, TODAY, 'taken', 'person');
  assert.equal(draft.activity.length, 1);
});

test('reminders: on time, only once, again after a snooze, and sent by a caregiver', () => {
  const state = stateWith({
    routines: [{ id: 'walk', title: 'Walk', time: '10:00', category: 'walk', repeat: 'daily', reminder: true }]
  });
  const find = (time, shown = [], snoozed = []) =>
    findDueReminder(state, at(time), new Set(shown), new Map(snoozed))?.key;
  const id = `${TODAY}|walk`;
  assert.equal(find('09:59'), undefined);
  assert.equal(find('10:00'), 'walk');
  assert.equal(find('10:30'), undefined);
  assert.equal(find('10:05', [id]), undefined);
  assert.equal(find('10:09', [id], [[id, at('10:10').getTime()]]), undefined);
  assert.equal(find('10:10', [id], [[id, at('10:10').getTime()]]), 'walk');
  state.nudge = { key: 'walk' };
  assert.equal(findNudgedItem(state, at('08:00')).key, 'walk');
  markRoutine(state, state.routines[0], TODAY, true, 'person');
  assert.equal(findNudgedItem(state, at('08:00')), null);
});

/* ---------- Memory games ---------- */

const allLevels = Object.values(games.levels);

test('matching: every picture is there twice, pairs stay, a third card closes two', () => {
  allLevels.forEach((level) => {
    const { cards } = games.createMatching(level);
    assert.equal(cards.length, level.pairs * 2);
    assert.equal(new Set(cards.map((card) => card.key)).size, cards.length);
    cards.forEach(({ object }) => assert.equal(cards.filter((card) => card.object === object).length, 2));
  });
  const [a1, a2, b1] = ['cup-1', 'cup-2', 'key-1'];
  let game = {
    cards: [a1, a2, b1, 'key-2'].map((key) => ({ key, object: key.split('-')[0] })), open: [], found: []
  };
  game = games.turnCard(game, a1);
  assert.equal(games.turnCard(game, a1), game, 'the same card twice does nothing');
  game = games.turnCard(game, b1);
  assert.deepEqual(game.open, [a1, b1]);
  game = games.turnCard(game, a2);
  assert.deepEqual(game.open, [a2]);
  game = games.turnCard(game, a1);
  assert.deepEqual([game.open, game.found], [[], ['cup']]);
  assert.equal(games.turnCard(game, a1), game, 'a found card does nothing');
});

test('picture: all objects can be chosen, with as many others', () => {
  allLevels.forEach((level) => {
    const { shown, choices } = games.createPicture(level);
    assert.equal(shown.length, level.objects);
    assert.equal(new Set(choices).size, level.objects * 2);
    assert.ok(shown.every((object) => choices.includes(object)));
  });
});

test('faces: only people with a photo, the right name is always there', () => {
  const { memories } = createSampleState(at('13:00'));
  const people = games.peopleForGame([...memories, { ...memories[0], id: 'copy' }, { ...memories[0], id: 'x', title: 'No photo', photo: '' }]);
  assert.deepEqual(people.map((person) => person.title), ['Ana', 'Marko', 'Mia', 'Sara']);
  allLevels.forEach((level) => games.createFaceQuestions(people, level).forEach(({ person, names }) => {
    assert.equal(names.length, level.names);
    assert.equal(new Set(names).size, names.length);
    assert.ok(names.includes(person.title));
  }));
});

test('differences: exactly the listed places are different, in 200 random rounds', () => {
  allLevels.forEach((level) => {
    for (let round = 0; round < 200; round += 1) {
      const { left, right, different } = games.createDifferences(level);
      const changed = left.map((_, place) => place)
        .filter((place) => JSON.stringify(left[place]) !== JSON.stringify(right[place]));
      assert.deepEqual(changed, different);
      assert.equal(different.length, level.differences);
    }
  });
});

test('game progress: only grows, respects sharing, and old or wrong data is repaired', () => {
  const draft = stateWith({});
  recordGame(draft, 'matching', { attempts: 1, found: 1 });
  recordGame(draft, 'matching', { found: 1, completed: 1 });
  assert.deepEqual(draft.games.matching, { attempts: 1, completed: 1, found: 2 });
  assert.equal(draft.activity.length, 1);
  draft.settings.shareActivity = false;
  recordGame(draft, 'faces', { completed: 1 });
  assert.equal(draft.activity.length, 1);

  const { games: removed, ...oldState } = createEmptyState();
  assert.deepEqual([removed, normalise(oldState).games], [{}, {}]);
  const repaired = normalise({
    ...oldState, settings: { gameLevel: 'impossible' }, games: { matching: { attempts: -3, found: 'x', completed: 2 }, chess: {} }
  });
  assert.deepEqual(repaired.games, { matching: { attempts: 0, completed: 2, found: 0 } });
  assert.equal(repaired.settings.gameLevel, 'easy');
});

test('assistant answers from the saved data', () => {
  const state = createSampleState(at('13:00'));
  const ask = (question, weather) => answer(question, state, at('13:00'), weather).text;
  assert.match(ask('What day is it?'), /Friday, 25 December 2026/);
  assert.match(ask('What time is it now?'), /1:00 pm, in the afternoon/);
  assert.match(ask('What happens next?'), /Lunch.*Listen to music, at 2:30 pm/);
  assert.match(ask('Is it time for my medicine?'), /Not yet confirmed: Vitamin D at 12:45 pm/);
  assert.match(ask('Who is Mia?'), /granddaughter/);
  assert.match(ask('Who is my daughter?'), /^Ana/);
  assert.match(ask('I am lost'), /not alone/);
  assert.match(ask('Where do I live?'), /14 Linden Street/);
  assert.match(ask('What is the weather?', { temperature: 12, label: 'Cloudy' }), /12 degrees/);
  assert.match(ask('Can I play a game?'), /memory game/);
  assert.match(ask('Tell me about quantum physics'), /do not know/);
});
