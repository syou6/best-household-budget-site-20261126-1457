[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/syou6/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/syou6/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

# HearthLedger

HearthLedger is a calm, warm household budget website for a fictional household, covering June to November 2026. It shows where the money came from, where it went, and how close the household is to its savings goals, all in a single static site.

## Features

- **Dashboard**: November 2026 at a glance with income, spending, money saved and savings rate, a donut chart of spending by category, budget progress bars, recent transactions, upcoming bills and savings goal summaries.
- **Transactions**: a ledger of about six months of everyday household income and spending. Search by text, filter by month, category and type, add a transaction with a small form, and delete one.
- **Budgets**: a monthly limit for ten categories with amount spent, amount remaining and a progress bar. Limits are editable in place, and categories near or over their limit show a clear warning.
- **Goals**: four savings goals (emergency fund, holiday trip, new laptop, home down-payment) with progress rings, the monthly amount still needed, contribute and withdraw controls, and a form to create your own goal.
- **Trends**: a six-month income versus spending chart, a month-by-month comparison table and short written notes.
- **Insights and Bills**: a 50 30 20 budget check, friendly insight cards, a recurring-bills schedule where marking a bill paid records an expense, and a Reset to sample data control.

## Run it locally

```sh
node serve.ts
```

Then open <http://localhost:8080> in a browser. Pass a port to use a different one: `node serve.ts 3000`. Node 22.6 or newer (Node 24 recommended) can run the `.ts` files directly.

## Hand it in

```sh
MAKEFUN_OUTPUT_DIR=./out node main.ts
```

This copies the `app` and `screenshots` folders into the output folder and writes `dossier.json` there.

## Tech notes

- Static site with no dependencies and no build step: plain HTML, CSS and JavaScript ES modules, with the system font stack only.
- Makes no network requests: no external fonts, libraries, images, styles or scripts.
- Ships seeded sample data, generated deterministically from a fixed seed so every fresh load is identical.
- Persists changes (transactions, budget limits, goals, paid bills) in the browser's local storage.
- Draws its charts as hand-written inline SVG.
- Hash routing: `#/dashboard`, `#/transactions`, `#/budgets`, `#/goals`, `#/trends`, `#/insights`.

## License

Released under the MIT License. See [LICENSE](LICENSE).
