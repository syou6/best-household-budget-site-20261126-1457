// Seed data for HearthLedger: categories, months, bills, goals and a deterministic transaction generator.

export const TODAY = '2026-11-26';
export const CURRENT_MONTH = '2026-11';
export const PREV_MONTH = '2026-10';
export const INCOME_ID = 'income';

export const MONTHS = [
  { key: '2026-06', label: 'Jun', long: 'June 2026' },
  { key: '2026-07', label: 'Jul', long: 'July 2026' },
  { key: '2026-08', label: 'Aug', long: 'August 2026' },
  { key: '2026-09', label: 'Sep', long: 'September 2026' },
  { key: '2026-10', label: 'Oct', long: 'October 2026' },
  { key: '2026-11', label: 'Nov', long: 'November 2026' },
];

// group: "needs" or "wants" for the 50/30/20 check.
export const CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#1d5c52', group: 'needs', limit: 1300 },
  { id: 'groceries', name: 'Groceries', color: '#7aa84f', group: 'needs', limit: 600 },
  { id: 'dining', name: 'Dining out', color: '#c9873a', group: 'wants', limit: 220 },
  { id: 'transport', name: 'Transport', color: '#3d78a6', group: 'needs', limit: 280 },
  { id: 'utilities', name: 'Utilities', color: '#5fb3a8', group: 'needs', limit: 240 },
  { id: 'health', name: 'Health', color: '#c75b6b', group: 'needs', limit: 150 },
  { id: 'entertainment', name: 'Entertainment', color: '#8b6bb5', group: 'wants', limit: 120 },
  { id: 'clothing', name: 'Clothing', color: '#b8654a', group: 'wants', limit: 150 },
  { id: 'education', name: 'Education', color: '#e0b84f', group: 'needs', limit: 100 },
  { id: 'misc', name: 'Miscellaneous', color: '#8c8479', group: 'wants', limit: 250 },
];

export const BILLS = [
  { id: 'rent', name: 'Rent', amount: 1250, due: 1, category: 'housing' },
  { id: 'electricity', name: 'Electricity', amount: 92, due: 12, category: 'utilities' },
  { id: 'internet', name: 'Internet', amount: 65, due: 15, category: 'utilities' },
  { id: 'mobile', name: 'Mobile plans', amount: 35, due: 18, category: 'utilities' },
  { id: 'water', name: 'Water & sewer', amount: 38, due: 20, category: 'utilities' },
  { id: 'dental', name: 'Dental plan', amount: 42, due: 27, category: 'health' },
  { id: 'car-insurance', name: 'Car insurance', amount: 96, due: 28, category: 'transport' },
  { id: 'streaming', name: 'Streaming bundle', amount: 17.99, due: 29, category: 'entertainment' },
  { id: 'gym', name: 'Family gym', amount: 34, due: 30, category: 'health' },
];

export const GOALS = [
  { id: 'g-emergency', name: 'Emergency fund', target: 12000, saved: 7450, due: '2027-06-30' },
  { id: 'g-lisbon', name: 'Holiday trip to Lisbon', target: 4200, saved: 1860, due: '2027-07-15' },
  { id: 'g-laptop', name: 'New laptop', target: 1800, saved: 1150, due: '2027-02-28' },
  { id: 'g-home', name: 'Home down-payment', target: 45000, saved: 16200, due: '2030-12-31' },
];

// Monthly spending targets in dollars. Variable spending in each category is generated to hit these exactly.
const SPEND = {
  '2026-06': { housing: 1250, groceries: 575, dining: 205, transport: 285, utilities: 236, health: 175, entertainment: 135, clothing: 120, education: 140, misc: 189 },
  '2026-07': { housing: 1250, groceries: 598, dining: 262, transport: 310, utilities: 252, health: 128, entertainment: 168, clothing: 215, education: 60, misc: 275 },
  '2026-08': { housing: 1305, groceries: 622, dining: 248, transport: 345, utilities: 264, health: 190, entertainment: 142, clothing: 230, education: 235, misc: 256 },
  '2026-09': { housing: 1250, groceries: 585, dining: 238, transport: 290, utilities: 241, health: 165, entertainment: 126, clothing: 145, education: 170, misc: 275 },
  '2026-10': { housing: 1250, groceries: 590, dining: 205, transport: 296, utilities: 236, health: 160, entertainment: 118, clothing: 175, education: 105, misc: 390.6 },
  '2026-11': { housing: 1250, groceries: 560, dining: 240, transport: 260, utilities: 230, health: 140, entertainment: 110, clothing: 160, education: 90, misc: 306.45 },
};

const ELECTRICITY = { '2026-06': 98, '2026-07': 114, '2026-08': 126, '2026-09': 103, '2026-10': 98, '2026-11': 92 };

const FREELANCE = {
  '2026-06': { amount: 620, day: 9, client: 'Oakline Dental' },
  '2026-07': { amount: 450, day: 14, client: 'Bluebird Bakery' },
  '2026-08': { amount: 300, day: 11, client: 'Marlow & Finch' },
  '2026-09': { amount: 760, day: 8, client: 'Greenfield Co-op' },
  '2026-10': { amount: 540.3, day: 13, client: 'Tidewater Outfitters' },
  '2026-11': { amount: 880, day: 12, client: 'Harbor & Pine' },
};

