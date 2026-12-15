import { difficulties } from '../src/services/worldPractice.js';
import { randomUUID, timingSafeEqual } from 'node:crypto';

const worlds = new Set(['sql', 'python', 'java', 'frontend', 'cpp', 'backend']);
const active = new Set();
const recent = new Map();
const jobs = new Map();
const waitingWorkers = new Set();
let lastPoll = 0;

function authorizedWorker(req) {
  const secret = process.env.OLLAMA_API_KEY;
  if (process.env.OLLAMA_URL !== 'worker' || !secret) return false;
  const supplied = Buffer.from(req.get('Authorization') || '');
  const expected = Buffer.from('Bearer ' + secret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function takeJob() {
  for (const [id, job] of jobs) {
    if (job.claimed) continue;
    job.claimed = true;
    return { id, payload: job.payload };
  }
  return null;
}

export function claimTutorJob(req, res) {
  if (!authorizedWorker(req)) return res.sendStatus(401);
  lastPoll = Date.now();
  const job = takeJob();
  if (job) return res.json(job);
  if (req.body?.wait !== true || waitingWorkers.size >= 2) return res.sendStatus(204);
  function finish(nextJob) {
    waitingWorkers.delete(finish);
    clearTimeout(timeout);
    if (res.destroyed) return;
    if (nextJob) res.json(nextJob);
    else res.sendStatus(204);
  }
  const timeout = setTimeout(finish, 6000);
  waitingWorkers.add(finish);
  res.on('close', () => {
    waitingWorkers.delete(finish);
    clearTimeout(timeout);
  });
}

export function finishTutorJob(req, res) {
  if (!authorizedWorker(req)) return res.sendStatus(401);
  const job = jobs.get(req.params.id);
  if (!job?.claimed) return res.sendStatus(404);
  const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim().slice(0, 5000) : '';
  if (req.body?.partial === true) {
    job.update(answer);
    return res.sendStatus(204);
  }
  job.finish(answer);
  return res.sendStatus(204);
}

function askWorker(payload, onUpdate) {
  if (Date.now() - lastPoll > 12000) throw new Error('Worker offline');
  const id = randomUUID();
  return new Promise(resolve => {
    let latest = '';
    const timer = setTimeout(() => jobs.get(id)?.finish(latest), 35000);
    jobs.set(id, {
      payload, claimed: false,
      update(answer) {
        if (!answer) return;
        latest = answer;
        onUpdate(answer);
      },
      finish(answer) {
        clearTimeout(timer);
        jobs.delete(id);
        resolve(answer || latest);
      }
    });
    const available = waitingWorkers.values().next().value;
    if (available) available(takeJob());
  });
}

export async function askLlama(req, res) {
  const url = process.env.OLLAMA_URL;
  const model = process.env.OLLAMA_MODEL;
  if (!url || !model) return res.status(503).json({ message: 'Llama is unavailable.' });

  const { question, world, difficulty, mission, history, live } = req.body || {};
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
    const turns = Array.isArray(history) ? history.slice(-4)
      .filter(turn => ['user', 'assistant'].includes(turn?.role) && typeof turn.content === 'string')
      .map(({ role, content }) => ({ role, content: content.slice(0, 600) })) : [];
    const payload = {
      model,
      stream: url === 'worker' && live === true,
      keep_alive: '15m',
      options: { num_predict: 180, num_ctx: 2048 },
      messages: [
        { role: 'system', content: 'You are the CodeSaga tutor. Answer the latest user message directly. Greet a greeting. For a programming question, lead with the answer and give a concise explanation. Use earlier messages for follow-up questions. Refer to the active mission only if the user asks about it. Say when you are unsure. Learning context: ' + JSON.stringify({ world, difficulty, mission }) },
        ...turns,
        { role: 'user', content: question.trim() }
      ]
    };
    if (url === 'worker') {
      const streaming = live === true;
      function send(event) {
        if (res.destroyed) return;
        if (!res.headersSent) {
          res.set({ 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store, no-transform' });
        }
        res.write(JSON.stringify(event) + '\n');
      }
      const answer = await askWorker(payload, partial => { if (streaming) send({ partial }); });
      if (!answer) throw new Error('No model answer');
      if (streaming) {
        send({ answer });
        return res.end();
      }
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
    if (res.headersSent) return res.end();
    return res.status(503).json({ message: 'Llama is unavailable.' });
  } finally {
    active.delete(identity);
  }
}
