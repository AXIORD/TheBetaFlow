(function () {
  'use strict';
  try {
    var key = 'thebetaflow.agenda.session';
    var raw = window.localStorage.getItem(key) || window.sessionStorage.getItem(key);
    var session = raw ? JSON.parse(raw) : null;
    if (session && session.access_token) {
      document.documentElement.classList.add('has-session');
    }
  } catch (error) { /* sin sesión previa */ }
})();
