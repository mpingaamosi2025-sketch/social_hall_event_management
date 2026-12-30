import {
  API_BASE,
  clearCredentials,
  currentPage,
  getCredentials,
  loginUrl
} from './auth.js';

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

let credentials = null;
let redirectingToLogin = false;

function readCredentials() {
  if (credentials) return credentials;
  credentials = getCredentials();
  return credentials;
}

function encodeBasic(value) {
  const bytes = new TextEncoder().encode(value);
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
}

function requireSignIn(reason = '') {
  credentials = null;
  try {
    clearCredentials();
  } catch {
    throw new ApiError('Could not clear the saved sign-in from this browser tab. Enable session storage, then reload and sign in again.');
  }
  if (!redirectingToLogin) {
    redirectingToLogin = true;
    window.location.replace(loginUrl(reason, currentPage()));
  }
}

async function request(path, options = {}) {
  const auth = readCredentials();
  if (!auth) {
    requireSignIn();
    throw new ApiError('Sign-in is required.');
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Basic ${encodeBasic(`${auth.username}:${auth.password}`)}`,
        ...options.headers
      }
    });
  } catch (error) {
    throw new ApiError(`Could not reach the SHEMS API at ${API_BASE}. Check that the backend is running and the frontend origin is allowed. ${error instanceof Error ? error.message : ''}`);
  }

  if (response.status === 401) {
    requireSignIn('expired');
    throw new ApiError('Your sign-in expired. Please sign in again.', 401);
  }

  const text = response.status === 204 ? '' : await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new ApiError(`The API returned an unreadable response (${response.status}).`, response.status);
    }
  }
  if (!response.ok) {
    throw new ApiError(payload?.message || `API request failed with status ${response.status}.`, response.status, payload?.fields || {});
  }
  return payload;
}

function json(method, body) {
  return { method, body: JSON.stringify(body) };
}

export const api = {
  get: path => request(path),
  post: (path, body) => request(path, json('POST', body)),
  put: (path, body) => request(path, json('PUT', body)),
  patch: (path, body) => request(path, body === undefined ? { method: 'PATCH' } : json('PATCH', body)),
  delete: path => request(path, { method: 'DELETE' }),
  logout() {
    credentials = null;
    clearCredentials();
  },
  baseUrl: API_BASE
};

document.addEventListener('click', event => {
  if (event.target.closest('[data-api-logout]')) {
    try {
      api.logout();
      window.location.replace('./login.html');
    } catch {
      window.alert('Could not clear the saved sign-in from this browser tab. Enable session storage before logging out.');
    }
  }
  if (event.target.closest('[data-api-settings]')) {
    window.location.href = './modules.html?module=settings';
  }
});
