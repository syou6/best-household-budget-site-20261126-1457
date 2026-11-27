// View renderers: one function per page, each returns an HTML string.
import {
  esc, fmt, fmtPct, fmtDate, fmtDay, monthLabel, monthShort, catById, catName, monthTotals, allMonthTotals, deltas,
  spendByCategory, budgetRows, budgetSummary, goalStats, fiftyThirtyTwenty, billState, dueLabel, forecast, insightCards,
  trendNotes, sum, parseDate,
} from './calc.js';
import { CATEGORIES, MONTHS, BILLS, CURRENT_MONTH, PREV_MONTH, TODAY, INCOME_ID } from './seed-data.js';
import { icon, donut, groupedBars, sparkline, ring } from './charts.js';

const GOAL_COLORS = ['#1d5c52', '#c9873a', '#3d78a6', '#8b6bb5', '#c75b6b', '#7aa84f', '#b8654a'];
export const goalColor = (i) => GOAL_COLORS[i % GOAL_COLORS.length];

function pageHead(title, sub, extra = '') {
  return `<div class="page-head"><div><h1>${esc(title)}</h1><p class="sub">${sub}</p></div>${extra}</div>`;
}

function card(title, body, opts = {}) {
  const { ic = '', right = '', cls = '' } = opts;
  return `<section class="card ${cls}"><div class="card-head"><h2>${ic ? `<span class="h-icon">${icon(ic, 18)}</span>` : ''}${esc(title)}</h2>${right}</div>${body}</section>`;
}

function chip(value, goodWhenPositive, text) {
  const r = Math.round(value);
  if (r === 0) return `<span class="chip chip-flat">${icon('minus', 14)}${esc(text)}</span>`;
  const good = (r > 0) === goodWhenPositive;
  return `<span class="chip ${good ? 'chip-good' : 'chip-bad'}">${icon(r > 0 ? 'up' : 'down', 14)}${esc(text)}</span>`;
}

function statCard(label, value, ic, chipHtml, foot) {
  return `<article class="card stat"><div class="stat-top"><span class="stat-label">${esc(label)}</span><span class="stat-ic">${icon(ic, 18)}</span></div><div class="stat-value">${esc(value)}</div><div class="stat-foot">${chipHtml}<span class="stat-note">${esc(foot)}</span></div></article>`;
}

function barRow(label, valueText, pct, status, color) {
  return `<div class="brow"><div class="brow-top"><span class="brow-name"><i class="dot" style="background:${color}"></i>${esc(label)}</span><span class="brow-val">${esc(valueText)}</span></div><div class="bar"><span class="bar-fill s-${status}" style="width:${Math.min(100, pct).toFixed(1)}%"></span></div></div>`;
}

function txRow(t) {
  const cat = t.type === 'income' ? { color: '#1d5c52' } : catById(t.category) || { color: '#8c8479' };
  const amt = `${t.type === 'income' ? '+' : '-'}${fmt(t.amount, { cents: true })}`;
  return `<li class="tx"><span class="tx-ic" style="background:${cat.color}1f;color:${cat.color}">${icon(t.type === 'income' ? 'inbox' : 'receipt', 16)}</span><span class="tx-main"><b>${esc(t.description)}</b><small>${fmtDate(t.date)} &middot; ${esc(catName(t.category))}</small></span><span class="tx-amt ${t.type}">${amt}</span></li>`;
}

const byDateDesc = (a, b) => (a.date === b.date ? (a.id < b.id ? 1 : -1) : a.date < b.date ? 1 : -1);

