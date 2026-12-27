import { useLayoutEffect, useRef } from 'react';
import { stopSpeaking } from '../lib/sound.js';

/**
 * The <dialog> element of the browser, controlled by React. showModal() keeps
 * the focus inside, closes with Escape and gives the focus back afterwards.
 */
export function Dialog({ isOpen, onClose, className = '', children, ...props }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function handleClose() {
    stopSpeaking();
    onClose();
  }

  return (
    <dialog className={`dialog ${className}`} ref={ref} onClose={handleClose} {...props}>
      {isOpen && children}
    </dialog>
  );
}
