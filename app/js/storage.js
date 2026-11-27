// localStorage persistence with an in-memory fallback if storage is unavailable.
import { createSeedState } from './seed-data.js';

const KEY = 'hearthledger.v3';

function valid(s) {
  return s && s.version === 3 && Array.isArray(s.transactions) && Array.isArray(s.goals) && s.limits && typeof s.limits === 'object';
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (valid(s)) return s;
    }
  } catch (e) {
    /* fall through to seed */
  }
  return createSeedState();
}

export function saveState(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

export function resetState() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (e) {
    /* ignore */
  }
  const s = createSeedState();
  saveState(s);
  return s;
}
