import { useNavigate } from 'react-router';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Icon } from '../../components/Icon.jsx';
import { SpeakButton } from '../../components/SpeakButton.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';
import { useReminders } from '../../hooks/useReminders.js';
import { config } from '../../lib/config.js';
import * as dates from '../../lib/dates.js';
import { splitSteps } from '../../lib/text.js';

/** Opens by itself when it is time for an activity or a medicine. */
export function ReminderDialog() {
  const { item, snooze, close } = useReminders();
  return (
    <Dialog id="reminder-dialog" className="dialog-person" isOpen={item !== null} onClose={close} aria-labelledby="reminder-title">
      {item && <Reminder item={item} onSnooze={snooze} onClose={close} />}
    </Dialog>
  );
}

function Reminder({ item, onSnooze, onClose }) {
  const { setRoutineDone } = useStore();
  const { toast } = useUi();
  const navigate = useNavigate();
  const isDose = item.kind === 'dose';
  const text = isDose
    ? [item.record.dose, item.record.instructions].filter(Boolean).join('. ')
    : splitSteps(item.record.steps)[0];

  function handleDone() {
    onClose();
    if (isDose) navigate('/medicine');
    else if (setRoutineDone(item.record, dates.toDateKey(new Date()), true, 'person')) toast('Well done');
  }

  function handleLater() {
    onSnooze();
    toast(`I will remind you in ${config.snoozeMinutes} minutes`);
  }

  return (
    <>
      <span className="reminder-icon"><Icon name={item.icon} /></span>
      <p>It is time for</p>
      <h2 id="reminder-title">{item.title}</h2>
      <p id="reminder-text">{text}</p>
      <div className="button-stack">
        <Button id="reminder-done" variant="primary" size="large" onClick={handleDone}>
          {isDose ? 'Open my medicine' : 'I have done this'}
        </Button>
        <Button id="reminder-later" size="large" onClick={handleLater}>Remind me in {config.snoozeMinutes} minutes</Button>
        <SpeakButton text={`It is time for ${item.title}. ${text ?? ''}`} />
      </div>
    </>
  );
}
