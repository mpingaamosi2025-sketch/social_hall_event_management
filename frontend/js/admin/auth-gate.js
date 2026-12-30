(function () {
  var key = 'shems-auth-session';
  var legacyKey = 'shems-api-credentials';
  var credentials = null;
  try {
    credentials = JSON.parse(sessionStorage.getItem(key) || 'null');
  } catch {
    credentials = null;
  }

  if (credentials && typeof credentials.username === 'string' && credentials.username
    && typeof credentials.password === 'string' && credentials.password) return;

  try {
    sessionStorage.removeItem(key);
    sessionStorage.removeItem(legacyKey);
  } catch {
    // Keep redirecting to sign-in if this browser blocks session storage.
  }
  var next = window.location.pathname + window.location.search + window.location.hash;
  window.location.replace('./login.html?next=' + encodeURIComponent(next));
})();
