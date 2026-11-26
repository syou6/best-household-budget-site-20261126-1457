// Page rendering: every function takes state (and UI state) and returns an HTML string.
import { CATEGORIES, CURRENT_MONTH, MONTHS, TODAY } from './seed-data.js';
import {
  allMonths, budgetRows, buildInsights, buildTrendNotes, catById, dateLabel, daysUntil, fiftyThirtyTwenty, fmt0, fmt2,
  goalNeededPerMonth, inMonth, monthLabel, monthlySeries, monthsLeft, monthTotals, pct, recentTransactions, shortDate,
  spendByCategory, upcomingBills,
} from './calc.js';
import { cashFlowChart, donutChart, progressRing } from './charts.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const ROUTES = [
  { path: 'dashboard', label: 'Dashboard' },
  { path: 'transactions', label: 'Transactions' },
  { path: 'budgets', label: 'Budgets' },
  { path: 'goals', label: 'Goals' },
  { path: 'trends', label: 'Trends' },
  { path: 'insights', label: 'Insights & Bills' },
];

const STATUS_TEXT = { ok: 'On track', warn: 'Close to limit', over: 'Over budget' };
const bar = (ratio, status, color) => `<div class="bar" role="presentation"><span class="${status}" style="width:${Math.min(100, Math.max(0, ratio * 100)).toFixed(1)}%;${status === 'ok' && color ? `background:${color}` : ''}"></span></div>`;
const head = (title, sub) => `<div class="page-head"><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;
const card = (title, body, cls = '', action = '') => `<section class="card ${cls}"><div class="card-head"><h2>${title}</h2>${action}</div>${body}</section>`;
const catPill = (id) => {
  const c = catById(id);
  return `<span class="pill"><i style="background:${c.color}"></i>${esc(c.name)}</span>`;
};

// ---------------------------------------------------------------- Dashboard
export function dashboardPage(state) {
  const t = monthTotals(state, CURRENT_MONTH);
  const spent = spendByCategory(state, CURRENT_MONTH);
  const rows = budgetRows(state);
  const slices = CATEGORIES.map((c) => ({ label: c.name, value: spent[c.id], color: c.color })).sort((a, b) => b.value - a.value);

  const stats = [
    ['Income', fmt0(t.income), 'Paychecks, freelance and extras'],
    ['Spending', fmt0(t.spending), 'Across ten categories'],
    ['Money saved', fmt0(t.saved), 'Income minus spending'],
    ['Savings rate', pct(t.rate), 'Share of income kept'],
  ]
    .map(([l, v, s], i) => `<div class="stat ${i === 2 || i === 3 ? 'accent' : ''}"><span class="stat-label">${l}</span><strong>${v}</strong><span class="stat-sub">${s}</span></div>`)
    .join('');

  const legend = slices
    .filter((s) => s.value > 0)
    .map((s) => `<li><i style="background:${s.color}"></i><span>${esc(s.label)}</span><b>${fmt0(s.value)}</b><em>${pct((s.value / t.spending) * 100)}</em></li>`)
    .join('');

  const budgetBars = rows
    .map((r) => `<div class="mini-budget"><div class="mini-top"><span>${esc(r.name)}</span><span class="${r.status}-text">${fmt0(r.spent)} / ${fmt0(r.limit)}</span></div>${bar(r.ratio, r.status, r.color)}</div>`)
    .join('');

  const recent = recentTransactions(state, 6)
    .map((x) => `<li><div><strong>${esc(x.desc)}</strong><span>${shortDate(x.date)} · ${esc(catById(x.category).name)}</span></div><b class="${x.type}">${x.type === 'income' ? '+' : '-'}${fmt2(x.amount)}</b></li>`)
    .join('');

  const bills = upcomingBills(state);
  const billList = bills.length
    ? bills.map((b) => `<li><div><strong>${esc(b.name)}</strong><span>${billDue(b.dueDate)}</span></div><b>${fmt2(b.amount)}</b></li>`).join('')
    : '<li class="empty">All bills are paid. Nicely done.</li>';

  const goals = state.goals
    .map((g) => {
      const p = g.target > 0 ? (g.saved / g.target) * 100 : 0;
      return `<div class="mini-goal"><div class="mini-top"><span>${esc(g.name)}</span><span>${fmt0(g.saved)} of ${fmt0(g.target)}</span></div>${bar(p / 100, 'ok', 'var(--accent)')}</div>`;
    })
    .join('');

  return `${head('November 2026', `Your household at a glance, as of ${dateLabel(TODAY)}.`)}
  <div class="stats">${stats}</div>
  <div class="grid two">
    ${card('Spending by category', `<div class="donut-wrap">${donutChart(slices, fmt0(t.spending), 'spent')}<ul class="legend">${legend}</ul></div>`)}
    ${card('Monthly budgets', `<div class="mini-list">${budgetBars}</div>`, '', '<a class="link" href="#/budgets">Edit limits</a>')}
  </div>
  <div class="grid three">
    ${card('Recent transactions', `<ul class="rows">${recent}</ul>`, '', '<a class="link" href="#/transactions">See all</a>')}
    ${card('Upcoming bills', `<ul class="rows">${billList}</ul>`, '', '<a class="link" href="#/insights">Manage</a>')}
    ${card('Savings goals', `<div class="mini-list">${goals || '<p class="empty">No goals yet.</p>'}</div>`, '', '<a class="link" href="#/goals">Open</a>')}
  </div>`;
}

function billDue(date) {
  const d = daysUntil(date);
  const when = d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : d > 0 ? `due in ${d} days` : `${-d} days overdue`;
  return `${shortDate(date)} · ${when}`;
}

// ---------------------------------------------------------------- Transactions
export function filterTransactions(state, ui) {
  const q = ui.q.trim().toLowerCase();
  return state.transactions
    .filter((t) => (ui.month === 'all' || t.date.startsWith(ui.month)) && (ui.cat === 'all' || t.category === ui.cat) && (ui.type === 'all' || t.type === ui.type) && (!q || t.desc.toLowerCase().includes(q) || catById(t.category).name.toLowerCase().includes(q)))
    .sort((a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1));
}

export function transactionResults(state, ui) {
  const list = filterTransactions(state, ui);
  const inc = list.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const exp = list.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const shown = list.slice(0, ui.limit);
  const rows = shown
    .map((t) => `<div class="tx-row"><span class="tx-date">${dateLabel(t.date)}</span><span class="tx-desc">${esc(t.desc)}</span><span class="tx-cat">${catPill(t.category)}</span><b class="tx-amt ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt2(t.amount)}</b><button class="icon-btn" data-action="delete-tx" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.desc)}">Delete</button></div>`)
    .join('');
  return `<p class="result-summary"><b>${list.length}</b> transactions · income <b class="income">${fmt2(inc)}</b> · spending <b class="expense">${fmt2(exp)}</b></p>
  <div class="tx-table">${rows || '<p class="empty">No transactions match these filters.</p>'}</div>
  ${list.length > shown.length ? `<button class="btn ghost" data-action="more-tx">Show more (${list.length - shown.length} left)</button>` : ''}`;
}

export function transactionsPage(state, ui) {
  const months = allMonths(state);
  const opt = (v, label, cur) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(label)}</option>`;
  const monthOpts = opt('all', 'All months', ui.month) + months.slice().reverse().map((m) => opt(m, monthLabel(m), ui.month)).join('');
  const catOpts = opt('all', 'All categories', ui.cat) + CATEGORIES.map((c) => opt(c.id, c.name, ui.cat)).join('') + opt('income', 'Income', ui.cat);
  const typeOpts = opt('all', 'Income and expenses', ui.type) + opt('income', 'Income only', ui.type) + opt('expense', 'Expenses only', ui.type);
  const formCats = CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');

  return `${head('Transactions', 'Every dollar in and out, June to November 2026.')}
  ${card('Add a transaction', `<form id="tx-form" class="form-grid" autocomplete="off">
      <label>Date<input type="date" name="date" value="${TODAY}" required></label>
      <label class="wide">Description<input type="text" name="desc" maxlength="80" placeholder="e.g. Corner Co-op" required></label>
      <label>Type<select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <label>Category<select name="category">${formCats}</select></label>
      <label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required></label>
      <button class="btn" type="submit">Add transaction</button>
    </form><p class="form-error" id="tx-error" role="alert"></p>`)}
  ${card('Ledger', `<div class="filters">
      <label class="grow">Search<input type="search" id="f-q" value="${esc(ui.q)}" placeholder="Search description or category"></label>
      <label>Month<select id="f-month">${monthOpts}</select></label>
      <label>Category<select id="f-cat">${catOpts}</select></label>
      <label>Type<select id="f-type">${typeOpts}</select></label>
    </div><div id="tx-results">${transactionResults(state, ui)}</div>`)}`;
}

