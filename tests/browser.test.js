/**
 * Browser tests: they click through the built app like a user.
 *   npm install --no-save playwright && npx playwright install chromium
 *   npm run test:browser
 * The weather service is replaced by a fixed answer and the clock is set, so
 * the result is the same on every day.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');

// APP_URL can point to another server, for example "npm run dev".
const server = process.env.APP_URL ? null : await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'warn' });
const PAGE = process.env.APP_URL ?? 'http://localhost:4199/';

const tests = [];
const test = (name, run) => tests.push({ name, run });
const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('everydayable.state')));
const open = async (page, hash) => { await page.evaluate((h) => { location.hash = h; }, hash); };
const visible = (page, selector) => page.locator(selector).waitFor({ state: 'visible', timeout: 3000 });
const hidden = (page, selector) => page.locator(selector).waitFor({ state: 'hidden', timeout: 3000 });
const toast = (page, text) => page.locator('.toast', { hasText: text }).waitFor({ timeout: 3000 });

/** Depending on the time, the sample family has a reminder right after loading. */
async function dismissReminder(page) {
  await page.waitForTimeout(200);
  if (await page.locator('#reminder-dialog').isVisible()) await page.click('#reminder-later');
}

async function start(browser, { time = '13:00', sample = true, viewport = { width: 1366, height: 768 }, weather = true } = {}) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  await context.route(/open-meteo\.com/, (route) => {
    if (!weather) return route.abort();
    const isSearch = route.request().url().includes('geocoding');
    return route.fulfill({ json: isSearch ? { results: [{ latitude: 46, longitude: 14.5 }] } : { current: { temperature_2m: 12.4, weather_code: 61 } } });
  });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('ERR_FAILED')) errors.push(message.text());
  });
  await page.clock.install({ time: new Date(`2026-12-25T${time}:00`) });
  await page.goto(PAGE);
  if (sample) {
    await page.click('#load-sample-button');
    await visible(page, '[data-view="home"]');
    await dismissReminder(page);
  }
  return { page, context, errors };
}

async function unlock(page, target = 'today') {
  await page.click('#open-caregiver-button');
  await page.fill('#pin-input', '1234');
  await page.keyboard.press('Enter');
  await visible(page, '[data-view="care/today"]');
  if (target !== 'today') {
    await page.click(`#care-nav a[href="#/care/${target}"]`);
    await visible(page, `[data-view="care/${target}"]`);
  }
}

/* ---------- Setup and PIN ---------- */

test('setup: errors first, then an empty app opens on Routine', async (browser) => {
  const { page, errors } = await start(browser, { sample: false });
  await page.click('#start-setup-button');
  await page.click('#setup-form [type="submit"]');
  assert.equal(await page.locator('#setup-form .field-error:visible').count(), 4);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'setup-name');
  await page.fill('#setup-name', 'Rosa');
  await page.fill('#setup-caregiver', 'Tom');
  await page.fill('#setup-pin', '4321');
  await page.fill('#setup-pin-repeat', '4321');
  await page.check('[name="consent"]');
  await page.click('#setup-form [type="submit"]');
  await visible(page, '[data-view="care/routine"]');
  await visible(page, '#routine-list .empty');
  const saved = await state(page);
  assert.equal(saved.profile.name, 'Rosa');
  assert.ok(!JSON.stringify(saved).includes('4321'), 'the PIN is not stored as text');
  for (const name of ['today', 'medication', 'memories', 'journal', 'contacts', 'settings']) {
    await page.click(`#care-nav a[href="#/care/${name}"]`);
    await visible(page, `[data-view="care/${name}"]`);
  }
  await page.click('.care-exit');
  await visible(page, '[data-view="home"]');
  for (const name of ['day', 'people', 'medicine', 'help']) {
    await open(page, `#/${name}`);
    await visible(page, `[data-view="${name}"] .empty`);
  }
  assert.deepEqual(errors, []);
});

test('PIN: wrong, pause after 5 attempts, right, and locked again after reload', async (browser) => {
  const { page } = await start(browser);
  await open(page, '#/care/journal');
  await visible(page, '#pin-dialog');
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.fill('#pin-input', '0000');
    await page.click('#pin-form [type="submit"]');
    await page.waitForFunction(() => document.querySelector('#pin-input').value === '');
  }
  await page.locator('#pin-input-error', { hasText: 'Too many' }).waitFor();
  await page.fill('#pin-input', '1234');
  await page.click('#pin-form [type="submit"]');
  await page.locator('#pin-input-error', { hasText: 'Wait' }).waitFor();
  await page.clock.fastForward(31000);
  await page.fill('#pin-input', '1234');
  await page.click('#pin-form [type="submit"]');
  await visible(page, '[data-view="care/journal"]'); // the page that was asked for
  await page.reload();
  await visible(page, '#pin-dialog');
});

/* ---------- My Day ---------- */

