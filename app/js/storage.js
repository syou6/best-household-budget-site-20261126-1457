// Browser storage: load, save and reset the household state in localStorage.
import { createSeedState } from './seed-data.js';

const KEY = 'hearthledger.state.v1';

function looksValid(s) {
  return s && typeof s === 'object' && Array.isArray(s.transactions) && Array.isArray(s.goals) && Array.isArray(s.bills) && s.budgets && typeof s.budgets === 'object';
}

export function loadState() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (looksValid(parsed)) return parsed;
    }
  } catch (err) {
    /* storage unavailable or corrupted: fall through to seed data */
  }
  return createSeedState();
}

export function saveState(state) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    return false;
  }
}

export function resetState() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (err) {
    /* ignore */
  }
  const fresh = createSeedState();
  saveState(fresh);
  return fresh;
}
