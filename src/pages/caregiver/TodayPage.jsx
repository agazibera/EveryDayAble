import { Link } from 'react-router';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { DoseButtons } from '../../components/DoseButtons.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { TextField } from '../../components/fields.jsx';
import { Form } from '../../components/Form.jsx';
import { CaregiverPage } from '../../components/Page.jsx';
import { Record } from '../../components/Record.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useNow } from '../../hooks/useNow.js';
import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';
import { momentToTime } from '../../lib/text.js';

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

function summarise(state, timeline) {
  const routines = timeline.filter((item) => item.kind === 'routine');
  const doses = timeline.filter((item) => item.kind === 'dose');
  const count = (items, status) => items.filter((item) => item.status === status).length;
  const parts = [];
  if (!state.settings.shareActivity) parts.push(`${state.profile.name} keeps daily activities private.`);
  else if (routines.length > 0) {
    parts.push(`${count(routines, 'done')} of ${plural(routines.length, 'activity is', 'activities are')} done.`);
  }
  if (doses.length > 0) parts.push(`${count(doses, 'taken')} of ${plural(doses.length, 'medicine is', 'medicines are')} taken.`);
  return parts.join(' ') || 'Start by adding an activity in Routine.';
}

/** Things a caregiver should look at. An empty list means all is well. */
function findAttention(state, timeline, today) {
  const missed = timeline.filter((item) => item.kind === 'dose' && item.status === 'missed')
    .map((item) => `${item.title} at ${dates.formatTime(item.time, state.settings.timeFormat)}`);
  return [
    missed.length > 0 && { text: `Missed today: ${missed.join(', ')}.`, to: '/care/medication', label: 'Open medication' },
    state.contacts.length === 0
      && { text: 'Nobody can be called from Get help yet.', to: '/care/contacts', label: 'Add a contact' },
    !state.journal.some((entry) => entry.date === today)
      && { text: 'There is no journal entry for today.', to: '/care/journal', label: 'Open journal' }
  ].filter(Boolean);
}

export function TodayPage() {
  const { state } = useStore();
  const now = useNow();
  const today = dates.toDateKey(now);
  const timeline = schedule.timelineFor(state, today, now);
  const attention = findAttention(state, timeline, today);

  return (
    <CaregiverPage name="today" title={`${state.profile.name}, ${dates.shortDate(now)}`} summary={summarise(state, timeline)}>
      {attention.length > 0 && (
        <ul className="attention-list" id="attention-list" aria-label="Needs attention">
          {attention.map(({ text, to, label }) => <li key={to}>{text} <Link to={to}>{label}</Link></li>)}
        </ul>
      )}
      <div className="today-layout">
        <section aria-labelledby="timeline-title">
          <h2 id="timeline-title">Schedule</h2>
          <ol className="timeline" id="care-timeline">
            {timeline.map((item) => <TimelineItem key={item.key} item={item} today={today} />)}
            {timeline.length === 0 && (
              <EmptyState icon="calendar-check" title="Nothing planned today">Add activities in Routine and medicine in Medication.</EmptyState>
            )}
          </ol>
        </section>
        <div className="today-side">
          <MessageForm />
          <ActivityLog activity={state.activity} today={today} timeFormat={state.settings.timeFormat} />
        </div>
      </div>
    </CaregiverPage>
  );
}

function TimelineItem({ item, today }) {
  const { state, update, setRoutineDone } = useStore();
  const { toast } = useUi();
  const isRoutine = item.kind === 'routine';
  const isPrivate = isRoutine && !state.settings.shareActivity;
  const isDone = item.status === 'done';
  const status = isPrivate ? 'private' : item.status;
  const canRemind = isPrivate || ['now', 'later', 'earlier', 'due'].includes(item.status);

  /** The My Day screen shows it, also when it is open in another tab. */
  function remindNow() {
    const isSaved = update((draft) => { draft.nudge = { key: item.key, at: new Date().toISOString() }; });
    if (isSaved) toast('Reminder sent to the My Day screen on this device');
  }

  return (
    <Record icon={item.icon} title={item.title} text={dates.formatTime(item.time, state.settings.timeFormat)} status={status}>
      <Badge status={status} />
      {!isRoutine && (
        <DoseButtons dose={{ key: item.key, time: item.time, medication: item.record }} dateKey={today} status={item.status} />
      )}
      {isRoutine && !isPrivate && (
        <Button size="small" variant={isDone ? 'quiet' : 'secondary'} label={`${isDone ? 'Undo' : 'Mark done'}: ${item.title}`}
          onClick={() => setRoutineDone(item.record, today, !isDone, 'caregiver')}>
          {isDone ? 'Undo' : 'Mark done'}
        </Button>
      )}
      {canRemind && (
        <Button size="small" variant="quiet" icon="bell" label={`Remind: ${item.title}`} onClick={remindNow}>Remind</Button>
      )}
    </Record>
  );
}

function MessageForm() {
  const { state, update } = useStore();
  const { toast } = useUi();
  const form = useForm({ text: state.message?.text ?? '' });

  function handleSubmit() {
    const { text } = form.trimmed();
    if (!form.showErrors(text ? {} : { text: 'Write a message first.' })) return;
    const isSaved = update((draft) => { draft.message = { text, at: new Date().toISOString() }; });
    if (isSaved) toast('Message is on the home screen');
  }

  function removeMessage() {
    if (!update((draft) => { draft.message = null; })) return;
    form.reset({ text: '' });
    document.getElementById('message-text').focus();
    toast('Message removed');
  }

  return (
    <section className="panel" aria-labelledby="message-title">
      <h2 id="message-title">Message on the home screen</h2>
      <Form id="message-form" form={form} onSubmit={handleSubmit}>
        <TextField as="textarea" id="message-text" label="Message" rows={3} maxLength={140}
          hint="Short and warm works best. Say who you are." {...form.field('text')} />
        <div className="button-row">
          <Button variant="primary" type="submit">Show message</Button>
          {state.message && <Button id="message-remove-button" variant="quiet" onClick={removeMessage}>Remove</Button>}
        </div>
      </Form>
    </section>
  );
}

function ActivityLog({ activity, today, timeFormat }) {
  return (
    <section aria-labelledby="activity-title">
      <h2 id="activity-title">Recent activity</h2>
      <ul className="activity-list" id="activity-list">
        {activity.slice(0, 8).map(({ at, text }, index) => {
          const date = new Date(at);
          return (
            <li key={index}>
              <time dateTime={at}>{dates.toDateKey(date) === today ? momentToTime(at, timeFormat) : dates.shortDate(date)}</time> {text}
            </li>
          );
        })}
        {activity.length === 0 && <EmptyState icon="clock" title="Nothing yet">Confirmed activities and medicine appear here.</EmptyState>}
      </ul>
    </section>
  );
}
