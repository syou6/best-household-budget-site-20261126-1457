// Pure calculation and formatting helpers. No DOM access here.
import { CATEGORIES, CURRENT_MONTH, MONTHS, TODAY } from './seed-data.js';

export const WARN_AT = 0.85; // a budget is "close" once 85% is used

export const catById = (id) => CATEGORIES.find((c) => c.id === id) || { id, name: id === 'income' ? 'Income' : id, color: '#9a9186', group: 'wants' };

// ---------- formatting ----------
const money0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const money2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmt0 = (n) => money0.format(Math.round(n));
export const fmt2 = (n) => money2.format(n);
export const pct = (n) => `${Math.round(n)}%`;
export const round2 = (n) => Math.round(n * 100) / 100;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthLabel = (m, short = false) => {
  const name = MONTH_NAMES[Number(m.slice(5, 7)) - 1];
  return short ? name.slice(0, 3) : `${name} ${m.slice(0, 4)}`;
};
export const dateLabel = (d) => {
  const [y, m, day] = d.split('-').map(Number);
  return `${MONTH_NAMES[m - 1].slice(0, 3)} ${day}, ${y}`;
};
export const shortDate = (d) => dateLabel(d).replace(/, \d{4}$/, '');

// ---------- ledger maths ----------
export const monthOf = (date) => date.slice(0, 7);
export const inMonth = (state, m) => state.transactions.filter((t) => monthOf(t.date) === m);
const sum = (list) => round2(list.reduce((a, t) => a + t.amount, 0));

export function monthTotals(state, m) {
  const list = inMonth(state, m);
  const income = sum(list.filter((t) => t.type === 'income'));
  const spending = sum(list.filter((t) => t.type === 'expense'));
  const saved = round2(income - spending);
  return { income, spending, saved, rate: income > 0 ? (saved / income) * 100 : 0 };
}

export function spendByCategory(state, m) {
  const out = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  for (const t of inMonth(state, m)) if (t.type === 'expense' && t.category in out) out[t.category] = round2(out[t.category] + t.amount);
  return out;
}

export function allMonths(state) {
  const set = new Set(state.transactions.map((t) => monthOf(t.date)));
  MONTHS.forEach((m) => set.add(m));
  return [...set].sort();
}

export function monthlySeries(state) {
  return MONTHS.map((m) => ({ month: m, ...monthTotals(state, m) }));
}

export function budgetStatus(spent, limit) {
  if (limit <= 0) return spent > 0 ? 'over' : 'ok';
  const r = spent / limit;
  return r > 1 ? 'over' : r >= WARN_AT ? 'warn' : 'ok';
}

export function budgetRows(state, m = CURRENT_MONTH) {
  const spent = spendByCategory(state, m);
  return CATEGORIES.map((c) => {
    const limit = Number(state.budgets[c.id]) || 0;
    const s = spent[c.id];
    return { ...c, limit, spent: s, remaining: round2(limit - s), ratio: limit > 0 ? s / limit : s > 0 ? 2 : 0, status: budgetStatus(s, limit) };
  });
}

export function recentTransactions(state, n = 6) {
  return [...state.transactions].sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1)).slice(0, n);
}

export function upcomingBills(state) {
  return state.bills.filter((b) => !b.paid).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
}

export function daysUntil(date) {
  const a = Date.UTC(...TODAY.split('-').map((v, i) => (i === 1 ? v - 1 : +v)));
  const b = Date.UTC(...date.split('-').map((v, i) => (i === 1 ? v - 1 : +v)));
  return Math.round((b - a) / 86400000);
}

// ---------- goals ----------
export function monthsLeft(due) {
  const [y, m] = due.split('-').map(Number);
  const [cy, cm] = CURRENT_MONTH.split('-').map(Number);
  return Math.max(1, (y - cy) * 12 + (m - cm));
}
export function goalNeededPerMonth(goal) {
  const remaining = Math.max(0, goal.target - goal.saved);
  return remaining / monthsLeft(goal.due);
}

// ---------- 50 / 30 / 20 ----------
export function fiftyThirtyTwenty(state, m = CURRENT_MONTH) {
  const spent = spendByCategory(state, m);
  const t = monthTotals(state, m);
  let needs = 0;
  let wants = 0;
  for (const c of CATEGORIES) (c.group === 'needs' ? (needs += spent[c.id]) : (wants += spent[c.id]));
  const base = t.income || 1;
  return {
    income: t.income,
    rows: [
      { key: 'needs', label: 'Needs', target: 50, amount: round2(needs), actual: (needs / base) * 100, note: 'Housing, groceries, utilities, transport, health and education' },
      { key: 'wants', label: 'Wants', target: 30, amount: round2(wants), actual: (wants / base) * 100, note: 'Dining out, entertainment, clothing and miscellaneous' },
      { key: 'savings', label: 'Savings', target: 20, amount: t.saved, actual: (t.saved / base) * 100, note: 'Whatever is left after spending' },
    ],
  };
}