test('home: date, time, weather, now and next', async (browser) => {
  const { page, errors } = await start(browser);
  assert.equal(await page.textContent('#page-title'), 'Friday');
  assert.equal(await page.textContent('#home-time'), '1:00 pm');
  await page.locator('#home-weather', { hasText: '12°, rain' }).waitFor();
  await page.click('#now-next button:has-text("I have done this")');
  await toast(page, 'Well done');
  assert.ok((await state(page)).routineLog['2026-12-25']['r-lunch']);
  assert.equal(await page.locator('#now-next', { hasText: 'Lunch' }).count(), 0);
  await page.clock.runFor(61000);
  assert.equal(await page.textContent('#home-time'), '1:01 pm');
  assert.deepEqual(errors, []);
});

test('home works without internet', async (browser) => {
  const { page, errors } = await start(browser, { weather: false });
  assert.equal(await page.isVisible('#home-weather'), false);
  assert.deepEqual(errors, []);
});

test('sky and greeting follow the time of day', async (browser) => {
  for (const [time, phase] of [['08:00', 'morning'], ['18:00', 'evening'], ['23:00', 'night']]) {
    const { page, context } = await start(browser, { time });
    assert.equal(await page.getAttribute('#home-sky', 'data-phase'), phase);
    await context.close();
  }
});

test('my day: steps stay open, done and undo keep the focus', async (browser) => {
  const { page } = await start(browser);
  await page.click('.tile[href="#/day"]');
  await page.click('#day-list [data-status="now"] summary');
  await page.clock.runFor(61000);
  assert.ok(await page.isVisible('#day-list li:has-text("Warm it for two minutes.")'));
  await page.click('#day-list li:has-text("Lunch") .day-action button');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Undo: Lunch');
  await page.click('#day-list li:has-text("Lunch") .day-action button');
  await toast(page, 'Changed back');
  assert.equal((await state(page)).routineLog['2026-12-25']['r-lunch'], undefined);
});

test('medicine: must be confirmed, cannot be taken twice, missed asks for help', async (browser) => {
  const { page } = await start(browser);
  await page.click('.tile[href="#/medicine"]');
  await page.click('#medicine-list button:has-text("I have taken this")');
  await page.click('#confirm-no');
  await hidden(page, '#confirm-dialog');
  assert.equal((await state(page)).medicationLog['2026-12-25']['d-vitamin@12:45'], undefined);
  await page.click('#medicine-list button:has-text("I have taken this")');
  await page.click('#confirm-yes');
  await page.locator('#medicine-list', { hasText: 'You took this at 1:00 pm. Do not take it again.' }).waitFor();
  assert.equal(await page.locator('#medicine-list button').count(), 0);

  const late = await start(browser, { time: '15:00' });
  await late.page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('everydayable.state'));
    saved.medicationLog['2026-12-25'] = {};
    localStorage.setItem('everydayable.state', JSON.stringify(saved));
  });
  await late.page.reload();
  await open(late.page, '#/medicine');
  await late.page.locator('#medicine-list', { hasText: 'Do not take it now. Ask Ana first.' }).first().waitFor();
  await late.page.locator('button:has-text("Call Ana")').first().click();
  assert.equal(await late.page.getAttribute('#call-link', 'href'), 'tel:+12025550142');
});

test('people: filter, open, next photo, close', async (browser) => {
  const { page } = await start(browser);
  await page.click('.tile[href="#/people"]');
  await visible(page, '[data-view="people"]');
  assert.equal(await page.locator('#people-list li').count(), 4);
  await page.click('#people-list button:has-text("Ana")');
  await page.click('#memory-view-dialog button:has-text("Next photo")');
  assert.equal(await page.textContent('#memory-view-title'), 'Marko');
  await page.click('#memory-view-dialog button:has-text("Close")');
  await page.click('#people-filter button:has-text("Places")');
  assert.equal(await page.locator('#people-list li').count(), 1);
});

test('help: contacts and emergency number', async (browser) => {
  const { page } = await start(browser);
  await page.click('.person-header a[href="#/help"]');
  await page.click('#help-list button >> nth=0');
  assert.equal(await page.textContent('#call-title'), 'Call Ana?');
  await page.click('#call-dialog button:has-text("Go back")');
  await page.click('#emergency-button');
  assert.equal(await page.getAttribute('#call-link', 'href'), 'tel:112');
});

test('assistant: suggestion, own question, empty question, link', async (browser) => {
  const { page } = await start(browser);
  await page.click('.tile[href="#/ask"]');
  await page.click('#ask-form [type="submit"]');
  assert.equal(await page.textContent('#ask-input-error'), 'Write a question first.');
  await page.click('#ask-suggestions button >> nth=0');
  await page.locator('#ask-log', { hasText: 'Today is Friday, 25 December 2026.' }).waitFor();
  await page.fill('#ask-input', '<img src=x onerror=alert(1)> who is Mia?');
  await page.keyboard.press('Enter');
  await page.locator('#ask-log', { hasText: 'Your granddaughter' }).waitFor();
  assert.equal(await page.locator('#ask-log img').count(), 0);
  await page.click('#ask-log a:has-text("Open My people")');
  await visible(page, '[data-view="people"]');
});

