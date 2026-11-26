// State changes. Each function mutates the given state and returns a short message (or null if rejected).
import { round2 } from './calc.js';

let counter = 0;
const newId = (p) => `${p}${Date.now().toString(36)}${(counter++).toString(36)}`;

export function addTransaction(state, { date, desc, type, category, amount }) {
  const amt = round2(Number(amount));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { error: 'Please choose a date.' };
  if (!desc || !desc.trim()) return { error: 'Please add a description.' };
  if (!(amt > 0)) return { error: 'Enter an amount greater than zero.' };
  state.transactions.push({
    id: newId('u'),
    date,
    desc: desc.trim().slice(0, 80),
    category: type === 'income' ? 'income' : category,
    type: type === 'income' ? 'income' : 'expense',
    amount: amt,
  });
  return { ok: 'Transaction added.' };
}

export function deleteTransaction(state, id) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return null;
  state.transactions = state.transactions.filter((t) => t.id !== id);
  if (tx.billId) {
    const bill = state.bills.find((b) => b.id === tx.billId);
    if (bill) bill.paid = false;
  }
  return { ok: 'Transaction deleted.' };
}

export function setBudgetLimit(state, id, value) {
  const v = Math.max(0, round2(Number(value)));
  if (!Number.isFinite(v)) return { error: 'Enter a valid amount.' };
  state.budgets[id] = v;
  return { ok: 'Budget limit updated.' };
}

export function toggleBill(state, id) {
  const bill = state.bills.find((b) => b.id === id);
  if (!bill) return null;
  const txId = `bill-${bill.id}`;
  if (bill.paid) {
    bill.paid = false;
    state.transactions = state.transactions.filter((t) => t.id !== txId);
    return { ok: `${bill.name} marked unpaid and its expense removed.` };
  }
  bill.paid = true;
  if (!state.transactions.some((t) => t.id === txId)) {
    state.transactions.push({ id: txId, billId: bill.id, date: bill.dueDate, desc: bill.name, category: bill.category, type: 'expense', amount: bill.amount });
  }
  return { ok: `${bill.name} marked paid and recorded as an expense.` };
}

export function contribute(state, id, amount, sign) {
  const goal = state.goals.find((g) => g.id === id);
  const amt = round2(Number(amount));
  if (!goal) return null;
  if (!(amt > 0)) return { error: 'Enter an amount greater than zero.' };
  if (sign < 0) {
    if (amt > goal.saved) return { error: `You only have ${goal.saved.toFixed(2)} saved in this goal.` };
    goal.saved = round2(goal.saved - amt);
    return { ok: 'Withdrawal recorded.' };
  }
  goal.saved = round2(goal.saved + amt);
  return { ok: 'Contribution added.' };
}

export function addGoal(state, { name, target, saved, due }) {
  const t = round2(Number(target));
  const s = round2(Number(saved) || 0);
  if (!name || !name.trim()) return { error: 'Give the goal a name.' };
  if (!(t > 0)) return { error: 'Target must be greater than zero.' };
  if (s < 0) return { error: 'Saved amount cannot be negative.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due || '')) return { error: 'Choose a due date.' };
  state.goals.push({ id: newId('g-'), name: name.trim().slice(0, 50), target: t, saved: s, due });
  return { ok: 'Goal created.' };
}

export function deleteGoal(state, id) {
  state.goals = state.goals.filter((g) => g.id !== id);
  return { ok: 'Goal removed.' };
}
