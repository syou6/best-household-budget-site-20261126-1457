// SVG builders: icons, donut, grouped bars, sparkline, progress ring. Each returns an SVG/HTML string.
import { esc, fmt } from './calc.js';

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  pie: '<path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1 1 9 3.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  trend: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  alert: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.1l2-8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  coffee: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z"/><path d="M17 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3"/>',
  inbox: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 11h18M7 15.5h3"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 7.9-8 9-4.8-1.1-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.2 1.4.9 2.2 1.8 2.5C10.2 8 10.5 5.2 12 3z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
};

export function icon(name, size = 20) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

export function donut(segments, centerTop, centerBottom) {
  const r = 70;
  const C = 2 * Math.PI * r;
  const total = segments.reduce((a, s) => a + s.value, 0) || 1;
  const used = segments.filter((s) => s.value > 0);
  let acc = 0;
  const arcs = used.map((s) => {
    const len = (s.value / total) * C;
    const gap = used.length > 1 ? Math.min(2.5, len / 2) : 0;
    const el = `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${s.color}" stroke-width="26" stroke-dasharray="${(len - gap).toFixed(2)} ${(C - len + gap).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 100 100)"><title>${esc(s.label)}: ${esc(fmt(s.value))}</title></circle>`;
    acc += len;
    return el;
  });
  return `<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="${esc(centerBottom)} ${esc(centerTop)} by category"><circle cx="100" cy="100" r="${r}" fill="none" stroke="#f1e9d9" stroke-width="26"/>${arcs.join('')}<text x="100" y="101" text-anchor="middle" class="donut-total">${esc(centerTop)}</text><text x="100" y="122" text-anchor="middle" class="donut-sub">${esc(centerBottom)}</text></svg>`;
}

const compact = (n) => `${(n / 1000).toFixed(1)}k`;

export function groupedBars(rows) {
  const W = 600;
  const H = 300;
  const left = 38;
  const top = 26;
  const bottom = 30;
  const max = Math.max(1000, ...rows.flatMap((r) => [r.income, r.spending]));
  const ceil = Math.ceil(max / 1000) * 1000;
  const ph = H - top - bottom;
  const y = (v) => top + ph - (v / ceil) * ph;
  const gw = (W - left - 6) / rows.length;
  const bw = Math.min(32, gw / 2 - 5);
  let grid = '';
  const step = ceil <= 6000 ? 2000 : 2500;
  for (let v = 0; v <= ceil; v += step) {
    grid += `<line x1="${left}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end" class="axis">${v === 0 ? '0' : `${v / 1000}k`}</text>`;
  }
  const bars = rows.map((r, i) => {
    const cx = left + gw * i + gw / 2;
    const xi = cx - bw - 2;
    const xs = cx + 2;
    return `<g><rect x="${xi}" y="${y(r.income)}" width="${bw}" height="${top + ph - y(r.income)}" rx="4" fill="#1d5c52"><title>${esc(r.long)} income ${esc(fmt(r.income))}</title></rect>`
      + `<rect x="${xs}" y="${y(r.spending)}" width="${bw}" height="${top + ph - y(r.spending)}" rx="4" fill="#c9873a"><title>${esc(r.long)} spending ${esc(fmt(r.spending))}</title></rect>`
      + `<text x="${xi + bw / 2}" y="${y(r.income) - 6}" text-anchor="middle" class="val val-in">${compact(r.income)}</text>`
      + `<text x="${xs + bw / 2}" y="${y(r.spending) - 6}" text-anchor="middle" class="val val-out">${compact(r.spending)}</text>`
      + `<text x="${cx}" y="${H - 9}" text-anchor="middle" class="axis axis-x">${esc(r.label)}</text></g>`;
  });
  return `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income versus spending by month, June to November 2026">${grid}${bars.join('')}</svg>`;
}

export function sparkline(rows) {
  const W = 260;
  const H = 86;
  const px = 8;
  const top = 8;
  const bot = 20;
  const vals = rows.flatMap((r) => [r.income, r.spending]);
  const min = Math.min(...vals) * 0.9;
  const max = Math.max(...vals) * 1.02;
  const x = (i) => px + (i * (W - px * 2)) / (rows.length - 1);
  const y = (v) => top + (H - top - bot) * (1 - (v - min) / (max - min));
  const pts = (k) => rows.map((r, i) => `${x(i).toFixed(1)},${y(r[k]).toFixed(1)}`).join(' ');
  const last = rows.length - 1;
  const area = `${x(0)},${H - bot} ${pts('income')} ${x(last)},${H - bot}`;
  const labels = rows.map((r, i) => `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" class="axis">${esc(r.label)}</text>`).join('');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Six month income and spending trend"><polygon points="${area}" fill="#1d5c52" opacity="0.08"/>`
    + `<polyline points="${pts('income')}" fill="none" stroke="#1d5c52" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<polyline points="${pts('spending')}" fill="none" stroke="#c9873a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<circle cx="${x(last)}" cy="${y(rows[last].income)}" r="3.6" fill="#1d5c52"/><circle cx="${x(last)}" cy="${y(rows[last].spending)}" r="3.6" fill="#c9873a"/>${labels}</svg>`;
}

export function ring(pct, color, label) {
  const r = 44;
  const C = 2 * Math.PI * r;
  const len = (Math.min(100, Math.max(0, pct)) / 100) * C;
  return `<svg class="ring" viewBox="0 0 110 110" role="img" aria-label="${esc(label)}"><circle cx="55" cy="55" r="${r}" fill="none" stroke="#f1e9d9" stroke-width="11"/>`
    + `<circle cx="55" cy="55" r="${r}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" transform="rotate(-90 55 55)"/>`
    + `<text x="55" y="61" text-anchor="middle" class="ring-text">${Math.round(pct)}%</text></svg>`;
}