test('read aloud and text size', async (browser) => {
  const { page } = await start(browser);
  await page.evaluate(() => { window.spoken = []; speechSynthesis.speak = (speech) => window.spoken.push(speech.text); });
  await page.click('#home-speak');
  assert.match((await page.evaluate(() => window.spoken))[0], /Hello Elena.*Friday.*1:00 pm.*walnut cake/);
  for (const size of ['large', 'largest', 'normal']) {
    await page.click('#text-size-button');
    assert.equal(await page.getAttribute('html', 'data-text-size'), size);
  }
});

test('sharing off: activities are private for caregivers, medicine is not', async (browser) => {
  const { page } = await start(browser);
  await page.click('a[href="#/privacy"]');
  await visible(page, '[data-view="privacy"]');
  await page.uncheck('#share-switch');
  await unlock(page);
  assert.equal(await page.locator('#care-timeline li').count(), 12);
  assert.equal(await page.locator('#care-timeline .badge[data-status="private"]').count(), 9);
  assert.equal(await page.locator('#care-timeline .badge[data-status="taken"]').count(), 1);
});

/* ---------- Reminders ---------- */

test('reminder appears on time, can be snoozed and confirmed', async (browser) => {
  const { page, errors } = await start(browser, { time: '14:29' });
  await page.clock.runFor(70000);
  await visible(page, '#reminder-dialog');
  assert.equal(await page.textContent('#reminder-title'), 'Listen to music');
  await page.click('#reminder-later');
  await page.clock.runFor(5 * 60000);
  assert.equal(await page.isVisible('#reminder-dialog'), false);
  await page.clock.runFor(6 * 60000);
  await visible(page, '#reminder-dialog');
  await page.click('#reminder-done');
  assert.ok((await state(page)).routineLog['2026-12-25']['r-music']);
  assert.deepEqual(errors, []);
});

test('two tabs: a caregiver sends a reminder to the open My Day screen', async (browser) => {
  const { page, context } = await start(browser);
  const caregiver = await context.newPage();
  await caregiver.goto(PAGE);
  await caregiver.clock.install({ time: new Date('2026-12-25T13:00:00') });
  await caregiver.reload();
  await dismissReminder(caregiver);
  await unlock(caregiver);
  await caregiver.click('button[aria-label="Remind: Phone call with Marko"]');
  await visible(page, '#reminder-dialog');
  assert.equal(await page.textContent('#reminder-title'), 'Phone call with Marko');
  await page.click('#reminder-done');
  await caregiver.locator('#activity-list', { hasText: 'Elena marked “Phone call with Marko” as done' }).waitFor();
});

/* ---------- Family and caregivers ---------- */

test('today: mark done, record medicine, home message', async (browser) => {
  const { page } = await start(browser);
  await unlock(page);
  await page.click('button[aria-label="Mark done: Lunch"]');
  await page.locator('.page-summary', { hasText: '4 of 9 activities are done' }).waitFor();
  await page.click('button[aria-label="Missed: Vitamin D, 12:45 pm"]');
  await page.locator('#attention-list', { hasText: 'Missed today: Vitamin D at 12:45 pm' }).waitFor();
  await page.click('button[aria-label="Clear: Vitamin D, 12:45 pm"]');
  await toast(page, 'Record cleared');
  await page.fill('#message-text', '  ');
  await page.click('#message-form [type="submit"]');
  assert.equal(await page.textContent('#message-text-error'), 'Write a message first.');
  await page.fill('#message-text', 'See you soon, Marko');
  await page.click('#message-form [type="submit"]');
  await page.click('.care-exit');
  await visible(page, '[data-view="home"]');
  assert.equal(await page.textContent('#home-message-text'), 'See you soon, Marko');
  await unlock(page);
  await page.click('#message-remove-button');
  await page.click('.care-exit');
  await visible(page, '[data-view="home"]');
  assert.equal(await page.isVisible('#home-message'), false);
});

