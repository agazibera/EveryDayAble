/**
 * UiContext.jsx – short messages (toast) and yes/no questions (confirm) for
 * every component. Example:
 *   const { toast, confirm } = useUi();
 *   if (await confirm({ title: 'Delete?', text: '…', yes: 'Delete' })) toast('Deleted');
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { Icon } from '../components/Icon.jsx';

const UiContext = createContext(null);
export const useUi = () => useContext(UiContext);

export function UiProvider({ children }) {
  const [message, setMessage] = useState(null);   // { text, type }
  const [question, setQuestion] = useState(null); // options of confirm + resolve

  const toast = useCallback((text, type = 'success') => setMessage({ text, type }), []);

  /** Returns a Promise. It is finished when the user answers. */
  const confirm = useCallback((options) => new Promise((resolve) => {
    setQuestion({ ...options, resolve });
  }), []);

  function answer(isYes) {
    question?.resolve(isYes);
    setQuestion(null);
  }

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  return (
    <UiContext value={value}>
      {children}
      <Dialog id="confirm-dialog" isOpen={question !== null} onClose={() => answer(false)}
        aria-labelledby="confirm-title" aria-describedby="confirm-text">
        <h2 id="confirm-title">{question?.title}</h2>
        <p id="confirm-text">{question?.text}</p>
        <div className="button-row">
          <Button id="confirm-yes" variant={question?.isDanger ? 'danger' : 'primary'} onClick={() => answer(true)}>
            {question?.yes}
          </Button>
          <Button id="confirm-no" variant="secondary" onClick={() => answer(false)}>{question?.no ?? 'Cancel'}</Button>
        </div>
      </Dialog>
      <Toast message={message} onDone={() => setMessage(null)} />
    </UiContext>
  );
}

function Toast({ message, onDone }) {
  const region = useRef(null);

  useEffect(() => {
    if (!message) return undefined;
    // Hiding and showing puts the message above a dialog that was opened later.
    region.current.hidePopover();
    region.current.showPopover();
    const timer = setTimeout(onDone, message.type === 'error' ? 8000 : 4000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new message restarts the timer
  }, [message]);

  return (
    <div className="toast-region" role="status" popover="manual" ref={region}>
      {message && (
        <p className={`toast toast-${message.type}`}>
          <Icon name={message.type === 'error' ? 'circle-alert' : 'check'} />{message.text}
        </p>
      )}
    </div>
  );
}
