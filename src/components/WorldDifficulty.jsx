import { useEffect, useId, useRef } from 'react';
import { difficulties, worldNames } from '../services/worldPractice';
import useStore from '../store/useStore';

const descriptions = [
  'Start with fundamentals and short examples.',
  'Combine concepts and trace several steps.',
  'Tackle edge cases and more involved examples.'
];

export default function WorldDifficulty({ world }) {
  const difficulty = useStore(state => state.worldDifficulties[world]);
  const selectDifficulty = useStore(state => state.selectWorldDifficulty);
  const dialog = useRef(null);
  const title = useId();
  useEffect(() => {
    if (difficulty) dialog.current.close();
    else if (!dialog.current.open) dialog.current.showModal();
  }, [difficulty]);

  return <>
    {difficulty && <span className="world-difficulty-label">{difficulty} missions</span>}
    <dialog ref={dialog} className="hint-tutor world-difficulty" aria-labelledby={title}
      onCancel={event => event.preventDefault()}>
      <p className="world-difficulty__world">{worldNames[world]}</p>
      <h2 id={title}>Choose your difficulty</h2>
      <p>This sets the question difficulty for your chapters in this world.</p>
      <div className="world-difficulty__options">
        {difficulties.map((level, index) =>
          <button key={level} type="button" onClick={() => selectDifficulty(world, level)}>
            <strong>{level}</strong><span>{descriptions[index]}</span>
          </button>
        )}
      </div>
    </dialog>
  </>;
}
