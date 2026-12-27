import { useEffect, useRef, useState } from 'react';
import { Button, LinkButton } from '../../../components/Button.jsx';
import { PersonPage } from '../../../components/Page.jsx';
import { SpeakButton } from '../../../components/SpeakButton.jsx';
import { useStore } from '../../../context/StoreContext.jsx';
import { gameInfo, levels } from '../../../lib/games.js';
import { LevelPicker } from './LevelPicker.jsx';

/**
 * The frame around every game: title, instructions, level and "Start again".
 * Board is the component of the game. It gets { level, onRestart }.
 */
export function GameFrame({ gameId, Board, canPlay = true, children }) {
  const { state } = useStore();
  const [round, setRound] = useState(0);
  const { title, instructions } = gameInfo[gameId];
  const { gameLevel } = state.settings;

  function restart() {
    setRound(round + 1);
    document.getElementById('page-title').focus();
  }

  return (
    <PersonPage name={`games/${gameId}`} title={title} lead={instructions} backTo="/games" backLabel="Memory games">
      {canPlay ? (
        <>
          <div className="game-tools">
            <SpeakButton text={`${title}. ${instructions}`}>Listen</SpeakButton>
            <Button id="restart-game" variant="quiet" icon="rotate-ccw" onClick={restart}>Start again</Button>
          </div>
          {/* A new key makes React throw the old round away and build a new one. */}
          <Board key={`${gameLevel}-${round}`} level={levels[gameLevel]} onRestart={restart} />
          <LevelPicker />
        </>
      ) : children}
    </PersonPage>
  );
}

/** Friendly words after each move. Screen readers read them aloud. */
export function Feedback({ children }) {
  return <p className="game-feedback" role="status">{children}</p>;
}

/** A heading that receives the focus when a new part of the game begins. */
export function StepHeading({ shouldFocus = true, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (shouldFocus) ref.current.focus();
  }, [shouldFocus]);
  return <h2 className="game-step" ref={ref} tabIndex={-1}>{children}</h2>;
}

/** The end of a round. Every round ends well, because there is no way to lose. */
export function GameDone({ text, onRestart }) {
  const { state } = useStore();
  return (
    <div className="game-done" id="game-done">
      <StepHeading>Well done, {state.profile.name}</StepHeading>
      <p>{text}</p>
      <div className="button-row">
        <Button variant="primary" size="large" onClick={onRestart}>Play again</Button>
        <LinkButton size="large" to="/games">Choose another game</LinkButton>
      </div>
    </div>
  );
}
