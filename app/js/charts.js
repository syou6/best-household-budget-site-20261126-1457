// Hand-written SVG charts. Each function returns an SVG string.
import { fmt0 } from './calc.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Donut chart. items: [{label, value, color}]
export function donutChart(items, centerTop, centerBottom) {
  const total = items.reduce((a, i) => a + i.value, 0);
  const r = 70;
  const C = 2 * Math.PI * r;
  let offset = 0;
  const arcs = items
    .filter((i) => i.value > 0)
    .map((i) => {
      const len = (i.value / total) * C;
      const gap = items.length > 1 ? 1.6 : 0;
      const arc = `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${i.color}" stroke-width="30" stroke-dasharray="${Math.max(0, len - gap).toFixed(2)} ${(C - Math.max(0, len - gap)).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"><title>${esc(i.label)}: ${fmt0(i.value)}</title></circle>`;
      offset += len;
      return arc;
    })
    .join('');
  return `<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="Spending by category, total ${esc(centerTop)}">
    <circle cx="100" cy="100" r="${r}" fill="none" stroke="#efe7d8" stroke-width="30"/>
    <g transform="rotate(-90 100 100)">${arcs}</g>
    <text x="100" y="97" text-anchor="middle" class="donut-big">${esc(centerTop)}</text>
    <text x="100" y="117" text-anchor="middle" class="donut-small">${esc(centerBottom)}</text>
  </svg>`;
}

// Circular progress ring for goals.
export function progressRing(percent, label) {
  const r = 42;
  const C = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${esc(label)}: ${Math.round(p)} percent saved">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="#efe7d8" stroke-width="10"/>
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${((p / 100) * C).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 50 50)"/>
    <text x="50" y="56" text-anchor="middle" class="ring-text">${Math.round(p)}%</text>
  </svg>`;
}

// Grouped bar chart of income vs spending. series: [{month, label, income, spending}]
export function cashFlowChart(series) {
  const W = 480;
  const H = 290;
  const m = { l: 46, r: 10, t: 14, b: 34 };
  const maxVal = Math.max(...series.flatMap((s) => [s.income, s.spending]), 1);
  const step = maxVal > 4000 ? 1500 : 1000;
  const top = Math.ceil(maxVal / step) * step;
  const ph = H - m.t - m.b;
  const pw = W - m.l - m.r;
  const y = (v) => m.t + ph - (v / top) * ph;
  let grid = '';
  for (let v = 0; v <= top; v += step) {
    grid += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e8dfd0" stroke-width="1"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v >= 1000 ? `${v / 1000}k` : v}</text>`;
  }
  const band = pw / series.length;
  const bw = Math.min(24, band / 2 - 4);
  const bars = series
    .map((s, i) => {
      const cx = m.l + band * i + band / 2;
      const hi = ph - (y(s.income) - m.t);
      const hs = ph - (y(s.spending) - m.t);
      return `<g>
        <rect x="${(cx - bw - 1.5).toFixed(1)}" y="${y(s.income).toFixed(1)}" width="${bw}" height="${hi.toFixed(1)}" rx="3" fill="var(--accent)"><title>${esc(s.label)} income: ${fmt0(s.income)}</title></rect>
        <rect x="${(cx + 1.5).toFixed(1)}" y="${y(s.spending).toFixed(1)}" width="${bw}" height="${hs.toFixed(1)}" rx="3" fill="#d9a15c"><title>${esc(s.label)} spending: ${fmt0(s.spending)}</title></rect>
        <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" class="axis">${esc(s.short)}</text>
      </g>`;
    })
    .join('');
  return `<svg class="cashflow" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income versus spending for the last six months">${grid}${bars}</svg>
  <div class="legend-inline"><span><i style="background:var(--accent)"></i>Income</span><span><i style="background:#d9a15c"></i>Spending</span></div>`;
}
