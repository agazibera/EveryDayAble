import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';

const CHART_DAYS = 14;

/**
 * A small chart made of normal page elements, so its text stays readable on a
 * phone. Every day is a column; its bar or dot is placed by percentage.
 *
 * type: 'bars' or 'dots'   field: 'sleep' or 'mood'
 * ticks: [[value, label], …]   describe: (value) => text of the tooltip
 */
export function JournalChart({ id, title, journal, today, type, field, min, max, ticks, describe }) {
  const entries = new Map(journal.map((entry) => [entry.date, entry]));
  const days = Array.from({ length: CHART_DAYS }, (_, index) => dates.addDays(today, index - CHART_DAYS + 1));
  const shown = days.map((day) => entries.get(day)).filter(Boolean);
  const percent = (value) => `${((Math.min(value, max) - min) / (max - min)) * 100}%`;

  // For screen readers the chart is one picture; the list below has the details.
  const summary = shown.length > 0
    ? `${shown.length} entries, average ${schedule.average(shown, field).toFixed(1)}. All entries are in the list below.`
    : 'No entries yet.';

  return (
    <figure className="chart" id={id}>
      <figcaption>{title}</figcaption>
      <div className={`plot plot-${type}`} role="img" aria-label={summary}>
        {ticks.map(([value, label]) => <span key={value} className="plot-tick" style={{ bottom: percent(value) }}>{label}</span>)}
        <div className="plot-columns">
          {days.map((day, index) => {
            const entry = entries.get(day);
            const date = dates.fromDateKey(day);
            const isMinor = (CHART_DAYS - 1 - index) % 2 === 1; // hidden on phones
            return (
              <div key={day} className="plot-column" data-tip={entry && `${dates.shortDate(date)}: ${describe(entry[field])}`}>
                <span className={`plot-day ${isMinor ? 'is-minor' : ''}`}>{date.getDate()}</span>
                {entry && <span className="plot-mark" style={{ '--value': percent(entry[field]) }} />}
              </div>
            );
          })}
        </div>
      </div>
    </figure>
  );
}