const OTHER_INCOME = {
  '2026-06': [{ day: 21, description: 'Sold road bike (marketplace)', amount: 40 }],
  '2026-07': [{ day: 19, description: 'Insurance reimbursement', amount: 210 }],
  '2026-08': [],
  '2026-09': [{ day: 23, description: 'Card cashback payout', amount: 85 }],
  '2026-10': [{ day: 25, description: 'Sold spare monitor', amount: 30 }],
  '2026-11': [
    { day: 19, description: 'Work expense reimbursement', amount: 125 },
    { day: 25, description: 'Savings account interest', amount: 18.9 },
  ],
};

const MERCHANTS = {
  groceries: ['Maple Market', 'Fieldstone Grocers', 'Corner Greens', 'Harbor Fresh Foods', 'Bellwether Co-op'],
  dining: ['Copper Kettle Cafe', 'Juniper Bistro', 'Noodle Lantern', 'Sunday Bagel Bar', 'Fernhill Pizzeria'],
  transport: ['Northline Fuel', 'Metro Transit top-up', 'QuickPark Garage', 'Ridgeway Gas & Go'],
  health: ['Greenleaf Pharmacy', 'Eastside Optical', 'Wellspring Clinic copay'],
  entertainment: ['Starlight Cinema', 'Pagebound Books', 'Lakeside Bowling', 'Vinyl & Verse Records'],
  clothing: ['Thread & Needle', 'Wool & Willow', 'Stride Shoes', "Little Sprouts Kids' Wear"],
  education: ['Pencil Box School Supplies', 'Brightpath Tutoring', 'Campus Bookshop'],
  misc: ['Hardware Haven', 'Petal & Post Gifts', 'Paws Pet Supply', 'Postal Point', 'Home Goods Depot'],
  housing: ['Fixwell Plumbing repair'],
};

const COUNTS = { groceries: 8, dining: 7, transport: 5, health: 3, entertainment: 3, clothing: 2, education: 2, misc: 4, housing: 1, utilities: 1 };

// Small fixed-seed PRNG (mulberry32).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const cents = (d) => Math.round(d * 100);

function billAmount(bill, ym) {
  return bill.id === 'electricity' ? ELECTRICITY[ym] : bill.amount;
}

function generateMonth(ym, rnd) {
  const [y, m] = ym.split('-').map(Number);
  const lastDay = ym === CURRENT_MONTH ? 26 : daysIn(y, m);
  const out = [];
  const add = (day, description, category, type, amount, billId) => {
    const tx = { date: `${ym}-${pad(day)}`, description, category, type, amount: Math.round(amount * 100) / 100 };
    if (billId) tx.billId = billId;
    out.push(tx);
  };

  add(3, 'Paycheck - Brightwater Studio', INCOME_ID, 'income', 2100);
  add(17, 'Paycheck - Brightwater Studio', INCOME_ID, 'income', 2100);
  const fl = FREELANCE[ym];
  add(fl.day, `Freelance design - ${fl.client}`, INCOME_ID, 'income', fl.amount);
  for (const o of OTHER_INCOME[ym]) add(o.day, o.description, INCOME_ID, 'income', o.amount);

  const billCents = {};
  for (const bill of BILLS) {
    if (ym === CURRENT_MONTH && bill.due > lastDay) continue; // not yet due
    const amt = billAmount(bill, ym);
    add(bill.due, bill.name, bill.category, 'expense', amt, bill.id);
    billCents[bill.category] = (billCents[bill.category] || 0) + cents(amt);
  }

  for (const cat of CATEGORIES) {
    const remainder = cents(SPEND[ym][cat.id]) - (billCents[cat.id] || 0);
    if (remainder <= 0) continue;
    const n = COUNTS[cat.id];
    const weights = Array.from({ length: n }, () => 0.55 + rnd() * 0.9);
    const sumW = weights.reduce((a, b) => a + b, 0);
    let used = 0;
    for (let i = 0; i < n; i++) {
      const amt = i === n - 1 ? remainder - used : Math.round((remainder * weights[i]) / sumW);
      used += i === n - 1 ? 0 : amt;
      const day = Math.min(lastDay, 1 + Math.floor(((i + rnd() * 0.9) * lastDay) / n));
      const list = MERCHANTS[cat.id] || [cat.name];
      let name = list[Math.floor(rnd() * list.length)];
      if (cat.id === 'education' && ym === '2026-08' && i === 0) name = 'Pencil Box School Supplies (back to school)';
      add(day, name, cat.id, 'expense', amt / 100);
    }
  }
  return out;
}

export function generateTransactions() {
  const rnd = mulberry32(20261126);
  let all = [];
  for (const mo of MONTHS) all = all.concat(generateMonth(mo.key, rnd));
  all.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return all.map((t, i) => ({ id: `s${String(i + 1).padStart(4, '0')}`, ...t }));
}

export function createSeedState() {
  const limits = {};
  for (const c of CATEGORIES) limits[c.id] = c.limit;
  return {
    version: 3,
    transactions: generateTransactions(),
    limits,
    goals: GOALS.map((g) => ({ ...g })),
  };
}