/* ------------------------------------------------------------------ Dashboard */
export function renderDashboard(state) {
  const txs = state.transactions;
  const cur = monthTotals(txs, CURRENT_MONTH);
  const prev = monthTotals(txs, PREV_MONTH);
  const d = deltas(cur, prev);
  const cats = spendByCategory(txs, CURRENT_MONTH).sort((a, b) => b.amount - a.amount);
  const rows = budgetRows(txs, CURRENT_MONTH, state.limits).sort((a, b) => b.pct - a.pct);
  const six = allMonthTotals(txs);
  const bs = budgetSummary(rows);

  const stats = [
    statCard('Income', fmt(cur.income), 'inbox', chip(d.income, true, `${fmt(d.income, { sign: true })}`), 'vs October'),
    statCard('Spending', fmt(cur.spending), 'card', chip(d.spending, false, `${fmt(d.spending, { sign: true })}`), 'vs October'),
    statCard('Saved', fmt(cur.saved), 'coin', chip(d.saved, true, `${fmt(d.saved, { sign: true })}`), 'vs October'),
    statCard('Savings rate', `${Math.round(cur.rate)}%`, 'percent', chip(d.rate, true, `${Math.round(d.rate) > 0 ? '+' : ''}${Math.round(d.rate)} pts`), 'vs October'),
  ].join('');

  const legend = cats.filter((c) => c.amount > 0).map((c) => `<li><i class="dot" style="background:${c.color}"></i><span>${esc(c.name)}</span><b>${fmt(c.amount)}</b></li>`).join('');
  const donutCard = card('Where November went', `<div class="donut-wrap">${donut(cats.map((c) => ({ value: c.amount, color: c.color, label: c.name })), fmt(cur.spending), 'spent in Nov')}<ul class="legend">${legend}</ul></div>`, { ic: 'pie', cls: 'c-donut' });

  const near = rows.slice(0, 5).map((r) => barRow(r.name, `${fmt(r.amount)} / ${fmt(r.limit)}`, r.pct, r.status, r.color)).join('');
  const budgetCard = card('Closest to the limit', `<div class="brows">${near}</div><p class="foot-note">${fmt(bs.spent)} of ${fmt(bs.limit)} budget used (${fmtPct(bs.pct)}). <a href="#/budgets">All budgets</a></p>`, { ic: 'target', cls: 'c-budget' });

  const spark = card('Cash flow, 6 months', `${sparkline(six)}<div class="spark-legend"><span><i class="dot" style="background:#1d5c52"></i>Income ${fmt(cur.income)}</span><span><i class="dot" style="background:#c9873a"></i>Spending ${fmt(cur.spending)}</span></div>`, { ic: 'trend', cls: 'c-spark', right: '<a class="link" href="#/trends">Trends</a>' });

  const top = cats.filter((c) => c.amount > 0).slice(0, 5);
  const topMax = top.length ? top[0].amount : 1;
  const topList = `<ol class="rank">${top.map((c, i) => `<li><span class="rank-n">${i + 1}</span><span class="rank-main"><span class="rank-top"><b>${esc(c.name)}</b><span>${fmt(c.amount)}</span></span><span class="bar bar-thin"><span class="bar-fill" style="width:${((c.amount / topMax) * 100).toFixed(1)}%;background:${c.color}"></span></span></span></li>`).join('')}</ol>`;
  const topCard = card('Top categories', topList, { ic: 'list', cls: 'c-top' });

  const recent = [...txs].sort(byDateDesc).slice(0, 6);
  const recentCard = card('Recent transactions', `<ul class="tx-list">${recent.map(txRow).join('')}</ul>`, { ic: 'receipt', cls: 'c-recent', right: '<a class="link" href="#/transactions">View all</a>' });

  const billItems = BILLS.map((b) => ({ b, s: billState(b, txs) })).filter((x) => x.s.status !== 'paid').sort((a, b) => a.b.due - b.b.due);
  const dueTotal = sum(billItems.map((x) => x.b.amount));
  const billList = billItems.length
    ? `<ul class="bill-list">${billItems.map(({ b, s }) => `<li><span class="date-badge ${s.status === 'overdue' ? 'late' : ''}"><b>${b.due}</b><small>Nov</small></span><span class="bill-main"><b>${esc(b.name)}</b><small>${esc(dueLabel(s.daysAway))} &middot; ${esc(catName(b.category))}</small></span><span class="bill-amt">${fmt(b.amount, { cents: true })}</span></li>`).join('')}</ul><p class="foot-note">${fmt(dueTotal, { cents: true })} still to pay this month. <a href="#/insights">Bill schedule</a></p>`
    : '<p class="foot-note">Every November bill is paid. <a href="#/insights">Bill schedule</a></p>';
  const billsCard = card('Upcoming bills', billList, { ic: 'calendar', cls: 'c-bills' });

  const goalMini = state.goals.map((g, i) => {
    const s = goalStats(g);
    return `<li><div class="mini-top"><b>${esc(g.name)}</b><span>${Math.round(s.pct)}%</span></div><div class="bar"><span class="bar-fill" style="width:${s.pct.toFixed(1)}%;background:${goalColor(i)}"></span></div><small>${fmt(g.saved)} of ${fmt(g.target)} &middot; due ${fmtDate(g.due, true)}</small></li>`;
  }).join('');
  const goalsCard = card('Savings goals', `<ul class="mini-goals">${goalMini}</ul>`, { ic: 'target', cls: 'c-goals', right: '<a class="link" href="#/goals">Manage</a>' });

  return `${pageHead('Household overview', `November 2026 &middot; today is ${fmtDay(TODAY)}, 2026`, `<span class="pill">${icon('shield', 16)}${Math.round(cur.rate)}% of income saved</span>`)}
<div class="stats">${stats}</div>
<div class="section-title"><h2>November at a glance</h2><span>${esc(monthLabel(CURRENT_MONTH))}</span></div>
<div class="glance">${donutCard}${budgetCard}<div class="stack">${spark}${topCard}</div></div>
<div class="trio">${recentCard}${billsCard}${goalsCard}</div>`;
}