// ---------------------------------------------------------------- Budgets
export function budgetsPage(state) {
  const rows = budgetRows(state);
  const totalLimit = rows.reduce((a, r) => a + r.limit, 0);
  const totalSpent = rows.reduce((a, r) => a + r.spent, 0);
  const flagged = rows.filter((r) => r.status !== 'ok');
  const alert = flagged.length
    ? `<div class="notice warn" role="status"><b>Heads up:</b> ${flagged.map((r) => `${esc(r.name)} is ${r.status === 'over' ? `${fmt0(-r.remaining)} over` : 'close to'} its limit`).join('; ')}.</div>`
    : '<div class="notice ok" role="status">Every category is comfortably within its limit.</div>';
  const cards = rows
    .map((r) => `<article class="card budget ${r.status}">
      <div class="card-head"><h2><i class="dot" style="background:${r.color}"></i>${esc(r.name)}</h2><span class="badge ${r.status}">${r.status === 'ok' ? '' : '! '}${STATUS_TEXT[r.status]}</span></div>
      <div class="budget-figures"><div><span>Spent</span><b>${fmt2(r.spent)}</b></div><div><span>${r.remaining < 0 ? 'Over by' : 'Remaining'}</span><b class="${r.remaining < 0 ? 'over-text' : ''}">${fmt2(Math.abs(r.remaining))}</b></div></div>
      ${bar(r.ratio, r.status, r.color)}
      <div class="budget-foot"><span>${pct(r.ratio * 100)} used</span><label>Monthly limit $<input class="limit-input" type="number" min="0" step="10" inputmode="decimal" value="${r.limit}" data-limit="${r.id}" aria-label="Monthly limit for ${esc(r.name)}"></label></div>
    </article>`)
    .join('');
  return `${head('Budgets', `Monthly spending limits for ${monthLabel(CURRENT_MONTH)}. Change a limit and it saves automatically.`)}
  <div class="stats three-stats">
    <div class="stat"><span class="stat-label">Total budgeted</span><strong>${fmt0(totalLimit)}</strong></div>
    <div class="stat"><span class="stat-label">Spent so far</span><strong>${fmt0(totalSpent)}</strong></div>
    <div class="stat accent"><span class="stat-label">Left to spend</span><strong>${fmt0(totalLimit - totalSpent)}</strong></div>
  </div>
  ${alert}
  <div class="grid budgets">${cards}</div>`;
}

