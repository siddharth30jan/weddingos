# 05 · Member invites: testing

Run with the dev server on :3000 against the real Atlas database:
`node --env-file=.env.local e2e/members.mjs` (49 checks) and `node e2e/onboarding.mjs` (16 checks). Both pass after the review fixes, along with `tsc`, `npm run lint` and `npm run build`.

| Area | What is checked |
| --- | --- |
| Members page | Admin shown as "You" with the Admin tag; empty state; Members current in the sidebar; Budget shown to admins; no sideways scroll at 390px |
| Invite panel | Empty submit errors and focus; "Joins as a member"; inviting someone already in the wedding is refused; double-click sends one invite and one email; "Invite sent" with a "Just sent" row |
| API rules | A body naming a role is rejected (422); a second open invite to the same email (409); stored role is always `member`; resend issues a new link and the old link stops working (410) |
| Join flow | Join page names the couple and invited email; sign-up pre-fills the email without putting it in the URL; sign-up returns to the join page; joining lands on Members |
| Member view | No invite button; "What you can do"; Budget hidden; can't invite, list invites or remove (403); sees no invites |
| Links | Used, withdrawn and expired links stop working (410 / "no longer works"); wrong account is warned in the page and refused by the API (403) |
| Admin actions | Withdraw; expired invites marked and renewed with "Send a new invite"; remove asks first and the removed member loses access (404); admins can't leave (403) |
| Isolation | Another wedding's admin gets 404 on members, remove, withdraw and resend; signed-out requests get 401 |
| Two weddings | An admin who joins a second wedding lands on it; "Switch wedding" goes back |
| Leave | A member who leaves is sent to onboarding |

Note: the test suites create several accounts per run, so repeated runs within an hour can hit the sign-up rate limit (10 an hour per IP). That is the limit working; wait or clear the `signup:` counters in the dev database.
Screenshots: `e2e/screenshots/members/` (gitignored).
