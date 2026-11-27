// Pure maths and formatting helpers. No DOM access.
import { CATEGORIES, MONTHS, TODAY, CURRENT_MONTH, PREV_MONTH, INCOME_ID } from './seed-data.js';

export const round2 = (n) => Math.round(n * 100) / 100;
export const sum = (list) => round2(list.reduce((a, b) => a + b, 0));

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function fmt(n, opts = {}) {
  const { cents = false, sign = false } = opts;
  const v = cents ? round2(n) : Math.round(n);
  const body = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  const s = v < 0 ? '-' : sign && v > 0 ? '+' : '';
  return `${s}$${body}`;
}

export const fmtPct = (n, digits = 0) => `${n.toFixed(digits)}%`;
export const fmtSignedPct = (n) => `${Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '-' : ''}${Math.abs(Math.round(n))}%`;

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
}
export const monthOf = (date) => date.slice(0, 7);
export function fmtDate(s, withYear = false) {
  const { y, m, d } = parseDate(s);
  return `${MON[m - 1]} ${d}${withYear ? `, ${y}` : ''}`;
}
export function fmtDay(s) {
  const { y, m, d } = parseDate(s);
  return `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${MON[m - 1]} ${d}`;
}
export function isWeekend(s) {
  const { y, m, d } = parseDate(s);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 || w === 6;
}
export const monthLabel = (key) => (MONTHS.find((m) => m.key === key) || { long: key }).long;
export const monthShort = (key) => (MONTHS.find((m) => m.key === key) || { label: key }).label;
export const catById = (id) => CATEGORIES.find((c) => c.id === id);
export const catName = (id) => (id === INCOME_ID ? 'Income' : (catById(id) || { name: id }).name);

export function monthTotals(txs, ym) {
  let income = 0;
  let spending = 0;
  for (const t of txs) {
    if (monthOf(t.date) !== ym) continue;
    if (t.type === 'income') income += t.amount;
    else spending += t.amount;
  }
  income = round2(income);
  spending = round2(spending);
  const saved = round2(income - spending);
  const rate = income > 0 ? (saved / income) * 100 : 0;
  return { ym, income, spending, saved, rate };
}

export const allMonthTotals = (txs) => MONTHS.map((m) => ({ ...monthTotals(txs, m.key), label: m.label, long: m.long }));

export function deltas(cur, prev) {
  return {
    income: cur.income - prev.income,
    spending: cur.spending - prev.spending,
    saved: cur.saved - prev.saved,
    rate: cur.rate - prev.rate,
  };
}

export function spendByCategory(txs, ym) {
  const map = {};
  for (const t of txs) {
    if (t.type !== 'expense' || monthOf(t.date) !== ym) continue;
    map[t.category] = (map[t.category] || 0) + t.amount;
  }
  return CATEGORIES.map((c) => ({ id: c.id, name: c.name, color: c.color, group: c.group, amount: round2(map[c.id] || 0) }));
}

export function budgetRows(txs, ym, limits) {
  return spendByCategory(txs, ym).map((c) => {
    const limit = limits[c.id] ?? 0;
    const pct = limit > 0 ? (c.amount / limit) * 100 : c.amount > 0 ? 999 : 0;
    const status = pct > 100 ? 'over' : pct >= 85 ? 'warn' : 'ok';
    return { ...c, limit, remaining: round2(limit - c.amount), pct, status };
  });
}

export function budgetSummary(rows) {
  const limit = sum(rows.map((r) => r.limit));
  const spent = sum(rows.map((r) => r.amount));
  return { limit, spent, remaining: round2(limit - spent), pct: limit > 0 ? (spent / limit) * 100 : 0, over: rows.filter((r) => r.status === 'over') };
}

export function goalStats(g) {
  const remaining = Math.max(0, round2(g.target - g.saved));
  const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
  const { y, m } = parseDate(g.due);
  const cur = parseDate(TODAY);
  const monthsLeft = Math.max(1, (y - cur.y) * 12 + (m - cur.m));
  return { remaining, pct, monthsLeft, monthly: remaining / monthsLeft, done: remaining <= 0 };
}

