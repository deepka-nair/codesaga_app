import express from 'express';
import { requireSession } from './users.js';

const router = express.Router();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS = 10;
const requestsByClient = new Map();

setInterval(() => {
  const threshold = Date.now() - WINDOW_MS;
  for (const [key, times] of requestsByClient) {
    if (times.at(-1) < threshold) requestsByClient.delete(key);
  }
}, WINDOW_MS).unref();

function allowRequest(req) {
  const key = req.authUser.email;
  const now = Date.now();
  const requests = (requestsByClient.get(key) || []).filter((time) => now - time < WINDOW_MS);
  if (requests.length >= MAX_REQUESTS) return false;
  requests.push(now);
  requestsByClient.set(key, requests);
  return true;
}

function text(value, maxLength) {
  return String(value || '').trim().slice(0, maxLength);
}

router.post('/hint', requireSession, async (req, res) => {
  if (!allowRequest(req)) {
    return res.status(429).json({ success: false, error: 'Too many tutor requests. Please wait a few minutes.' });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({
      success: false,
      error: 'AI Tutor is not configured yet. Add OPENAI_API_KEY to the server environment.'
    });
  }

  const subject = text(req.body?.subject, 40);
  const missionTitle = text(req.body?.missionTitle, 160);
  const missionStory = text(req.body?.missionStory, 1600);
  const learnerCode = text(req.body?.learnerCode, 4000);
  const question = text(req.body?.question, 600);

  if (!subject || !missionTitle || !question) {
    return res.status(400).json({ success: false, error: 'Subject, mission, and question are required.' });
  }

  const prompt = `You are CodeSaga Tutor, a supportive programming teacher.\n\nSubject: ${subject}\nMission: ${missionTitle}\nMission context: ${missionStory}\nLearner code or answer:\n${learnerCode || '(none provided)'}\nLearner question: ${question}\n\nGive one concise, actionable hint or explanation in under 140 words. Teach the concept and point to the next step. Do not provide a full final answer, a complete solution, or a query/code block that directly solves the mission.`;

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-6-luna',
        input: prompt,
        max_output_tokens: 240
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('AI tutor request failed:', data?.error?.message || response.status);
      return res.status(502).json({ success: false, error: 'The AI Tutor could not respond. Please try again.' });
    }

    const reply = text(data.output?.flatMap(item => item.content || [])
      .filter(part => part.type === 'output_text').map(part => part.text).join('\n'), 1400);
    if (!reply) return res.status(502).json({ success: false, error: 'The AI Tutor returned an empty reply.' });
    return res.json({ success: true, reply });
  } catch (error) {
    console.error('AI tutor unavailable:', error.message);
    return res.status(503).json({ success: false, error: 'The AI Tutor is temporarily unavailable.' });
  }
});

export default router;
