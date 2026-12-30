import { signIn } from './auth.js';

const form = document.querySelector('#login-form');
const errorMessage = document.querySelector('#login-error');
const submitButton = form.querySelector('button[type="submit"]');

function nextPage() {
  const requested = new URLSearchParams(window.location.search).get('next');
  if (!requested) return './dashboard.html';
  try {
    const target = new URL(requested, window.location.href);
    if (target.origin === window.location.origin
      && target.pathname.startsWith('/frontend/admin/')
      && !target.pathname.endsWith('/login.html')) {
      return target.href;
    }
  } catch {
    return './dashboard.html';
  }
  return './dashboard.html';
}

const params = new URLSearchParams(window.location.search);
if (params.get('reason') === 'expired') {
  errorMessage.textContent = 'Your sign-in expired. Please sign in again.';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  errorMessage.textContent = '';
  submitButton.disabled = true;
  submitButton.textContent = 'Signing in…';

  try {
    const formData = new FormData(form);
    await signIn(String(formData.get('username')).trim(), String(formData.get('password')));
    window.location.replace(nextPage());
  } catch (error) {
    errorMessage.textContent = error instanceof Error ? error.message : 'Sign-in failed.';
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Sign in';
  }
});