export function fiftyThirtyTwenty(txs, ym) {
  const t = monthTotals(txs, ym);
  const cats = spendByCategory(txs, ym);
  const needs = sum(cats.filter((c) => c.group === 'needs').map((c) => c.amount));
  const wants = sum(cats.filter((c) => c.group === 'wants').map((c) => c.amount));
  const base = t.income || 1;
  return {
    income: t.income,
    rows: [
      { key: 'needs', label: 'Needs', amount: needs, pct: (needs / base) * 100, target: 50, note: 'Housing, groceries, transport, utilities, health, education' },
      { key: 'wants', label: 'Wants', amount: wants, pct: (wants / base) * 100, target: 30, note: 'Dining out, entertainment, clothing, miscellaneous' },
      { key: 'savings', label: 'Savings', amount: t.saved, pct: (t.saved / base) * 100, target: 20, note: 'Income left after all spending' },
    ],
  };
}

export function billState(bill, txs) {
  const tx = txs.find((t) => t.billId === bill.id && monthOf(t.date) === CURRENT_MONTH);
  const todayDay = parseDate(TODAY).d;
  const status = tx ? 'paid' : bill.due <= todayDay ? 'overdue' : 'upcoming';
  const dueDate = `${CURRENT_MONTH}-${String(bill.due).padStart(2, '0')}`;
  const daysAway = bill.due - todayDay;
  return { status, tx, dueDate, daysAway };
}

export function dueLabel(daysAway) {
  if (daysAway === 0) return 'due today';
  if (daysAway === 1) return 'due tomorrow';
  if (daysAway > 1) return `in ${daysAway} days`;
  return `${-daysAway} day${daysAway === -1 ? '' : 's'} overdue`;
}

export function forecast(txs, goals) {
  const cur = monthTotals(txs, CURRENT_MONTH);
  const pace = cur.saved;
  const parked = sum(goals.map((g) => g.saved));
  return { pace, in6: pace * 6, in12: pace * 12, parked, parked6: parked + pace * 6, parked12: parked + pace * 12 };
}

