import { useEffect, useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { ObjectPicture } from '../../../components/ObjectPicture.jsx';
import { useGameProgress } from '../../../hooks/useGameProgress.js';
import { createMatching, objects, turnCard } from '../../../lib/games.js';
import { Feedback, GameDone, GameFrame } from './GameFrame.jsx';

const CLOSE_AFTER = 2500; // milliseconds to look at two different cards

export function MatchingGame() {
  return <GameFrame gameId="matching" Board={MatchingBoard} />;
}

function MatchingBoard({ level, onRestart }) {
  const [game, setGame] = useState(() => createMatching(level));
  const [helpObject, setHelpObject] = useState(null); // this pair is marked for a moment
  const [message, setMessage] = useState('Choose a card.');
  const progress = useGameProgress('matching');
  const isDone = game.found.length === level.pairs;

  // Two different cards turn back by themselves.
  useEffect(() => {
    if (game.open.length !== 2) return undefined;
    const timer = setTimeout(() => setGame((current) => ({ ...current, open: [] })), CLOSE_AFTER);
    return () => clearTimeout(timer);
  }, [game.open]);

  function handleTurn({ key, object }) {
    const next = turnCard(game, key);
    if (next === game) return; // this card is already face up
    setGame(next);
    setHelpObject(null);
    const { name } = objects[object];
    if (next.found.length > game.found.length) {
      setMessage(`${name} and ${name.toLowerCase()}. You found a pair!`);
      progress.find(next.found.length === level.pairs);
      return;
    }
    progress.start();
    setMessage(next.open.length === 1 ? `${name}. Now choose a second card.` : `${name}. These two are different. Have another look.`);
  }

  function help() {
    const hidden = game.cards.find((card) => !game.found.includes(card.object));
    // With one card open, show the partner of that card.
    const open = game.cards.find((card) => game.open.length === 1 && card.key === game.open[0]);
    setHelpObject((open ?? hidden).object);
    setMessage('The two cards with a yellow border belong together.');
  }

  return (
    <>
      <Feedback>{message}</Feedback>
      <ul className="card-grid" id="card-grid" data-count={game.cards.length}>
        {game.cards.map((card, index) => {
          const isFound = game.found.includes(card.object);
          const isUp = isFound || game.open.includes(card.key);
          const label = `Card ${index + 1}: ${isUp ? objects[card.object].name : 'face down'}${isFound ? ', pair found' : ''}`;
          return (
            <li key={card.key}>
              <button type="button" className={`flip-card ${isUp ? 'is-up' : ''} ${isFound ? 'is-found' : ''} ${helpObject === card.object ? 'is-marked' : ''}`}
                aria-label={helpObject === card.object ? `${label}, yellow border` : label} aria-disabled={isUp} onClick={() => handleTurn(card)}>
                <span className="flip-card-inner">
                  <span className="flip-card-back"><Icon name="sun" /></span>
                  <span className="flip-card-front">
                    {/* The picture is not in the page while the card is face down. */}
                    {isUp && <ObjectPicture object={card.object} />}
                    {isFound && <span className="found-mark"><Icon name="check" /></span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {isDone
        ? <GameDone text={`You found all ${level.pairs} pairs.`} onRestart={onRestart} />
        : <Button id="game-help" icon="lightbulb" onClick={help}>Help me</Button>}
    </>
  );
}