test('routine: validation, add, search, filters, edit, delete', async (browser) => {
  const { page, errors } = await start(browser);
  await unlock(page, 'routine');
  await page.click('#add-routine-button');
  await page.selectOption('#routine-repeat', 'weekly');
  await page.click('#routine-dialog [type="submit"]');
  assert.equal(await page.locator('#routine-dialog .field-error:visible').count(), 3);
  await page.fill('#routine-title', 'Feed the cat');
  await page.fill('#routine-time', '17:00');
  await page.check('#routine-days input[value="6"]'); // Saturday
  await page.click('#routine-dialog [type="submit"]');
  await toast(page, 'Activity saved');
  assert.equal(await page.locator('#routine-list .record').count(), 11);
  await page.fill('#routine-search', 'CAT');
  await page.locator('#routine-count', { hasText: 'Showing 1 of 11' }).waitFor();
  await page.selectOption('#routine-day-filter', 'today');
  await visible(page, '#routine-list .empty');
  await page.selectOption('#routine-day-filter', 'tomorrow');
  await page.click('#routine-list button:has-text("Edit")');
  assert.ok(await page.isChecked('#routine-days input[value="6"]'));
  await page.fill('#routine-title', 'Feed the cat and dog');
  await page.click('#routine-dialog [type="submit"]');
  await page.locator('#routine-list', { hasText: 'cat and dog' }).waitFor();
  await page.click('#routine-list button:has-text("Edit")');
  await page.click('#routine-dialog button:has-text("Delete")');
  await page.click('#confirm-yes');
  await toast(page, 'Activity deleted');
  assert.equal((await state(page)).routines.length, 10);
  await page.fill('#routine-search', '');
  await page.selectOption('#routine-day-filter', '');
  await page.selectOption('#routine-category-filter', 'meal');
  await page.locator('#routine-count', { hasText: 'Showing 3 of 10' }).waitFor();
  assert.deepEqual(errors, []);
});

test('medication: tabs with keyboard, add with two times, history', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'medication');
  await page.click('#add-medication-button');
  await page.fill('#medication-name', 'Eye drops');
  await page.fill('#medication-dose', '1 drop');
  await page.click('#add-time-button');
  await page.click('#medication-dialog [type="submit"]');
  await visible(page, '#medication-times-error:has-text("Fill in every time")');
  await page.fill('#medication-times input >> nth=1', '20:00');
  await page.click('#medication-dialog [type="submit"]');
  await toast(page, 'Medicine saved');
  await page.click('#tab-doses');
  await page.keyboard.press('ArrowRight');
  await page.locator('#medication-list', { hasText: 'at 8:00 am and 8:00 pm' }).waitFor();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('.history-table tbody tr').count(), 5);
  assert.equal(await page.locator('.history-table tr:has-text("Vitamin D, 7:00") .badge[data-status="missed"]').count(), 1);
  assert.equal(await page.locator('.history-table tr:has-text("Eye drops, 8:00 pm") .badge[data-status="none"]').count(), 6);
});

test('memory book: photo is resized, wrong file is refused, search and type', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'memories');
  await page.click('#add-memory-button');
  await page.setInputFiles('#memory-photo', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await visible(page, '#memory-photo-error:has-text("Choose an image")');
  const png = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 2000, height: 1000 });
    canvas.getContext('2d').fillRect(0, 0, 2000, 1000);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.setInputFiles('#memory-photo', { name: 'photo.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await visible(page, '#memory-dialog .photo-field img');
  await page.click('#memory-dialog [type="submit"]');
  assert.equal(await page.locator('#memory-dialog .field-error:visible').count(), 3);
  await page.fill('#memory-title', 'Lena');
  await page.fill('#memory-relationship', 'Your neighbour');
  await page.fill('#memory-description', 'She lives next door.');
  await page.click('#memory-dialog [type="submit"]');
  await toast(page, 'Memory saved');
  const { photo } = (await state(page)).memories.at(-1);
  const width = await page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i.width; }, photo);
  assert.equal(width, 800);
  await page.fill('#memory-search', 'cherry');
  await page.locator('#memory-count', { hasText: 'Showing 1 of 7' }).waitFor();
  await page.selectOption('#memory-type-filter', 'person');
  await visible(page, '#memory-list .empty');
});

test('journal: one entry a day, charts, filter', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'journal');
  assert.equal(await page.locator('#sleep-chart .plot-mark').count(), 13);
  await page.click('#add-journal-button');
  await page.click('#journal-dialog [type="submit"]');
  assert.equal(await page.locator('#journal-dialog .field-error:visible').count(), 3);
  await page.check('#journal-moods input[value="4"]');
  await page.check('#journal-appetites input[value="3"]');
  await page.fill('#journal-sleep', '7.5');
  await page.fill('#journal-date', '2026-12-24');
  await page.click('#journal-dialog [type="submit"]');
  await visible(page, '#journal-date-error:has-text("already has an entry")');
  await page.fill('#journal-date', '2026-12-25');
  await page.click('#journal-dialog [type="submit"]');
  await toast(page, 'Entry saved');
  assert.equal(await page.locator('#sleep-chart .plot-mark').count(), 14);
  await page.selectOption('#journal-mood-filter', 'low');
  await page.locator('#journal-count', { hasText: 'Showing 1 of 14' }).waitFor();
});

