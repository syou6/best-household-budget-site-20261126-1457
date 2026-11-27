// Event handling: one delegated listener set on the view root. State changes go through ctx.commit().
import { round2, fmt } from './calc.js';
import { BILLS, TODAY, CURRENT_MONTH, INCOME_ID, CATEGORIES } from './seed-data.js';
import { ledgerHTML } from './render.js';
import { resetState } from './storage.js';

const pad = (n) => String(n).padStart(2, '0');
let counter = 0;
const newId = (p) => `${p}${Date.now().toString(36)}${(counter++).toString(36)}`;

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const setText = (id, msg) => {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
};

function refreshLedger(ctx) {
  const el = document.getElementById('ledger');
  if (el) el.innerHTML = ledgerHTML(ctx.state, ctx.ui);
}

function addTransaction(form, ctx) {
  const f = form.elements;
  const date = f.date.value;
  const description = f.description.value.trim();
  const type = f.type.value === 'income' ? 'income' : 'expense';
  const category = type === 'income' ? INCOME_ID : f.category.value;
  const amount = Number(f.amount.value);
  let err = '';
  if (!validDate(date)) err = 'Choose a valid date.';
  else if (date < '2026-06-01' || date > '2026-11-30') err = 'Dates must fall between June 1 and November 30, 2026.';
  else if (!description) err = 'Add a short description.';
  else if (type === 'expense' && !CATEGORIES.some((c) => c.id === category)) err = 'Pick a category.';
  else if (!Number.isFinite(amount) || amount <= 0) err = 'Enter an amount greater than zero.';
  else if (amount > 1000000) err = 'Amount is too large.';
  setText('tx-error', err);
  if (err) return;
  const tx = { id: newId('u'), date, description, category, type, amount: round2(amount) };
  ctx.commit({ ...ctx.state, transactions: [...ctx.state.transactions, tx] });
  f.description.value = '';
  f.amount.value = '';
  refreshLedger(ctx);
  ctx.toast(`Added ${type === 'income' ? 'income' : 'expense'} of ${fmt(tx.amount, { cents: true })}: ${description}`);
}

function createGoal(form, ctx) {
  const f = form.elements;
  const name = f.name.value.trim();
  const target = Number(f.target.value);
  const due = f.due.value;
  let err = '';
  if (!name) err = 'Give the goal a name.';
  else if (!Number.isFinite(target) || target <= 0) err = 'Enter a target greater than zero.';
  else if (target > 10000000) err = 'Target is too large.';
  else if (!validDate(due)) err = 'Choose a due date.';
  else if (due <= TODAY) err = 'The due date must be after today (2026-11-26).';
  setText('goal-error', err);
  if (err) return;
  const goal = { id: newId('g-'), name, target: round2(target), saved: 0, due };
  ctx.commit({ ...ctx.state, goals: [...ctx.state.goals, goal] });
  ctx.render();
  ctx.toast(`Created goal "${name}"`);
}

function adjustGoal(id, dir, ctx) {
  const input = document.getElementById(`amt-${id}`);
  const goal = ctx.state.goals.find((g) => g.id === id);
  if (!input || !goal) return;
  const amt = Number(input.value);
  let err = '';
  if (!input.value || !Number.isFinite(amt) || amt <= 0) err = 'Enter an amount greater than zero.';
  else if (dir > 0 && goal.saved + amt > goal.target + 1e-9) err = `That would pass the target. You can add up to ${fmt(goal.target - goal.saved, { cents: true })}.`;
  else if (dir < 0 && amt > goal.saved + 1e-9) err = `You only have ${fmt(goal.saved, { cents: true })} saved to withdraw.`;
  setText(`err-${id}`, err);
  if (err) return;
  const goals = ctx.state.goals.map((g) => (g.id === id ? { ...g, saved: Math.min(g.target, Math.max(0, round2(g.saved + dir * amt))) } : g));
  ctx.commit({ ...ctx.state, goals });
  ctx.render();
  ctx.toast(`${dir > 0 ? 'Added' : 'Withdrew'} ${fmt(amt, { cents: true })} ${dir > 0 ? 'to' : 'from'} ${goal.name}`);
}

function toggleBill(id, paid, ctx) {
  const bill = BILLS.find((b) => b.id === id);
  if (!bill) return;
  let transactions = ctx.state.transactions.filter((t) => !(t.billId === id && t.date.startsWith(CURRENT_MONTH)));
  if (paid) {
    const day = Math.min(bill.due, Number(TODAY.slice(8)));
    transactions = [...transactions, { id: newId('u'), date: `${CURRENT_MONTH}-${pad(day)}`, description: bill.name, category: bill.category, type: 'expense', amount: bill.amount, billId: id }];
  }
  ctx.commit({ ...ctx.state, transactions });
  ctx.render();
  ctx.toast(paid ? `${bill.name} marked paid (${fmt(bill.amount, { cents: true })} expense recorded)` : `${bill.name} marked unpaid (expense removed)`);
}

export function bindActions(root, ctx) {
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'INPUT') return;
    const a = el.dataset.action;
    if (a === 'delete-tx') {
      const tx = ctx.state.transactions.find((t) => t.id === el.dataset.id);
      if (!tx) return;
      ctx.commit({ ...ctx.state, transactions: ctx.state.transactions.filter((t) => t.id !== tx.id) });
      refreshLedger(ctx);
      ctx.toast(`Deleted "${tx.description}"`);
    } else if (a === 'clear-filters') {
      ctx.ui.filters = { q: '', month: 'all', category: 'all', type: 'all' };
      ctx.render();
    } else if (a === 'goal-add') adjustGoal(el.dataset.id, 1, ctx);
    else if (a === 'goal-sub') adjustGoal(el.dataset.id, -1, ctx);
    else if (a === 'reset') {
      if (window.confirm('Reset everything to the original sample data? Your added transactions, edited limits and goal changes will be lost.')) {
        ctx.commit(resetState());
        ctx.ui.filters = { q: '', month: 'all', category: 'all', type: 'all' };
        ctx.render();
        ctx.toast('Sample data restored');
      }
    }
  });

  root.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.id === 'tx-form') addTransaction(e.target, ctx);
    else if (e.target.id === 'goal-form') createGoal(e.target, ctx);
  });

  root.addEventListener('input', (e) => {
    if (e.target.id === 'f-q') {
      ctx.ui.filters.q = e.target.value;
      refreshLedger(ctx);
    }
  });

  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'f-month' || t.id === 'f-cat' || t.id === 'f-type') {
      const key = { 'f-month': 'month', 'f-cat': 'category', 'f-type': 'type' }[t.id];
      ctx.ui.filters[key] = t.value;
      refreshLedger(ctx);
    } else if (t.form && t.form.id === 'tx-form' && t.name === 'type') {
      t.form.elements.category.disabled = t.value === 'income';
    } else if (t.dataset.action === 'edit-limit') {
      const v = Number(t.value);
      if (t.value === '' || !Number.isFinite(v) || v < 0 || v > 1000000) {
        ctx.toast('Enter a limit of zero or more', 'error');
        ctx.render();
        return;
      }
      ctx.commit({ ...ctx.state, limits: { ...ctx.state.limits, [t.dataset.cat]: round2(v) } });
      ctx.render();
      ctx.toast(`Limit saved: ${fmt(v)}`);
    } else if (t.dataset.action === 'toggle-bill') toggleBill(t.dataset.id, t.checked, ctx);
  });
}
