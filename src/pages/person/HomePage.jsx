import { Link } from 'react-router';
import { LinkButton } from '../../components/Button.jsx';
import { DayArc } from '../../components/DayArc.jsx';
import { Icon } from '../../components/Icon.jsx';
import { SpeakButton } from '../../components/SpeakButton.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useWeather } from '../../context/WeatherContext.jsx';
import { useNow } from '../../hooks/useNow.js';
import { answer } from '../../lib/assistant.js';
import { config } from '../../lib/config.js';
import * as dates from '../../lib/dates.js';
import * as schedule from '../../lib/schedule.js';
import { splitSteps } from '../../lib/text.js';
import { DayItem, DoneButton } from './DayItem.jsx';

const TILES = [
  ['/day', 'calendar-check', 'My day'],
  ['/people', 'users', 'My people'],
  ['/medicine', 'pill', 'My medicine'],
  ['/games', 'puzzle', 'Memory games'],
  ['/ask', 'message-circle', 'Ask a question']
];

/** Daily orientation: what day is it, what is now, what comes next? */
export function HomePage() {
  const { state } = useStore();
  const { weather } = useWeather();
  const now = useNow();

  const say = (question) => answer(question, state, now, weather).text;
  const pageAsText = [
    `Hello ${state.profile.name}.`, say('what day is it'), say('what time is it'), say('what is next'),
    state.message ? `A message for you: ${state.message.text}` : ''
  ].join(' ');

  return (
    <section className="view person-view" data-view="home" aria-labelledby="page-title">
      <Sky state={state} weather={weather} now={now} />
      {state.message && (
        <div className="home-message" id="home-message"><Icon name="heart" /><p id="home-message-text">{state.message.text}</p></div>
      )}
      <NowAndNext state={state} now={now} />
      <nav aria-label="My pages">
        <ul className="tile-grid">
          {TILES.map(([to, icon, label]) => (
            <li key={to}><Link className="tile" to={to}><Icon name={icon} />{label}</Link></li>
          ))}
        </ul>
        <LinkButton className="button-help" to="/help" icon="phone">Get help</LinkButton>
      </nav>
      <div className="home-footer">
        <SpeakButton id="home-speak" text={pageAsText}>Read this page to me</SpeakButton>
        <LinkButton variant="quiet" to="/privacy" icon="shield">My information</LinkButton>
      </div>
    </section>
  );
}

function Sky({ state, weather, now }) {
  const { profile, settings } = state;
  const phase = dates.partOfDay(now);
  const today = dates.toDateKey(now);
  const place = [profile.address, profile.town].filter(Boolean).join(', ');
  const marks = schedule.routinesFor(state, today)
    .map(({ id, time }) => ({ id, time, isDone: schedule.isDone(state, id, today) }));

  return (
    <div className="sky home-sky" id="home-sky" data-phase={phase}>
      <div className="sky-text">
        <p className="sky-greeting">
          {phase === 'night' ? `Hello ${profile.name}, it is night` : `Good ${phase}, ${profile.name}`}
        </p>
        <h1 className="sky-day" id="page-title" tabIndex={-1}>{dates.weekday(now)}</h1>
        <p className="sky-date">{dates.longDate(now)}</p>
      </div>
      <div className="sky-clock">
        <p className="sky-time" id="home-time">{dates.formatTime(dates.toTime(dates.nowMinutes(now)), settings.timeFormat)}</p>
        {weather && (
          <p className="sky-weather" id="home-weather">
            <Icon name={weather.icon} /><span>{weather.temperature}°, {weather.label.toLowerCase()}</span>
          </p>
        )}
      </div>
      <DayArc now={now} marks={marks} />
      {place && <p className="sky-place"><Icon name="map-pin" /><span>Your home: {place}</span></p>}
    </div>
  );
}

function NowAndNext({ state, now }) {
  const today = dates.toDateKey(now);
  const { current, next } = schedule.currentAndNext(state, now);
  const dueDoses = schedule.dosesFor(state, today)
    .filter((dose) => schedule.doseStatus(state, dose, today, now) === 'due');
  const isFree = !current && !next && dueDoses.length === 0;

  return (
    <section className="now-next" id="now-next" aria-label="Now and next">
      <ul className="day-list">
        {current && (
          <DayItem status="now" icon={config.categories[current.category].icon} time="Now" title={current.title} text={splitSteps(current.steps)[0]}>
            <DoneButton routine={current} isDone={false} />
          </DayItem>
        )}
        {dueDoses.length > 0 && (
          <DayItem status="due" icon="pill" time="Medicine" title={dueDoses.map((dose) => dose.medication.name).join(' and ')} text="Not yet confirmed">
            <LinkButton variant="primary" to="/medicine">Open my medicine</LinkButton>
          </DayItem>
        )}
        {next && (
          <DayItem status="later" icon={config.categories[next.category].icon} title={next.title}
            time={`Next, at ${dates.formatTime(next.time, state.settings.timeFormat)}`} />
        )}
        {isFree && <DayItem status="later" icon="heart" time="Now" title="Time to rest" text="Nothing more is planned for today." />}
      </ul>
    </section>
  );
}
