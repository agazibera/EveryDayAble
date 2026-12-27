import { useState } from 'react';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { DoseButtons } from '../../components/DoseButtons.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Checkbox, TextField } from '../../components/fields.jsx';
import { CaregiverPage } from '../../components/Page.jsx';
import { Record } from '../../components/Record.jsx';
import { RecordDialog } from '../../components/RecordDialog.jsx';
import { Tabs } from '../../components/Tabs.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useNow } from '../../hooks/useNow.js';
import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';
import { momentToTime } from '../../lib/text.js';
import * as validators from '../../lib/validators.js';

export function MedicationPage() {
  const { state } = useStore();
  const now = useNow();
  const [edited, setEdited] = useState(null); // null: dialog closed, {}: new medicine

  const tabs = [
    { id: 'doses', label: 'Today', content: <TodayDoses state={state} now={now} /> },
    { id: 'medicines', label: 'Medicines', content: <MedicineList state={state} onEdit={setEdited} /> },
    { id: 'history', label: 'Last 7 days', content: <History state={state} now={now} /> }
  ];

  return (
    <CaregiverPage name="medication" title="Medication"
      summary="A reminder and a record. Always follow the advice of the doctor or pharmacist."
      action={<Button id="add-medication-button" variant="primary" icon="plus" onClick={() => setEdited({})}>Add medicine</Button>}>
      <Tabs label="Medication" tabs={tabs} />
      <RecordDialog id="medication-dialog" collection="medications" noun="medicine" record={edited} onClose={() => setEdited(null)}
        defaults={{
          name: '', dose: '', purpose: '', instructions: '', times: ['08:00'], reminder: true, startDate: dates.toDateKey(now)
        }}
        validate={validators.medication}
        prepare={(values) => ({ ...values, times: [...values.times].sort() })}
        renderFields={(form) => <MedicationFields form={form} />} />
    </CaregiverPage>
  );
}

const NoMedicine = () => <EmptyState icon="pill" title="No medicine yet">Add the first one with “Add medicine”.</EmptyState>;

function TodayDoses({ state, now }) {
  const today = dates.toDateKey(now);
  const { timeFormat } = state.settings;
  const doses = schedule.dosesFor(state, today);

  return (
    <ul className="record-list" id="dose-list">
      {doses.map((dose) => {
        const status = schedule.doseStatus(state, dose, today, now);
        const entry = state.medicationLog[today]?.[dose.key];
        const author = entry?.by === 'person' ? state.profile.name : 'a caregiver';
        return (
          <Record key={dose.key} icon="pill" title={dose.medication.name} status={status}
            text={`${dates.formatTime(dose.time, timeFormat)}, ${dose.medication.dose}`}
            note={entry && `Recorded at ${momentToTime(entry.at, timeFormat)} by ${author}`}>
            <Badge status={status} />
            <DoseButtons dose={dose} dateKey={today} status={status} />
          </Record>
        );
      })}
      {doses.length === 0 && <NoMedicine />}
    </ul>
  );
}

function MedicineList({ state, onEdit }) {
  return (
    <ul className="record-list" id="medication-list">
      {state.medications.map((medication) => (
        <Record key={medication.id} icon="pill" title={medication.name}
          text={`${medication.dose}, at ${medication.times.map((time) => dates.formatTime(time, state.settings.timeFormat)).join(' and ')}`}
          note={[medication.purpose, medication.instructions].filter(Boolean).join('. ')}>
          <Button size="small" icon="pencil" label={`Edit: ${medication.name}`} onClick={() => onEdit(medication)}>Edit</Button>
        </Record>
      ))}
      {state.medications.length === 0 && <NoMedicine />}
    </ul>
  );
}

const SHORT_LABELS = { due: 'Open' };

/** A table with one row for each dose and one column for each day. */
function History({ state, now }) {
  const today = dates.toDateKey(now);
  const doses = schedule.dosesFor(state, today);
  const days = Array.from({ length: 7 }, (_, index) => dates.addDays(today, -index)); // newest first
  if (doses.length === 0) return <p>The record appears here after you add a medicine.</p>;

  const statusOn = (dose, day) =>
    (dose.medication.startDate <= day ? schedule.doseStatus(state, dose, day, now) : 'none');

  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Medicine record of the last 7 days">
      <table className="history-table">
        <thead>
          <tr>
            <th scope="col">Medicine</th>
            {days.map((day) => <th key={day} scope="col">{day === today ? 'Today' : dates.shortDate(dates.fromDateKey(day))}</th>)}
          </tr>
        </thead>
        <tbody>
          {doses.map((dose) => (
            <tr key={dose.key}>
              <th scope="row">{dose.medication.name}, {dates.formatTime(dose.time, state.settings.timeFormat)}</th>
              {days.map((day) => {
                const status = statusOn(dose, day);
                return <td key={day}><Badge status={status}>{SHORT_LABELS[status]}</Badge></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MedicationFields({ form }) {
  const { times } = form.values;
  const { times: error } = form.errors;
  const changeTime = (index, time) => form.setValue('times', times.map((old, i) => (i === index ? time : old)));
  const removeTime = (index) => form.setValue('times', times.filter((_, i) => i !== index));

  return (
    <>
      <div className="form-grid">
        <TextField id="medication-name" label="Name" maxLength={60} autoComplete="off" {...form.field('name')} />
        <TextField id="medication-dose" label="Amount" maxLength={60} autoComplete="off" placeholder="1 white tablet" {...form.field('dose')} />
      </div>
      <fieldset className="field">
        <legend>Times</legend>
        <div className="time-list" id="medication-times">
          {times.map((time, index) => (
            <div className="time-row" key={index}>
              <input type="time" aria-label={`Time ${index + 1}`} value={time} aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'medication-times-error' : undefined}
                onChange={(event) => changeTime(index, event.target.value)} />
              {times.length > 1 && <Button variant="quiet" size="small" onClick={() => removeTime(index)}>Remove</Button>}
            </div>
          ))}
        </div>
        <Button id="add-time-button" size="small" icon="plus" onClick={() => form.setValue('times', [...times, ''])}>Add another time</Button>
        {error && <p className="field-error" id="medication-times-error">{error}</p>}
      </fieldset>
      <TextField id="medication-purpose" label="What is it for?" maxLength={80} autoComplete="off"
        placeholder="For your blood pressure" {...form.field('purpose')} />
      <TextField id="medication-instructions" label="How to take it" maxLength={120} autoComplete="off"
        placeholder="Take it with a glass of water." {...form.field('instructions')} />
      <Checkbox id="medication-reminder" {...form.checkbox('reminder')}>Show a reminder at these times</Checkbox>
    </>
  );
}
