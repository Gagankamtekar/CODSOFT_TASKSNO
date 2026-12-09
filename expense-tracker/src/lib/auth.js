const USERS_KEY = 'et:users';
const SESSION_KEY = 'et:session';
const enc = new TextEncoder();

const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

async function hashPassword(password, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: 210000, hash: 'SHA-256' },
    base,
    256
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  bio: u.bio || '',
  photo: u.photo || '',
  createdAt: u.createdAt || null,
});

export async function signup({ name, email, password }) {
  const normalized = email.trim().toLowerCase();
  const users = readJSON(USERS_KEY, []);
  if (users.some((u) => u.email === normalized)) {
    throw new Error('An account with this email already exists.');
  }
  const salt = crypto.randomUUID();
  const user = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalized,
    bio: '',
    photo: '',
    createdAt: new Date().toISOString(),
    salt,
    hash: await hashPassword(password, salt),
  };
  localStorage.setItem(USERS_KEY, JSON.stringify([...readJSON(USERS_KEY, []), user]));
  localStorage.setItem(SESSION_KEY, user.id);
  return publicUser(user);
}

export async function login({ email, password }) {
  const user = readJSON(USERS_KEY, []).find((u) => u.email === email.trim().toLowerCase());
  if (!user || (await hashPassword(password, user.salt)) !== user.hash) {
    throw new Error('Incorrect email or password.');
  }
  localStorage.setItem(SESSION_KEY, user.id);
  return publicUser(user);
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}

export function currentUser() {
  const id = localStorage.getItem(SESSION_KEY);
  const user = readJSON(USERS_KEY, []).find((u) => u.id === id);
  return user ? publicUser(user) : null;
}

export function updateProfile(userId, { name, email, bio, photo }) {
  const normalized = email.trim().toLowerCase();
  const users = readJSON(USERS_KEY, []);
  if (users.some((u) => u.email === normalized && u.id !== userId)) {
    throw new Error('That email is already used by another account.');
  }
  const updated = users.map((u) =>
    u.id === userId
      ? {
          ...u,
          name: name.trim(),
          email: normalized,
          bio: (bio ?? u.bio ?? '').trim(),
          photo: photo ?? u.photo ?? '',
        }
      : u
  );
  localStorage.setItem(USERS_KEY, JSON.stringify(updated));
  return publicUser(updated.find((u) => u.id === userId));
}

// Each account's plan and transactions live under their own key.
const dataKey = (userId) => `et:data:${userId}`;
export const loadUserData = (userId) => readJSON(dataKey(userId), { plan: null, transactions: [] });
export const saveUserData = (userId, data) => localStorage.setItem(dataKey(userId), JSON.stringify(data));