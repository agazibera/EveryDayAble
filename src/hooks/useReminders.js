import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';
import { config } from '../lib/config.js';
import { findDueReminder, findNudgedItem, reminderId } from '../lib/reminders.js';
import { playSound } from '../lib/sound.js';

// Kept outside the component, so the list survives a visit to the caregiver pages.
const shown = new Set();
const snoozed = new Map();

/**
 * Returns the reminder that should be on the screen, or null.
 * A page can only do this while it is open, so the device should stay on.
 */
export function useReminders() {
  const { state, getState, update } = useStore();
  const [item, setItem] = useState(null);

  // Checks after every change of the data and then every few seconds.
  useEffect(() => {
    function check() {
      if (document.querySelector('dialog[open]')) return;
      const current = getState();
      const now = new Date();
      const nudged = findNudgedItem(current, now);
      if (current.nudge) update((draft) => { draft.nudge = null; });
      const next = nudged ?? findDueReminder(current, now, shown, snoozed);
      if (!next) return;
      shown.add(reminderId(next, now));
      snoozed.delete(reminderId(next, now));
      setItem(next);
      if (current.settings.sound) playSound();
    }
    const first = setTimeout(check, 0);
    const timer = setInterval(check, config.tickSeconds * 1000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [state, getState, update]);

  function snooze() {
    snoozed.set(reminderId(item, new Date()), Date.now() + config.snoozeMinutes * 60 * 1000);
    setItem(null);
  }

  return { item, snooze, close: () => setItem(null) };
}
