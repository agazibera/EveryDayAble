import { useEffect, useRef } from 'react';
import { stopSpeaking } from '../lib/sound.js';

/**
 * React changes the page without loading a new one, so three things that the
 * browser normally does must be done here: title, scroll position and focus.
 */
export function useScreenChange(pathname) {
  const isFirstScreen = useRef(true);

  useEffect(() => {
    const heading = document.querySelector('h1');
    stopSpeaking();
    document.title = pathname === '/welcome' ? 'EveryDayAble' : `${heading?.textContent} | EveryDayAble`;
    if (isFirstScreen.current) {
      isFirstScreen.current = false;
      return;
    }
    window.scrollTo(0, 0);
    // Screen readers announce the new screen when its heading gets the focus.
    if (!document.querySelector('dialog[open]')) heading?.focus({ preventScroll: true });
  }, [pathname]);
}
