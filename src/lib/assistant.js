/**
 * assistant.js – answers simple questions.
 *
 * This is a rule-based assistant, not an online AI: it looks for known words in
 * the question and builds the answer from the saved data. Nothing is sent to
 * the internet, and it never gives medical advice.
 */
import * as dates from './dates.js';
import * as schedule from './schedule.js';

const listWords = (words) => words.length < 2
  ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;

const has = (question, ...patterns) => patterns.some((pattern) => pattern.test(question));

function answerNext({ state, now }) {
  const time = (routine) => dates.formatTime(routine.time, state.settings.timeFormat);
  const { current, next } = schedule.currentAndNext(state, now);
  const parts = [];
  if (current) parts.push(`Now it is time for: ${current.title}.`);
  if (next) parts.push(`${current ? 'After that' : 'Next'}: ${next.title}, at ${time(next)}.`);
  if (parts.length === 0) parts.push('Nothing more is planned for today. You can rest.');
  return { text: parts.join(' '), link: { to: '/day', label: 'Open My day' } };
}

function answerToday({ state, now }) {
  const names = schedule.routinesFor(state, dates.toDateKey(now)).map((routine) => routine.title);
  return {
    text: names.length ? `Today you have: ${listWords(names)}.` : 'Nothing is planned for today.',
    link: { to: '/day', label: 'Open My day' }
  };
}

function answerMedicine({ state, now }) {
  const today = dates.toDateKey(now);
  const link = { to: '/medicine', label: 'Open My medicine' };
  const doses = schedule.dosesFor(state, today)
    .map((dose) => ({ ...dose, status: schedule.doseStatus(state, dose, today, now) }));
  const describe = (dose) =>
    `${dose.medication.name} at ${dates.formatTime(dose.time, state.settings.timeFormat)}`;
  const having = (status) => doses.filter((dose) => dose.status === status).map(describe);

  if (doses.length === 0) return { text: 'You have no medicine in your plan today.', link };
  const parts = [];
  if (having('due').length) parts.push(`Not yet confirmed: ${listWords(having('due'))}.`);
  if (having('taken').length) parts.push(`Already taken: ${listWords(having('taken'))}.`);
  if (having('upcoming').length) parts.push(`Later today: ${listWords(having('upcoming'))}.`);
  if (having('missed').length) {
    parts.push(`Missed: ${listWords(having('missed'))}. Please ask your family before you take it.`);
  }
  return { text: parts.join(' '), link };
}

/** Finds people, places and contacts whose name or relationship is in the question. */
function findPerson(question, state) {
  const mentions = (record) => {
    const relation = (record.relationship ?? '').toLowerCase().replace(/^your\s+/, '');
    const names = (record.title ?? record.name).toLowerCase().split(/\s+/).filter((word) => word.length > 2);
    const words = question.split(/[^\p{L}\p{N}]+/u);
    return names.some((name) => words.includes(name)) || (relation && question.includes(relation));
  };
  return { memory: state.memories.find(mentions), contact: state.contacts.find(mentions) };
}

/**
 * The rules are checked from top to bottom, so urgent questions come first.
 * test: does the rule fit?  reply: build the answer.
 */
