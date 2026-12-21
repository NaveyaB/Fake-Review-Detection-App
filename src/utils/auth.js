/**
 * Demo-only local authentication (localStorage).
 * NOT for production use. No real backend, no secure password hashing.
 */
const USERS_KEY = 'reviewguard_demo_users_v1';
const SESSION_KEY = 'reviewguard_demo_session_v1';

function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession(session, remember) {
  const raw = JSON.stringify(session);
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  if (remember) localStorage.setItem(SESSION_KEY, raw);
  else sessionStorage.setItem(SESSION_KEY, raw);
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function signUp({ name, email, password }) {
  const users = loadUsers();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (users.some((u) => u.email === normalizedEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }
  const user = {
    id: `usr_${Date.now().toString(36)}`,
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password), // demo only
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  saveUsers(users);
  return { ok: true, user: { id: user.id, name: user.name, email: user.email } };
}

export function login({ email, password, remember }) {
  const users = loadUsers();
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user || user.password !== String(password)) {
    return { ok: false, error: 'Invalid email or password.' };
  }
  const session = { id: user.id, name: user.name, email: user.email, signedInAt: new Date().toISOString() };
  saveSession(session, remember);
  return { ok: true, user: session };
}

export function logout() {
  clearSession();
}
