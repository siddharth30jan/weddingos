# 08b · Invitation email on household creation: code review

Reviewer: independent reviewer (Claude agent), 13 Dec 2026
Scope: the follow-up to feature 08 that emails a household's invitation as soon as it is added. Items already in `08-guests.md` are not repeated here.
Method: code reading only. I did not run tsc, ESLint, the e2e or Resend.

## Summary

The core is sound. `sendInvitation` scopes its read by `{ _id, weddingId }` and filters events to the household's own `invitedEventIds`. The link is the household's own token: the one just issued on create and rotate, or the stored copy on resend. Every interpolated value in the HTML (household, couple, dates, city, event name, time, venue, deadline, link) goes through `escape()`, and the subject is collapsed to one line, so I found no HTML or header injection. The send runs after the commit and never throws. The outcome is written with `timestamps: false`, so the household's version (`updatedAt`) isn't bumped and open panels don't get a 409. Resend test-mode refusals become `failed`, and the UI shows that as "Couldn't send". Email is required on create, and it can't be cleared on update, on both client and server.

No Critical or High findings. The main issues are:

1. A slow or failing step after the commit can make "Add" look like it failed. A retry then creates a duplicate household and emails the family twice.
2. Members can re-send without limit, which works as an unrestricted reminder.
3. The status says "Sent" for an address that never received the email.
4. A household added after the RSVP deadline gets an email with a "reply by" date in the past and a link that is locked.

## Findings

### Medium

**M1. Work after the commit can fail the request, and the retry duplicates the household and the email.**
`src/server/guests/households.ts:250-252`, `:514-518`; `src/server/email/send.ts:132` (the `fetch` has no timeout)
- Problem: the Resend call now sits inside the create request, and `fetch` has no `AbortSignal`. After `sendInvitation` returns, `load`, `detail` (a Guest query) and `invitationUrl(token)` (which throws when `APP_URL` is missing) all run outside any guard, so an error returns a 500. In `resendInvitation`, the activity log write happens after a successful send, in its own transaction, so it can also return a 500.
- Failure scenario: Resend hangs for 30 s and the platform times out the function, or Atlas fails the follow-up read. The couple sees "Couldn't add" even though the household was committed and the invitation may have gone out. They press "Add and send invitation" again, which creates a second "Mr. Sharma & Family" with a different link, and the family gets two invitations. For resend, a failed log write returns a 500 after a real send. The user retries, `attempts` has already moved on, so the idempotency key is new and a second email goes out.
- Fix: give the Resend call a timeout, for example `signal: AbortSignal.timeout(10_000)`. Once the transaction has committed, wrap the rest of `createHousehold`/`rotateLink`/`resendInvitation` so it can't turn into a 500: fall back to `detail(wedding, doc, events)` and log the error. Write the resend activity entry best-effort (try/catch), or write it before sending. Optionally add an `Idempotency-Key` header on POST `households` so a client retry returns the first result.

**M2. "Send invitation again" has no limit and no state check, so members can use it as a reminder.**
`src/app/api/v1/weddings/[weddingId]/households/[householdId]/invitation/send/route.ts:16`; `src/server/guests/households.ts:509-518`; `src/server/guests/invite.ts:46`; `src/containers/guests/GuestsContainer.tsx:473-494`
- Problem: PRD 3.7 lets members "send an invitation again", but PRD 9.5 says "Only the couple can send reminders" (`guests.remind`, owner-only). The resend endpoint accepts any household in any state: already sent, already replied, any number of times. The only caps are the wedding-wide 100 a day and 3,000 writes a day. "Make a new link" (`guests.edit`, which members also have) emails the family every time it is used too. The UI shows the button on every household, including ones marked "Sent".
- Failure scenario: a member keeps pressing "Send invitation again" on a household that hasn't replied. That is a reminder the PRD reserves for the couple. They can also send one family dozens of identical emails in a day, which can lead to spam complaints against the sending domain, and the same clicks use up the wedding's 100 a day so other families' invitations can't go out.
- Fix: decide the rule and enforce it on the server. One option: members may resend only when `invitation.status` is `failed` or `not_sent`, or the email address changed since the last successful send (store `invitation.sentTo`). Any other resend needs `guests.remind`, or returns 409 `already_sent`. Add a per-household cap, for example 3 invitation emails a day (`email:invitation:household:<id>`). Show the button only when it is allowed, and label it "Retry" when the send failed. API 6.2 currently lists `H/reminders` as `guests.send`, which contradicts PRD 9.5. Fix that doc row too.