// ---------- written insights ----------
export function buildInsights(state) {
  const m = CURRENT_MONTH;
  const out = [];
  const t = monthTotals(state, m);
  const spent = spendByCategory(state, m);
  const rows = budgetRows(state, m);

  const top = [...rows].sort((a, b) => b.spent - a.spent)[0];
  if (top && t.spending > 0) {
    out.push({ title: `${top.name} leads the way`, text: `${top.name} is your biggest category this month at ${fmt0(top.spent)}, which is ${pct((top.spent / t.spending) * 100)} of everything you spent.` });
  }

  const series = monthlySeries(state);
  const avgRate = series.reduce((a, s) => a + s.rate, 0) / series.length;
  const diff = Math.round(t.rate - avgRate);
  out.push({
    title: 'Savings habit',
    text: `You kept ${pct(t.rate)} of your income in ${monthLabel(m).split(' ')[0]}. That is ${Math.abs(diff) < 1 ? 'right in line with' : `${Math.abs(diff)} points ${diff > 0 ? 'above' : 'below'}`} your six-month average of ${pct(avgRate)}.`,
  });

  const over = rows.filter((r) => r.status === 'over');
  const near = rows.filter((r) => r.status === 'warn');
  if (over.length) {
    const list = over.map((r) => `${r.name.toLowerCase()} by ${fmt0(-r.remaining)}`).join(', ');
    out.push({ title: 'Where the budget stretched', text: `A few categories ran past their limit: ${list}. A small nudge to the limits, or a quieter last week of the month, would bring things back in line.`, tone: 'warn' });
  } else {
    out.push({ title: 'Right on plan', text: 'Every category is still inside its monthly limit. That is a lovely place to be this late in the month.' });
  }
  if (near.length) out.push({ title: 'Keep an eye on', text: `${near.map((r) => r.name).join(' and ')} ${near.length > 1 ? 'are' : 'is'} close to the limit, with ${near.map((r) => fmt0(r.remaining)).join(' and ')} left.`, tone: 'warn' });

  const days = Number(TODAY.slice(8));
  out.push({ title: 'Grocery rhythm', text: `Groceries are running at about ${fmt0((spent.groceries / days) * 7)} a week. Over the last six months you averaged ${fmt0(series.reduce((a, s) => a + spendByCategory(state, s.month).groceries, 0) / series.length)} a month on food shopping.` });

  const discretionary = inMonth(state, m).filter((x) => x.type === 'expense' && !x.billId && x.category !== 'housing' && x.category !== 'utilities');
  const weekend = discretionary.filter((x) => {
    const wd = new Date(`${x.date}T12:00:00`).getDay();
    return wd === 0 || wd === 6;
  });
  const wshare = discretionary.length ? (sum(weekend) / sum(discretionary)) * 100 : 0;
  out.push({ title: 'Weekends', text: `${pct(wshare)} of this month's everyday spending happened on a Saturday or Sunday, across ${weekend.length} purchases.` });

  const biggest = [...discretionary].sort((a, b) => b.amount - a.amount)[0];
  if (biggest) out.push({ title: 'Biggest single purchase', text: `Outside of rent and bills, the largest one-off was "${biggest.desc}" for ${fmt2(biggest.amount)} on ${shortDate(biggest.date)}.` });

  const prev = spendByCategory(state, '2026-10');
  const dChange = prev.dining > 0 ? ((spent.dining - prev.dining) / prev.dining) * 100 : 0;
  out.push({ title: 'Eating out', text: `Dining out came to ${fmt0(spent.dining)}, ${Math.abs(Math.round(dChange)) < 1 ? 'about the same as' : `${Math.abs(Math.round(dChange))}% ${dChange < 0 ? 'less than' : 'more than'}`} October.` });

  return out;
}

export function buildTrendNotes(state) {
  const s = monthlySeries(state);
  const last = s[s.length - 1];
  const prev = s[s.length - 2];
  const best = [...s].sort((a, b) => b.saved - a.saved)[0];
  const lowest = [...s].sort((a, b) => a.income - b.income)[0];
  const highest = [...s].sort((a, b) => b.income - a.income)[0];
  const avgSpend = s.reduce((a, x) => a + x.spending, 0) / s.length;
  const notes = [];
  const sd = last.spending - prev.spending;
  notes.push(`Spending in ${monthLabel(last.month, true)} was ${fmt0(last.spending)}, ${sd <= 0 ? `${fmt0(-sd)} lower` : `${fmt0(sd)} higher`} than ${monthLabel(prev.month)}.`);
  notes.push(`Income ranged from ${fmt0(lowest.income)} in ${monthLabel(lowest.month, true)} to ${fmt0(highest.income)} in ${monthLabel(highest.month, true)}. The two paychecks are steady, so the swings come from freelance work.`);
  notes.push(`${monthLabel(best.month)} was the best saving month, with ${fmt0(best.saved)} set aside (${pct(best.rate)} of income). The average month costs about ${fmt0(avgSpend)}.`);
  const priciest = [...s].sort((a, b) => b.spending - a.spending)[0];
  const cats = spendByCategory(state, priciest.month);
  const bump = CATEGORIES.filter((c) => c.id !== 'housing' && c.id !== 'utilities').sort((a, b) => cats[b.id] - cats[a.id])[0];
  notes.push(`${monthLabel(priciest.month)} was the most expensive month at ${fmt0(priciest.spending)}; ${bump.name.toLowerCase()} was its largest everyday category at ${fmt0(cats[bump.id])}.`);
  return notes;
}