// ---------------------------------------------------------------- Goals
export function goalsPage(state) {
  const cards = state.goals
    .map((g) => {
      const p = g.target > 0 ? (g.saved / g.target) * 100 : 0;
      const need = goalNeededPerMonth(g);
      const done = g.saved >= g.target;
      const ml = monthsLeft(g.due);
      return `<article class="card goal" data-goal="${esc(g.id)}">
      <div class="goal-top">${progressRing(p, g.name)}<div><h2>${esc(g.name)}</h2><p class="goal-amounts"><b>${fmt0(g.saved)}</b> of ${fmt0(g.target)}</p><p class="muted">Due ${dateLabel(g.due)}</p></div></div>
      <p class="goal-need">${done ? 'Goal reached. Well done!' : `Save <b>${fmt0(goalNeededPerMonth(g))}</b> a month for ${ml} ${ml === 1 ? 'month' : 'months'} to get there.`}</p>
      <div class="goal-controls"><input type="number" min="0" step="10" inputmode="decimal" placeholder="Amount" aria-label="Amount for ${esc(g.name)}" data-goal-input="${esc(g.id)}">
        <button class="btn small" data-action="goal-add" data-id="${esc(g.id)}">Add</button>
        <button class="btn small ghost" data-action="goal-withdraw" data-id="${esc(g.id)}">Withdraw</button></div>
      <button class="link-btn" data-action="goal-delete" data-id="${esc(g.id)}">Remove goal</button>
    </article>`;
    })
    .join('');
  const saved = state.goals.reduce((a, g) => a + g.saved, 0);
  const monthly = state.goals.reduce((a, g) => a + goalNeededPerMonth(g), 0);
  return `${head('Savings goals', `${fmt0(saved)} saved across ${state.goals.length} goals. Hitting every due date needs about ${fmt0(monthly)} a month.`)}
  <div class="grid goals">${cards}</div>
  ${card('Start a new goal', `<form id="goal-form" class="form-grid" autocomplete="off">
    <label class="wide">Goal name<input type="text" name="name" maxlength="50" placeholder="e.g. New bicycle" required></label>
    <label>Target ($)<input type="number" name="target" min="1" step="1" inputmode="decimal" required></label>
    <label>Saved already ($)<input type="number" name="saved" min="0" step="1" value="0" inputmode="decimal"></label>
    <label>Due date<input type="date" name="due" value="2027-12-31" required></label>
    <button class="btn" type="submit">Create goal</button></form><p class="form-error" id="goal-error" role="alert"></p>`, 'spaced')}`;
}

