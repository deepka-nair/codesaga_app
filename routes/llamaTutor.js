import { difficulties } from '../src/services/worldPractice.js';
import { randomUUID, timingSafeEqual } from 'node:crypto';

const worlds = new Set(['sql', 'python', 'java', 'frontend', 'cpp', 'backend']);
const active = new Set();
const recent = new Map();
const jobs = new Map();
let lastPoll = 0;

function authorizedWorker(req) {
  const secret = process.env.OLLAMA_API_KEY;
  if (process.env.OLLAMA_URL !== 'worker' || !secret) return false;
  const supplied = Buffer.from(req.get('Authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function claimTutorJob(req, res) {
  if (!authorizedWorker(req)) return res.sendStatus(401);
  lastPoll = Date.now();
  for (const [id, job] of jobs) {
    if (job.claimed) continue;
    job.claimed = true;
    return res.json({ id, payload: job.payload });
  }
  return res.sendStatus(204);
}

export function finishTutorJob(req, res) {
  if (!authorizedWorker(req)) return res.sendStatus(401);
  const job = jobs.get(req.params.id);
  if (!job?.claimed) return res.sendStatus(404);
  const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim().slice(0, 5000) : '';
  job.finish(answer);
  return res.sendStatus(204);
}

function askWorker(payload) {
  if (Date.now() - lastPoll > 12000) throw new Error('Worker offline');
  const id = randomUUID();
  return new Promise(resolve => {
    const timer = setTimeout(() => jobs.get(id)?.finish(''), 35000);
    jobs.set(id, {
      payload, claimed: false,
      finish(answer) {
        clearTimeout(timer);
        jobs.delete(id);
        resolve(answer);
      }
    });
  });
}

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
    const payload = {
        model,
        stream: false,
        options: { num_predict: 450, num_ctx: 2048 },
        messages: [
          { role: 'system', content: 'You are the CodeSaga coding tutor. Answer the learner directly with a concise explanation and a small example when helpful. Adjust the depth to their difficulty. If you are uncertain, say so. You cannot execute code or access learner records.' },
          { role: 'user', content: JSON.stringify({ world, difficulty, mission, question: question.trim() }) }
        ]
    };
    if (url === 'worker') {
      const answer = await askWorker(payload);
      if (!answer) throw new Error('No model answer');
      return res.json({ answer });
    }
    const response = await fetch(new URL('/api/chat', url), {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(35_000),
      body: JSON.stringify(payload)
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