/* ------------------------------------------------------------------ Transactions */
export function filterTransactions(txs, f) {
  const q = f.q.trim().toLowerCase();
  return txs.filter((t) => {
    if (f.month !== 'all' && t.date.slice(0, 7) !== f.month) return false;
    if (f.category !== 'all' && t.category !== f.category) return false;
    if (f.type !== 'all' && t.type !== f.type) return false;
    if (q && !(t.description.toLowerCase().includes(q) || catName(t.category).toLowerCase().includes(q))) return false;
    return true;
  }).sort(byDateDesc);
}

export function ledgerHTML(state, ui) {
  const list = filterTransactions(state.transactions, ui.filters);
  const inc = sum(list.filter((t) => t.type === 'income').map((t) => t.amount));
  const exp = sum(list.filter((t) => t.type === 'expense').map((t) => t.amount));
  const rows = list.map((t) => {
    const c = t.type === 'income' ? { color: '#1d5c52' } : catById(t.category) || { color: '#8c8479' };
    return `<li class="lrow"><span class="lr-date">${fmtDate(t.date, true)}</span><span class="lr-desc"><b>${esc(t.description)}</b>${t.billId ? '<em class="tag">bill</em>' : ''}</span><span class="lr-cat"><i class="dot" style="background:${c.color}"></i>${esc(catName(t.category))}</span><span class="lr-amt tx-amt ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount, { cents: true })}</span><button type="button" class="icon-btn" data-action="delete-tx" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.description)}">${icon('trash', 16)}</button></li>`;
  }).join('');
  const body = list.length ? `<ul class="ledger">${rows}</ul>` : '<p class="empty">No transactions match these filters. Clear the search or pick another month.</p>';
  return `<div class="ledger-summary"><div><small>Showing</small><b>${list.length} of ${state.transactions.length}</b></div><div><small>Income</small><b class="pos">+${fmt(inc, { cents: true })}</b></div><div><small>Spending</small><b class="neg">-${fmt(exp, { cents: true })}</b></div><div><small>Net</small><b>${fmt(inc - exp, { cents: true, sign: true })}</b></div></div>${body}`;
}

export function renderTransactions(state, ui) {
  const f = ui.filters;
  const sel = (v, cur) => (v === cur ? ' selected' : '');
  const monthOpts = `<option value="all"${sel('all', f.month)}>All months</option>${MONTHS.map((m) => `<option value="${m.key}"${sel(m.key, f.month)}>${m.long}</option>`).join('')}`;
  const catOpts = `<option value="all"${sel('all', f.category)}>All categories</option>${CATEGORIES.map((c) => `<option value="${c.id}"${sel(c.id, f.category)}>${esc(c.name)}</option>`).join('')}<option value="${INCOME_ID}"${sel(INCOME_ID, f.category)}>Income</option>`;
  const typeOpts = ['all:All types', 'expense:Expenses', 'income:Income'].map((s) => { const [v, l] = s.split(':'); return `<option value="${v}"${sel(v, f.type)}>${l}</option>`; }).join('');
  const formCats = CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const form = `<form id="tx-form" class="form-grid" novalidate>
<label>Date<input type="date" name="date" value="${TODAY}" min="2026-06-01" max="2026-11-30" required></label>
<label class="span2">Description<input type="text" name="description" maxlength="60" placeholder="e.g. Maple Market" required></label>
<label>Type<select name="type"><option value="expense">Expense</option><option value="income">Income</option></select></label>
<label>Category<select name="category">${formCats}</select></label>
<label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" inputmode="decimal" placeholder="0.00" required></label>
<div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus', 16)}Add transaction</button></div>
<p class="form-error" id="tx-error" role="alert"></p></form>`;
  const filters = `<div class="filters"><label class="search">${icon('search', 16)}<input type="search" id="f-q" value="${esc(f.q)}" placeholder="Search description or category" aria-label="Search transactions"></label>
<label>Month<select id="f-month">${monthOpts}</select></label><label>Category<select id="f-cat">${catOpts}</select></label><label>Type<select id="f-type">${typeOpts}</select></label>
<button type="button" class="btn btn-ghost" data-action="clear-filters">Clear</button></div>`;
  return `${pageHead('Transactions', 'Search, filter and record everyday income and spending. Changes are saved in this browser.')}
<div class="two-col">${card('Add a transaction', form, { ic: 'plus', cls: 'c-form' })}<div class="col-main">${card('Ledger', `${filters}<div id="ledger">${ledgerHTML(state, ui)}</div>`, { ic: 'list' })}</div></div>`;
}