**M3. After the email address changes, the status still says "Sent" next to the new address.**
`src/server/guests/households.ts:318` (`updateHousehold` sets `email` and leaves `invitation` alone); `src/server/guests/present.ts:86-92`; `src/containers/guests/GuestsContainer.tsx:475`
- Problem: changing the email leaves `invitation.status = "sent"`. The panel builds its text from the stored label and the current email: `Sent 12 Dec · new@example.com`.
- Failure scenario: the couple fixes a typo in an address (the first send to the typo "succeeded" at Resend and later bounced). The panel now says the invitation was sent to the corrected address. It never was, and nothing prompts the couple to send again. The family never gets an invitation. PRD 8.3 explicitly names "re-send after the email address changes".
- Fix: store `invitation.sentTo` on each successful send. In `invitationOf`, report `not_sent` (or "Sent to old address") when `sentTo !== email`. Alternatively, reset `invitation.status` to `not_sent` with `timestamps: false` when `updateHousehold` changes the email, and show a notice such as "Email changed. Send the invitation to the new address?". Auto-sending on an email change is also defensible.

**M4. A household added after the RSVP deadline gets an invitation it can't use.**
`src/server/guests/invite.ts:61`; `src/server/email/templates.ts:304`; `rsvpOpen` at `src/server/guests/households.ts:55-59`
- Problem: the email always says "Please reply by {deadline}", even when that date has passed. A new household is subject to the deadline like any other, so its link opens locked until the couple reopens it by hand.
- Failure scenario: the deadline is 31 January. On 5 February the couple adds a late invitee. The family is told to "reply by 31 January", opens the link, and finds RSVPs closed. The couple has no hint that they need to press "Reopen".
- Fix: when the deadline has passed, do one of the following:
  - leave the reply-by line out and set `rsvp.reopenedAt` on create, so households added late can answer;
  - warn in the add panel ("RSVPs are closed; this family won't be able to reply until you reopen them") and leave the deadline out of the email.

  Add an e2e case for either.

### Low

**L1. A race can email a link that no longer works.** `src/server/guests/invite.ts:36-38`, `:69`; `households.ts:504`, `:514`. `sendInvitation` uses the token it was given, or decrypts the copy read at line 36, and never checks it against the current `invite.tokenHash`. If a resend's read happens before a concurrent "Make a new link" commits, the family gets the old, dead link and the status says "Sent". If two rotations overlap, both sends read the same `issuedAt`/`attempts`, so they share an idempotency key with different bodies. Resend then refuses one (409), and the one that gets through may carry the dead token. Fix: in `sendInvitation`, check `hashToken(linkToken) === household.invite.tokenHash`, and if it doesn't match, use the stored copy (or skip). Re-check the hash in the `record()` filter (`{ _id, "invite.tokenHash": … }`).

**L2. The idempotency key protects less than its comment says, and concurrent sends can record the wrong final state.** `invite.ts:68-72`. The key changes after every recorded attempt. So a send that Resend accepted but answered with a 5xx or timeout is recorded `failed`, and the retry sends a second email. Two concurrent resends (two tabs or two members) read the same `attempts` and share a key. Resend returns 409 `concurrent_idempotent_requests` to one of them. Whichever `record()` runs last wins, so the household can show "Couldn't send" after a real send. ERD 6 (line 184) says the key is built from the EmailMessage id, which is a different scheme. Fix: claim the attempt atomically before sending (`findOneAndUpdate … $inc attempts`, returning the new value) and use that number in the key. Treat a Resend 409 idempotency response as "already sending" rather than `failed`. Update the comment and ERD.

**L3. When the Resend account's own limit runs out, the UI shows a generic failure.** `invite.ts:15`, `:46`. The counter is per wedding and covers invitations only. That matches the product rule, but ERD 195 describes a per-sending-account counter, and Resend's free tier is 100 a day for the whole platform account. Other weddings, member invites and RSVP confirmations use up the same Resend quota. Resend's 429 then lands as `failed` with "Choose Send invitation again to retry". Fix: map a Resend 429 or quota error to `daily_limit`, and align ERD 195 with the code. Also note that each attempt Resend refuses in test mode still uses one of the wedding's 100.

**L4. `no_email` falls through to "retry" wording.** `GuestsContainer.tsx:58-63`. Households created before this change have `email: ""`. "Send invitation again" returns `no_email`, and the user is told to choose "Send invitation again" to retry, which loops. It also happens when a household is deleted between commit and send. Fix: add a `noEmail` message ("Add their email and save, then send"). API 6.2 also leaves out `no_email` from its reason list. Existing households have no `invitation` subdocument and show "Not sent". That's fine, but the button that sends them for the first time says "again".

**L5. "Send invitation again" with an unsaved email edit sends to the old address.** `GuestsContainer.tsx:477-492`. `change()` doesn't look at unsaved form values. If someone corrects the email and presses resend before Save, the email goes to the stored, old address. The notice does name that address, so it is honest. Fix: when `values.email` differs from `household.email`, ask them to save first, or save and then send.