const rules = [
  {
    test: (q) => has(q, /\b(help|emergency|lost|scared|afraid|pain|hurts?|fell|fallen|unwell|sick|ill|alone)\b/),
    reply: () => ({
      text: 'You are not alone. You can call someone now. Choose a person you trust.',
      link: { to: '/help', label: 'Get help' }
    })
  },
  {
    test: (q) => has(q, /\b(medicines?|medications?|pills?|tablets?|dose)\b/),
    reply: answerMedicine
  },
  {
    test: (q) => has(q, /\b(games?|play|bored)\b/),
    reply: () => ({ text: 'You can play a memory game. There is no hurry and no score.', link: { to: '/games', label: 'Open Memory games' } })
  },
  {
    test: (q) => has(q, /\b(weather|rain|raining|cold|warm|umbrella|jacket|coat)\b/),
    reply: ({ weather }) => ({
      text: weather
        ? `Outside it is ${weather.temperature} degrees. ${weather.label}.`
        : 'I do not have the weather right now. You can look out of the window.'
    })
  },
  {
    test: (q) => has(q, /\bnext\b/, /\bnow\b/, /should i do/, /what.*do i do/) && !has(q, /\btime\b/),
    reply: answerNext
  },
  {
    test: (q) => has(q, /\b(plans?|planned|schedule|routine|doing today|happening|appointments?)\b/),
    reply: answerToday
  },
  {
    test: (q) => has(q, /where am i/, /\b(live|address)\b/, /my home/),
    reply: ({ state }) => {
      const place = [state.profile.address, state.profile.town].filter(Boolean).join(', ');
      return {
        text: place
          ? `Your home is at ${place}. If you are outside and not sure where you are, call someone.`
          : 'Your address is not saved yet. If you are not sure where you are, call someone.',
        link: { to: '/help', label: 'Get help' }
      };
    }
  },
  {
    test: (q) => has(q, /who am i/, /my name/),
    reply: ({ state }) => ({ text: `You are ${state.profile.name}.` })
  },
  {
    test: (q) => has(q, /\btime\b/, /o.?clock/),
    reply: ({ state, now }) => {
      const time = dates.toTime(dates.nowMinutes(now));
      return { text: `It is ${dates.formatTime(time, state.settings.timeFormat)}, in the ${dates.partOfDay(now)}.`
        .replace('in the night', 'at night') };
    }
  },
  {
    test: (q) => has(q, /\b(day|date|today|month|year)\b/),
    reply: ({ now }) => ({ text: `Today is ${dates.weekday(now)}, ${dates.longDate(now)}.` })
  },
  {
    test: (q, state) => {
      const found = findPerson(q, state);
      return Boolean(found.memory || found.contact);
    },
    reply: ({ question, state }) => {
      const { memory, contact } = findPerson(question, state);
      const wantsCall = has(question, /\b(call|phone|ring|speak|talk)\b/);
      if (contact && (wantsCall || !memory)) {
        return {
          text: `${contact.name}: ${contact.relationship}. You can call from the help page.`,
          link: { to: '/help', label: `Call ${contact.name}` }
        };
      }
      if (!memory) return null;
      const relation = memory.relationship ? `${memory.title}: ${memory.relationship}.` : `${memory.title}.`;
      return {
        text: `${relation} ${memory.description}`,
        link: { to: '/people', label: 'Open My people' }
      };
    }
  },
  {
    test: (q) => has(q, /\b(call|phone|contacts?)\b/),
    reply: () => ({ text: 'You can call your family from here.', link: { to: '/help', label: 'Get help' } })
  },
  {
    test: (q) => has(q, /\b(photos?|pictures?|family|people|memor(y|ies))\b/),
    reply: () => ({ text: 'Your photos and stories are in My people.', link: { to: '/people', label: 'Open My people' } })
  },
  {
    test: (q) => has(q, /\b(hello|hi|good (morning|afternoon|evening))\b/),
    reply: ({ state }) => ({ text: `Hello ${state.profile.name}. What would you like to know?` })
  },
  {
    test: (q) => has(q, /\b(thanks?|thank you)\b/),
    reply: () => ({ text: 'You are welcome.' })
  }
];

const fallback = {
  text: 'I do not know the answer to that. Try one of the questions below, or call someone you trust.',
  link: { to: '/help', label: 'Get help' }
};

/** Main function: question in, { text, link } out. */
export function answer(rawQuestion, state, now = new Date(), weather = null) {
  const question = rawQuestion.toLowerCase().trim();
  const rule = rules.find((item) => item.test(question, state));
  return rule?.reply({ question, state, now, weather }) ?? fallback;
}

export const suggestions = [
  'What day is it?', 'What happens next?', 'Is it time for my medicine?', 'What is the weather?'
];
