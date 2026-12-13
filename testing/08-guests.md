# 08 · Guests & invitations: test results

Run on 13 Dec 2026 in the Codespace against a production build (`npm run build`, `next start -p 3001`) and the real MongoDB Atlas database, on branch `feature/guests`.

| Check | Result |
| --- | --- |
| Type check (`tsc --noEmit`) | 0 errors |
| Lint | 0 errors, 0 warnings |
| Production build | Passes |
| `e2e/guests.mjs` | **112 / 112** |
| `e2e/events.mjs` | 88 / 88 |
| `e2e/tasks.mjs` | 74 / 74 |
| `e2e/members.mjs` | 51 / 51 |
| `e2e/onboarding.mjs` | 17 / 17 |

## What `e2e/guests.mjs` covers

- **Guest list:** sidebar link, empty state, add-household panel with focus and field errors, the household's link shown after adding, list totals and "invited to" labels, filters (No response tab, search, event filter), opening from `?household=`.
- **Private link:** only the hash and an encrypted copy are stored; the couple can copy the same link again; a made-up link is 404; a replaced link shows "This invitation link doesn't work" with no wedding details, and the new link works.
- **Only their events:** the public API and page show only the household's two events (not Haldi) and nothing about other households; the page is `noindex`.
- **RSVP form (390 px phone):** no answers → per-person error; tick events; add people through the dialog (name required, focus in the dialog); live headcount; note; thank-you summary; confirmation email attempted each time; change the RSVP (remove a person, "Can't make it to any").
- **Correct counts:** per-event attending / not attending / pending after each change, including people the couple added; a partly answered family stays "No response".
- **API refusals:** stale version (409), event they aren't invited to (422), another family's person (422), removing the main contact (422), more than 50 people (422); nothing is changed after a refusal.
- **Couple's side:** answer for someone, add a person, "2 of 3 coming"; a no-op edit keeps the version; stale edit 409; unknown event 422.
- **Deadline:** past or after-the-wedding dates refused; after the deadline the family sees the read-only view and a change is 409 `rsvp_closed`; reopening is refused before the deadline and works after it.
- **Permissions:** members can add households but not delete, export or set the deadline (403); another wedding's admin gets 404; signed out 401.
- **CSV:** download headers, a column per event, a row per person, formula cells made safe, phone numbers exported as they are.
- **Event deleted:** households are uninvited, the event leaves the counts and everyone's answers.
- **Household removed:** its people are gone and its link stops working.
- **Layout:** no horizontal scroll at 390 px on the three guest screens and the dashboard list and panel; screenshots in `e2e/screenshots/guests/`.
- **Activity log:** creates, submits, changes, new links, reopens and deletes, including entries by the family.

- **Invitation email:** sent when a household is added, shown in the list, sent again with the button and with a new link; email required (422 without, and it cannot be cleared).
