import { useEffect, useId, useRef, useState } from 'react';
import { findTutorHint } from '../services/hintTutor';
import { API_BASE_URL, getAuthToken } from '../services/apiService';
import useStore from '../store/useStore';

function TutorText({ text }) {
  return text.split(/(```[\s\S]*?(?:```|$))/).map((section, index) => {
    if (section.startsWith('```')) {
      const code = section.replace(/^```[^\n]*\n?/,'').replace(/```$/,'');
      return <pre key={index}><code>{code}</code></pre>;
    }
    return <span key={index}>{section.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2,-2)}</strong>;
      if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1,-1)}</code>;
      return part;
    })}</span>;
  });
}

export default function MissionTutor({ world, missionTitle, missionHint }) {
  const difficulty = useStore(state => state.worldDifficulties[world]) || 'Beginner';
  const dialog = useRef(null);
  const transcript = useRef(null);
  const heading = useId();
  const questionId = useId();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [messages]);

  function updateReply(content, label, generated = false) {
    setMessages(items => [...items.slice(0,-1), { role: 'assistant', content, label, generated }]);
  }

  async function send(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || pending) return;
    const userTurn = { role: 'user', content: text };
    setMessages(items => [...items, userTurn, { role: 'assistant', content: '', label: 'Tutor' }]);
    setQuestion('');
    if (/^(hi|hello|hey|good (morning|afternoon|evening))[.! ]*$/i.test(text)) {
      updateReply('Hi! What would you like to learn or work through today?', 'Tutor');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      updateReply('Sign in to chat with Llama.\n\n' + findTutorHint(text, missionHint).hint, 'Local hint');
      return;
    }

    const history = messages.filter((turn, index) =>
      turn.generated || (turn.role === 'user' && messages[index + 1]?.generated));
    setPending(true);
    let partial = '';
    try {
      const response = await fetch(API_BASE_URL + '/api/users/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(40_000),
        body: JSON.stringify({ world, difficulty, mission: missionTitle, question: text, history: history.slice(-4), live: true })
      });
      if (response.headers.get('content-type')?.includes('application/x-ndjson')) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const records = buffer.split('\n');
          buffer = records.pop();
          for (const record of records) {
            if (!record.trim()) continue;
            const result = JSON.parse(record);
            partial = result.answer || result.partial || partial;
            if (partial) updateReply(partial, 'Llama tutor', true);
          }
        }
        if (!partial) throw new Error('Empty response');
      } else {
        const result = await response.json();
        if (!response.ok || !result.answer) {
          updateReply((result.message || 'Llama is unavailable.') + '\n\n' + findTutorHint(text, missionHint).hint, 'Local hint');
        } else {
          updateReply(result.answer, 'Llama tutor', true);
        }
      }
    } catch {
      if (partial) updateReply(partial, 'Llama tutor', true);
      else updateReply('Llama could not finish the request.\n\n' + findTutorHint(text, missionHint).hint, 'Local hint');
    } finally {
      setPending(false);
    }
  }

  return <>
    <button type="button" className="tutor-trigger" onClick={() => dialog.current.showModal()}>AI Hint Tutor</button>
    <dialog ref={dialog} className="hint-tutor tutor-chat" aria-labelledby={heading}>
      <header>
        <h2 id={heading}>AI Hint Tutor</h2>
        <button type="button" onClick={() => dialog.current.close()}>Close</button>
      </header>
      <div className="tutor-chat__transcript" ref={transcript} role="log" aria-label="Tutor conversation">
        {!messages.length && <p>Hi! Ask a coding question or paste an example.</p>}
        {messages.map(({ role, content, label }, index) =>
          <article key={index} className={'tutor-turn tutor-turn--' + role}>
            <strong>{label || 'You'}</strong>
            <div><TutorText text={content || 'Thinking…'} /></div>
          </article>
        )}
      </div>
      <form onSubmit={send}>
        <label htmlFor={questionId}>Message the tutor</label>
        <textarea id={questionId} value={question} rows={2} maxLength={1200}
          placeholder="Ask a question or paste code"
          onChange={event => setQuestion(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }
          }} />
        <button type="submit" disabled={pending || !question.trim()}>Send</button>
      </form>
    </dialog>
  </>;
}
