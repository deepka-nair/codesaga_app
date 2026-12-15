import { useEffect, useId, useRef, useState } from 'react';
import useStore from '../store/useStore';
import { createPractice, difficulties } from '../services/worldPractice';

export default function WorldPractice({ world }) {
  const account = useStore(state => state.user?.id || state.user?.email || 'guest');
  const dialog = useRef(null);
  const heading = useId();
  const key = 'codesaga-difficulty/' + account + '/' + world;
  const [level, setLevel] = useState('');
  const [questions, setQuestions] = useState([]);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (difficulties.includes(saved)) {
        setLevel(saved);
        return;
      }
    } catch {}
    if (!dialog.current.open) dialog.current.showModal();
  }, [key]);

  function start(nextLevel) {
    try { localStorage.setItem(key, nextLevel); } catch {}
    setLevel(nextLevel);
    const nonce = crypto.randomUUID();
    setQuestions(createPractice(world, nextLevel, account + '/' + nonce));
    setStep(0);
    setAnswer(null);
    setScore(0);
  }

  const current = questions[step];
  function choose(option) {
    setAnswer(option);
    if (option === current.answer) setScore(score + 1);
  }

  function open() {
    setQuestions([]);
    dialog.current.showModal();
  }

  return <>
    <button className="tutor-trigger" type="button" onClick={open}>Practice{level && ' · ' + level}</button>
    <dialog ref={dialog} className="hint-tutor world-practice" aria-labelledby={heading}>
      <header>
        <h2 id={heading}>World practice</h2>
        {level && <button type="button" onClick={() => dialog.current.close()}>Close</button>}
      </header>
      {!questions.length ? <>
        <p>Choose your difficulty to start a new set of questions.</p>
        <div className="world-practice__options">
          {difficulties.map(difficulty => <button type="button" key={difficulty} onClick={() => start(difficulty)}>{difficulty}</button>)}
        </div>
      </> : current ? <>
        <p>{level} · Question {step + 1} of {questions.length}</p>
        <p>What value does this code output?</p>
        <pre>{current.code}</pre>
        <div className="world-practice__options">
          {current.options.map(option => <button type="button" key={option} disabled={answer !== null}
            onClick={() => choose(option)}>{option}</button>)}
        </div>
        {answer !== null && <div role="status">
          <p>{answer === current.answer ? 'Correct.' : 'The answer is ' + current.answer + '.'} {current.explanation}</p>
          <button type="button" onClick={() => { setStep(step + 1); setAnswer(null); }}>Next</button>
        </div>}
      </> : <>
        <p role="status">Score {score} out of {questions.length}.</p>
        <div className="world-practice__options">
          <button type="button" onClick={() => dialog.current.close()}>Continue to chapter</button>
          <button type="button" onClick={() => start(level)}>New questions</button>
          <button type="button" onClick={() => setQuestions([])}>Change difficulty</button>
        </div>
      </>}
    </dialog>
  </>;
}
