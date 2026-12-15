import { useId, useRef, useState } from 'react';
import { findTutorHint } from '../services/hintTutor';

export default function MissionTutor({ missionHint }) {
  const dialog = useRef(null);
  const heading = useId();
  const questionId = useId();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);

  function getHint(event) {
    event.preventDefault();
    if (question.trim()) setAnswer(findTutorHint(question, missionHint));
  }

  return (
    <>
      <button type="button" className="tutor-trigger" onClick={() => dialog.current.showModal()}>
        AI Hint Tutor
      </button>
      <dialog ref={dialog} className="hint-tutor" aria-labelledby={heading}>
        <header>
          <h2 id={heading}>AI Hint Tutor</h2>
          <button type="button" onClick={() => dialog.current.close()}>Close</button>
        </header>
        <form onSubmit={getHint}>
          <label htmlFor={questionId}>What are you stuck on?</label>
          <input id={questionId} value={question} maxLength={400} autoComplete="off"
            placeholder="Why does my loop never stop?"
            onChange={event => setQuestion(event.target.value)} />
          <button type="submit" disabled={!question.trim()}>Get hint</button>
        </form>
        <div aria-live="polite">
          {answer && <p><strong>{answer.topic}</strong><br />{answer.hint}</p>}
        </div>
      </dialog>
    </>
  );
}
