# 08 · Guests & invitations (part 1: guest list and RSVP)

Built 12–13 Dec 2026 on `feature/guests`. PRD sections 7, 8.5 and 9; Database design 6; API Reference 6 and 12.1.

## What it does

**For the couple and members (dashboard, `/dashboard/guests`)**
- Guest list of households (families) with search, RSVP tabs (All, No response, Responded, Declined) and an event filter. 50 per page with "Load more".
- Header totals from the server: people attending, and households by RSVP state. A card per event with attending / not coming / no answer.
- Add a household: name, main contact, optional email and mobile, the events it is invited to (at least one), notes. Each household gets its own private link straight away.
- Open a household (`?household=`): edit details and invited events; see each person and answer for them per event; add or remove people; copy the family link; make a new link (the old one stops working); reopen the RSVP after the deadline; remove the household (bride and groom only).
- RSVP deadline (bride and groom only): a day, inclusive, in the wedding's time zone. It can't be in the past or after the wedding starts.
- Export CSV (bride and groom only): one row per person, a column per event, with formula-looking cells made safe.

**For guests (`/i/[token]`, no sign-in, phones first)**
- The invitation shows only the household's own events.
- "Who's coming?": each person ticks events or "Can't make it to any". Add family members or friends from a bottom sheet (no product cap; 50-person safeguard). Remove anyone except the main contact. Leave an optional note.
- Thank-you screen with who is coming to what, and a line saying photo links follow each event. A confirmation email goes to the household's email.
- After the deadline: a read-only view telling them to message the couple. A replaced or wrong link shows "This invitation link doesn't work" with no wedding details.

## How it is built

- **Models:** `Household` (contact, `invitedEventIds`, `invite.{tokenHash, tokenEnc, issuedAt}`, `rsvp.{status, firstRespondedAt, lastRespondedAt, reopenedAt, note}`) and `Guest` (`attendance[]` with one entry per invited event: `attending`, `not_attending` or `pending`). Per-event counts are one aggregation over guests.
- **Links:** 32 random bytes. The database keeps the SHA-256 hash (lookup) and an AES-256-GCM copy (so the couple can copy it again). The key comes from `TOKEN_ENCRYPTION_KEY` when set, otherwise from the database URI. If the key ever changes, "Copy link" says to make a new link; existing links keep working because lookup uses the hash.
- **RSVP state** is derived, never typed: anyone attending → responded; nobody answered → no response; otherwise declined (`rsvpStatusOf`).
- **Concurrency:** every household write carries `version` (its `updatedAt`). Couple-side writes stamp the household first inside the transaction; the family's submit claims the version first. A mismatch is 409 `edited_elsewhere`; the page reloads the latest answers and asks them to send again.
- **Transactions:** each write, its guest changes and its activity entry commit together; problems found mid-way abort the whole transaction. The confirmation email is sent after the commit.
- **Event deleted:** households are uninvited, everyone's answers for it are removed and each affected household's RSVP state is recalculated, all in the delete's transaction.
- **Rate limits:** couple-side writes 3,000 a day per wedding; link opens 300 an hour per IP; RSVP submits 30 an hour per link and 60 an hour per IP; confirmation emails 20 a day per household.
- Pages: server gates read directly (`listHouseholds`, `invitationFor`); clients call `services/guests`. Presentation in `presentation/guests` and `presentation/invitation`; words in `guestsContent.ts` and `invitationContent.ts`.

## Not in this part (next)

- Sending invitation emails and reminders, delivery status, WhatsApp sharing, invitation themes (PRD 8.1–8.4, 9.5).
- Gallery and "Watch live" on the invitation page arrive with Gallery and Live streaming.

## Docs changed

- PRD, ERD, DATABASE, API, Postman: guest QR code removed (12 Dec); after-event "Share your photos" email; photographer link entered by email, admin-only, not revocable in V1 (13 Dec); live-stream link shown to every invited household.
- `scripts/sync-indexes.mjs`: households and guests indexes.

## Checks

- Type check, lint and production build clean.
- `e2e/guests.mjs`: 112 of 112 after the review fixes, the invitation email and its review fixes (code-review/08b-invitation-email.md). Earlier suites still pass: events 88, tasks 74, members 51, onboarding 17.
- Code review: `code-review/08-guests.md` (1 high, 4 medium, 9 low; all fixed except one low left by design).

## Invitation email (added 13 Dec 2026)

- Email is required. Adding a household emails its invitation straight away (couple, dates, only its events, deadline, private link); there is no separate send step.
- The outcome shows in the list (Sent / Could not send) and the panel, which has Send invitation again. Making a new link emails the new link. Status is stored in households.invitation without changing the version. 100 invitation emails a day per wedding.
- WhatsApp sharing moves to V2 (PRD 8.4).