**L6. "Sent {day}" uses the UTC date.** `present.ts:89`. Every other panel label uses `shortDay(…, timeZone)`. A send between 00:00 and 05:29 IST shows the previous day. Fix: pass the wedding's time zone into `invitationOf` and use `shortDay`.

**L7. Docs don't match the code.**
- API 6.1 rotate row (`docs/API.md:160`) still says "returns `{ household, link }`". It doesn't mention the email or the `invitation` field.
- API 6.1 has two `GET W/households` rows (`:149-150`).
- API 6.2 reasons leave out `no_email`.
- API 6.2 `H/reminders` is `guests.send` (see M2).
- DATABASE 6.1 says email is "needed for email invites", but it is now required, and it doesn't list `invitation.sentTo` if M3 is adopted.
- DATABASE 223 says "A retry is a new document pointing at the attempt it retries", but `sendEmail` records no link to the earlier attempt.

**L8. The tests don't check what the email contains.** `e2e/guests.mjs:78-96`, `:234-237`. The e2e counts `emailmessages` rows and accepts either `sent` or `failed`. Nothing checks the product rule that an email holds only its own household's events and its own link, or that a rotate email carries the new token. The HTML isn't stored, so it can't be checked from the database. Fix: add a unit test that calls `invitationEmail` (escaping, no other household's events, link present). Or in development, capture the printed text and assert on Haldi's absence and the new token. Also replace `waitForTimeout(1500)` (`:236`) with a wait for the notice.

**L9. Text the user controls goes from the platform's domain to any address.** Household name, partner names, event names and venues are free text, and they are now emailed straight away to any address typed in. With 100 a day per wedding and signup the only gate, this can be abused for phishing ("Dear X, verify at evil.example") from the verified WeddingOS sender. Consider rejecting URLs in `displayName`, adding the per-household cap from M2, and adding a per-account cap across weddings.

## Checked and fine

- Tenancy: the household read is filtered by `weddingId`, the resend route loads by `{ _id, weddingId }`, the wedding comes from the gate, and events are filtered to `invitedEventIds`.
- Escaping: every HTML interpolation goes through `escape`, including the `href`. The subject is one line, and Resend's JSON API leaves no header injection path.
- Version: `updateOne(…, { timestamps: false })` leaves `updatedAt` alone, so `changeHousehold` and the family's `{ updatedAt }` claim aren't disturbed.
- No throw from `sendInvitation`. The household is created even when the send fails, and the failure is recorded and shown (red row, "Couldn't send" chip, panel status).
- The client and server email rules match. `createHouseholdSchema` and `updateHouseholdSchema` refuse `""`. The `invite.ts` ↔ `households.ts` import cycle only touches function declarations at call time, so it is safe.
- UI state: resend and rotate go through `change()` (busy guard, keeps unsaved values), notices are cleared on open, and the status row's button uses `aria-disabled` while busy.

---

## Fixes applied (13 Dec 2026)

| # | Finding | What changed |
| --- | --- | --- |
| M1 | A failure after the commit can duplicate the household | The Resend call times out after 10 seconds; everything after the commit (re-reading the household, the activity entry of a re-send) is guarded so the request can't fail once the household exists. |
| M2 | "Send invitation again" has no limit | 5 invitation emails a day per household on top of 100 a day per wedding. Members can only retry a failed send or send to a changed address; sending again to an address that already has it is a reminder, bride and groom only (403 `reminder_owner_only`). API 6.2 updated. |
| M3 | "Sent" shown for a changed address | `invitation.sentTo` is stored; a different current email shows "Not sent". |
| M4 | Added after the deadline | A household added after the deadline is reopened for itself, and the email leaves out a deadline that has passed. |
| L1 | A dead link could be emailed | A given token is used only if it matches the household's current hash; otherwise the stored current link is used. |
| L2 | Idempotency key | The attempt number is claimed atomically before sending and used as the key; only the latest attempt's outcome is recorded. |
| L4 | No message for no email | "Add their email address and save, then send the invitation." |
| L5 | Re-send with an unsaved email edit | Held with "Save your changes first, then send the invitation." |
| L6 | UTC date | "Sent {day}" uses the wedding's time zone. |
| L7 | Docs | Rotate row mentions the email, duplicate list row removed, reasons and 403 listed, `sentTo` in DATABASE 6.1. |
| L8 | Tests | The `waitForTimeout` is replaced by polling; new checks for member re-send rules, changed email, and a household added after the deadline. Email content can't be read back in Resend test mode, so it is checked by hand (done by the owner on 13 Dec: invitation received, RSVP from it worked). |
| L3, L9 | Resend account quota message; free text in emails | Left as is: Resend's own quota error shows the generic retry message; names are escaped, and only signed-in members of the wedding can trigger sends. |
