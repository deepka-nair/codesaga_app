import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import mongoose from 'mongoose';
import { createServer } from 'vite';
import User from '../models/User.js';
import users from '../routes/users.js';

test('verified account signup, password reset, access control, and progress after logout', async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.AUTH_RATE_LIMIT_MAX = '50';
  process.env.RESEND_API_KEY = 'test-key';
  process.env.OTP_FROM_EMAIL = 'login@example.test';

  const rows = new Map();
  function store(user) {
    const data = user.toObject();
    rows.set(data.email, data);
    return user;
  }
  function model(email) {
    const data = rows.get(email);
    if (!data) return null;
    const user = User.hydrate(data);
    user.save = async () => store(user);
    return user;
  }
  t.mock.method(User, 'findOne', ({ email, userId }) => {
    const user = model(email);
    const result = userId && user?.userId !== userId ? null : user;
    let includePassword = false;
    const query = {
      select(fields) { includePassword = fields === '+password_hash'; return query; },
      async lean() {
        const data = result?.toObject();
        if (data) delete data.password_hash;
        return data;
      },
      then(resolve, reject) {
        if (result && !includePassword) result.password_hash = undefined;
        return Promise.resolve(result).then(resolve, reject);
      }
    };
    return query;
  });
  t.mock.method(User, 'create', async data => store(new User(data)));
  t.mock.method(User, 'findOneAndUpdate', async ({ email }, update) => {
    const user = model(email);
    if (!user) return null;
    user.set(update.$set);
    user.sessionVersion += update.$inc.sessionVersion;
    return store(user);
  });
  t.mock.method(User, 'updateOne', async ({ email }, update) => {
    const user = model(email);
    if (!user) return { matchedCount: 0 };
    user.set(update.$set);
    await user.validate();
    store(user);
    return { matchedCount: 1 };
  });
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = 0; });

  const app = express();
  app.use(express.json());
  app.use('/api/users', users);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const actualFetch = globalThis.fetch;
  const emails = new Map();
  t.mock.method(globalThis, 'fetch', (url, options) => {
    if (url === 'https://api.emailjs.com/api/v1.0/email/send') {
      const { template_params, service_id } = JSON.parse(options.body);
      assert.equal(service_id, 'test-service');
      assert.equal(template_params.email, template_params.to_email);
      assert.match(template_params.otp, /^\d{6}$/);
      emails.set(template_params.email, template_params.otp);
      return Promise.resolve(new Response('OK'));
    }
    if (url === 'https://api.resend.com/emails') {
      const message = JSON.parse(options.body);
      emails.set(message.to[0], message.text.match(/\b\d{6}\b/)[0]);
      return Promise.resolve(new Response('{}', { status: 200 }));
    }
    const target = new URL(url);
    if (target.origin === base) return actualFetch(url, options);
    return actualFetch(base + target.pathname, options);
  });
  const local = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => local.get(key) ?? null,
      setItem: (key, value) => local.set(key, value),
      removeItem: key => local.delete(key)
    }
  });
  t.after(() => { delete globalThis.localStorage; });
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false } });
  t.after(() => vite.close());
  const api = await vite.ssrLoadModule('/src/services/apiService.js');
  const { default: useStore } = await vite.ssrLoadModule('/src/store/useStore.js');
  const { sendEmailOTP, verifyEmailOTP } = await vite.ssrLoadModule('/src/services/otpService.js');
  const { flushPendingProgressSave } = await vite.ssrLoadModule('/src/services/userDatabase.js');
  const email = 'learner@example.test';
  const password = 'Practice123';
  const request = (path, options) => actualFetch(base + '/api/users' + path, options);
  const passwordPost = (path, body) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });

  assert.equal((await passwordPost('/', { email, password })).status, 401);
  assert.equal((await passwordPost('/set-password', { email, password })).status, 401);
  assert.equal((await request('/' + email)).status, 401);
  process.env.EMAILJS_SERVICE_ID = 'test-service';
  process.env.EMAILJS_TEMPLATE_ID = 'test-template';
  process.env.EMAILJS_PUBLIC_KEY = 'test-key';
  assert.equal((await sendEmailOTP(email)).success, true);
  delete process.env.EMAILJS_SERVICE_ID;
  delete process.env.EMAILJS_TEMPLATE_ID;
  delete process.env.EMAILJS_PUBLIC_KEY;
  assert.equal((await verifyEmailOTP(email, '000000')).success, false);
  const verified = await verifyEmailOTP(email, emails.get(email));
  assert.equal(verified.exists, false);
  assert.equal((await api.registerUserInApi(email, 'Learner', password, verified.proof)).success, true);
  assert.equal((await api.setPasswordApi(email, 'Different123', verified.proof)).success, false);
  assert.equal((await passwordPost('/login', { email })).status, 404);

  const signedIn = await api.loginWithPasswordApi(email, password);
  assert.ok(signedIn.token);
  assert.equal((await request('/another@example.test/progress', {
    headers: { Authorization: 'Bearer ' + signedIn.token }
  })).status, 403);
  assert.equal((await request('/' + email + '/certificate')).status, 401);
  useStore.getState().login({ email, name: 'Learner' }, signedIn.user);
  useStore.getState().completeMission('c1_m1', 60, 20);
  useStore.getState().updateCharacter('f3');
  useStore.getState().completeChapter(1, 3, 'python');
  const repository = 'https://github.com/example/case-log';
  useStore.getState().saveFinalChallenge('python', { answers: Array(10).fill(0), source: 'print("Case saved")', repository });
  useStore.getState().selectWorldDifficulty('python', 'Advanced');
  useStore.getState().completeChapter(1);
  const certificate = await useStore.getState().claimWorldCertificate('sql');
  useStore.getState().updateSqlProgress(1, 1);
  useStore.getState().updatePythonProgress(2, 3);
  useStore.getState().logout();
  assert.equal(api.getAuthToken(), null);
  assert.equal(useStore.getState().user, null);
  assert.equal((await flushPendingProgressSave(email)).success, true);

  local.clear();
  const signedBackIn = await api.loginWithPasswordApi(email, password);
  useStore.getState().login({ email, name: 'Learner' }, signedBackIn.user);
  assert.deepEqual(useStore.getState().completedMissions, ['c1_m1']);
  assert.deepEqual(useStore.getState().unlockedChapters, [1, 2]);
  assert.equal(useStore.getState().worldCertificates.sql.id, certificate.id);
  assert.equal((await api.getCertificateFromApi(email)).certificates.worldCertificates.sql.id, certificate.id);
  assert.equal(useStore.getState().xp, 60);
  assert.equal(useStore.getState().character, 'f3');
  assert.deepEqual(useStore.getState().pythonProgress.completedChapters, [1]);
  assert.equal(useStore.getState().finalChallenges.python.source, 'print("Case saved")');
  assert.equal(useStore.getState().finalChallenges.python.repository, repository);
  assert.equal(useStore.getState().worldDifficulties.python, 'Advanced');
  assert.equal(useStore.getState().coins, 20);
  assert.equal(useStore.getState().sqlProgress.currentMissionIndex, 1);
  assert.equal(useStore.getState().pythonProgress.currentChapter, 2);
  assert.equal(useStore.getState().pythonProgress.currentMissionIndex, 3);
  assert.equal((await api.getUserFromApi(email)).user.worldProgress.sqlProgress.currentMissionIndex, 1);

  const resetEmail = 'reset@example.test';
  const oldAccount = store(new User({
    email: resetEmail, userId: 'test-reset', username: 'Reset',
    password_hash: rows.get(email).password_hash
  }));
  const oldLogin = await api.loginWithPasswordApi(resetEmail, password);
  assert.ok(oldLogin.token);
  assert.equal((await sendEmailOTP(resetEmail)).success, true);
  const reset = await verifyEmailOTP(resetEmail, emails.get(resetEmail));
  assert.equal(reset.exists, true);
  assert.equal((await api.setPasswordApi(resetEmail, 'Different123', reset.proof)).user.userId, oldAccount.userId);
  assert.equal((await api.loginWithPasswordApi(resetEmail, password)).success, false);
  assert.equal((await request('/' + resetEmail, {
    headers: { Authorization: 'Bearer ' + oldLogin.token }
  })).status, 401);
  assert.equal((await api.loginWithPasswordApi(resetEmail, 'Different123')).success, true);
});
