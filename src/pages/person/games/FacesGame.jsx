import { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { EmptyState } from '../../../components/EmptyState.jsx';
import { useStore } from '../../../context/StoreContext.jsx';
import { useGameProgress } from '../../../hooks/useGameProgress.js';
import { createFaceQuestions, peopleForGame } from '../../../lib/games.js';
import { Feedback, GameDone, GameFrame, StepHeading } from './GameFrame.jsx';

/** Uses the people of the memory book, so the family can add their own photos. */
export function FacesGame() {
  const { state } = useStore();
  const canPlay = peopleForGame(state.memories).length >= 2;
  return (
    <GameFrame gameId="faces" Board={FacesBoard} canPlay={canPlay}>
      <ul>
        <EmptyState icon="users" title="This game needs photos of two people">
          Your family can add photos of people in the Memory book.
        </EmptyState>
      </ul>
    </GameFrame>
  );
}

function FacesBoard({ level, onRestart }) {
  const { state } = useStore();
  const [questions] = useState(() => createFaceQuestions(peopleForGame(state.memories), level));
  const [current, setCurrent] = useState(0);
  const [visits, setVisits] = useState(1); // how often the photos with names were opened
  const [isLooking, setIsLooking] = useState(true);
  const progress = useGameProgress('faces');

  if (isLooking) {
    return (
      <>
        <StepHeading key={visits} shouldFocus={visits > 1}>These are your people</StepHeading>
        <ul className="photo-grid" id="faces-intro">
          {questions.map(({ person }) => (
            <li className="photo-card" key={person.id}>
              <img src={person.photo} alt="" />
              <strong>{person.title}</strong><span>{person.relationship}</span>
            </li>
          ))}
        </ul>
        <Button id="faces-ready" className="game-next" variant="primary" size="large" onClick={() => setIsLooking(false)}>I am ready</Button>
      </>
    );
  }

  if (current === questions.length) {
    return <GameDone text={`You named all ${questions.length} people.`} onRestart={onRestart} />;
  }

  return (
    <FaceQuestion key={current} {...questions[current]} level={level} isLast={current === questions.length - 1}
      progress={progress} onNext={() => setCurrent(current + 1)}
      onLookAgain={() => { setVisits(visits + 1); setIsLooking(true); }} />
  );
}

function FaceQuestion({ person, names, level, isLast, progress, onNext, onLookAgain }) {
  const [tried, setTried] = useState([]);
  const [hints, setHints] = useState(level.showRelationship ? 1 : 0); // 1: relationship, 2: first letter
  const [message, setMessage] = useState('Choose a name.');
  const isFound = tried.includes(person.title);
  const nextButton = useRef(null);

  // With a keyboard, Enter now goes straight to the next photo.
  useEffect(() => {
    if (isFound) nextButton.current.focus();
  }, [isFound]);

  function choose(name) {
    if (isFound || tried.includes(name)) return;
    setTried([...tried, name]);
    if (name === person.title) {
      setMessage(`Yes, this is ${name}. ${person.relationship}.`);
      progress.find(isLast);
      return;
    }
    progress.start();
    setHints(Math.min(hints + 1, 2)); // a gentle hint appears by itself
    setMessage('Not quite. Here is a hint. Have another look.');
  }

  return (
    <div className="face-question" id="face-question">
      <img className="face-photo" src={person.photo} alt="The person in the question" />
      <div>
        <StepHeading>Who is this?</StepHeading>
        <Feedback>{message}</Feedback>
        {!isFound && hints >= 1 && <p className="face-hint">{person.relationship}</p>}
        {!isFound && hints >= 2 && <p className="face-hint">The name begins with {person.title[0].toUpperCase()}</p>}
        <div className="face-names">
          {names.map((name) => {
            const isRight = isFound && name === person.title;
            const isAside = !isRight && (isFound || tried.includes(name));
            return (
              <Button key={name} size="large" icon={isRight ? 'check' : undefined} aria-disabled={isRight || isAside}
                className={`face-name ${isRight ? 'is-right' : ''} ${isAside ? 'is-aside' : ''}`} onClick={() => choose(name)}>
                {name}
              </Button>
            );
          })}
        </div>
        <div className="button-row">
          {isFound ? (
            <Button id="face-next" variant="primary" size="large" ref={nextButton} onClick={onNext}>{isLast ? 'Finish' : 'Next photo'}</Button>
          ) : (
            <>
              {hints < 2 && <Button id="face-hint" icon="lightbulb" onClick={() => setHints(hints + 1)}>Give me a hint</Button>}
              <Button variant="quiet" icon="eye" onClick={onLookAgain}>Look at the names again</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