// ---------------------------------------------------------------- Trends
export function trendsPage(state) {
  const series = monthlySeries(state);
  const chart = cashFlowChart(series.map((s) => ({ ...s, label: monthLabel(s.month), short: monthLabel(s.month, true) })));
  const tableRows = series
    .map((s, i) => {
      const prev = series[i - 1];
      const delta = prev ? s.spending - prev.spending : null;
      const dtxt = delta === null ? '-' : `<span class="${delta > 0 ? 'over-text' : 'ok-text'}">${delta > 0 ? '+' : '-'}${fmt0(Math.abs(delta))}</span>`;
      return `<tr${s.month === CURRENT_MONTH ? ' class="current"' : ''}><th scope="row">${monthLabel(s.month)}</th><td>${fmt0(s.income)}</td><td>${fmt0(s.spending)}</td><td>${fmt0(s.saved)}</td><td>${pct(s.rate)}</td><td>${dtxt}</td></tr>`;
    })
    .join('');
  const notes = buildTrendNotes(state).map((n) => `<li>${esc(n)}</li>`).join('');
  return `${head('Trends', 'Six months of cash flow, June to November 2026.')}
  <div class="grid two trend-grid">
    ${card('Income vs spending', chart)}
    ${card('What the trend shows', `<ul class="notes">${notes}</ul>`)}
  </div>
  ${card('Month by month', `<div class="table-wrap"><table class="data"><thead><tr><th>Month</th><th>Income</th><th>Spending</th><th>Saved</th><th>Savings rate</th><th>Spending vs prior</th></tr></thead><tbody>${tableRows}</tbody></table></div>`, 'spaced')}`;
}

// ---------------------------------------------------------------- Insights & Bills
export function insightsPage(state) {
  const rule = fiftyThirtyTwenty(state);
  const ruleRows = rule.rows
    .map((r) => {
      const good = r.key === 'savings' ? r.actual >= r.target : r.actual <= r.target;
      const verdict = good ? (r.key === 'savings' ? 'Above target' : 'Within target') : r.key === 'savings' ? 'Below target' : 'Above target';
      return `<div class="rule-row"><div class="rule-top"><b>${r.label}</b><span>${fmt0(r.amount)} · <b>${pct(r.actual)}</b> of income <em class="badge ${good ? 'ok' : 'warn'}">${verdict}</em></span></div>
        <div class="bar rule-bar" role="presentation"><span class="${good ? 'ok' : 'warn'}" style="width:${Math.min(100, r.actual).toFixed(1)}%"></span><u style="left:${r.target}%" title="Target ${r.target}%"></u></div>
        <p class="muted">Target ${r.target}% · ${r.note}</p></div>`;
    })
    .join('');
  const insights = buildInsights(state).map((i) => `<article class="card insight ${i.tone || ''}"><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></article>`).join('');
  const bills = [...state.bills].sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1))
    .map((b) => `<li class="bill ${b.paid ? 'paid' : ''}"><div class="bill-date"><span>${monthLabel(b.dueDate.slice(0, 7), true)}</span><b>${Number(b.dueDate.slice(8))}</b></div>
      <div class="bill-main"><strong>${esc(b.name)}</strong><span>${esc(catById(b.category).name)} · ${b.paid ? 'Paid' : billDue(b.dueDate)}</span></div>
      <b class="bill-amt">${fmt2(b.amount)}</b>
      <button class="switch" role="switch" aria-checked="${b.paid}" data-action="toggle-bill" data-id="${esc(b.id)}" aria-label="${esc(b.name)} paid"><span></span></button></li>`)
    .join('');
  const unpaid = state.bills.filter((b) => !b.paid).reduce((a, b) => a + b.amount, 0);
  return `${head('Insights and Bills', 'How November is shaping up, in plain language, plus the bills still to come.')}
  ${card('The 50 30 20 check', `<p class="muted lead">A common rule of thumb: about 50% of income on needs, 30% on wants and 20% into savings. Here is how your ${monthLabel(CURRENT_MONTH)} compares.</p><div class="rules">${ruleRows}</div>`)}
  <h2 class="section-title">Insights</h2><div class="grid insights">${insights}</div>
  ${card('Recurring bills', `<p class="muted lead">${fmt0(unpaid)} still to pay this month. Marking a bill paid records it as an expense on its due date.</p><ul class="bills">${bills}</ul>`, 'spaced')}
  <div class="reset-box"><div><b>Reset to sample data</b><p class="muted">Restores the original transactions, budgets, goals and bills. Your changes will be lost.</p></div><button class="btn danger" data-action="reset">Reset to sample data</button></div>`;
}

export function navHtml(active) {
  return ROUTES.map((r) => `<a href="#/${r.path}" data-route="${r.path}" ${active === r.path ? 'aria-current="page"' : ''}>${r.label.replace('&', '&amp;')}</a>`).join('');
}
