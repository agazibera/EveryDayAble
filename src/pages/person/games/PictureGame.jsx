import { useEffect, useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { ObjectPicture } from '../../../components/ObjectPicture.jsx';
import { useGameProgress } from '../../../hooks/useGameProgress.js';
import { createPicture, objects } from '../../../lib/games.js';
import { Feedback, GameDone, GameFrame, StepHeading } from './GameFrame.jsx';
import { Shelf } from './Shelf.jsx';

export function PictureGame() {
  return <GameFrame gameId="picture" Board={PictureBoard} />;
}

function PictureBoard({ level, onRestart }) {
  const [{ shown, choices }] = useState(() => createPicture(level));
  const [isLooking, setIsLooking] = useState(true);
  const [looks, setLooks] = useState(1); // how often the picture was opened
  const [chosen, setChosen] = useState([]);
  const [message, setMessage] = useState('');
  const progress = useGameProgress('picture');
  const found = shown.filter((object) => chosen.includes(object));
  const isDone = found.length === shown.length;

  // The picture is covered after some seconds. No countdown is shown on purpose.
  useEffect(() => {
    if (!isLooking) return undefined;
    const timer = setTimeout(() => setIsLooking(false), level.lookSeconds * 1000);
    return () => clearTimeout(timer);
  }, [isLooking, level]);

  function lookAgain() {
    setLooks(looks + 1);
    setMessage('');
    setIsLooking(true);
  }

  function choose(object) {
    if (chosen.includes(object)) return;
    setChosen([...chosen, object]);
    const { name } = objects[object];
    if (shown.includes(object)) {
      setMessage(`Yes, the ${name.toLowerCase()} was there.`);
      progress.find(found.length + 1 === shown.length);
    } else {
      progress.start();
      setMessage(`The ${name.toLowerCase()} was not on the shelf. That is all right, try another one.`);
    }
  }

  if (isLooking) {
    return (
      <>
        <StepHeading key={looks} shouldFocus={looks > 1}>Look at these {shown.length} things</StepHeading>
        <div className="picture-frame" id="picture"><Shelf label="On the shelf" places={shown.map((object) => ({ object }))} /></div>
        <Button id="picture-ready" variant="primary" size="large" onClick={() => setIsLooking(false)}>I am ready</Button>
      </>
    );
  }

  return (
    <>
      <StepHeading>What was on the shelf?</StepHeading>
      <Feedback>{message || `Choose ${shown.length} things.`}</Feedback>
      <ul className="object-choices" id="picture-choices">
        {choices.map((object) => {
          const isChosen = chosen.includes(object);
          const isRight = isChosen && shown.includes(object);
          return (
            <li key={object}>
              <button type="button" className={`object-choice ${isRight ? 'is-right' : ''} ${isChosen && !isRight ? 'is-aside' : ''}`}
                aria-disabled={isChosen} onClick={() => choose(object)}>
                <ObjectPicture object={object} />
                <span>{objects[object].name}</span>
                {isRight && <span className="found-mark"><Icon name="check" /></span>}
                {isChosen && <span className="visually-hidden">{isRight ? ', found' : ', not on the shelf'}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {isDone
        ? <GameDone text={`You remembered all ${shown.length} things.`} onRestart={onRestart} />
        : <Button id="picture-again" icon="eye" onClick={lookAgain}>Show the picture again</Button>}
    </>
  );
}
