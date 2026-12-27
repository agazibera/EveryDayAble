import { Button } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';
import * as dates from '../../lib/dates.js';

/** One large card for an activity or a medicine. children: its button. */
export function DayItem({ status, icon, time, title, text, steps = [], children }) {
  return (
    <li className="day-item" data-status={status}>
      <span className="day-icon"><Icon name={icon} /></span>
      <div className="day-main">
        <p className="day-time">{time}</p>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {steps.length > 0 && (
          <details>
            <summary>Show me how</summary>
            <ol>{steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          </details>
        )}
      </div>
      {children && <div className="day-action">{children}</div>}
    </li>
  );
}

/** "I have done this", or "Undo" when the activity is already done. */
export function DoneButton({ routine, isDone }) {
  const { setRoutineDone } = useStore();
  const { toast } = useUi();

  function handleClick() {
    if (setRoutineDone(routine, dates.toDateKey(new Date()), !isDone, 'person')) toast(isDone ? 'Changed back' : 'Well done');
  }

  const text = isDone ? 'Undo' : 'I have done this';
  return (
    <Button variant={isDone ? 'quiet' : 'primary'} icon={isDone ? undefined : 'check'} label={`${text}: ${routine.title}`} onClick={handleClick}>
      {text}
    </Button>
  );
}
