# 05 · Member invites

Branch: `feature/member-invites`
Spec: PRD 3.1, 3.5, 3.7 (updated 7 Dec 2026: invites are member-only), ERD 5, Database design 4.2–4.3, API 3.2–3.3; design boards on the "Member invites" page
Status: in review

## What was built

- **Two roles, no picker.** The bride and groom are admins (`owner` in the data). Everyone invited is a member with one fixed set of permissions, defined once in `src/lib/permissions.ts` and used by both the server and the UI. Members can't see the budget, delete anything, invite or remove people.
- **Dashboard frame.** A sidebar (wedding, sections, you, sign out) around every dashboard page; on phones it becomes a top bar. Sections not built yet show "Soon". Members don't see Budget.
- **Members section (`/dashboard/members`).** Admins, members, "Waiting to join", and "What members can do". "+ Invite someone" opens an inline panel (name, email; "Joins as a member"). Resend, Send a new invite (expired), Withdraw, Remove (with a confirm step). Members see the same lists without actions, a note to ask the admins, and "Leave this wedding".
- **Join page (`/join/[token]`).** Signed out: create an account or sign in, then come back here (`?next=`); the invited email is pre-filled by the server, never put in the URL. Signed in with the invited email: one button joins. Signed in as someone else: a warning and "Sign out and switch account". Wrong, used, withdrawn or expired links get one "no longer works" screen.
- **API.** `GET W/members`, `DELETE W/members/{id}`, `POST W/members/me/leave`, `GET|POST W/invites`, `POST W/invites/{id}/resend`, `DELETE W/invites/{id}`, `GET /invites/{token}`, `POST /invites/{token}/accept`.
- **Email.** The join email (`member_invite`) goes through the same sender as password reset: printed to the dev server console without `RESEND_API_KEY`.

## Files

| Layer | Files |
| --- | --- |
| Shared | `src/lib/permissions.ts`; `src/lib/routes.ts` (`members`, `joinRoute`, `safeNext`, `withNext`) |
| Routes | `src/app/dashboard/members/page.tsx`, `src/app/join/[token]/page.tsx`, sign-in and sign-up pages (read `?next=`), `src/app/api/v1/weddings/[weddingId]/{members,invites}/**`, `src/app/api/v1/invites/[token]/**` |
| Containers | `src/containers/dashboard/DashboardFrameContainer.tsx` (frame, menu by role), overview placeholder; `src/containers/members/` (gate, members, join, copy, validation); `src/containers/auth/AuthEntryContainers.tsx` |
| Presentation | `src/presentation/dashboard/` (shell, overview placeholder); `src/presentation/members/` (members view, invite panel, person row, join view) |
| Server | `src/server/models/WorkspaceInvite.ts`; `src/server/weddings/access.ts` (`requireWeddingAccess`); `src/server/members/` (schema, queries, invites); member-invite email template |
| Services | `src/services/members/` |
| Scripts, tests | `scripts/sync-indexes.mjs` (invite indexes), `e2e/members.mjs` |

## Decisions and trade-offs

- **Permissions come from the role, not stored per member.** `preset` and `permissions` were removed from `workspaceMembers`.
- **Every `/weddings/{id}/…` call goes through `requireWeddingAccess`**: 401 signed out, 404 not in this wedding (so outsiders can't tell it exists), 403 not allowed.
- **The account must match the invited email** to accept, so a different existing account can't use a forwarded link. There is no email verification in V1 (PRD 3.3), so the link itself is the credential until someone signs up with that address.
- **Invite links**: 32 random bytes, only the SHA-256 stored, valid 7 days. Resend issues a new link and the old one stops working. One open invite per email per wedding (partial unique index).
- **Dates** ("invited 3 Dec", "expires 10 Dec", "joined 28 Nov") are formatted by the server in the wedding's time zone.
- **Members don't see open invites**; only admins do.
- **Rate limits**: one budget of 30 invite emails a day per wedding (invites and resends together, counted after the duplicate checks), 5 resends a day per invite, 60 lookups per 10 minutes per IP on `GET /invites/{token}`, 20 accepts an hour per user.
- **People in more than one wedding** see the one they chose last (`wos_wedding` cookie, set on create, join and "Switch wedding" in the sidebar), falling back to one they own.

## How to run and check it

1. `node --env-file=.env.local scripts/sync-indexes.mjs` once (adds the invite indexes).
2. `npm run dev`, sign in as an admin, open **Members**, invite someone; the join link is printed in the dev server console.
3. `node --env-file=.env.local e2e/members.mjs` with the dev server running.

## Fixes after code review

| Review | Fix |
| --- | --- |
| 1 (major) | Active wedding: accepting an invite (and creating a wedding) sets a `wos_wedding` cookie; the dashboard shows that wedding while you're in it; "Switch wedding" in the sidebar for people in more than one; `POST /weddings/active` |
| 2 | Resend, renew and withdraw are single atomic updates on a still-pending invite; accept only flips the invite with the same link and before expiry, so an old link loses to a resend |
| 3 | Decided with the owner: the couple shares one account (V1), so there is no partner invite. Onboarding now says so instead of pointing at Members |
| 4 | `sendEmail` reports whether the email went out; invite and resend return `emailSent`, and the screen says when the email didn't go out; the link is built before anything is saved |
| 5 | One per-wedding email budget for invites and resends, counted after the duplicate and existence checks |
| 6 | Withdraw and resend are logged (writes and their log entries are still separate; noted below) |
| 7 | Members re-seeds from fresh server data when you come back to the page, closing any stale notice or panel |
| 8 | Focus returns to "+ Invite someone" after the panel closes; the confirm step takes focus; buttons have full names ("Resend Priya Sharma's invite"); Escape closes the panel; the leave group is named; the notice sits in an always-present live region |
| 9 | Notice appears after the list refreshes; e2e waits instead of polling once, counts emails, and covers cross-wedding 404s, an old link after resend, and joining a second wedding with the switcher |
| 10 | A removed member's old link returns 410 instead of 200 |
| 11 | Decision wording corrected; ERD 4.5 says the invited email is required |
| 13 | Index on `sentAt`; Database design 4.3 and API 3.1–3.3 updated (behaviour, status and error codes) |

Not changed: 6 (putting each write and its activity entry in one transaction; kept consistent with onboarding's pattern for later), 10b (a "you're already in" join screen), 12 (blank Suspense fallback before redirects, as in 04 #13), the `Idempotency-Key` header.

## After going live (11 Dec)

Found while testing on Vercel: someone who opens an invite, picks "I already have an account", then resets their password ended up on the dashboard and never joined. Now `?next=/join/…` travels from sign-in to forgot password, inside the emailed reset link, and to the reset page, whose final button reads "Back to your invite". Only join links are accepted for `next`.

## Known gaps

- The couple shares one account in V1 (owner decision, 7 Dec). If the partner signs up separately, they get their own wedding; there is no way to link two accounts.
- Real emails wait for the Resend key.
- Sign-in and sign-up now render per request (they read `?next=`), so they show a blank frame for a moment before the form.
