import { useId, useRef, useState } from 'react';
import { findTutorHint } from '../services/hintTutor';
import { API_BASE_URL, getAuthToken } from '../services/apiService';
import useStore from '../store/useStore';

export default function MissionTutor({ world, missionTitle, missionHint }) {
  const account = useStore(state => state.user?.id || state.user?.email || 'guest');
  const dialog = useRef(null);
  const heading = useId();
  const questionId = useId();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');

  async function getHint(event) {
    event.preventDefault();
    if (!question.trim() || pending) return;
    setAnswer(null);
    setStatus('');
    const token = getAuthToken();
    if (!token) {
      setStatus('Sign in to ask Llama.');
      setAnswer(findTutorHint(question, missionHint));
      return;
    }
    setPending(true);
    try {
      const difficulty = localStorage.getItem('codesaga-difficulty/' + account + '/' + world) || 'Beginner';
      const response = await fetch(API_BASE_URL + '/api/users/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(40_000),
        body: JSON.stringify({ world, difficulty, mission: missionTitle, question: question.trim() })
      });
      const result = await response.json();
      if (!response.ok) {
        setStatus(result.message || 'Llama is unavailable.');
        setAnswer(findTutorHint(question, missionHint));
        return;
      }
      setAnswer({ topic: 'Llama tutor', hint: result.answer });
    } catch {
      setStatus('Llama is unavailable.');
      setAnswer(findTutorHint(question, missionHint));
    } finally {
      setPending(false);
    }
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
          <input id={questionId} value={question} maxLength={1200} autoComplete="off"
            placeholder="Why does my loop never stop?"
            onChange={event => setQuestion(event.target.value)} />
          <button type="submit" disabled={pending || !question.trim()}>{pending ? 'Thinking…' : 'Ask tutor'}</button>
        </form>
        <div aria-live="polite">
          {status && <p>{status}</p>}
          {answer && <p className="tutor-answer"><strong>{answer.topic}</strong><br />{answer.hint}</p>}
        </div>
      </dialog>
    </>
  );
}
