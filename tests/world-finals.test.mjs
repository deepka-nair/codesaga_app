import test from 'node:test';
import assert from 'node:assert/strict';
import { interviews, projects, interviewOptions, interviewScore } from '../src/data/worldFinals.js';
import { publishCapstoneToGithub } from '../src/services/githubService.js';
import { finalUnlocked } from '../src/utils/finalChallenge.js';
import { PYTHON_CURRICULUM } from '../src/data/pythonCurriculum.js';

test('all six world interviews have ten answerable questions and their own application', () => {
  for (const [world, questions] of Object.entries(interviews)) {
    assert.equal(questions.length, 10);
    const answers = questions.map((row, index) => {
      const options = interviewOptions(row, index);
      assert.equal(new Set(options).size, 3);
      return options.indexOf(row[1]);
    });
    assert.equal(interviewScore(world, answers), 10);
    assert.equal(interviewScore(world, answers.map(answer => (answer + 1) % 3)), 0);
    assert.ok(projects[world].starter && projects[world].tasks.length >= 3);
  }
});

test('final case unlocks only when the signed-in learner completes its own world', () => {
  const learner = { user: { id: 'test' }, completedChapters: Array.from({ length: 14 }, (_, i) => i + 1) };
  assert.equal(finalUnlocked(learner, 'python'), false);
  const completedMissions = PYTHON_CURRICULUM.map(chapter => chapter.missions.at(-1).id);
  assert.equal(finalUnlocked({ ...learner, completedMissions }, 'python'), true);
  assert.equal(finalUnlocked({ ...learner, completedMissions, isGuest: true }, 'python'), false);
  assert.equal(finalUnlocked({ ...learner, completedMissions: completedMissions.slice(0, -1) }, 'python'), false);
});

test('publishing uploads source, handles failed upload, and retries in the same repository', async t => {
  const calls = [];
  const source = 'print("Café case log")';
  let target;
  let failUpload = true;
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    const body = JSON.parse(request.body);
    calls.push({ url, method: request.method, body });
    if (request.method === 'POST') {
      return Response.json({ name: 'case-log', html_url: 'https://github.com/detective/case-log', owner: { login: 'detective' } }, { status: 201 });
    }
    if (failUpload) return Response.json({ message: 'Contents permission missing' }, { status: 403 });
    return Response.json({ content: { path: 'case_log.py' } }, { status: 201 });
  });

  const args = { token: 'test-token', name: 'case-log', title: 'Case Log Manager', filename: 'case_log.py',
    source, isPrivate: true, onCreated: repo => { target = repo; } };
  await assert.rejects(publishCapstoneToGithub(args), /Contents permission missing/);
  assert.equal(calls[0].body.private, true);
  failUpload = false;
  const url = await publishCapstoneToGithub({ ...args, target });
  assert.equal(url, 'https://github.com/detective/case-log');
  assert.equal(calls.filter(call => call.method === 'POST').length, 1);
  assert.match(calls[2].url, /\/repos\/detective\/case-log\/contents\/case_log\.py$/);
  assert.equal(Buffer.from(calls[2].body.content, 'base64').toString(), source);
});