/* ------------------------------------------------------------------ Budgets */
export function renderBudgets(state) {
  const rows = budgetRows(state.transactions, CURRENT_MONTH, state.limits);
  const bs = budgetSummary(rows);
  const warn = bs.over.length
    ? `<div class="notice notice-warn">${icon('alert', 18)}<div><b>${bs.over.length} ${bs.over.length === 1 ? 'category is' : 'categories are'} over the limit:</b> ${bs.over.map((r) => `${esc(r.name)} (${fmt(r.amount - r.limit)} over)`).join(', ')}.</div></div>`
    : `<div class="notice notice-ok">${icon('check', 18)}<div><b>Every category is within its limit</b> for November.</div></div>`;
  const cards = rows.map((r) => `<article class="card bcard s-${r.status}">
<div class="bcard-head"><h3><i class="dot" style="background:${r.color}"></i>${esc(r.name)}</h3><span class="badge b-${r.status}">${r.status === 'over' ? 'Over limit' : r.status === 'warn' ? 'Near limit' : 'On track'}</span></div>
<div class="bcard-nums"><div><small>Spent</small><b>${fmt(r.amount, { cents: true })}</b></div><div><small>${r.remaining < 0 ? 'Over by' : 'Remaining'}</small><b class="${r.remaining < 0 ? 'neg' : ''}">${fmt(Math.abs(r.remaining), { cents: true })}</b></div></div>
<div class="bar bar-lg"><span class="bar-fill s-${r.status}" style="width:${Math.min(100, r.pct).toFixed(1)}%"></span></div>
<div class="bcard-foot"><span>${Math.round(r.pct)}% of limit</span><label class="limit">Limit $<input type="number" min="0" step="1" inputmode="numeric" value="${r.limit}" data-action="edit-limit" data-cat="${r.id}" aria-label="${esc(r.name)} monthly limit"></label></div></article>`).join('');
  return `${pageHead('Budgets', 'November 2026 category limits. Edit a limit and it saves as soon as you leave the field.')}
<div class="summary-strip"><div><small>Total budget</small><b>${fmt(bs.limit)}</b></div><div><small>Total spent</small><b>${fmt(bs.spent)}</b></div><div><small>${bs.remaining < 0 ? 'Over budget' : 'Left to spend'}</small><b class="${bs.remaining < 0 ? 'neg' : 'pos'}">${fmt(Math.abs(bs.remaining))}</b></div><div><small>Used</small><b>${fmtPct(bs.pct)}</b></div></div>
<p class="summary-line">You have spent ${fmt(bs.spent)} of a ${fmt(bs.limit)} monthly budget, with ${fmt(Math.abs(bs.remaining))} ${bs.remaining < 0 ? 'over' : 'still available'}.</p>
${warn}<div class="legend-row"><span><i class="dot dot-ok"></i>Under 85%</span><span><i class="dot dot-warn"></i>85 to 100%</span><span><i class="dot dot-over"></i>Over 100%</span></div>
<div class="bgrid">${cards}</div>`;
}

