import { useStore } from '../context/StoreContext.jsx';
import { useUi } from '../context/UiContext.jsx';
import * as dates from '../lib/dates.js';
import { Button } from './Button.jsx';

/** Buttons with which a caregiver records a dose, or clears the record. */
export function DoseButtons({ dose, dateKey, status }) {
  const { state, setDose } = useStore();
  const { toast } = useUi();
  const isRecorded = Boolean(state.medicationLog[dateKey]?.[dose.key]);
  const name = `${dose.medication.name}, ${dates.formatTime(dose.time, state.settings.timeFormat)}`;

  function record(newStatus) {
    if (setDose(dose, dateKey, newStatus, 'caregiver')) toast(newStatus ? `Recorded as ${newStatus}` : 'Record cleared');
  }

  if (isRecorded) {
    return <Button variant="quiet" size="small" label={`Clear: ${name}`} onClick={() => record(null)}>Clear</Button>;
  }
  return (
    <>
      <Button size="small" label={`Taken: ${name}`} onClick={() => record('taken')}>Taken</Button>
      {status !== 'missed' && (
        <Button variant="quiet" size="small" label={`Missed: ${name}`} onClick={() => record('missed')}>Missed</Button>
      )}
    </>
  );
}
