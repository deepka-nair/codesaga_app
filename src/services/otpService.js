import { API_BASE_URL } from './apiService';

async function requestVerification(endpoint, body) {
  try {
    const response = await fetch(API_BASE_URL + '/api/users/' + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000)
    });
    return await response.json();
  } catch {
    return { success: false, message: 'Unable to reach CodeSaga. Please try again.' };
  }
}

export const sendEmailOTP = email => requestVerification('email-code', { email });
export const verifyEmailOTP = (email, code) => requestVerification('verify-email-code', { email, code: code.trim() });
