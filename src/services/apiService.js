/**
 * CodeSaga Frontend API Service
 * -------------------------------------------------------------
 * Communicates with the Node.js + Express backend API connected to MongoDB Atlas.
 * Never connects React/Vite directly to MongoDB and never exposes credentials.
 */

export const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'https://codesaga-app-3.onrender.com';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

let activeAuthToken = null;

export function setAuthToken(token) {
  activeAuthToken = token;
  try {
    if (token) localStorage.setItem('codesaga_auth_token', token);
    else localStorage.removeItem('codesaga_auth_token');
  } catch (e) {}
}

export function getAuthToken() {
  if (!activeAuthToken) {
    try {
      activeAuthToken = localStorage.getItem('codesaga_auth_token');
    } catch (e) {}
  }
  return activeAuthToken;
}

function getAuthHeaders(existingHeaders = {}) {
  const headers = { ...existingHeaders };
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Resilient fetch helper with automatic retry for server cold starts (Render/MongoDB)
 */
async function fetchWithRetry(url, options = {}, retries = 3, delayMs = 1500) {
  for (let i = 0; i < retries; i++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);
      try {
        return await fetch(url, { ...options, signal: controller.signal });
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
    }
  }
}

/**
 * Fetch user account from MongoDB via Express API
 */
export async function getUserFromApi(email) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || cleanEmail.includes('guest_')) {
    return { success: true, exists: false, isGuest: true, hasPassword: false };
  }

  try {
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/${encodeURIComponent(cleanEmail)}`, { headers: getAuthHeaders() });
    if (!res.ok) return { success: false, status: res.status };
    return await res.json();
  } catch (error) {
    console.error('Error in getUserFromApi:', error);
    return { success: false, offline: true, message: error.message };
  }
}

/**
 * Register a new user in MongoDB via Express API (with optional password)
 */
export async function registerUserInApi(email, username, password, proof) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || cleanEmail.includes('guest_')) {
    return { success: true, isGuest: true };
  }

  try {
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, username, password, proof })
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, message: data.message || `Server error (${res.status})` };
    }
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  } catch (error) {
    console.error('Error in registerUserInApi:', error);
    return { success: false, offline: true, message: error.message };
  }
}

/**
 * Authenticate existing user with Email + Password via Express API
 */
export async function loginWithPasswordApi(email, password) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !password) {
    return { success: false, message: 'Incorrect email or password.' };
  }

  try {
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/login-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password })
    });
    let data;
    try {
      data = await res.json();
    } catch (e) {
      data = { message: 'Incorrect email or password.' };
    }
    if (!res.ok) {
      return { 
        success: false, 
        message: data.error || data.message || 'Incorrect email or password.',
        requiresOtpSetup: Boolean(data.requiresOtpSetup)
      };
    }
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  } catch (error) {
    console.error('Error in loginWithPasswordApi:', error);
    return { success: false, offline: true, message: 'Unable to connect to CodeSaga backend. Please try again.' };
  }
}

/**
 * Configure CodeSaga Password for verified user email via Express API
 */
export async function setPasswordApi(email, password, proof) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || !password) {
    return { success: false, message: 'Password is required.' };
  }

  try {
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/set-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password, proof })
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, message: data.message || 'Failed to save password.' };
    }
    if (data.token) {
      setAuthToken(data.token);
    }
    return data;
  } catch (error) {
    console.error('Error in setPasswordApi:', error);
    return { success: false, offline: true, message: 'Unable to connect to CodeSaga backend. Please try again.' };
  }
}

/**
 * Fetch progress from MongoDB via Express API (authenticated & ownership protected)
 */
export async function getUserProgressFromApi(email) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || cleanEmail.includes('guest_')) {
    return { success: true, isGuest: true, progress: null };
  }

  try {
    const headers = getAuthHeaders();
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/${encodeURIComponent(cleanEmail)}/progress`, { headers });
    if (!res.ok) {
      throw new Error(`API responded with status ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error('Error in getUserProgressFromApi:', error);
    return { success: false, offline: true, message: error.message };
  }
}

/**
 * Save user progress snapshot to MongoDB via Express API (authenticated & ownership protected)
 */
export const worldProgressKeys = ['sqlProgress', 'pythonProgress', 'javaProgress', 'frontendProgress', 'cppProgress', 'backendProgress'];

export async function requestWorldPlan(email, world, difficulty) {
  const response = await fetchWithRetry(
    API_BASE_URL + '/api/users/' + encodeURIComponent(email) + '/world-plan/' + encodeURIComponent(world),
    {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ difficulty })
    }
  );
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Could not load your saved questions.');
  return result.plan;
}

function progressPayload(state) {
  const values = ['xp', 'level', 'coins', 'streak', 'character', 'completedMissions', 'completedChapters',
    'unlockedChapters', 'currentWorld', 'earnedAchievements', 'finalChallenges'];
  const payload = Object.fromEntries(values.map(key => [key, state[key]]));
  payload.worldProgress = {
    ...state.worldProgress,
    ...Object.fromEntries(worldProgressKeys.filter(key => state[key]).map(key => [key, state[key]]))
  };
  const certificateKeys = ['certificateIssued', 'certificateId', 'certificateName', 'certificateIssuedAt', 'worldCertificates'];
  payload.certificates = {
    ...state.certificates,
    ...Object.fromEntries(certificateKeys.filter(key => state[key] !== undefined).map(key => [key, state[key]]))
  };
  return payload;
}

export async function saveUserProgressToApi(email, progressData, token = getAuthToken()) {
  try {
    const body = JSON.stringify(progressPayload(progressData));
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/${encodeURIComponent(normalizeEmail(email))}/progress`, {
      method: 'PUT',
      keepalive: new TextEncoder().encode(body).length <= 60000,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body
    });
    return res.ok ? await res.json() : { success: false, status: res.status };
  } catch {
    return { success: false, offline: true };
  }
}