test('contacts: phone check, only one contact is first', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'contacts');
  await page.click('#add-contact-button');
  await page.fill('#contact-name', 'Nina');
  await page.fill('#contact-relationship', 'Your neighbour');
  await page.fill('#contact-phone', 'abc');
  await page.click('#contact-dialog [type="submit"]');
  await visible(page, '#contact-phone-error:has-text("Enter a phone number")');
  await page.fill('#contact-phone', '+1 202 555 0199');
  await page.check('#contact-dialog [name="isFirst"]');
  await page.click('#contact-dialog [type="submit"]');
  await toast(page, 'Contact saved');
  const first = (await state(page)).contacts.filter((contact) => contact.isFirst).map((contact) => contact.name);
  assert.deepEqual(first, ['Nina']);
  assert.match(await page.textContent('#contact-list li >> nth=0'), /Nina/);
});

test('settings: save, new PIN, backup, restore, wrong file, erase', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'settings');
  await page.fill('#profile-emergency', '');
  await page.click('#profile-form [type="submit"]');
  await visible(page, '#profile-emergency-error');
  await page.fill('#profile-emergency', '911');
  await page.selectOption('#profile-time-format', '24');
  await page.click('#profile-form [type="submit"]');
  await toast(page, 'Settings saved');

  await page.fill('#new-pin', '9876');
  await page.fill('#new-pin-repeat', '9876');
  await page.click('#pin-change-form [type="submit"]');
  await toast(page, 'PIN changed');

  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export-button')]);
  const file = path.join(os.tmpdir(), `everydayable-${process.pid}.json`);
  await download.saveAs(file);
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).settings.pin, null);

  await page.fill('#profile-name', 'Changed');
  await page.click('#profile-form [type="submit"]');
  await page.setInputFiles('#import-file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
  await toast(page, 'not an EveryDayAble backup');
  await page.setInputFiles('#import-file', file);
  await page.click('#confirm-yes');
  await toast(page, 'Backup restored');
  assert.equal(await page.inputValue('#profile-name'), 'Elena');
  fs.unlinkSync(file);

  await page.click('.care-exit');
  await visible(page, '[data-view="home"]');
  assert.equal(await page.textContent('#home-time'), '13:00');
  await page.click('#open-caregiver-button');
  await page.fill('#pin-input', '1234');
  await page.keyboard.press('Enter');
  await visible(page, '#pin-input-error:has-text("not right")');
  await page.fill('#pin-input', '9876');
  await page.keyboard.press('Enter');
  await visible(page, '[data-view="care/today"]');
  await page.click('#care-nav a[href="#/care/settings"]');
  await page.click('#erase-button');
  await page.click('#confirm-yes');
  await visible(page, '[data-view="welcome"]');
  assert.equal(await state(page), null);
});

/* ---------- Memory games ---------- */

const openGame = async (page, game) => {
  await page.click('.tile[href="#/games"]');
  await page.click(`#game-list a[href="#/games/${game}"]`);
  await visible(page, `[data-view="games/${game}"]`);
};
const feedback = (page, text) => page.locator('.game-feedback', { hasText: text }).waitFor({ timeout: 4000 });
const gamesOf = async (page) => (await state(page)).games;

/** Turns every card once to learn the pictures: { apple: [0, 4], … } */
async function learnCards(page) {
  const places = {};
  const count = await page.locator('.flip-card').count();
  for (let index = 0; index < count; index += 1) {
    const card = page.locator('.flip-card').nth(index);
    await card.click();
    const name = (await card.getAttribute('aria-label')).replace(/^Card \d+: |, .*$/g, '');
    (places[name] ??= []).push(index);
  }
  return places;
}

test('matching: different cards turn back, help, all pairs, progress, play again', async (browser) => {
  const { page, errors } = await start(browser);
  await openGame(page, 'matching');
  assert.equal(await page.locator('.flip-card').count(), 6);
  assert.equal(await page.locator('.flip-card .object').count(), 0, 'hidden pictures are not in the page');
  assert.deepEqual(await gamesOf(page), {}, 'opening a game is not an attempt');
  const places = await learnCards(page);
  await page.clock.runFor(3000);
  const found = await page.locator('.flip-card.is-found').count();
  assert.equal(await page.locator('.flip-card.is-up').count() - found, 0);
  if (found < 6) {
    await page.click('#game-help');
    assert.equal(await page.locator('.flip-card.is-marked').count(), 2);
  }
  for (const [first, second] of Object.values(places)) {
    if (await page.locator('.flip-card').nth(first).evaluate((card) => card.classList.contains('is-found'))) continue;
    await page.locator('.flip-card').nth(first).click();
    await page.locator('.flip-card').nth(second).click();
    await feedback(page, 'You found a pair!');
  }
  await visible(page, '#game-done:has-text("You found all 3 pairs.")');
  assert.deepEqual((await gamesOf(page)).matching, { attempts: 1, completed: 1, found: 3 });
  await page.click('#game-done button');
  await hidden(page, '#game-done');
  assert.equal(await page.locator('.flip-card.is-up').count(), 0);
  await page.click('.button-back');
  await visible(page, '#game-progress:has-text("Played once, finished once. 3 pairs found.")');
  await page.reload();
  await visible(page, '#game-progress:has-text("You have finished 1 game.")');
  assert.deepEqual(errors, []);
});

