/**
 * games.js – the rules of the memory games, in plain JavaScript.
 *
 * The functions create a new round or calculate the next step. They know
 * nothing about React, so they can be tested on their own. "random" can be
 * replaced in a test, to get the same round every time.
 */

export const gameInfo = Object.freeze({
  matching: {
    title: 'Memory matching',
    description: 'Turn the cards and find two that are the same.',
    instructions: 'Choose two cards. If the pictures are the same, you have found a pair. Take all the time you need.',
    found: ['pair', 'pairs']
  },
  picture: {
    title: 'Remember the picture',
    description: 'Look at a shelf, then choose what you saw.',
    instructions: 'Look at the things on the shelf. Then choose the things that you remember. You can look again at any time.',
    found: ['thing', 'things']
  },
  faces: {
    title: 'Familiar faces',
    description: 'See the people you know, and find their names.',
    instructions: 'First look at the photos and the names. Then choose the right name for each photo.',
    found: ['face', 'faces']
  },
  differences: {
    title: 'Find the difference',
    description: 'Compare two shelves and find what has changed.',
    instructions: 'The two pictures are almost the same. Press the places where something is different.',
    found: ['difference', 'differences']
  }
});

/** Every number that depends on the difficulty, in one place. */
export const levels = Object.freeze({
  easy: {
    label: 'Easy', pairs: 3, objects: 3, lookSeconds: 12, people: 3, names: 2, showRelationship: true,
    places: 6, differences: 2, useColours: false
  },
  medium: {
    label: 'Medium', pairs: 6, objects: 4, lookSeconds: 10, people: 4, names: 3, showRelationship: false,
    places: 9, differences: 3, useColours: true
  },
  advanced: {
    label: 'Advanced', pairs: 8, objects: 6, lookSeconds: 10, people: 6, names: 4, showRelationship: false,
    places: 12, differences: 4, useColours: true
  }
});

/** Drawings in assets/objects.svg. "colour" is a second colour for that object. */
export const objects = Object.freeze({
  apple: { name: 'Apple', colour: '#6f9a2f' },
  pear: { name: 'Pear' },
  lemon: { name: 'Lemon' },
  cherries: { name: 'Cherries' },
  cup: { name: 'Cup', colour: '#2f5f8a' },
  key: { name: 'Key' },
  clock: { name: 'Clock', colour: '#c0392b' },
  book: { name: 'Book', colour: '#e08a1e' },
  umbrella: { name: 'Umbrella', colour: '#e0a21e' },
  glasses: { name: 'Glasses' },
  hat: { name: 'Hat', colour: '#2f5f8a' },
  ball: { name: 'Ball', colour: '#c0392b' },
  flower: { name: 'Flower', colour: '#e0a21e' },
  house: { name: 'House', colour: '#2f5f8a' },
  cat: { name: 'Cat' },
  dog: { name: 'Dog' },
  bird: { name: 'Bird', colour: '#c0392b' },
  fish: { name: 'Fish', colour: '#2f5f8a' }
});

const objectIds = Object.keys(objects);

/** Mixes a copy of the list (Fisher-Yates: swap each item with a random one). */
export function shuffle(items, random = Math.random) {
  const mixed = [...items];
  for (let index = mixed.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
  }
  return mixed;
}

/* ---------- Memory matching ---------- */

/** cards: all cards, open: keys of cards that are face up now, found: objects of found pairs */
export function createMatching(level, random) {
  const chosen = shuffle(objectIds, random).slice(0, level.pairs);
  const cards = chosen.flatMap((object) => [{ key: `${object}-1`, object }, { key: `${object}-2`, object }]);
  return { cards: shuffle(cards, random), open: [], found: [] };
}

/** Turns one card and returns the new game. A third card closes the first two. */
export function turnCard(game, key) {
  const objectOf = (cardKey) => game.cards.find((card) => card.key === cardKey).object;
  if (game.open.includes(key) || game.found.includes(objectOf(key))) return game;

  const open = game.open.length === 2 ? [key] : [...game.open, key];
  if (open.length === 2 && objectOf(open[0]) === objectOf(open[1])) {
    return { ...game, open: [], found: [...game.found, objectOf(key)] };
  }
  return { ...game, open };
}

/* ---------- Remember the picture ---------- */

/** shown: objects in the picture, choices: the same objects mixed with as many others */
export function createPicture(level, random) {
  const chosen = shuffle(objectIds, random).slice(0, level.objects * 2);
  return { shown: chosen.slice(0, level.objects), choices: shuffle(chosen, random) };
}

/* ---------- Familiar faces ---------- */

/** People from the memory book with a photo. The same name is used only once. */
export function peopleForGame(memories) {
  return memories.filter((memory, index) => memory.type === 'person' && memory.photo
    && memories.findIndex((other) =>
      other.type === 'person' && other.photo && other.title === memory.title) === index);
}

/** One question for each person: { person, names } – the right name is one of the names. */
export function createFaceQuestions(people, level, random) {
  return shuffle(people, random).slice(0, level.people).map((person) => {
    const others = people.filter((other) => other.id !== person.id).map((other) => other.title);
    return { person, names: shuffle([person.title, ...shuffle(others, random).slice(0, level.names - 1)], random) };
  });
}

/* ---------- Find the difference ---------- */

/**
 * Two shelves with the same places: { left, right, different }.
 * A place is { object, colour } or null when it is empty. "different" holds
 * the numbers of the places that are not the same.
 */
export function createDifferences(level, random) {
  const mixed = shuffle(objectIds, random);
  const left = mixed.slice(0, level.places).map((object) => ({ object }));
  const spare = mixed.slice(level.places);
  const different = shuffle(left.map((_, index) => index), random).slice(0, level.differences).sort((a, b) => a - b);

  // The kinds of change take turns, so every picture has some variety.
  const right = left.map((item, index) => {
    const position = different.indexOf(index);
    if (position === -1) return item;
    if (position % 3 === 0) return { object: spare.pop() };
    if (position % 3 === 2 && level.useColours && objects[item.object].colour) {
      return { object: item.object, colour: objects[item.object].colour };
    }
    return null;
  });
  return { left, right, different };
}
