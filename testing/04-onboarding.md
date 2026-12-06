# 04 · Onboarding: testing

Run with `node e2e/onboarding.mjs` (dev server on :3000, real Atlas database).

| # | Check | Result |
|---|-------|--------|
| 1 | Signed-out /onboarding and /dashboard redirect to sign in | PASS |
| 2 | Sign up lands on /onboarding | PASS |
| 3 | No horizontal overflow at 390px | PASS |
| 4 | Empty submit: "Five details need a look." | PASS |
| 5 | Focus moves to the bride's name | PASS |
| 6 | End date mirrors the start date | PASS |
| 7 | Preview card updates as you type | PASS |
| 8 | End before start is rejected | PASS |
| 9 | Double-click creates exactly one wedding | PASS |
| 10 | Done screen: "Congratulations, Meera!" | PASS |
| 11 | Countdown: "70 days to go" | PASS |
| 12 | Invite prompt names the partner (Aarav) | PASS |
| 13 | Repeat POST returns 200 and still one wedding | PASS |
| 14 | Impossible date (Feb 30) returns 422 | PASS |
| 15 | Dashboard shows the wedding | PASS |
| 16 | /onboarding after setup redirects to dashboard | PASS |

Also: `npm run lint` clean, `tsc` clean.
Screenshots land in `e2e/screenshots/` (gitignored).
