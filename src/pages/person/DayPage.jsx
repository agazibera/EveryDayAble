import { EmptyState } from '../../components/EmptyState.jsx';
import { PersonPage } from '../../components/Page.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useNow } from '../../hooks/useNow.js';
import { config } from '../../lib/config.js';
import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';
import { splitSteps } from '../../lib/text.js';
import { DayItem, DoneButton } from './DayItem.jsx';

const LABELS = { done: 'Done', now: 'Now', later: '', earlier: 'Earlier today' };

/** The schedule of today, with simple steps for each activity. */
export function DayPage() {
  const { state } = useStore();
  const now = useNow();
  const today = dates.toDateKey(now);
  const routines = schedule.routinesFor(state, today);

  return (
    <PersonPage name="day" title="My day" lead={`${dates.weekday(now)}, ${dates.longDate(now)}`}>
      <ul className="day-list" id="day-list">
        {routines.map((routine) => {
          const status = schedule.routineStatus(state, routine, today, now);
          const time = dates.formatTime(routine.time, state.settings.timeFormat);
          return (
            <DayItem key={routine.id} status={status} icon={config.categories[routine.category].icon}
              time={[time, LABELS[status]].filter(Boolean).join(', ')} title={routine.title}
              steps={status === 'done' ? [] : splitSteps(routine.steps)}>
              {status !== 'later' && <DoneButton routine={routine} isDone={status === 'done'} />}
            </DayItem>
          );
        })}
        {routines.length === 0 && <EmptyState icon="sun" title="A free day">Nothing is planned for today.</EmptyState>}
      </ul>
    </PersonPage>
  );
}
