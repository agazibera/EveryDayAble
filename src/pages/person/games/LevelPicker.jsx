import { useStore } from '../../../context/StoreContext.jsx';
import { levels } from '../../../lib/games.js';

/** Easy, Medium or Advanced. The choice is saved and used for all games. */
export function LevelPicker() {
  const { state, update } = useStore();
  return (
    <div className="level-picker" role="group" aria-labelledby="level-title" id="level-picker">
      <h2 id="level-title">Level</h2>
      <div className="choice-row">
        {Object.entries(levels).map(([id, { label }]) => (
          <button key={id} className="choice" type="button" aria-pressed={id === state.settings.gameLevel}
            onClick={() => update((draft) => { draft.settings.gameLevel = id; })}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
