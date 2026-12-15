import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import User from '../models/User.js';
import { askLlama, claimTutorJob, finishTutorJob } from './llamaTutor.js';
import { difficulties, worldNames } from '../src/services/worldPractice.js';

const router = express.Router();
const developerEmails = new Set(['deepkav5008.sse@saveetha.com', 'deepkanair8@gmail.com']);

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

/**
 * Mask PII email addresses for safe logging in production
 * e.g., deepkav5008.sse@saveetha.com -> d***e@saveetha.com
 */
const maskEmail = (email) => {
  const clean = normalizeEmail(email);
  if (!clean || !clean.includes('@')) return 'anonymous';
  const [local, domain] = clean.split('@');
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local[0]}${'*'.repeat(Math.max(1, local.length - 2))}${local.slice(-1)}@${domain}`;
};

const processSecret = crypto.randomBytes(32);

function sessionSecret() {
  const configured = process.env.SESSION_SECRET || process.env.JWT_SECRET || process.env.MONGODB_URI;
  return configured
    ? crypto.createHmac('sha256', configured).update('codesaga-session-v2').digest()
    : processSecret;
}

/**
 * Create a cryptographically signed, tamper-proof session token (HMAC-SHA256).
 */
export const createAuthToken = (user) => {
  const payload = {
    userId: user.userId || user._id?.toString() || 'USR_UNKNOWN',
    email: normalizeEmail(user.email),
    version: user.sessionVersion || 0,
    iat: Date.now(),
    exp: Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days validity
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', sessionSecret()).update(encodedPayload).digest('base64url');
  return `${encodedPayload}.${signature}`;
};

/**
 * Verify and decode an HMAC-signed session token with timing-safe comparison.
 */
export const verifyAuthToken = (tokenStr) => {
  if (!tokenStr || typeof tokenStr !== 'string') return null;
  const parts = tokenStr.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  const expectedSignature = crypto.createHmac('sha256', sessionSecret()).update(encodedPayload).digest('base64url');

  if (!/^[A-Za-z0-9_-]{43}$/.test(signature)) return null;
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!payload.email || !Number.isFinite(payload.exp) || Date.now() >= payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
};

/**
 * Extract authenticated user credentials from Authorization Bearer or x-auth-token headers.
 */
export const extractAuthUser = (req) => {
  const authHeader = req.headers.authorization;
  let token = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7).trim();
  } else if (req.headers['x-auth-token']) {
    token = String(req.headers['x-auth-token']).trim();
  }
  if (!token) return null;
  return verifyAuthToken(token);
};

export async function requireSession(req, res, next) {
  const token = extractAuthUser(req);
  if (!token) return res.status(401).json({ success: false, message: 'Please sign in.' });
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: 'Database temporarily unavailable.' });
  }
  const user = await User.findOne({ email: token.email, userId: token.userId })
    .select('email role sessionVersion').lean();
  if (!user || (user.sessionVersion || 0) !== token.version) {
    return res.status(401).json({ success: false, message: 'Please sign in again.' });
  }
  req.authUser = user;
  next();
}

function requireAccountOwner(req, res, next) {
  if (req.authUser.email !== normalizeEmail(req.params.email)) {
    return res.status(403).json({ success: false, message: 'Access denied for this account.' });
  }
  next();
}

/**
 * In-memory sliding-window IP rate limiter for authentication endpoints.
 * Enforces 10 attempts per 15-minute window per IP with automatic memory cleanup.
 * 
 * SEC-02 Compliance:
 * Production default is strictly 10 attempts per 15-minute window.
 * In explicit non-production test/staging environments (NODE_ENV === 'test' or
 * TEST_MODE === 'true'), process.env.AUTH_RATE_LIMIT_MAX can configure an elevated
 * threshold if requested for specific test runs. It NEVER activates by default in production.
 */
const loginAttempts = new Map();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_LOGIN_ATTEMPTS = 10;

const getMaxLoginAttempts = () => {
  const isTestEnv = process.env.NODE_ENV === 'test' || process.env.TEST_MODE === 'true';
  if (isTestEnv && process.env.AUTH_RATE_LIMIT_MAX) {
    const parsed = parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return DEFAULT_MAX_LOGIN_ATTEMPTS;
};

setInterval(() => {
  const now = Date.now();
  for (const [key, record] of loginAttempts.entries()) {
    if (now - record.startTime > RATE_LIMIT_WINDOW_MS) {
      loginAttempts.delete(key);
    }
  }
}, 10 * 60 * 1000).unref();

export const authRateLimiter = (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const record = loginAttempts.get(ip) || { count: 0, startTime: now };

  if (now - record.startTime > RATE_LIMIT_WINDOW_MS) {
    record.count = 1;
    record.startTime = now;
    loginAttempts.set(ip, record);
    return next();
  }

  record.count++;
  loginAttempts.set(ip, record);

  const effectiveMax = getMaxLoginAttempts();
  if (record.count > effectiveMax) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - record.startTime)) / 1000);
    res.setHeader('Retry-After', retryAfterSec);
    return res.status(429).json({
      success: false,
      message: 'Too many authentication attempts. Please try again after 15 minutes.'
    });
  }

  next();
};

/**
 * Strict schema & range validation for progress update payloads
 */
const validateProgressInput = (data) => {
  if (!data || typeof data !== 'object') {
    return { valid: false, message: 'Invalid progress data format.' };
  }
  const clean = {};
  if (data.worldDifficulties && typeof data.worldDifficulties === 'object') {
    clean.worldDifficulties = Object.fromEntries(Object.keys(worldNames)
      .filter(world => difficulties.includes(data.worldDifficulties[world]))
      .map(world => [world, data.worldDifficulties[world]]));
  }
  if (data.finalChallenges && typeof data.finalChallenges === 'object') {
    clean.finalChallenges = {};
    for (const world of ['sql', 'python', 'java', 'frontend', 'cpp', 'backend']) {
      const challenge = data.finalChallenges[world];
      if (!challenge || typeof challenge !== 'object') continue;
      const entry = {};
      if (Array.isArray(challenge.answers) && challenge.answers.length === 10 &&
          challenge.answers.every(answer => Number.isInteger(answer) && answer >= 0 && answer <= 2)) {
        entry.answers = challenge.answers;
      }
      if (typeof challenge.source === 'string') entry.source = challenge.source.slice(0, 7500);
      if (typeof challenge.repository === 'string' && /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(challenge.repository)) {
        entry.repository = challenge.repository;
      }
      clean.finalChallenges[world] = entry;
    }
  }

  if (data.character !== undefined) {
    if (typeof data.character !== 'string' || !/^[mf][1-6]$/.test(data.character)) {
      return { valid: false, message: 'Choose a valid CodeSaga portrait.' };
    }
    clean.character = data.character;
  }

  if (data.xp !== undefined) {
    if (typeof data.xp !== 'number' || !Number.isFinite(data.xp) || data.xp < 0 || data.xp > 10000000) {
      return { valid: false, message: 'XP must be a non-negative number up to 10,000,000.' };
    }
    clean.xp = Math.floor(data.xp);
  }

  if (data.level !== undefined) {
    if (typeof data.level !== 'number' || !Number.isFinite(data.level) || data.level < 1 || data.level > 1000) {
      return { valid: false, message: 'Level must be an integer between 1 and 1,000.' };
    }
    clean.level = Math.floor(data.level);
  }

  if (data.coins !== undefined) {
    if (typeof data.coins !== 'number' || !Number.isFinite(data.coins) || data.coins < 0 || data.coins > 5000000) {
      return { valid: false, message: 'Coins must be a non-negative number up to 5,000,000.' };
    }
    clean.coins = Math.floor(data.coins);
  }

  if (data.streak !== undefined) {
    if (typeof data.streak !== 'number' || !Number.isFinite(data.streak) || data.streak < 0 || data.streak > 10000) {
      return { valid: false, message: 'Streak must be a non-negative integer.' };
    }
    clean.streak = Math.floor(data.streak);
  }

  if (data.completedMissions !== undefined) {
    if (!Array.isArray(data.completedMissions)) {
      return { valid: false, message: 'completedMissions must be an array.' };
    }
    clean.completedMissions = data.completedMissions.map(m => String(m).trim().slice(0, 100)).filter(Boolean);
  }

  if (data.completedChapters !== undefined) {
    if (!Array.isArray(data.completedChapters)) {
      return { valid: false, message: 'completedChapters must be an array.' };
    }
    clean.completedChapters = data.completedChapters.map(c => Number(c)).filter(c => Number.isInteger(c) && c >= 0);
  }

  if (data.unlockedChapters !== undefined) {
    if (!Array.isArray(data.unlockedChapters)) {
      return { valid: false, message: 'unlockedChapters must be an array.' };
    }
    clean.unlockedChapters = data.unlockedChapters.map(c => Number(c)).filter(c => Number.isInteger(c) && c >= 1);
  }

  if (data.currentWorld !== undefined) {
    const allowedWorlds = ['sql', 'python', 'java', 'frontend', 'cpp', 'backend'];
    const worldStr = String(data.currentWorld).trim().toLowerCase();
    if (!allowedWorlds.includes(worldStr)) {
      return { valid: false, message: `Invalid currentWorld: must be one of ${allowedWorlds.join(', ')}` };
    }
    clean.currentWorld = worldStr;
  }

  if (data.earnedAchievements !== undefined && Array.isArray(data.earnedAchievements)) {
    clean.earnedAchievements = data.earnedAchievements.map(a => String(a).trim().slice(0, 100)).filter(Boolean);
  }

  if (data.worldProgress && typeof data.worldProgress === 'object') {
    clean.worldProgress = data.worldProgress;
  }

  if (data.certificates && typeof data.certificates === 'object') {
    clean.certificates = data.certificates;
  }

  if (data.worldCertificates && typeof data.worldCertificates === 'object') {
    clean.worldCertificates = data.worldCertificates;
  }

  return { valid: true, clean };
};

/**
 * Safe error message generator that prevents internal diagnostic leaks in production
 */
const safeErrorResponse = (res, statusCode, publicMessage, error) => {
  const isProduction = process.env.NODE_ENV === 'production';
  console.error(`[Error ${statusCode}] ${publicMessage}:`, error?.stack || error?.message || error);
  return res.status(statusCode).json({
    success: false,
    message: publicMessage,
    error: isProduction ? publicMessage : (error?.message || publicMessage)
  });
};

/**
 * Validate password requirements:
 * - Minimum 8 characters
 * - At least one letter
 * - At least one number
 */
const validatePassword = (password) => {
  if (!password || typeof password !== 'string') {
    return { valid: false, message: 'Password is required.' };
  }
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (Buffer.byteLength(password) > 72) {
    return { valid: false, message: 'Password must fit within 72 UTF-8 bytes.' };
  }
  if (!/[a-zA-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number.' };
  }
  return { valid: true };
};

const verificationRequests = new Map();
const EMAIL_CODE_TTL = 10 * 60 * 1000;
const validEmail = (email) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

setInterval(() => {
  for (const [email, request] of verificationRequests) {
    if (request.expiresAt <= Date.now()) verificationRequests.delete(email);
  }
}, 60_000).unref();

const emailVerificationRequired = (res) => res.status(401).json({
  success: false, message: 'Verify your email with a new code before continuing.'
});

function emailJsSettings() {
  const service_id = process.env.EMAILJS_SERVICE_ID || process.env.VITE_EMAILJS_SERVICE_ID;
  const template_id = process.env.EMAILJS_TEMPLATE_ID || process.env.VITE_EMAILJS_TEMPLATE_ID;
  const user_id = process.env.EMAILJS_PUBLIC_KEY || process.env.VITE_EMAILJS_PUBLIC_KEY;
  if (!service_id || !template_id || !user_id) return null;
  return { service_id, template_id, user_id, accessToken: process.env.EMAILJS_PRIVATE_KEY || undefined };
}

export function emailVerificationConfigured() {
  return Boolean(emailJsSettings() || (process.env.RESEND_API_KEY && process.env.OTP_FROM_EMAIL));
}

router.post('/tutor', requireSession, askLlama);
router.post('/tutor-worker/next', claimTutorJob);
router.post('/tutor-worker/:id/result', finishTutorJob);

router.post('/email-code', authRateLimiter, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
  const previous = verificationRequests.get(email);
  if (previous && Date.now() - previous.sentAt < 30_000) {
    return res.status(429).json({ success: false, message: 'Wait 30 seconds before requesting another code.' });
  }
  if (!emailVerificationConfigured() || mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: 'Email verification is temporarily unavailable.' });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const request = { code, sentAt: Date.now(), expiresAt: Date.now() + EMAIL_CODE_TTL, attempts: 5 };
  verificationRequests.set(email, request);
  try {
    const settings = emailJsSettings();
    const delivery = settings ? await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        ...settings,
        template_params: { email, to_email: email, otp: code }
      })
    }) : await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: process.env.OTP_FROM_EMAIL, to: [email], subject: 'Your CodeSaga verification code',
        text: `Your CodeSaga verification code is ${code}. It expires in 10 minutes.`
      })
    });
    if (!delivery.ok) throw new Error(`Email provider HTTP ${delivery.status}`);
    return res.json({ success: true, message: 'Check your email for a verification code.' });
  } catch (error) {
    if (verificationRequests.get(email) === request) verificationRequests.delete(email);
    return safeErrorResponse(res, 503, 'Unable to send a verification code. Please try again.', error);
  }
});

router.post('/verify-email-code', authRateLimiter, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const request = verificationRequests.get(email);
  if (!request?.code || request.expiresAt <= Date.now() || request.attempts <= 0) return emailVerificationRequired(res);
  request.attempts--;
  if (request.code !== req.body?.code) return emailVerificationRequired(res);

  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: 'Database temporarily unavailable.' });
  }
  request.code = null;
  try {
    const user = await User.findOne({ email }).select('_id').lean();
    request.proof = crypto.randomBytes(32).toString('base64url');
    request.expiresAt = Date.now() + EMAIL_CODE_TTL;
    return res.json({ success: true, exists: Boolean(user), proof: request.proof });
  } catch (error) {
    if (verificationRequests.get(email) === request) verificationRequests.delete(email);
    return safeErrorResponse(res, 503, 'Unable to verify your email.', error);
  }
});

router.get('/:email', requireSession, requireAccountOwner, async (req, res) => {
  const email = normalizeEmail(req.params.email);
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, message: 'Database temporarily unavailable.' });
  }
  try {
    const user = await User.findOne({ email }).select('-sessionVersion').lean();
    if (!user) return res.status(404).json({ success: false, exists: false });
    return res.json({ success: true, exists: true, user });
  } catch (error) {
    return safeErrorResponse(res, 500, 'Database lookup error', error);
  }
});

function saveVerifiedPassword(creatingAccount) {
  return async (req, res) => {
    const { email, username, password, proof } = req.body || {};
    const cleanEmail = normalizeEmail(email);
    const request = verificationRequests.get(cleanEmail);
    if (!request?.proof || request.expiresAt <= Date.now() || request.proof !== proof) {
      return emailVerificationRequired(res);
    }
    const validation = validatePassword(password);
    if (!validation.valid) return res.status(400).json({ success: false, message: validation.message });
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database temporarily unavailable.' });
    }
    verificationRequests.delete(cleanEmail);

    try {
      const password_hash = await bcrypt.hash(password, 12);
      const role = developerEmails.has(cleanEmail) ? 'developer' : 'user';
      const data = { password_hash, role, verified: true, lastLogin: new Date() };
      let user;
      if (creatingAccount) {
        user = await User.create({
          ...data, email: cleanEmail, userId: `USR_${crypto.randomUUID()}`,
          username: String(username || '').trim().slice(0, 100) || cleanEmail.split('@')[0]
        });
      } else {
        user = await User.findOneAndUpdate({ email: cleanEmail }, { $set: data, $inc: { sessionVersion: 1 } }, { new: true, runValidators: true });
        if (!user) return res.status(404).json({ success: false, message: 'Account unavailable. Request a new code.' });
      }
      const profile = user.toObject();
      delete profile.password_hash;
    delete profile.sessionVersion;
      return res.status(creatingAccount ? 201 : 200).json({
        success: true, user: profile, token: createAuthToken(user)
      });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ success: false, message: 'Account already exists. Sign in or request a password reset.' });
      return safeErrorResponse(res, 500, 'Unable to save password. Request a new code to try again.', error);
    }
  };
}

router.post('/', authRateLimiter, saveVerifiedPassword(true));
router.post('/set-password', authRateLimiter, saveVerifiedPassword(false));

/**
 * POST /api/users/login-password
 * Authenticate existing user with email + password (Rate limited)
 */
router.post('/login-password', authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = normalizeEmail(email);

    console.log(`[MongoDB Password Login] Request received for: ${maskEmail(cleanEmail)}`);

    if (!cleanEmail || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Incorrect email or password.' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Unable to connect to CodeSaga. Please try again.' });
    }

    const user = await User.findOne({ email: cleanEmail }).select('+password_hash');

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Incorrect email or password.',
        message: 'Incorrect email or password.'
      });
    }

    if (!user.password_hash) {
      return res.status(401).json({ 
        success: false, 
        error: 'Password not configured. Please verify your email and create a password.',
        message: 'Password not configured. Please verify your email and create a password.',
        requiresOtpSetup: true
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        error: 'Incorrect email or password.',
        message: 'Incorrect email or password.' 
      });
    }

    user.lastLogin = new Date();
    if (developerEmails.has(cleanEmail)) {
      user.role = 'developer';
    }
    await user.save();

    const userObj = user.toObject();
    delete userObj.password_hash;
    delete userObj.sessionVersion;
    const token = createAuthToken(user);

    return res.json({
      success: true,
      exists: true,
      user: userObj,
      token
    });
  } catch (error) {
    return safeErrorResponse(res, 500, 'Incorrect email or password.', error);
  }
});

/**
 * GET /api/users/:email/progress
 * Get progress stored in MongoDB (Ownership & authentication enforced)
 */
router.get('/:email/progress', requireSession, requireAccountOwner, async (req, res) => {
  try {
    const cleanEmail = normalizeEmail(req.params.email);
    if (!cleanEmail || cleanEmail.includes('guest_')) {
      return res.json({ success: true, isGuest: true, progress: null });
    }

    console.log(`[MongoDB Progress Lookup] Fetch progress for: ${maskEmail(cleanEmail)}`);

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Progress storage is temporarily unavailable.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({
      success: true,
      progress: {
        xp: user.xp,
        level: user.level,
        coins: user.coins,
        streak: user.streak,
        character: user.character,
        completedMissions: user.completedMissions,
        completedChapters: user.completedChapters,
        unlockedChapters: user.unlockedChapters,
        currentWorld: user.currentWorld,
        earnedAchievements: user.earnedAchievements,
        finalChallenges: user.finalChallenges,
        worldDifficulties: user.worldDifficulties,
        worldProgress: user.worldProgress,
        certificates: user.certificates
      }
    });
  } catch (error) {
    return safeErrorResponse(res, 500, 'Failed to fetch progress', error);
  }
});

/**
 * PUT /api/users/:email/progress
 * Update progress snapshot in MongoDB (Ownership & authentication enforced + strict input validation)
 */
router.put('/:email/progress', requireSession, requireAccountOwner, async (req, res) => {
  try {
    const cleanEmail = normalizeEmail(req.params.email);
    if (!cleanEmail || cleanEmail.includes('guest_')) {
      return res.json({ success: true, isGuest: true, message: 'Guest progress ignored' });
    }

    console.log(`[MongoDB Progress Update] Updating progress for: ${maskEmail(cleanEmail)}`);

    if (mongoose.connection.readyState !== 1) {
      console.warn('[MongoDB Progress Update] Database not connected. Progress not saved to cloud.');
      return res.status(503).json({ success: false, message: 'Progress storage is temporarily unavailable.' });
    }

    // Input Validation
    const validation = validateProgressInput(req.body);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.message });
    }
    const progressData = validation.clean;

    const { worldProgress, certificates, worldCertificates, finalChallenges, worldDifficulties, ...fields } = progressData;
    for (const world of ['sql', 'python', 'java', 'frontend', 'cpp', 'backend']) {
      if (worldDifficulties?.[world]) fields['worldDifficulties.' + world] = worldDifficulties[world];
      for (const [key, value] of Object.entries(finalChallenges?.[world] || {})) {
        fields['finalChallenges.' + world + '.' + key] = value;
      }
      const progress = worldProgress?.[world + 'Progress'];
      for (const key of ['currentChapter', 'currentMissionIndex', 'completedChapters', 'completedMissions']) {
        if (progress?.[key] !== undefined) fields['worldProgress.' + world + 'Progress.' + key] = progress[key];
      }
    }
    for (const key of ['certificateIssued', 'certificateId', 'certificateIssuedAt', 'certificateName']) {
      if (certificates?.[key] !== undefined) fields['certificates.' + key] = certificates[key];
    }
    for (const world of ['sql', 'python', 'java', 'frontend', 'cpp', 'backend']) {
      const record = worldCertificates?.[world] || certificates?.worldCertificates?.[world];
      if (record?.id && record?.issued_at) {
        fields['certificates.worldCertificates.' + world] = {
          id: String(record.id).slice(0, 50),
          issued_at: String(record.issued_at).slice(0, 50),
          world_id: world
        };
      }
    }
    if (Object.keys(fields).length) {
      const result = await User.updateOne({ email: cleanEmail }, { $set: fields }, { runValidators: true });
      if (!result.matchedCount) return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.json({
      success: true,
      message: 'Progress updated successfully in MongoDB Atlas (codesaga_users)'
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ success: false, message: 'Invalid saved progress.' });
    }
    return safeErrorResponse(res, 500, 'Failed to update progress', error);
  }
});

/**
 * GET /api/users/:email/certificate
 * Retrieve certificate details for a user from MongoDB (Ownership & authentication enforced)
 */
router.get('/:email/certificate', requireSession, requireAccountOwner, async (req, res) => {
  try {
    const cleanEmail = normalizeEmail(req.params.email);
    if (!cleanEmail || cleanEmail.includes('guest_')) {
      return res.status(404).json({ success: false, message: 'No certificates found for guest session.' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database temporarily unavailable. Please try again.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const hasCert = Boolean(
      user.certificates && 
      (user.certificates.certificateIssued || user.certificates.certificateId || Object.keys(user.certificates.worldCertificates || {}).length > 0)
    );

    if (!hasCert) {
      return res.status(404).json({ 
        success: false, 
        message: 'No official certificates have been issued to this account yet.' 
      });
    }

    return res.json({
      success: true,
      certificates: user.certificates
    });
  } catch (error) {
    return safeErrorResponse(res, 500, 'Failed to retrieve certificate', error);
  }
});

/**
 * PUT /api/users/:email/certificate
 * Save or update certificate details (Ownership & authentication enforced)
 */
router.put('/:email/certificate', requireSession, requireAccountOwner, async (req, res) => {
  try {
    const cleanEmail = normalizeEmail(req.params.email);
    if (!cleanEmail || cleanEmail.includes('guest_')) {
      return res.json({ success: true, isGuest: true });
    }

    const { worldId, certificateId, certificateIssuedAt, certificateName } = req.body;

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Certificate storage is temporarily unavailable.' });
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (worldId) {
      const allowedWorlds = ['sql', 'python', 'java', 'frontend', 'cpp', 'backend'];
      const cleanWorld = String(worldId).trim().toLowerCase();
      if (!allowedWorlds.includes(cleanWorld)) {
        return res.status(400).json({ success: false, message: 'Invalid worldId specified for certificate.' });
      }

      const currentCerts = user.certificates?.worldCertificates || {};
      const newCert = {
        id: String(certificateId || '').trim().slice(0, 50),
        issued_at: certificateIssuedAt || new Date().toISOString(),
        world_id: cleanWorld
      };

      user.certificates.worldCertificates = {
        ...currentCerts,
        [cleanWorld]: newCert
      };
    } else {
      user.certificates.certificateIssued = true;
      if (certificateId) user.certificates.certificateId = String(certificateId).trim().slice(0, 50);
      if (certificateIssuedAt) user.certificates.certificateIssuedAt = String(certificateIssuedAt).trim().slice(0, 50);
      if (certificateName) user.certificates.certificateName = String(certificateName).trim().slice(0, 100);
    }

    user.markModified('certificates');
    await user.save();

    return res.json({
      success: true,
      certificates: user.certificates
    });
  } catch (error) {
    return safeErrorResponse(res, 500, 'Failed to update certificate', error);
  }
});

export default router;
