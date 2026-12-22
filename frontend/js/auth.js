const authBar = document.getElementById('auth-bar');
const authDialog = document.getElementById('auth-dialog');
const authTitle = document.getElementById('auth-title');
const authError = document.getElementById('auth-error');
const authLoginForm = document.getElementById('login-form');
const authRegisterForm = document.getElementById('register-form');
const authSwitch = document.getElementById('auth-switch');
const authClose = document.getElementById('auth-close');

let currentCitizen = null;

// All text goes in with textContent, never innerHTML
function makeEl(tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
}

function makeButton(label, onClick) {
  const b = makeEl('button', label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

function renderAuthBar() {
  authBar.replaceChildren();
  if (currentCitizen) {
    authBar.append(
      makeEl('span', `Signed in as ${currentCitizen.full_name}`),
      makeButton('Log out', doLogout)
    );
  } else {
    authBar.append(
      makeButton('Log in', () => openAuth('login')),
      makeButton('Create account', () => openAuth('register'))
    );
  }
}

function showMode(mode) {
  const isLogin = mode === 'login';
  authTitle.textContent = isLogin ? 'Log in' : 'Create an account';
  authLoginForm.hidden = !isLogin;
  authRegisterForm.hidden = isLogin;
  authSwitch.textContent = isLogin ? 'Need an account? Create one' : 'Already registered? Log in';
  authSwitch.dataset.mode = mode;
  authError.textContent = '';
}

function openAuth(mode) {
  showMode(mode);
  authDialog.showModal();
}

// Stores the session state; other scripts can listen for the "auth-changed" event
function setSession(data) {
  setCsrfToken(data ? data.csrf_token : null);
  currentCitizen = data ? data.citizen : null;
  renderAuthBar();
  document.dispatchEvent(new CustomEvent('auth-changed', { detail: currentCitizen }));
}

async function doLogout() {
  try {
    await logoutCitizen();
  } catch (e) {
    /* the session may already be gone; clear the screen either way */
  }
  setSession(null);
}

async function runAuth(form, work) {
  const button = form.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(form));
  authError.textContent = '';
  button.disabled = true;
  try {
    const data = await work(values);
    form.reset();
    setSession(data);
    authDialog.close();
  } catch (err) {
    authError.textContent = err.message;
    // Never leave a typed password sitting in the form after a failure
    form.querySelectorAll('input[type="password"]').forEach((i) => {
      i.value = '';
    });
  } finally {
    button.disabled = false;
  }
}

authLoginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  runAuth(authLoginForm, (v) => loginCitizen({ email: v.email, password: v.password }));
});

authRegisterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  runAuth(authRegisterForm, async (v) => {
    await registerCitizen({
      full_name: v.full_name,
      email: v.email,
      phone: v.phone,
      password: v.password,
    });
    // Log in straight away with the same details
    return loginCitizen({ email: v.email, password: v.password });
  });
});

authSwitch.addEventListener('click', () => {
  showMode(authSwitch.dataset.mode === 'login' ? 'register' : 'login');
});
authClose.addEventListener('click', () => authDialog.close());

// On page load: ask the server whether a valid session cookie exists
renderAuthBar();
fetchMe()
  .then((data) => setSession(data))
  .catch(() => setSession(null));