/* ------------------------------------------------------------------ Goals */
export function renderGoals(state) {
  const totalSaved = sum(state.goals.map((g) => g.saved));
  const totalTarget = sum(state.goals.map((g) => g.target));
  const cards = state.goals.map((g, i) => {
    const s = goalStats(g);
    const color = goalColor(i);
    return `<article class="card gcard">
<div class="gcard-top">${ring(s.pct, color, `${g.name} ${Math.round(s.pct)} percent saved`)}<div class="gcard-info"><h3>${esc(g.name)}</h3><div class="gcard-amt"><b>${fmt(g.saved)}</b> of ${fmt(g.target)}</div><small>Due ${fmtDate(g.due, true)}</small></div></div>
<div class="gcard-need">${s.done ? `${icon('check', 16)}<span>Goal reached. Nothing more needed.</span>` : `${icon('clock', 16)}<span><b>${fmt(s.monthly)}</b> a month still needed &middot; ${fmt(s.remaining)} over ${s.monthsLeft} month${s.monthsLeft === 1 ? '' : 's'}</span>`}</div>
<div class="gcard-ctl"><label class="amt">$<input type="number" id="amt-${esc(g.id)}" min="0.01" step="0.01" inputmode="decimal" placeholder="Amount" aria-label="Amount for ${esc(g.name)}"></label>
<button type="button" class="btn btn-primary" data-action="goal-add" data-id="${esc(g.id)}">${icon('plus', 16)}Contribute</button>
<button type="button" class="btn btn-ghost" data-action="goal-sub" data-id="${esc(g.id)}">${icon('minus', 16)}Withdraw</button></div>
<p class="form-error" id="err-${esc(g.id)}" role="alert"></p></article>`;
  }).join('');
  const form = `<form id="goal-form" class="form-grid goal-form" novalidate>
<label class="span2">Goal name<input type="text" name="name" maxlength="40" placeholder="e.g. Kitchen refresh" required></label>
<label>Target ($)<input type="number" name="target" min="1" step="1" inputmode="numeric" placeholder="3000" required></label>
<label>Due date<input type="date" name="due" min="2026-12-01" required></label>
<div class="form-actions"><button class="btn btn-primary" type="submit">${icon('plus', 16)}Create goal</button></div>
<p class="form-error" id="goal-error" role="alert"></p></form>`;
  return `${pageHead('Savings goals', `${fmt(totalSaved)} saved toward ${fmt(totalTarget)} across ${state.goals.length} goals (${fmtPct((totalSaved / totalTarget) * 100)}).`)}
<div class="ggrid">${cards}</div>
<div class="section-title"><h2>Create your own goal</h2></div>${card('New goal', form, { ic: 'target' })}`;
}

/* ------------------------------------------------------------------ Trends */
export function renderTrends(state) {
  const t = allMonthTotals(state.transactions);
  const notes = trendNotes(state.transactions);
  const avg = (k) => sum(t.map((x) => x[k])) / t.length;
  const avgRate = t.reduce((a, x) => a + x.rate, 0) / t.length;
  const tbl = `<div class="table-wrap"><table class="table"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Saved</th><th class="num">Rate</th></tr></thead><tbody>${t.map((x) => `<tr${x.ym === CURRENT_MONTH ? ' class="hl"' : ''}><td>${esc(x.long)}</td><td class="num">${fmt(x.income)}</td><td class="num">${fmt(x.spending)}</td><td class="num ${x.saved < 0 ? 'neg' : ''}">${fmt(x.saved)}</td><td class="num">${Math.round(x.rate)}%</td></tr>`).join('')}</tbody><tfoot><tr><td>Six-month average</td><td class="num">${fmt(avg('income'))}</td><td class="num">${fmt(avg('spending'))}</td><td class="num">${fmt(avg('saved'))}</td><td class="num">${Math.round(avgRate)}%</td></tr></tfoot></table></div>`;
  const chart = `${groupedBars(t)}<div class="spark-legend"><span><i class="dot" style="background:#1d5c52"></i>Income</span><span><i class="dot" style="background:#c9873a"></i>Spending</span></div>`;
  const noteHtml = `<div class="notes">${notes.map((n) => `<article class="note"><span class="note-ic">${icon(n.icon, 18)}</span><div><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></div></article>`).join('')}</div>`;
  return `${pageHead('Trends', 'Income against spending, June to November 2026.')}
${card('Income vs spending', chart, { ic: 'trend' })}
<div class="two-col eq"><div>${card('Month by month', tbl, { ic: 'list' })}</div><div>${card('What the numbers say', noteHtml, { ic: 'bulb' })}</div></div>`;
}

