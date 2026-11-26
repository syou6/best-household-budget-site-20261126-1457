// Seeded sample data for a fictional household.
// Everything is generated from a fixed seed so every fresh load is identical.

export const TODAY = '2026-11-26';
export const CURRENT_MONTH = '2026-11';
export const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

// group: which side of the 50/30/20 rule the category falls on.
export const CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#1d5c52', group: 'needs', limit: 1300 },
  { id: 'groceries', name: 'Groceries', color: '#5b9a7f', group: 'needs', limit: 600 },
  { id: 'dining', name: 'Dining out', color: '#c9873a', group: 'wants', limit: 220 },
  { id: 'transport', name: 'Transport', color: '#3f6e8c', group: 'needs', limit: 280 },
  { id: 'utilities', name: 'Utilities', color: '#7e6aa3', group: 'needs', limit: 240 },
  { id: 'health', name: 'Health', color: '#b8596b', group: 'needs', limit: 150 },
  { id: 'entertainment', name: 'Entertainment', color: '#d3a73f', group: 'wants', limit: 120 },
  { id: 'clothing', name: 'Clothing', color: '#a67c52', group: 'wants', limit: 150 },
  { id: 'education', name: 'Education', color: '#6b8f3c', group: 'needs', limit: 100 },
  { id: 'misc', name: 'Miscellaneous', color: '#9a9186', group: 'wants', limit: 250 },
];

function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');
const cents = (n) => Math.round(n * 100);
const dollars = (c) => c / 100;

// Recurring bills; amounts are listed June..November.
const BILL_DEFS = [
  { id: 'rent', name: 'Rent', category: 'housing', dueDay: 1, amounts: [1250, 1250, 1250, 1250, 1250, 1250] },
  { id: 'electric', name: 'Electricity', category: 'utilities', dueDay: 12, amounts: [84, 112, 118, 96, 78, 92] },
  { id: 'internet', name: 'Internet', category: 'utilities', dueDay: 15, amounts: [65, 65, 65, 65, 65, 65] },
  { id: 'phone', name: 'Mobile plans', category: 'utilities', dueDay: 18, amounts: [35, 35, 35, 35, 35, 35] },
  { id: 'water', name: 'Water & sewer', category: 'utilities', dueDay: 20, amounts: [36, 41, 44, 39, 37, 38] },
  { id: 'dental', name: 'Dental plan', category: 'health', dueDay: 27, amounts: [42, 42, 42, 42, 42, 42] },
  { id: 'carins', name: 'Car insurance', category: 'transport', dueDay: 28, amounts: [96, 96, 96, 96, 96, 96] },
  { id: 'stream', name: 'Streaming bundle', category: 'entertainment', dueDay: 29, amounts: [17.99, 17.99, 17.99, 17.99, 17.99, 17.99] },
  { id: 'gym', name: 'Family gym', category: 'health', dueDay: 30, amounts: [34, 34, 34, 34, 34, 34] },
];

// Monthly spending targets for the categories topped up with everyday purchases.
// Column order matches FILL_KEYS. November totals 3346 together with the settled bills.
const FILL_KEYS = ['groceries', 'dining', 'transport', 'health', 'entertainment', 'clothing', 'education', 'misc'];
const FILL_TARGETS = [
  [540, 190, 270, 95, 140, 120, 85, 210],
  [575, 260, 320, 110, 210, 85, 85, 180],
  [560, 230, 295, 175, 165, 240, 280, 190],
  [590, 205, 255, 110, 120, 130, 160, 240],
  [565, 285, 270, 90, 150, 95, 85, 330],
  [560, 240, 260, 140, 110, 160, 90, 306],
];

const AVG_ITEM = { groceries: 58, dining: 32, transport: 42, health: 38, entertainment: 28, clothing: 55, education: 40, misc: 36 };

const DESCRIPTIONS = {
  groceries: ['Green Basket Market', 'Corner Co-op', 'Harvest Foods', 'Saturday farmers market', 'Wholesale club run', 'Bakery & deli'],
  dining: ['Taqueria Verde', 'Pho Corner', 'Friday pizza night', 'Sunrise Cafe brunch', 'Coffee & pastries', 'Noodle House', 'Takeout curry'],
  transport: ['Fuel - Northway Gas', 'Transit pass top-up', 'Parking - Civic Garage', 'Ride share home', 'Car wash', 'Tyre pressure & wipers'],
  health: ['Pharmacy - prescriptions', 'Clinic copay', 'Vision care', 'Vitamins & first aid', 'Physio session'],
  entertainment: ['Cinema tickets', 'Paperback books', 'Board game cafe', 'Concert tickets', 'Video game download', 'Museum family pass'],
  clothing: ['Kids school shoes', 'Winter coat', 'Everyday basics', 'Thrift shop finds', 'Running shoes', 'Socks & underwear'],
  education: ['School supplies', 'Online course', 'Library fines & copies', 'Piano lessons', 'Field trip fee', 'Textbook'],
  misc: ['Hardware store', 'Birthday gift', 'Haircuts', 'Pet food & supplies', 'Postage & printing', 'Charity donation', 'Houseplants'],
};

