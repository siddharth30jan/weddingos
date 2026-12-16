# 09 · Budget

PRD section 10. Owners only; members get a short "the budget is private" page and no sidebar link.

## What it does
- **Total budget**: optional, the couple's own number. Never a limit or a suggestion.
- **Allocations**: optional split by category, and by event where it helps.
- **Expenses**: what it's for, category (pick or type), event (or across all events), and amounts:
  agreed quote (required), estimate (optional), final cost (optional).
- **Payments** on each expense: amount, date (today or earlier), method, note. A payment can't take
  an expense past what it costs; the final cost can't go below what's already paid.
- **Summary** (all worked out on the server): total, allocated, committed, paid, still to pay, left to
  commit; a table by category or by event; a filterable expense list.

## Rules
- Money is stored as whole paise (integers). Committed = final cost if set, else the agreed quote.
  Still to pay = committed − paid. Left to commit = total − committed (empty without a total).
- Categories match ignoring case and extra spaces.
- Every expense change carries a `version`; an older version gets 409 `edited_elsewhere`.
- Deleting an event keeps its expenses and allocations, moved to "Across all events".
- 2,000 budget writes per wedding per day. Every change is written to the activity log (module `budget`).

## Files
- `src/lib/money.ts`, `src/lib/budgetRules.ts`
- `src/server/models/{Expense,BudgetAllocation}.ts`, `src/server/budget/*`
- API: `weddings/[weddingId]/budget` (GET, PATCH total), `budget/allocations[/:id]`, `expenses[/:id]`, `expenses/:id/payments[/:paymentId]`
- Page: `app/dashboard/budget`, `containers/budget/*`, `presentation/budget/*`, `services/budget/*`
- Tests: `e2e/budget.mjs`

## Not in this feature
Linking an expense to a vendor waits for Vendors (the field exists in the database and API).