/* ------------------------------------------------------------------ Insights & Bills */
export function renderInsights(state) {
  const txs = state.transactions;
  const f = fiftyThirtyTwenty(txs, CURRENT_MONTH);
  const rule = f.rows.map((r) => {
    const diff = r.pct - r.target;
    const good = r.key === 'savings' ? diff >= 0 : diff <= 0;
    const verdict = r.key === 'savings' ? (diff >= 0 ? `${fmtPct(Math.abs(diff), 1)} above target` : `${fmtPct(Math.abs(diff), 1)} below target`) : (diff <= 0 ? `${fmtPct(Math.abs(diff), 1)} under target` : `${fmtPct(Math.abs(diff), 1)} over target`);
    return `<div class="rule"><div class="rule-top"><b>${r.label}</b><span>${fmt(r.amount)} &middot; <b>${fmtPct(r.pct, 1)}</b> of income</span></div><div class="bar bar-lg rule-bar"><span class="bar-fill ${good ? 's-ok' : 's-over'}" style="width:${Math.min(100, r.pct).toFixed(1)}%"></span><i class="target-mark" style="left:${r.target}%" title="Target ${r.target}%"></i></div><div class="rule-foot"><small>${esc(r.note)}</small><span class="badge ${good ? 'b-ok' : 'b-over'}">Target ${r.target}% &middot; ${verdict}</span></div></div>`;
  }).join('');
  const ruleCard = card('50/30/20 check, November', `<div class="rules">${rule}</div>`, { ic: 'percent' });

  const cards = insightCards(txs, state.goals).map((c) => `<article class="card insight t-${c.tone}"><span class="insight-ic">${icon(c.icon, 20)}</span><h3>${esc(c.title)}</h3><div class="insight-val">${esc(c.value)}</div><p>${esc(c.text)}</p></article>`).join('');

  const billRows = BILLS.map((b) => ({ b, s: billState(b, txs) }));
  const total = sum(BILLS.map((b) => b.amount));
  const paidTotal = sum(billRows.filter((x) => x.s.status === 'paid').map((x) => x.s.tx.amount));
  const billTable = `<div class="table-wrap"><table class="table bills"><thead><tr><th>Bill</th><th>Due</th><th class="num">Amount</th><th>Status</th><th class="center">Paid</th></tr></thead><tbody>${billRows.map(({ b, s }) => `<tr><td><b>${esc(b.name)}</b><small>${esc(catName(b.category))}</small></td><td>${fmtDate(s.dueDate)}</td><td class="num">${fmt(b.amount, { cents: true })}</td><td><span class="badge ${s.status === 'paid' ? 'b-ok' : s.status === 'overdue' ? 'b-over' : 'b-warn'}">${s.status === 'paid' ? 'Paid' : s.status === 'overdue' ? 'Overdue' : 'Upcoming'}</span></td><td class="center"><label class="switch"><input type="checkbox" data-action="toggle-bill" data-id="${b.id}"${s.status === 'paid' ? ' checked' : ''} aria-label="Mark ${esc(b.name)} paid"><span></span></label></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">All bills</td><td class="num">${fmt(total, { cents: true })}</td><td colspan="2">${fmt(paidTotal, { cents: true })} paid so far</td></tr></tfoot></table></div>`;
  const billsCard = card('Recurring bills, November', billTable, { ic: 'calendar' });

  const fc = forecast(txs, state.goals);
  const fcCard = card('Savings forecast', `<div class="forecast"><div class="fc"><small>Monthly pace</small><b>${fmt(fc.pace)}</b></div><div class="fc"><small>In 6 months</small><b>${fmt(fc.in6)}</b></div><div class="fc"><small>In 12 months</small><b>${fmt(fc.in12)}</b></div></div><p class="foot-note">At November's saving pace of ${fmt(fc.pace)} a month, you would add about ${fmt(fc.in6)} in 6 months and ${fmt(fc.in12)} in 12 months. Goals hold ${fmt(fc.parked)} today, which would grow to ${fmt(fc.parked6)} and ${fmt(fc.parked12)} if all of it were set aside.</p>`, { ic: 'trend' });

  const reset = card('Sample data', `<p class="foot-note">Everything you add or change is stored only in this browser. Restore the original June to November 2026 household data at any time.</p><button type="button" class="btn btn-danger" data-action="reset">${icon('refresh', 16)}Reset to sample data</button>`, { ic: 'refresh', cls: 'c-reset' });

  return `${pageHead('Insights & bills', 'What November looks like against the 50/30/20 rule, plus every recurring bill.')}
${ruleCard}<div class="insights">${cards}</div>
<div class="two-col eq">${billsCard}<div class="stack">${fcCard}${reset}</div></div>`;
}
