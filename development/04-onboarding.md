# 04 · Onboarding: create your wedding

Branch: `feature/onboarding`
Spec: PRD 3.9 (added 6 Dec 2026), API 3.1 `POST /weddings` and `GET /weddings`, Database design 4.1, 4.2, 11.1; design boards on the "Onboarding" page
Status: in review

## What was built

- **`/onboarding`**: one form (couple's names, "You are the bride / groom", optional story, start and end dates, city, optional venue) with a live preview card on the olive panel. After **Create wedding**, the confirmation screen: congratulations, days to go, three first steps, **Go to your dashboard**.
- **Routing:** sign-up goes to `/onboarding`. `/onboarding` sends signed-out users to sign in and users who already have a wedding to the dashboard. `/dashboard` sends users without a wedding to onboarding, and now shows the wedding name and days to go.
- **API:** `POST /api/v1/weddings` creates the wedding, the owner membership and an activity entry in one transaction. `GET /api/v1/weddings` lists the user's weddings. `GET /auth/me` now includes them.
- **Docs:** PRD 3.9 added; Database design (partner `role`, `story`, `venue.city`, `partnerRole`) and API reference updated.

## Files

| Layer | Files |
| --- | --- |
| Routes | `src/app/onboarding/page.tsx`, `src/app/api/v1/weddings/route.ts` |
| Containers | `src/containers/onboarding/` (gate on the server, form and confirmation on the client, copy, validation, formatting); dashboard placeholder container |
| Presentation | `src/presentation/onboarding/` (form view, confirmation view, preview card, save-the-date block); `AuthShell` gained `asideBody`, `asideFooter` and `wide` |
| Server | `src/server/models/{Wedding,WorkspaceMember,ActivityLog}.ts`, `src/server/weddings/` (schema, dates, API shape, queries) |
| Services | `src/services/weddings/` |

## Decisions and trade-offs

- **Days to go is calculated by the server** in the wedding's time zone and returned as `daysToGo`. The browser only formats dates for display.
- **"Today" for validation** is passed from the server to the form, so the browser and API agree on what "in the past" means in India time.
- **One wedding per account (V1).** A unique index on `weddings.createdBy` makes this hold even for two simultaneous submits; a repeat submit returns the existing wedding (200). Someone who already belongs to another wedding gets 409 and is sent to the dashboard.
- **Dates** are calendar days stored at 00:00 UTC.
- **First steps** on the confirmation link to the dashboard for now; they will point at Events, Members and Guests once those exist.

## How to run and check it

`npm run dev`, sign up at `/signup`; you land on `/onboarding`. Run `node e2e/onboarding.mjs` with the dev server running for the end-to-end check.

## Fixes after code review

| Review | Fix |
| --- | --- |
| 1, 2 (major) | One wedding per account, enforced by a unique index on `createdBy`; repeat or simultaneous submits return the existing wedding; members of another wedding get 409 and are sent to the dashboard |
| 3 | Owners must have `partnerRole`; unique (wedding, partnerRole) for owners, so at most one bride and one groom |
| 4 | Impossible dates (2027-02-30) rejected on both sides |
| 5 | Shared rules in `src/lib/weddingRules.ts`; 5-year start cap and 30-day maximum length checked in the form too; the server passes the latest allowed start date |
| 6 | Generated name uses first names capped at 40 characters |
| 8 | "You are the" uses native radio buttons (arrow keys, one Tab stop, hint linked) |
| 9 | One countdown wording, including dates in the past |
| 10, 11 | E2E uses India dates, sets the exit code, checks phone width on onboarding, a double click, repeat submits and an impossible date |
| 12 | "Venue optional" styled as on the board; "Two details"; preview shows "Meera & …" while one name is missing |
| 14 | Changing the start date clears an end-date error; the confirmation uses the server's record of which partner you are |
| 15 | Sign-in is checked before the request body |
| 16 | `todayIn` builds the date from parts |
| 17, 18 | Unused copy and types removed; PRD 3.9 placed after 3.8; database and API docs updated |

Not changed: 7 (the transaction keeps the reset-per-attempt pattern already used in reset-password), 13 (blank Suspense fallback; revisit with the real dashboard), the shared auth helpers' folder (later tidy-up).

## Known gaps

- The real dashboard is still a placeholder.
- The confirmation's "Settings" mention is plain text until Settings exists; first steps link to the dashboard.
