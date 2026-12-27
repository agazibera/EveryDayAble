import * as dates from '../lib/dates.js';
import { Icon } from './Icon.jsx';

const DAY_START = 6 * 60;  // the arc begins at 6:00 …
const DAY_END = 22 * 60;   // … and ends at 22:00

/**
 * Position on the curved line for a time in minutes. "part" goes from 0 (6:00)
 * to 1 (22:00). The formula is the same quadratic curve as the SVG path below.
 */
function placeOnArc(minutes) {
  const part = Math.min(Math.max((minutes - DAY_START) / (DAY_END - DAY_START), 0), 1);
  const height = 100 * (1 - part) ** 2 - 200 * part * (1 - part) + 100 * part ** 2;
  return { left: `${part * 100}%`, top: `${height}%` };
}

/**
 * The day as an arc, with the sun at the current time.
 * marks: [{ id, time, isDone }]. Screen readers skip it, because the text next
 * to it says the same.
 */
export function DayArc({ now, marks = [], className = '' }) {
  return (
    <div className={`arc ${className}`} aria-hidden="true">
      <svg className="arc-line" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 100 Q50 -100 100 100" /></svg>
      {marks.map(({ id, time, isDone }) => (
        <span key={id} className={`arc-mark ${isDone ? 'is-done' : ''}`} style={placeOnArc(dates.toMinutes(time))} />
      ))}
      <div className="arc-sun" style={placeOnArc(dates.nowMinutes(now))}>
        <Icon name={dates.partOfDay(now) === 'night' ? 'moon' : 'sun'} />
      </div>
      <div className="arc-labels"><span>Morning</span><span>Afternoon</span><span>Evening</span></div>
    </div>
  );
}
