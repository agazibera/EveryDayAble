import { useRef } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { playSound } from '../lib/sound.js';
import { recordGame } from '../lib/state.js';

/**
 * Saves the progress of one round. A round counts as an attempt after the
 * first move, so only looking at a game changes nothing.
 */
export function useGameProgress(gameId) {
  const { update, state } = useStore();
  const hasStarted = useRef(false);

  function record(change) {
    const attempts = hasStarted.current ? 0 : 1;
    hasStarted.current = true;
    update((draft) => recordGame(draft, gameId, { attempts, ...change }));
  }

  /** The first move. Later moves do not need to be saved. */
  function start() {
    if (!hasStarted.current) record({});
  }

  /** A pair, object, face or difference was found. */
  function find(isLast) {
    record({ found: 1, completed: isLast ? 1 : 0 });
    if (state.settings.gameSound) playSound();
  }

  return { start, find };
}
