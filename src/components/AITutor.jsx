import React, { useState } from 'react';
import GameButton from './GameButton';
import { API_BASE_URL, getAuthToken } from '../services/apiService';

export default function AITutor({ subject, mission, learnerCode = '' }) {
  const [question, setQuestion] = useState('Can you give me a hint for the next step?');
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const askTutor = async () => {
    setLoading(true);
    setError('');
    setReply('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/tutor/hint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getAuthToken() },
        body: JSON.stringify({
          subject,
          missionTitle: mission.title,
          missionStory: mission.story,
          learnerCode,
          question
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'The tutor could not respond.');
      setReply(data.reply);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return <section style={{ marginTop: '1rem', background: '#10222f', border: '1px solid #2a5a5c', borderRadius: '8px', padding: '1rem' }}>
    <h4 style={{ color: '#67e8f9', fontSize: '0.78rem', marginBottom: '0.55rem', fontFamily: 'var(--font-pixel)' }}>✦ AI STUDY TUTOR</h4>
    <p style={{ color: '#b9d8d5', fontSize: '0.82rem', marginBottom: '0.65rem' }}>Ask for a concept explanation or a next-step hint. The tutor will not reveal the full answer.</p>
    <textarea value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={600} rows={2} style={{ width: '100%', resize: 'vertical', padding: '0.65rem', borderRadius: '6px', border: '1px solid #2a5a5c', background: '#09141c', color: 'white', fontFamily: 'var(--font-body)' }} />
    <div style={{ marginTop: '0.65rem' }}><GameButton onClick={askTutor} disabled={loading || !question.trim()} variant="primary">{loading ? 'ASKING TUTOR…' : 'ASK AI TUTOR ✦'}</GameButton></div>
    {reply && <p style={{ marginTop: '0.8rem', padding: '0.75rem', borderRadius: '6px', background: 'rgba(20,184,166,.13)', color: '#d4fbf3', lineHeight: 1.55 }}>{reply}</p>}
    {error && <p style={{ marginTop: '0.8rem', color: '#fca5a5', fontSize: '0.82rem' }}>{error}</p>}
  </section>;
}
