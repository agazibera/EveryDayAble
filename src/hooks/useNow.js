import { useEffect, useState } from 'react';
import { config } from '../lib/config.js';

/** The current time. The component is drawn again when the minute changes. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow((previous) => {
        const next = new Date();
        const isSameMinute = Math.floor(next / 60000) === Math.floor(previous / 60000);
        return isSameMinute ? previous : next; // the same object: React does nothing
      });
    }, config.tickSeconds * 1000);
    return () => clearInterval(timer);
  }, []);

  return now;
}