test('matching with the keyboard only', async (browser) => {
  const { page } = await start(browser);
  await openGame(page, 'matching');
  await page.locator('.flip-card').first().focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await feedback(page, /found a pair|These two are different/);
  assert.match(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), /^Card 2: /);
});

test('picture: covers itself, wrong choice is gentle, look again, finish', async (browser) => {
  const { page, errors } = await start(browser);
  await openGame(page, 'picture');
  const names = (await page.locator('#picture .shelf').getAttribute('aria-label')).replace('On the shelf: ', '').split(', ');
  assert.equal(names.length, 3);
  await page.clock.runFor(13000);
  await visible(page, '#picture-choices');
  assert.equal(await page.locator('#picture').count(), 0);
  const labels = await page.locator('.object-choice > span:first-of-type').allTextContents();
  assert.equal(labels.length, 6);
  const other = labels.find((label) => !names.includes(label.toLowerCase()));
  await page.click(`.object-choice:has-text("${other}")`);
  await feedback(page, 'That is all right');
  await page.click('#picture-again');
  await visible(page, '#picture');
  await page.click('#picture-ready');
  assert.equal(await page.locator('.object-choice.is-aside').count(), 1, 'earlier choices are kept');
  for (const name of names) await page.locator('.object-choice', { has: page.getByText(name[0].toUpperCase() + name.slice(1), { exact: true }) }).click();
  await visible(page, '#game-done:has-text("You remembered all 3 things.")');
  assert.deepEqual((await gamesOf(page)).picture, { attempts: 1, completed: 1, found: 3 });
  assert.deepEqual(errors, []);
});

test('faces: hint, wrong name, all people, and a caregiver photo joins the game', async (browser) => {
  const { page, errors } = await start(browser);
  await openGame(page, 'faces');
  await page.click('#level-picker button:has-text("Medium")');
  const relations = Object.fromEntries((await state(page)).memories.map((memory) => [memory.photo, memory.title]));
  await page.click('#faces-ready');
  await page.click('#face-hint');
  await visible(page, '.face-hint:has-text("Your")');
  for (let question = 0; question < 4; question += 1) {
    const right = relations[await page.getAttribute('.face-photo', 'src')];
    if (question === 0) {
      const names = await page.locator('.face-name').allTextContents();
      assert.equal(names.length, 3);
      await page.click(`.face-name:has-text("${names.find((name) => name !== right)}")`);
      await feedback(page, 'Here is a hint');
      await visible(page, `.face-hint:has-text("begins with ${right[0]}")`);
    }
    await page.click(`.face-name:has-text("${right}")`);
    await feedback(page, `Yes, this is ${right}`);
    await page.keyboard.press('Enter'); // "Next photo" already has the focus
  }
  await visible(page, '#game-done:has-text("You named all 4 people.")');
  assert.deepEqual((await gamesOf(page)).faces, { attempts: 1, completed: 1, found: 4 });

  await page.click('#game-done a');
  await unlock(page, 'memories');
  await page.click('#add-memory-button');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  await page.setInputFiles('#memory-photo', { name: 'lena.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await visible(page, '#memory-dialog .photo-field img');
  await page.fill('#memory-title', 'Lena');
  await page.fill('#memory-relationship', 'Your friend');
  await page.fill('#memory-description', 'Lena sings in the choir.');
  await page.click('#memory-dialog [type="submit"]');
  await page.click('.care-exit');
  await openGame(page, 'faces');
  await page.click('#level-picker button:has-text("Advanced")');
  await visible(page, '#faces-intro li:has-text("Lena")');
  assert.deepEqual(errors, []);
});

test('faces without photos explains what to do', async (browser) => {
  const { page } = await start(browser);
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('everydayable.state'));
    saved.memories = [];
    localStorage.setItem('everydayable.state', JSON.stringify(saved));
  });
  await page.reload();
  await dismissReminder(page);
  await openGame(page, 'faces');
  await visible(page, '.empty:has-text("needs photos of two people")');
});

test('differences: same place, help, both sides work, finish on every level', async (browser) => {
  const { page, errors } = await start(browser);
  await openGame(page, 'differences');
  const place = (side, index) => page.locator('#difference-pair .shelf').nth(side).locator('button').nth(index);
  const nameOf = async (side, index) => (await place(side, index).getAttribute('aria-label')).replace(/^.*?: /, '');
  for (const [level, places, count] of [['Easy', 6, 2], ['Medium', 9, 3], ['Advanced', 12, 4]]) {
    await page.click(`#level-picker button:has-text("${level}")`);
    await page.locator('.game-feedback', { hasText: `There are ${count} differences.` }).waitFor();
    const different = [];
    for (let index = 0; index < places; index += 1) {
      if (await nameOf(0, index) !== await nameOf(1, index)) different.push(index);
    }
    assert.equal(different.length, count);
    const same = Array.from({ length: places }, (_, index) => index).find((index) => !different.includes(index));
    await place(0, same).click();
    await feedback(page, 'Keep looking');
    await page.click('#game-help');
    assert.equal(await page.locator('.difference-place.is-marked').count(), 2);
    for (const [turn, index] of different.entries()) await place(turn % 2, index).click();
    await visible(page, `#game-done:has-text("You found all ${count} differences.")`);
  }
  assert.deepEqual((await gamesOf(page)).differences, { attempts: 3, completed: 3, found: 9 });
  assert.equal((await state(page)).settings.gameLevel, 'advanced');
  assert.deepEqual(errors, []);
});