const queues = new Map();

export function debouncedSaveProgressToApi(email, progressData, delayMs = 1500, onSaved) {
  const key = normalizeEmail(email);
  if (!key || progressData.isGuest) return;
  const queue = queues.get(key) || {};
  queues.set(key, queue);
  queue.pending = { progressData, token: getAuthToken(), onSaved };
  clearTimeout(queue.timer);
  queue.timer = setTimeout(() => flushPendingProgressSaveToApi(key), delayMs);
}

export function flushPendingProgressSaveToApi(email) {
  const key = normalizeEmail(email);
  const queue = queues.get(key);
  if (!queue) return Promise.resolve({ success: true });
  clearTimeout(queue.timer);
  if (!queue.pending) return queue.inFlight;
  const { progressData, token, onSaved } = queue.pending;
  queue.pending = null;
  const request = Promise.resolve(queue.inFlight).then(() => saveUserProgressToApi(key, progressData, token));
  queue.inFlight = request;
  return request.then(result => {
    onSaved?.(result);
    if (queue.inFlight === request && !queue.pending) queues.delete(key);
    return result;
  });
}

/**
 * Issue or update certificate in MongoDB via Express API (authenticated & ownership protected)
 */
export async function saveCertificateToApi(email, certPayload) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || cleanEmail.includes('guest_')) {
    return { success: true, isGuest: true };
  }

  try {
    const headers = getAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/${encodeURIComponent(cleanEmail)}/certificate`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(certPayload)
    });
    if (!res.ok) {
      throw new Error(`API responded with status ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error('Error in saveCertificateToApi:', error);
    return { success: false, offline: true, message: error.message };
  }
}

/**
 * Fetch certificate from MongoDB via Express API (authenticated & ownership protected)
 */
export async function getCertificateFromApi(email) {
  const cleanEmail = normalizeEmail(email);
  if (!cleanEmail || cleanEmail.includes('guest_')) {
    return { success: false, message: 'No certificates found for guest session.' };
  }

  try {
    const headers = getAuthHeaders();
    const res = await fetchWithRetry(`${API_BASE_URL}/api/users/${encodeURIComponent(cleanEmail)}/certificate`, { headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { 
        success: false, 
        status: res.status, 
        message: data.message || `Certificate not found (${res.status})` 
      };
    }
    return data;
  } catch (error) {
    console.error('Error in getCertificateFromApi:', error);
    return { success: false, offline: true, message: 'Server is unavailable. Could not load certificate.' };
  }
}