// [description, amount] of the small extra income each month.
const OTHER_INCOME = [
  ['Sold bike on marketplace', 40],
  ['Insurance reimbursement', 210],
  ['Tax credit refund', 0],
  ['Cashback & rewards payout', 85],
  ['Sold old monitor', 30],
  ['Savings interest + reimbursement', 144],
];
const FREELANCE = [620, 450, 300, 760, 540, 880];

function buildTransactions() {
  const rnd = makeRng(20261126);
  const raw = [];
  const push = (date, desc, category, type, amountCents, extra) =>
    raw.push({ date, desc, category, type, amount: dollars(amountCents), ...extra });

  MONTHS.forEach((month, mi) => {
    const isNov = month === CURRENT_MONTH;
    const maxDay = isNov ? 26 : new Date(2026, Number(month.slice(5)), 0).getDate();
    const fixedByCat = {};

    // Income
    push(`${month}-03`, 'Paycheck - Riverside Clinic', 'income', 'income', cents(2100));
    push(`${month}-17`, 'Paycheck - Maple Street School', 'income', 'income', cents(2100));
    push(`${month}-21`, 'Freelance design project', 'income', 'income', cents(FREELANCE[mi]));
    const [otherDesc, otherAmt] = OTHER_INCOME[mi];
    if (otherAmt > 0) push(`${month}-${pad(isNov ? 24 : 8 + mi)}`, otherDesc, 'income', 'income', cents(otherAmt));

    // Recurring bills that fall on or before today
    for (const b of BILL_DEFS) {
      if (isNov && b.dueDay > 26) continue;
      const c = cents(b.amounts[mi]);
      fixedByCat[b.category] = (fixedByCat[b.category] || 0) + c;
      push(`${month}-${pad(b.dueDay)}`, b.name, b.category, 'expense', c, isNov ? { id: `bill-${b.id}`, billId: b.id } : {});
    }

    // Everyday spending, topped up to each category's monthly target
    FILL_KEYS.forEach((cat, ki) => {
      const total = Math.max(0, cents(FILL_TARGETS[mi][ki]) - (fixedByCat[cat] || 0));
      if (total === 0) return;
      const n = Math.max(1, Math.round(total / 100 / AVG_ITEM[cat]));
      const weights = Array.from({ length: n }, () => 0.5 + rnd());
      const wsum = weights.reduce((a, b) => a + b, 0);
      const pool = DESCRIPTIONS[cat];
      let left = total;
      weights.forEach((w, i) => {
        const part = i === n - 1 ? left : Math.min(left, Math.max(5, Math.round((total * w) / wsum / 5) * 5));
        left -= part;
        if (part <= 0) return;
        const day = 1 + Math.floor(rnd() * maxDay);
        push(`${month}-${pad(day)}`, pool[Math.floor(rnd() * pool.length)], cat, 'expense', part);
      });
    });
  });

  raw.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return raw.map((t, i) => ({ ...t, id: t.id || `t${String(i + 1).padStart(3, '0')}` }));
}

function buildBills() {
  return BILL_DEFS.map((b) => ({
    id: b.id,
    name: b.name,
    category: b.category,
    amount: b.amounts[MONTHS.length - 1],
    dueDate: `${CURRENT_MONTH}-${pad(b.dueDay)}`,
    paid: b.dueDay <= 26,
  }));
}

const GOALS = [
  { id: 'g-emergency', name: 'Emergency fund', target: 12000, saved: 7450, due: '2027-06-30' },
  { id: 'g-holiday', name: 'Holiday trip to Lisbon', target: 4200, saved: 1860, due: '2027-07-15' },
  { id: 'g-laptop', name: 'New laptop', target: 1800, saved: 1150, due: '2027-02-28' },
  { id: 'g-home', name: 'Home down-payment', target: 45000, saved: 16200, due: '2030-12-31' },
];

export function createSeedState() {
  return {
    version: 1,
    transactions: buildTransactions(),
    budgets: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.limit])),
    goals: GOALS.map((g) => ({ ...g })),
    bills: buildBills(),
  };
}
