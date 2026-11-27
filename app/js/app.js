// Router, state wiring and toast.
import { loadState, saveState } from './storage.js';
import { bindActions } from './actions.js';
import { renderDashboard, renderTransactions, renderBudgets, renderGoals, renderTrends, renderInsights } from './render.js';

const ROUTES = {
  '/': renderDashboard,
  '/transactions': renderTransactions,
  '/budgets': renderBudgets,
  '/goals': renderGoals,
  '/trends': renderTrends,
  '/insights': renderInsights,
};

const view = document.getElementById('view');
const toastEl = document.getElementById('toast');
let toastTimer = 0;

const ctx = {
  state: loadState(),
  ui: { filters: { q: '', month: 'all', category: 'all', type: 'all' } },
  commit(next) {
    ctx.state = next;
    saveState(next);
  },
  render,
  toast(msg, kind = 'ok') {
    toastEl.textContent = msg;
    toastEl.className = `toast show ${kind}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = 'toast'; }, 3200);
  },
};

function currentRoute() {
  const path = (location.hash || '#/').slice(1) || '/';
  return ROUTES[path] ? path : '/';
}

function render() {
  const path = currentRoute();
  view.innerHTML = ROUTES[path](ctx.state, ctx.ui);
  document.querySelectorAll('.nav a').forEach((a) => {
    const on = a.getAttribute('data-route') === path;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = `${path === '/' ? 'Dashboard' : path.slice(1).replace(/^./, (c) => c.toUpperCase())} · HearthLedger`;
}

bindActions(view, ctx);
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
render();
