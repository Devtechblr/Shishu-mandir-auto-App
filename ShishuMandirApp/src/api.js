import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URLS } from './config';

const TOKEN_KEY = 'smt_token';
let token = null;
let onLoggedOut = () => {};

// ----- pick the first server address that answers -----
let API_URL = API_URLS[0];
let resolving = null;

async function ping(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(url + '/api/me', { signal: ctrl.signal });
    return r.status > 0; // any answer (even 401) means the server is there
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

function resolveServer() {
  if (!resolving) {
    resolving = (async () => {
      for (const url of API_URLS) {
        if (await ping(url)) {
          API_URL = url;
          return true;
        }
      }
      return false;
    })().then((ok) => {
      if (!ok) resolving = null; // try again next time
      return ok;
    });
  }
  return resolving;
}

export const getToken = () => token;
export const setOnLoggedOut = (fn) => (onLoggedOut = fn);

export async function loadToken() {
  token = await AsyncStorage.getItem(TOKEN_KEY);
  return token;
}

export async function saveToken(t) {
  token = t;
  if (t) await AsyncStorage.setItem(TOKEN_KEY, t);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function api(path, { method = 'GET', body, timeout = 30000 } = {}) {
  if (!(await resolveServer())) throw new Error('Cannot reach the server. Please check your internet and try again.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (e) {
    resolving = null; // the network may have changed: look for the server again next time
    throw new Error('Cannot reach the server. Please check your internet and try again.');
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    await saveToken(null);
    onLoggedOut();
    throw new Error('Please login again');
  }
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export const photoUrl = (name) => `${API_URL}/uploads/${encodeURIComponent(name)}?t=${encodeURIComponent(token || '')}`;
