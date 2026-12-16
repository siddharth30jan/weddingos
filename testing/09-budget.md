# 09 · Budget: test results

Run on 16 Dec 2026, production build (`next start`) against the real Atlas database, after the code-review fixes.

- Type check: clean. Lint: clean. Production build: OK.
- `e2e/budget.mjs`: 69/69 passed. Covers the empty page, setting and clearing the total, adding expenses (agreed quote required), payments and overpayment refusals, future and impossible dates, totals by category and by event, filters, `?expense=` links, saving over a change made elsewhere (and saving again), two payments sent together, allocations, the event-delete cascade, members (403 and the private page), outsiders (404), the activity log, and phone width with and without the panel.
- Other suites on the same build: events 88/88, tasks 74/74, members 51/51, onboarding 17/17, guests 113/113.

Screenshots: `e2e/screenshots/budget/`.
