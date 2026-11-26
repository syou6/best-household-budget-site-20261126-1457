// Entry point: hash routing, shared state and event handling.
import { loadState, resetState, saveState } from './storage.js';
import * as act from './actions.js';
import {
  budgetsPage, dashboardPage, goalsPage, insightsPage, navHtml, ROUTES, transactionResults, transactionsPage, trendsPage,
} from './render.js';

let state = loadState();
const ui = { q: '', month: 'all', cat: 'all', type: 'all', limit: 60 };

const view = document.getElementById('view');
const nav = document.getElementById('nav');
const toast = document.getElementById('toast');
let toastTimer = 0;

const PAGES = {
  dashboard: () => dashboardPage(state),
  transactions: () => transactionsPage(state, ui),
  budgets: () => budgetsPage(state),
  goals: () => goalsPage(state),
  trends: () => trendsPage(state),
  insights: () => insightsPage(state),
};

function currentRoute() {
  const name = (window.location.hash || '').replace(/^#\/?/, '').split('?')[0];
  return PAGES[name] ? name : 'dashboard';
}

function render(keepScroll = false) {
  const route = currentRoute();
  const y = window.scrollY;
  nav.innerHTML = navHtml(route);
  view.innerHTML = PAGES[route]();
  const label = ROUTES.find((r) => r.path === route).label;
  document.title = `${label} · HearthLedger`;
  window.scrollTo(0, keepScroll ? y : 0);
}

function say(message, isError = false) {
  toast.textContent = message;
  toast.className = `toast show${isError ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.className = 'toast'), 3200);
}

// Apply an action result: persist and redraw on success, show the message either way.
function commit(result, errorBox) {
  if (!result) return false;
  if (result.error) {
    if (errorBox) errorBox.textContent = result.error;
    say(result.error, true);
    return false;
  }
  if (!saveState(state)) say('Saved for this visit only: browser storage is unavailable.', true);
  else say(result.ok);
  render(true);
  return true;
}

const refreshResults = () => {
  const box = document.getElementById('tx-results');
  if (box) box.innerHTML = transactionResults(state, ui);
};

window.addEventListener('hashchange', () => render());

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const id = el.dataset.id;
  switch (el.dataset.action) {
    case 'delete-tx':
      commit(act.deleteTransaction(state, id));
      break;
    case 'more-tx':
      ui.limit += 60;
      refreshResults();
      break;
    case 'toggle-bill':
      commit(act.toggleBill(state, id));
      break;
    case 'goal-add':
    case 'goal-withdraw': {
      const input = document.querySelector(`[data-goal-input="${CSS.escape(id)}"]`);
      commit(act.contribute(state, id, input ? input.value : 0, el.dataset.action === 'goal-add' ? 1 : -1));
      break;
    }
    case 'goal-delete':
      if (window.confirm('Remove this goal?')) commit(act.deleteGoal(state, id));
      break;
    case 'reset':
      if (window.confirm('Restore the original sample data? Your changes will be lost.')) {
        state = resetState();
        Object.assign(ui, { q: '', month: 'all', cat: 'all', type: 'all', limit: 60 });
        say('Sample data restored.');
        render(true);
      }
      break;
  }
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const data = Object.fromEntries(new FormData(f).entries());
  if (f.id === 'tx-form') commit(act.addTransaction(state, data), document.getElementById('tx-error'));
  else if (f.id === 'goal-form') commit(act.addGoal(state, data), document.getElementById('goal-error'));
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'f-q') {
    ui.q = e.target.value;
    ui.limit = 60;
    refreshResults();
  }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  const map = { 'f-month': 'month', 'f-cat': 'cat', 'f-type': 'type' };
  if (map[t.id]) {
    ui[map[t.id]] = t.value;
    ui.limit = 60;
    refreshResults();
  } else if (t.dataset.limit) {
    commit(act.setBudgetLimit(state, t.dataset.limit, t.value));
  } else if (t.name === 'type' && t.form && t.form.id === 'tx-form') {
    t.form.elements.category.disabled = t.value === 'income';
  }
});

render();
