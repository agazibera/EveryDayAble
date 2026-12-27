import { useState } from 'react';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { OptionGroup, SelectField, TextField } from '../../components/fields.jsx';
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
import { JournalChart } from './JournalChart.jsx';

const MOOD_GROUPS = { low: [1, 2], okay: [3], good: [4, 5] };
const MOOD_FILTERS = { '': 'All moods', low: 'Low or very low', okay: 'Okay', good: 'Good or very good' };
// Object keys are always text, but the averages need numbers.
const numberOptions = (options) => Object.entries(options).map(([value, label]) => [Number(value), label]);

/** The app only shows changes; it never explains them medically. */
function describeTrends(journal, today) {
  const sleep = schedule.compareWeeks(journal, 'sleep', today);
  const mood = schedule.compareWeeks(journal, 'mood', today);
  if (sleep.recent === null) return 'Add an entry to see how the days compare.';

  let text = `Average sleep in the last 7 days: ${sleep.recent.toFixed(1)} hours`;
  if (sleep.change !== null && Math.abs(sleep.change) >= 0.5) {
    text += `, ${Math.abs(sleep.change).toFixed(1)} ${sleep.change < 0 ? 'less' : 'more'} than the week before`;
  }
  if (mood.change !== null && Math.abs(mood.change) >= 0.5) {
    text += `. Mood was ${mood.change < 0 ? 'lower' : 'higher'} than the week before`;
  }
  return `${text}.`;
}

const describeEntry = (entry) => [
  `${entry.sleep} hours of sleep`, config.appetites[entry.appetite].toLowerCase(),
  `written by ${entry.author}`, entry.activities && `activities: ${entry.activities}`
].filter(Boolean).join(', ');

export function JournalPage() {
  const { state } = useStore();
  const { journal } = state;
  const today = dates.toDateKey(useNow());
  const [query, setQuery] = useState('');
  const [mood, setMood] = useState('');
  const [edited, setEdited] = useState(null); // null: dialog closed, {}: new entry

  const visible = journal
    .filter((entry) => (!mood || MOOD_GROUPS[mood].includes(entry.mood))
      && matches(query, entry.notes, entry.activities, entry.author))
    .sort((a, b) => b.date.localeCompare(a.date));

  function validate(values) {
    const otherDates = journal.filter((entry) => entry.id !== values.id).map((entry) => entry.date);
    return validators.journal(values, today, otherDates);
  }

  return (
    <CaregiverPage name="journal" title="Journal" summary="Notes to share with family or a doctor. They are not a diagnosis."
      action={<Button id="add-journal-button" variant="primary" icon="plus" onClick={() => setEdited({})}>Add entry</Button>}>
      <section className="trends" aria-labelledby="trends-title">
        <h2 id="trends-title">Last 14 days</h2>
        <p>{describeTrends(journal, today)}</p>
        <div className="trend-grid">
          <JournalChart id="mood-chart" title="Mood" type="dots" field="mood" journal={journal} today={today} min={0.5} max={5.5}
            ticks={[[1, 'Very low'], [3, 'Okay'], [5, 'Very good']]} describe={(value) => config.moods[value]} />
          <JournalChart id="sleep-chart" title="Sleep, in hours" type="bars" field="sleep" journal={journal} today={today} min={0} max={12}
            ticks={[[0, '0'], [4, '4'], [8, '8'], [12, '12']]} describe={(value) => `${value} hours`} />
        </div>
      </section>
      <div className="filter-bar">
        <SearchField id="journal-search" value={query} onChange={setQuery} placeholder="Notes, activities or author" />
        <SelectField id="journal-mood-filter" label="Mood" options={MOOD_FILTERS} value={mood} onChange={(event) => setMood(event.target.value)} />
      </div>
      <p className="result-count" id="journal-count" role="status">
        {journal.length > 0 && `Showing ${visible.length} of ${journal.length}`}
      </p>
      <ul className="record-list" id="journal-list">
        {visible.map((entry) => {
          const day = dates.shortDate(dates.fromDateKey(entry.date));
          return (
            <Record key={entry.id} icon="notebook-pen" title={day} text={entry.notes || 'No observations written.'} note={describeEntry(entry)}>
              <Badge status={`mood-${entry.mood}`}>{config.moods[entry.mood]}</Badge>
              <Button size="small" icon="pencil" label={`Edit: ${day}`} onClick={() => setEdited(entry)}>Edit</Button>
            </Record>
          );
        })}
        {visible.length === 0 && (journal.length > 0
          ? <EmptyState icon="search" title="No entry found">Try another word or mood.</EmptyState>
          : <EmptyState icon="notebook-pen" title="No entries yet">A few words each evening are enough.</EmptyState>)}
      </ul>
      <RecordDialog id="journal-dialog" collection="journal" noun="entry" record={edited} onClose={() => setEdited(null)}
        defaults={{
          date: today, mood: 0, sleep: '', appetite: 0, activities: '', notes: '', author: state.consent.confirmedBy
        }}
        validate={validate}
        prepare={(values) => ({ ...values, sleep: values.sleep === '' ? '' : Number(values.sleep) })}
        renderFields={(form) => <JournalFields form={form} />} />
    </CaregiverPage>
  );
}

function JournalFields({ form }) {
  return (
    <>
      <div className="form-grid">
        <TextField id="journal-date" label="Date" type="date" {...form.field('date')} />
        <TextField id="journal-author" label="Written by" maxLength={40} autoComplete="off" {...form.field('author')} />
      </div>
      <OptionGroup id="journal-moods" legend="Mood" type="radio" options={numberOptions(config.moods)}
        isChecked={(value) => form.values.mood === value} onSelect={(value) => form.setValue('mood', value)} error={form.errors.mood} />
      <OptionGroup id="journal-appetites" legend="Appetite" type="radio" options={numberOptions(config.appetites)}
        isChecked={(value) => form.values.appetite === value} onSelect={(value) => form.setValue('appetite', value)} error={form.errors.appetite} />
      <div className="form-grid">
        <TextField id="journal-sleep" label="Hours of sleep" type="number" min="0" max="24" step="0.5" inputMode="decimal" {...form.field('sleep')} />
        <TextField id="journal-activities" label="Activities" maxLength={100} autoComplete="off" placeholder="Walk, music" {...form.field('activities')} />
      </div>
      <TextField as="textarea" id="journal-notes" label="Observations" rows={3} maxLength={500} {...form.field('notes')} />
    </>
  );
}