export function insightCards(txs, goals) {
  const cats = spendByCategory(txs, CURRENT_MONTH).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);
  const cur = monthTotals(txs, CURRENT_MONTH);
  const totals = allMonthTotals(txs);
  const cards = [];

  if (cats.length && cur.spending > 0) {
    const top = cats[0];
    const next = cats[1];
    cards.push({
      icon: 'pie', tone: 'teal', title: 'Biggest category',
      value: `${top.name} ${fmt(top.amount)}`,
      text: `${top.name} takes ${fmtPct((top.amount / cur.spending) * 100)} of November spending.${next ? ` Next is ${next.name} at ${fmt(next.amount)}.` : ''}`,
    });
  }

  const avg = sum(totals.map((t) => t.saved)) / totals.length;
  const diff = cur.saved - avg;
  cards.push({
    icon: 'coin', tone: diff >= 0 ? 'green' : 'red', title: 'Savings habit',
    value: `${fmt(cur.saved)} saved`,
    text: `That is ${fmt(Math.abs(diff))} ${diff >= 0 ? 'above' : 'below'} your six-month average of ${fmt(avg)} a month.`,
  });

  const groceries = cats.find((c) => c.id === 'groceries');
  const gAmount = groceries ? groceries.amount : 0;
  const days = parseDate(TODAY).d;
  const weekly = (gAmount / days) * 7;
  const gLimit = 600;
  const allowed = (gLimit / 30) * 7;
  cards.push({
    icon: 'cart', tone: weekly > allowed ? 'amber' : 'green', title: 'Grocery weekly pace',
    value: `${fmt(weekly)} a week`,
    text: `${fmt(gAmount)} over the first ${days} days of the month. A ${fmt(gLimit)} monthly limit allows about ${fmt(allowed)} a week.`,
  });

  const singles = txs.filter((t) => t.type === 'expense' && monthOf(t.date) === CURRENT_MONTH && !t.billId).sort((a, b) => b.amount - a.amount);
  if (singles.length) {
    const b = singles[0];
    cards.push({
      icon: 'receipt', tone: 'amber', title: 'Biggest single purchase',
      value: fmt(b.amount, { cents: true }),
      text: `${b.description} on ${fmtDate(b.date)} (${catName(b.category)}). Recurring bills are not counted.`,
    });
  }

  const dNow = (cats.find((c) => c.id === 'dining') || { amount: 0 }).amount;
  const dPrev = (spendByCategory(txs, PREV_MONTH).find((c) => c.id === 'dining') || { amount: 0 }).amount;
  const dDiff = dNow - dPrev;
  cards.push({
    icon: 'coffee', tone: dDiff > 0 ? 'red' : 'green', title: 'Dining vs October',
    value: `${fmt(dNow)} vs ${fmt(dPrev)}`,
    text: dPrev > 0
      ? `Dining out is ${fmt(Math.abs(dDiff))} (${Math.abs(Math.round((dDiff / dPrev) * 100))}%) ${dDiff > 0 ? 'higher' : 'lower'} than October.`
      : 'No dining spend recorded in October.',
  });

  const disc = txs.filter((t) => t.type === 'expense' && monthOf(t.date) === CURRENT_MONTH && !t.billId);
  const discTotal = sum(disc.map((t) => t.amount));
  const wk = sum(disc.filter((t) => isWeekend(t.date)).map((t) => t.amount));
  cards.push({
    icon: 'calendar', tone: 'teal', title: 'Weekend spending share',
    value: fmtPct(discTotal > 0 ? (wk / discTotal) * 100 : 0),
    text: `${fmt(wk)} of ${fmt(discTotal)} in everyday (non-bill) spending happened on a Saturday or Sunday.`,
  });

  const emergency = goals.find((g) => g.id === 'g-emergency') || goals[0];
  if (emergency && cur.spending > 0) {
    cards.push({
      icon: 'shield', tone: 'green', title: 'Cushion in months',
      value: `${(emergency.saved / cur.spending).toFixed(1)} months`,
      text: `${emergency.name} of ${fmt(emergency.saved)} would cover ${(emergency.saved / cur.spending).toFixed(1)} months at November's spending rate.`,
    });
  }
  return cards;
}

export function trendNotes(txs) {
  const t = allMonthTotals(txs);
  const best = t.reduce((a, b) => (b.saved > a.saved ? b : a));
  const minInc = t.reduce((a, b) => (b.income < a.income ? b : a));
  const maxInc = t.reduce((a, b) => (b.income > a.income ? b : a));
  const worst = t.reduce((a, b) => (b.spending > a.spending ? b : a));
  const last = t[t.length - 1];
  const prev = t[t.length - 2];
  const change = last.spending - prev.spending;
  const notes = [
    { icon: 'coin', title: 'Best saving month', text: `${best.long} was the strongest: ${fmt(best.saved)} saved, a ${fmtPct(best.rate)} savings rate.` },
    { icon: 'inbox', title: 'Income range', text: `Monthly income ran from ${fmt(minInc.income)} in ${minInc.long.split(' ')[0]} to ${fmt(maxInc.income)} in ${maxInc.long.split(' ')[0]}, a spread of ${fmt(maxInc.income - minInc.income)}.` },
    { icon: 'card', title: 'Most expensive month', text: `${worst.long} cost the most at ${fmt(worst.spending)}, which is ${fmt(worst.spending - last.spending)} more than ${last.long.split(' ')[0]}.` },
    {
      icon: change <= 0 ? 'down' : 'up', title: 'Spending vs last month',
      text: `${last.long.split(' ')[0]} spending of ${fmt(last.spending)} is ${fmt(Math.abs(change))} (${Math.abs(Math.round((change / (prev.spending || 1)) * 100))}%) ${change <= 0 ? 'lower' : 'higher'} than ${prev.long.split(' ')[0]}.`,
    },
  ];
  return notes;
}
