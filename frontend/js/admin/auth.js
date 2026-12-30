export const API_BASE = document.querySelector('meta[name="shems-api-base"]')?.content?.trim().replace(/\/$/, '')
  || 'http://localhost:8080/api';
export const CREDENTIALS_KEY = 'shems-auth-session';
const LEGACY_CREDENTIALS_KEY = 'shems-api-credentials';

function encodeBasic(value) {
  const bytes = new TextEncoder().encode(value);
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}

export function getCredentials() {
  try {
    const saved = sessionStorage.getItem(CREDENTIALS_KEY);
    if (!saved) return null;
    const credentials = JSON.parse(saved);
    if (typeof credentials.username === 'string' && credentials.username
      && typeof credentials.password === 'string' && credentials.password) {
      return credentials;
    }
  } catch {
    clearCredentials();
  }
  clearCredentials();
  return null;
}

export async function signIn(username, password) {
  let response;
  try {
    response = await fetch(`${API_BASE}/settings`, {
      headers: { Authorization: `Basic ${encodeBasic(`${username}:${password}`)}` }
    });
  } catch (error) {
    throw new Error(`Could not reach the SHEMS API at ${API_BASE}. Check that the backend is running and the frontend origin is allowed. ${error instanceof Error ? error.message : ''}`);
  }

  if (response.status === 401) throw new Error('The username or password was not accepted.');
  if (!response.ok) throw new Error(`The API could not verify your account (HTTP ${response.status}).`);

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error('The API returned an unexpected response while verifying your account.');
  }
  let settings;
  try {
    settings = await response.json();
  } catch {
    throw new Error('The API returned invalid JSON while verifying your account.');
  }
  if (!settings || typeof settings.organization !== 'string') {
    throw new Error('The API returned an incomplete account verification response.');
  }

  const credentials = { username, password };
  try {
    sessionStorage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials));
  } catch {
    throw new Error('This browser could not save the sign-in for this tab. Enable session storage and try again.');
  }
}

export function clearCredentials() {
  sessionStorage.removeItem(CREDENTIALS_KEY);
  sessionStorage.removeItem(LEGACY_CREDENTIALS_KEY);
}

export function loginUrl(reason = '', next = '') {
  const query = new URLSearchParams();
  if (reason) query.set('reason', reason);
  if (next) query.set('next', next);
  const suffix = query.toString();
  return `./login.html${suffix ? `?${suffix}` : ''}`;
}

export function currentPage() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}
