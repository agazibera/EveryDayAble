import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { ObjectPicture } from '../../../components/ObjectPicture.jsx';
import { useGameProgress } from '../../../hooks/useGameProgress.js';
import { createDifferences, objects } from '../../../lib/games.js';
import { Feedback, GameDone, GameFrame } from './GameFrame.jsx';
import { Shelf } from './Shelf.jsx';

export function DifferencesGame() {
  return <GameFrame gameId="differences" Board={DifferencesBoard} />;
}

function DifferencesBoard({ level, onRestart }) {
  const [{ left, right, different }] = useState(() => createDifferences(level));
  const [found, setFound] = useState([]);
  const [helpPlace, setHelpPlace] = useState(null);
  const [message, setMessage] = useState(`There are ${different.length} differences.`);
  const progress = useGameProgress('differences');
  const isDone = found.length === different.length;

  function choose(place) {
    if (found.includes(place) || isDone) return;
    setHelpPlace(null);
    if (!different.includes(place)) {
      progress.start();
      setMessage('This place is the same in both pictures. Keep looking, you are doing fine.');
      return;
    }
    const next = [...found, place];
    const remaining = different.length - next.length;
    setFound(next);
    setMessage(remaining > 0 ? `Yes, you found a difference! ${remaining} more to find.` : 'Yes, you found the last one!');
    progress.find(remaining === 0);
  }

  function help() {
    setHelpPlace(different.find((place) => !found.includes(place)));
    setMessage('Look at the place with the yellow border.');
  }

  /** The same place can be pressed in the left and in the right picture. */
  const renderPlace = (side) => function Place(item, index) {
    const isFound = found.includes(index);
    const isMarked = helpPlace === index;
    const name = item ? `${objects[item.object].name}${item.colour ? ', other colour' : ''}` : 'Empty';
    return (
      <button type="button" className={`difference-place ${isFound ? 'is-found' : ''} ${isMarked ? 'is-marked' : ''}`}
        aria-label={`${side}, place ${index + 1}: ${name}${isFound ? ', difference found' : ''}${isMarked ? ', yellow border' : ''}`}
        aria-disabled={isFound} onClick={() => choose(index)}>
        {item && <ObjectPicture {...item} />}
      </button>
    );
  };

  return (
    <>
      <Feedback>{message}</Feedback>
      <div className="difference-pair" id="difference-pair">
        <Shelf label="Left picture" places={left} renderPlace={renderPlace('Left')} />
        <Shelf label="Right picture" places={right} renderPlace={renderPlace('Right')} />
      </div>
      {isDone
        ? <GameDone text={`You found all ${different.length} differences.`} onRestart={onRestart} />
        : <Button id="game-help" icon="lightbulb" onClick={help}>Help me</Button>}
    </>
  );
}