test('games: sound is optional, instructions can be heard, a caregiver sees finished games', async (browser) => {
  const { page } = await start(browser);
  await page.evaluate(() => {
    window.notes = 0;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function create() { window.notes += 1; return original.call(this); };
    window.spoken = [];
    speechSynthesis.speak = (speech) => window.spoken.push(speech.text);
  });
  const finish = async () => {
    await page.click('#restart-game');
    for (let turn = 0; turn < 2; turn += 1) {
      await page.click('#game-help');
      await page.locator('.difference-place.is-marked').first().click();
    }
    await visible(page, '#game-done');
  };
  await openGame(page, 'differences');
  await page.click('.game-tools button:has-text("Listen")');
  assert.match((await page.evaluate(() => window.spoken))[0], /almost the same/);
  await finish();
  assert.equal(await page.evaluate(() => window.notes), 0);
  await page.click('.button-back');
  await visible(page, '[data-view="games"]');
  await page.check('#game-sound-switch');
  await page.click('#game-list a[href="#/games/differences"]');
  await visible(page, '[data-view="games/differences"]');
  await finish();
  assert.equal(await page.evaluate(() => window.notes), 4);
  await unlock(page);
  await visible(page, '#activity-list:has-text("Elena finished the game “Find the difference”")');
});

/* ---------- Layout and accessibility ---------- */

const PERSON = ['home', 'day', 'people', 'medicine', 'help', 'ask', 'privacy',
  'games', 'games/matching', 'games/picture', 'games/faces', 'games/differences'];
const CARE = ['today', 'routine', 'medication', 'memories', 'journal', 'contacts', 'settings'];

/** Finds sideways scrolling and touch areas that are smaller than 44 pixels. */
const layoutProblems = (page) => page.evaluate(() => {
  const problems = [];
  const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (extra > 0) problems.push(`scrolls sideways by ${extra}px`);
  document.querySelectorAll('button, a.button, .tile, summary, select, .care-nav-list a').forEach((element) => {
    const box = element.getBoundingClientRect();
    if (box.width === 0) return;
    if (box.height < 43.5 || box.width < 43.5) problems.push(`small: ${element.textContent.trim().slice(0, 20)} ${Math.round(box.width)}x${Math.round(box.height)}`);
    const isScrollable = element.closest('.table-scroll, .tabs');
    if (!isScrollable && (box.left < -1 || box.right > innerWidth + 1)) problems.push(`outside: ${element.textContent.trim().slice(0, 20)}`);
  });
  return problems;
});

[1920, 1440, 1366, 768, 390, 375, 320].forEach((width) => {
  test(`layout at ${width} pixels: no sideways scrolling, buttons large enough`, async (browser) => {
    const problems = [];
    const { page, context } = await start(browser, { sample: false, viewport: { width, height: 800 } });
    const collect = async (name) => (await layoutProblems(page)).forEach((problem) => problems.push(`${width} ${name}: ${problem}`));
    await page.click('#start-setup-button');
    await collect('welcome');
    await page.click('#cancel-setup-button');
    await page.click('#load-sample-button');
    await visible(page, '#reminder-dialog');
    await collect('reminder');
    await page.click('#reminder-later');
    for (const size of ['normal', 'large', 'largest']) {
      for (const name of PERSON) {
        await open(page, `#/${name}`);
        await visible(page, `[data-view="${name}"]`);
        await collect(`${name} ${size}`);
      }
      await page.click('#text-size-button');
    }
    await unlock(page);
    for (const name of CARE) {
      await open(page, `#/care/${name}`);
      await visible(page, `[data-view="care/${name}"]`);
      await collect(name);
      const add = page.locator(`[data-view="care/${name}"] .page-head .button`);
      if (await add.count()) {
        await add.click();
        await collect(`${name} dialog`);
        await page.click('dialog[open] button:has-text("Cancel")');
      }
    }
    await context.close();
    assert.deepEqual(problems, []);
  });
});

