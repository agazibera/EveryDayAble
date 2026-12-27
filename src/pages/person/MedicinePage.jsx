import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PersonPage } from '../../components/Page.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';
import { useNow } from '../../hooks/useNow.js';
import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';
import { contactsInOrder } from '../../lib/state.js';
import { momentToTime } from '../../lib/text.js';
import { CallDialog } from './CallDialog.jsx';
import { DayItem } from './DayItem.jsx';

const LABELS = { taken: 'Taken', missed: 'Missed', due: 'Not yet confirmed', upcoming: '' };

/** Medicine of today. The texts help to avoid taking something twice. */
export function MedicinePage() {
  const { state, getState, setDose } = useStore();
  const { toast, confirm } = useUi();
  const now = useNow();
  const [calling, setCalling] = useState(null);
  const today = dates.toDateKey(now);
  const doses = schedule.dosesFor(state, today);
  const [helper] = contactsInOrder(state);
  const { timeFormat } = state.settings;

  async function confirmDose(dose) {
    const isTaken = await confirm({
      title: 'Did you take it?', text: `${dose.medication.name}, ${dose.medication.dose}`,
      yes: 'Yes, I took it', no: 'Not yet'
    });
    if (!isTaken) return;
    // Check again: a caregiver may have recorded it while the question was open.
    const moment = new Date();
    const dateKey = dates.toDateKey(moment);
    if (schedule.doseStatus(getState(), dose, dateKey, moment) !== 'due') return;
    if (setDose(dose, dateKey, 'taken', 'person')) toast('Saved. You took your medicine.');
  }

  function describe({ key, medication }, status) {
    if (status === 'taken') {
      return `You took this at ${momentToTime(state.medicationLog[today][key].at, timeFormat)}. Do not take it again.`;
    }
    if (status === 'missed') return `This was missed. Do not take it now. Ask ${helper?.name ?? 'your family'} first.`;
    const details = [medication.dose, medication.purpose, medication.instructions].filter(Boolean).join('. ');
    return status === 'upcoming' ? `Later today. ${details}` : details;
  }

  return (
    <PersonPage name="medicine" title="My medicine" lead="This is your medicine for today.">
      <ul className="day-list" id="medicine-list">
        {doses.map((dose) => {
          const status = schedule.doseStatus(state, dose, today, now);
          return (
            <DayItem key={dose.key} status={status} icon="pill" title={dose.medication.name} text={describe(dose, status)}
              time={[dates.formatTime(dose.time, timeFormat), LABELS[status]].filter(Boolean).join(', ')}>
              {status === 'due' && (
                <Button variant="primary" icon="check" label={`I have taken this: ${dose.medication.name}`} onClick={() => confirmDose(dose)}>
                  I have taken this
                </Button>
              )}
              {status === 'missed' && helper && (
                <Button variant="primary" icon="phone" onClick={() => setCalling(helper)}>Call {helper.name}</Button>
              )}
            </DayItem>
          );
        })}
        {doses.length === 0 && <EmptyState icon="pill" title="No medicine today">There is no medicine in your plan.</EmptyState>}
      </ul>
      <CallDialog contact={calling} onClose={() => setCalling(null)} />
    </PersonPage>
  );
}
