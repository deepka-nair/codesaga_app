import { difficulties } from '../src/services/worldPractice.js';

const worlds = new Set(['sql', 'python', 'java', 'frontend', 'cpp', 'backend']);
const active = new Set();
const recent = new Map();

export async function askLlama(req, res) {
  const url = process.env.OLLAMA_URL;
  const model = process.env.OLLAMA_MODEL;
  if (!url || !model) return res.status(503).json({ message: 'Llama is unavailable.' });

  const { question, world, difficulty, mission } = req.body || {};
  if (typeof question !== 'string' || !question.trim() || question.length > 1200 || !worlds.has(world)
    || !difficulties.includes(difficulty) || typeof mission !== 'string' || mission.length > 200) {
    return res.status(400).json({ message: 'Enter a question of up to 1,200 characters.' });
  }

  const now = Date.now();
  for (const [email, time] of recent) if (now - time >= 6000) recent.delete(email);
  const identity = req.authUser.email;
  if (active.size >= 2 || active.has(identity) || recent.has(identity)) {
    return res.status(429).json({ message: 'The tutor is busy. Try again in a moment.' });
  }
  active.add(identity);
  recent.set(identity, now);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.OLLAMA_API_KEY) headers.Authorization = 'Bearer ' + process.env.OLLAMA_API_KEY;
    const response = await fetch(new URL('/api/chat', url), {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(35_000),
      body: JSON.stringify({
        model,
        stream: false,
        options: { num_predict: 450, num_ctx: 2048 },
        messages: [
          { role: 'system', content: 'You are the CodeSaga coding tutor. Answer the learner directly with a concise explanation and a small example when helpful. Adjust the depth to their difficulty. If you are uncertain, say so. You cannot execute code or access learner records.' },
          { role: 'user', content: JSON.stringify({ world, difficulty, mission, question: question.trim() }) }
        ]
      })
    });
    if (!response.ok) throw new Error('Inference failed');
    const answer = (await response.json()).message?.content;
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty model answer');
    return res.json({ answer: answer.trim().slice(0, 5000) });
  } catch {
    return res.status(503).json({ message: 'Llama is unavailable.' });
  } finally {
    active.delete(identity);
  }
}