test('phone menu opens, closes with Escape and after choosing a page', async (browser) => {
  const { page } = await start(browser, { viewport: { width: 375, height: 812 } });
  await unlock(page);
  assert.equal(await page.isVisible('#care-nav'), false);
  await page.click('#care-menu-button');
  await visible(page, '#care-nav');
  await page.keyboard.press('Escape');
  await hidden(page, '#care-nav');
  await page.click('#care-menu-button');
  await page.click('#care-nav a[href="#/care/journal"]');
  await visible(page, '[data-view="care/journal"]');
  assert.equal(await page.isVisible('#care-nav'), false);
});

test('HTML of every screen: unique ids, labels, names, references and icons', async (browser) => {
  const { page } = await start(browser);
  const problems = [];
  const collect = async (name) => {
    const found = await page.evaluate(async () => {
      const list = [];
      const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
      ids.filter((id, index) => ids.indexOf(id) !== index).forEach((id) => list.push(`double id ${id}`));
      document.querySelectorAll('[for], [aria-describedby], [aria-controls], section[aria-labelledby], dialog[open]').forEach((element) => {
        ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls'].forEach((attribute) => {
          (element.getAttribute(attribute) ?? '').split(' ').filter(Boolean).forEach((id) => {
            if (!ids.includes(id) && !(element.matches('dialog') && !element.open)) list.push(`${attribute} points to missing ${id}`);
          });
        });
      });
      for (const use of document.querySelectorAll('use')) {
        const [file, id] = use.getAttribute('href').split('#');
        window.sprites ??= {};
        window.sprites[file] ??= await (await fetch(file)).text();
        if (!window.sprites[file].includes(`id="${id}"`)) list.push(`missing icon ${id}`);
      }
      document.querySelectorAll('input, select, textarea').forEach((input) => {
        if (!input.labels?.length && !input.getAttribute('aria-label')) list.push(`no label: ${input.id || input.name}`);
      });
      document.querySelectorAll('button, a').forEach((element) => {
        if (!element.textContent.trim() && !element.getAttribute('aria-label')) list.push(`no name: ${element.outerHTML}`);
      });
      return list;
    });
    found.forEach((problem) => problems.push(`${name}: ${problem}`));
  };
  for (const name of PERSON) {
    await open(page, `#/${name}`);
    await visible(page, `[data-view="${name}"]`);
    await collect(name);
  }
  await unlock(page);
  for (const name of CARE) {
    await open(page, `#/care/${name}`);
    await visible(page, `[data-view="care/${name}"]`);
    await collect(name);
    const add = page.locator('.page-head .button');
    if (await add.count()) {
      await add.click();
      await page.click('dialog[open] [type="submit"]'); // also checks the error messages
      await collect(`${name} dialog`);
      await page.click('dialog[open] button:has-text("Cancel")');
    }
  }
  assert.deepEqual(problems, []);
});

test('changing the screen moves the focus to the heading and sets the title', async (browser) => {
  const { page } = await start(browser);
  await page.click('.tile[href="#/day"]');
  await visible(page, '[data-view="day"]');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'My day');
  assert.equal(await page.title(), 'My day | EveryDayAble');
  await page.goBack();
  await visible(page, '[data-view="home"]');
});

test('closing a dialog gives the focus back, and the caregiver pages lock after leaving', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'contacts');
  await page.click('#add-contact-button');
  await page.keyboard.press('Escape');
  await hidden(page, '#contact-dialog');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'add-contact-button');
  await page.click('.care-exit');
  await visible(page, '[data-view="home"]');
  await page.goBack();
  await visible(page, '#pin-dialog');
});

test('full storage: the change is refused, a message appears and the dialog stays open', async (browser) => {
  const { page } = await start(browser);
  await unlock(page, 'contacts');
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); }; });
  await page.click('#add-contact-button');
  await page.fill('#contact-name', 'Nina');
  await page.fill('#contact-relationship', 'Your neighbour');
  await page.fill('#contact-phone', '112');
  await page.click('#contact-dialog [type="submit"]');
  await toast(page, 'Not saved');
  assert.equal(await page.isVisible('#contact-dialog'), true);
  assert.equal(await page.locator('#contact-list li').count(), 3);
});

/* ---------- Run ---------- */

/** Each worker has its own browser and takes the next test until none is left. */
async function work(queue, results) {
  const browser = await chromium.launch();
  while (queue.length > 0) {
    const { name, run } = queue.shift();
    try {
      await run(browser);
      results.push(true);
      console.log(`ok      ${name}`);
    } catch (error) {
      results.push(false);
      console.log(`FAILED  ${name}\n        ${error.message.split('\n').slice(0, 25).join('\n        ')}`);
    }
    await Promise.all(browser.contexts().map((context) => context.close()));
  }
  await browser.close();
}

const results = [];
const queue = [...tests];
const workers = Math.max(1, Math.min(4, os.cpus().length));
await Promise.all(Array.from({ length: workers }, () => work(queue, results)));
const passed = results.filter(Boolean).length;
console.log(`\n${passed} of ${tests.length} browser tests passed`);
await server?.close();
process.exit(passed === tests.length ? 0 : 1);
