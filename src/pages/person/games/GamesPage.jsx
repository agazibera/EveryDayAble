import { LinkButton } from '../../../components/Button.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { ObjectPicture } from '../../../components/ObjectPicture.jsx';
import { PersonPage } from '../../../components/Page.jsx';
import { useStore } from '../../../context/StoreContext.jsx';
import { gameInfo, peopleForGame } from '../../../lib/games.js';
import { LevelPicker } from './LevelPicker.jsx';
import { Shelf } from './Shelf.jsx';

/** Overview of the memory games, with a simple look back at what was played. */
export function GamesPage() {
  const { state, update } = useStore();

  return (
    <PersonPage name="games" title="Memory games" lead="Play for as long as you like. There is no hurry and no score.">
      <ul className="game-grid" id="game-list">
        {Object.entries(gameInfo).map(([id, { title, description }]) => (
          <li className="game-card" key={id}>
            <div className={`game-art game-art-${id}`} aria-hidden="true"><GameArt id={id} memories={state.memories} /></div>
            <div className="game-card-text">
              <h2>{title}</h2>
              <p>{description}</p>
              <LinkButton variant="primary" size="large" to={`/games/${id}`} aria-label={`Play ${title}`}>Play</LinkButton>
            </div>
          </li>
        ))}
      </ul>
      <LevelPicker />
      <Progress games={state.games} />
      <label className="switch-row">
        <span><strong>Sound in games</strong><br />Play a soft sound when you find something.</span>
        <input type="checkbox" role="switch" className="switch" id="game-sound-switch" checked={state.settings.gameSound}
          onChange={(event) => { const isOn = event.target.checked; update((draft) => { draft.settings.gameSound = isOn; }); }} />
      </label>
    </PersonPage>
  );
}

/** A small picture of what the game looks like. */
function GameArt({ id, memories }) {
  if (id === 'matching') {
    return (
      <>
        <span className="art-card"><ObjectPicture object="apple" /></span>
        <span className="art-card art-card-back"><Icon name="sun" /></span>
        <span className="art-card"><ObjectPicture object="apple" /></span>
      </>
    );
  }
  if (id === 'picture') return <Shelf label="" places={[{ object: 'clock' }, { object: 'flower' }, { object: 'cup' }]} />;
  if (id === 'faces') {
    const people = peopleForGame(memories).slice(0, 3);
    return people.length > 0
      ? people.map((person) => <img key={person.id} className="art-face" src={person.photo} alt="" />)
      : <span className="art-face art-face-empty"><Icon name="users" /></span>;
  }
  return (
    <>
      <Shelf label="" places={[{ object: 'hat' }, { object: 'fish' }]} />
      <Shelf label="" places={[{ object: 'hat' }, { object: 'fish', colour: '#2f5f8a' }]} />
    </>
  );
}

const times = (count) => (count === 1 ? 'once' : `${count} times`);

/** Only positive numbers: what was played and found, never what went wrong. */
function Progress({ games }) {
  const played = Object.entries(gameInfo).filter(([id]) => games[id]?.attempts > 0);
  const finished = played.reduce((sum, [id]) => sum + games[id].completed, 0);

  return (
    <section className="game-progress" id="game-progress" aria-labelledby="progress-title">
      <h2 id="progress-title">What you have played</h2>
      {played.length === 0 ? <p>Your games will appear here after you play.</p> : (
        <>
          <p>{finished > 0 ? `You have finished ${finished} ${finished === 1 ? 'game' : 'games'}.` : 'You have made a start.'}</p>
          <ul>
            {played.map(([id, { title, found: [one, many] }]) => {
              const { attempts, completed, found } = games[id];
              return (
                <li key={id}>
                  <strong>{title}</strong>
                  <span>Played {times(attempts)}{completed > 0 && `, finished ${times(completed)}`}. {found > 0 && `${found} ${found === 1 ? one : many} found.`}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
