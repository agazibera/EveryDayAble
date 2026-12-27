import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Checkbox, OptionGroup, SelectField, TextField } from '../../components/fields.jsx';
import { CaregiverPage } from '../../components/Page.jsx';
import { Record } from '../../components/Record.jsx';
import { RecordDialog } from '../../components/RecordDialog.jsx';
import { SearchField } from '../../components/SearchField.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useNow } from '../../hooks/useNow.js';
import { config } from '../../lib/config.js';
import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';
import { matches } from '../../lib/text.js';
import * as validators from '../../lib/validators.js';

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
const DAY_OPTIONS = WEEK_ORDER.map((day) => [day, config.weekdays[day]]);
const REPEAT_OPTIONS = { daily: 'Every day', weekly: 'On certain days', once: 'Only once' };
const CATEGORY_OPTIONS = Object.fromEntries(
  Object.entries(config.categories).map(([value, { label }]) => [value, label])
);

function describeRepeat(routine) {
  if (routine.repeat === 'once') return `only on ${dates.shortDate(dates.fromDateKey(routine.date))}`;
  if (routine.repeat === 'weekly') {
    return WEEK_ORDER.filter((day) => routine.days.includes(day)).map((day) => config.weekdays[day]).join(', ');
  }
  return 'every day';
}

export function RoutinePage() {
  const { state } = useStore();
  const today = dates.toDateKey(useNow());
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [day, setDay] = useState('');
  const [edited, setEdited] = useState(null); // null: dialog closed, {}: new activity

  const dateKey = day === 'tomorrow' ? dates.addDays(today, 1) : today;
  const visible = state.routines
    .filter((routine) => matches(query, routine.title, routine.steps)
      && (!category || routine.category === category)
      && (!day || schedule.occursOn(routine, dateKey)))
    .sort((a, b) => a.time.localeCompare(b.time));
  const total = state.routines.length;

  return (
    <CaregiverPage name="routine" title="Routine" summary="Meals, care, walks and appointments shown in My day."
      action={<Button id="add-routine-button" variant="primary" icon="plus" onClick={() => setEdited({})}>Add activity</Button>}>
      <div className="filter-bar">
        <SearchField id="routine-search" value={query} onChange={setQuery} placeholder="Name or instruction" />
        <SelectField id="routine-category-filter" label="Type" options={{ '': 'All types', ...CATEGORY_OPTIONS }}
          value={category} onChange={(event) => setCategory(event.target.value)} />
        <SelectField id="routine-day-filter" label="Day" options={{ '': 'All days', today: 'Today', tomorrow: 'Tomorrow' }}
          value={day} onChange={(event) => setDay(event.target.value)} />
      </div>
      <p className="result-count" id="routine-count" role="status">{total > 0 && `Showing ${visible.length} of ${total}`}</p>
      <ul className="record-list" id="routine-list">
        {visible.map((routine) => (
          <Record key={routine.id} icon={config.categories[routine.category].icon} title={routine.title}
            text={`${dates.formatTime(routine.time, state.settings.timeFormat)}, ${describeRepeat(routine)}`}
            note={`${CATEGORY_OPTIONS[routine.category]}${routine.reminder ? ', with reminder' : ''}`}>
            <Button size="small" icon="pencil" label={`Edit: ${routine.title}`} onClick={() => setEdited(routine)}>Edit</Button>
          </Record>
        ))}
        {visible.length === 0 && (total > 0
          ? <EmptyState icon="search" title="No activity found">Try another word or change the filters.</EmptyState>
          : <EmptyState icon="calendar-check" title="No activities yet">Start with something simple, such as breakfast.</EmptyState>)}
      </ul>
      <RecordDialog id="routine-dialog" collection="routines" noun="activity" record={edited} onClose={() => setEdited(null)}
        defaults={{ title: '', time: '', category: 'meal', repeat: 'daily', days: [], date: today, steps: '', reminder: true }}
        validate={validators.routine}
        prepare={(values) => ({ ...values, date: values.repeat === 'once' ? values.date : '' })}
        renderFields={(form) => <RoutineFields form={form} />} />
    </CaregiverPage>
  );
}

function RoutineFields({ form }) {
  const { days, repeat } = form.values;
  const toggleDay = (day) =>
    form.setValue('days', days.includes(day) ? days.filter((other) => other !== day) : [...days, day]);

  return (
    <>
      <div className="form-grid">
        <TextField id="routine-title" label="Name" maxLength={60} autoComplete="off" {...form.field('title')} />
        <TextField id="routine-time" label="Time" type="time" {...form.field('time')} />
        <SelectField id="routine-category" label="Type" options={CATEGORY_OPTIONS} {...form.field('category')} />
        <SelectField id="routine-repeat" label="Repeats" options={REPEAT_OPTIONS} {...form.field('repeat')} />
      </div>
      {repeat === 'weekly' && (
        <OptionGroup id="routine-days" legend="Days" type="checkbox" options={DAY_OPTIONS}
          isChecked={(day) => days.includes(day)} onSelect={toggleDay} error={form.errors.days} />
      )}
      {repeat === 'once' && <TextField id="routine-date" label="Date" type="date" {...form.field('date')} />}
      <TextField as="textarea" id="routine-steps" label="Simple steps" rows={4} maxLength={400}
        hint="One short step on each line." {...form.field('steps')} />
      <Checkbox id="routine-reminder" {...form.checkbox('reminder')}>Show a reminder at this time</Checkbox>
    </>
  );
}
