/**
 * StoreContext.jsx – gives every component the app data and the functions to
 * change it. After each change the data is saved in localStorage, and React
 * draws the components that use it again.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { config } from '../lib/config.js';
import {
  eraseSavedState, createEmptyState, loadState, markRoutine, putRecord, recordDose, saveState
} from '../lib/state.js';
import { useUi } from './UiContext.jsx';

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

export function StoreProvider({ children }) {
  const { toast } = useUi();
  const [loaded] = useState(loadState);
  const [state, setState] = useState(loaded.state);
  // The newest state, also for code that runs later (timers, after "await").
  const latest = useRef(loaded.state);

  const actions = useMemo(() => {
    function show(nextState) {
      latest.current = nextState;
      setState(nextState);
    }

    /** Saves first. If that fails, the app keeps the old, correct state. */
    function replace(nextState) {
      try {
        saveState(nextState);
      } catch (error) {
        console.error('Could not save:', error);
        toast('Not saved. The storage of this browser is full or blocked. Try removing some photos.', 'error');
        return false;
      }
      show(nextState);
      return true;
    }

    /**
     * Changes a copy of the state. Returns true when the change was saved.
     * Example: update((draft) => { draft.profile.name = 'Elena'; });
     */
    function update(change) {
      const draft = structuredClone(latest.current);
      change(draft);
      return replace(draft);
    }

    return {
      replace,
      update,
      getState: () => latest.current,
      reload: () => show(loadState().state),
      erase: () => { eraseSavedState(); show(createEmptyState()); },
      saveRecord: (collection, record, afterSave) => update((draft) => {
        const id = putRecord(draft, collection, record);
        afterSave?.(draft, id);
      }),
      removeRecord: (collection, id) => update((draft) => {
        draft[collection] = draft[collection].filter((item) => item.id !== id);
      }),
      setRoutineDone: (routine, dateKey, done, by) =>
        update((draft) => markRoutine(draft, routine, dateKey, done, by)),
      setDose: (dose, dateKey, status, by) =>
        update((draft) => recordDose(draft, dose, dateKey, status, by))
    };
  }, [toast]);

  useEffect(() => {
    if (loaded.error) toast(loaded.error, 'error');
  }, [loaded, toast]);

  // Another tab changed the data: read it again. This lets a caregiver use one
  // tab while the person's screen is open in another.
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === config.storageKey || event.key === null) actions.reload();
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [actions]);

  const value = useMemo(() => ({ state, ...actions }), [state, actions]);
  return <StoreContext value={value}>{children}</StoreContext>;
}
