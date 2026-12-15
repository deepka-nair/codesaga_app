import { useEffect, useId, useRef, useState } from 'react';
import { difficulties, worldNames } from '../services/worldPractice';
import { requestWorldPlan } from '../services/apiService';
import useStore from '../store/useStore';

const descriptions = [
  'Start with fundamentals and short examples.',
  'Combine concepts and trace several steps.',
  'Tackle edge cases and more involved examples.'
];

export default function WorldDifficulty({ world }) {
  const difficulty = useStore(state => state.worldDifficulties[world]);
  const plan = useStore(state => state.worldPlans[world]);
  const guest = useStore(state => state.isGuest);
  const email = useStore(state => state.user?.email);
  const selectDifficulty = useStore(state => state.selectWorldDifficulty);
  const savePlan = useStore(state => state.saveWorldPlan);
  const dialog = useRef(null);
  const title = useId();
  const [pending, setPending] = useState(!guest && !plan);
  const [error, setError] = useState('');
  const [retryLevel, setRetryLevel] = useState(undefined);
  // A signed-in user can have the saved level in the profile before the
  // full question plan has finished loading. Keep the switch visible in
  // that state too, otherwise the web UI looks stuck on the old level.
  const ready = guest ? Boolean(difficulty) : Boolean(plan || difficulty);

  useEffect(() => {
    if (ready) dialog.current.close();
    else if (!dialog.current.open) dialog.current.showModal();
  }, [ready]);

  useEffect(() => {
    if (!email || guest || plan) return;
    let cancelled = false;
    requestWorldPlan(email, world).then(saved => {
      if (cancelled) return;
      if (saved) savePlan(email, world, saved);
      setPending(false);
    }).catch(() => {
      if (cancelled) return;
      setError('Could not load your saved questions. Please try again.');
      setPending(false);
    });
    return () => { cancelled = true; };
  }, [email, guest, plan, savePlan, world]);

  async function choose(level) {
    if (guest) {
      selectDifficulty(world, level);
      dialog.current.close();
      return;
    }
    if (!email || pending) return;
    setPending(true);
    setError('');
    setRetryLevel(level);
    try {
      const saved = await requestWorldPlan(email, world, level);
      if (saved) {
        savePlan(email, world, saved);
        dialog.current.close();
      }
    } catch (problem) {
      setError(problem.message || 'Could not save your questions. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <>
    {ready && <button className="tutor-trigger" type="button" aria-label="Change difficulty"
      onClick={() => { setError(''); dialog.current.showModal(); }}>
      {plan?.difficulty || difficulty} · Change
    </button>}
    <dialog ref={dialog} className="hint-tutor world-difficulty" aria-labelledby={title}
      onCancel={event => { if (!ready || pending) event.preventDefault(); }}>
      <p className="world-difficulty__world">{worldNames[world]}</p>
      <h2 id={title}>Choose your difficulty</h2>
      {pending ? <p role="status">Loading your chapter questions…</p> : error ? <>
        <p role="alert">{error}</p>
        <button type="button" onClick={() => choose(retryLevel)}>Try again</button>
      </> : <>
        <p>This sets the question difficulty for your chapters in this world.</p>
        <div className="world-difficulty__options">
          {difficulties.map((level, index) =>
            <button key={level} type="button" onClick={() => choose(level)}>
              <strong>{level}</strong><span>{descriptions[index]}</span>
            </button>
          )}
        </div>
      </>}
      {ready && !pending && <button className="world-difficulty__close" type="button"
        onClick={() => dialog.current.close()}>Back to chapter</button>}
    </dialog>
  </>;
}
