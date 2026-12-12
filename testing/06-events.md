# 06 · Events: testing

Run against a production build (`npm run build`, then `APP_URL=http://localhost:3001 npx next start -p 3001`) on the real Atlas database, with `BASE_URL=http://localhost:3001`:

- `node --env-file=.env.local e2e/events.mjs`: **87 checks, all pass**
- `node --env-file=.env.local e2e/members.mjs`: 50 checks, all pass (no regressions)
- `node --env-file=.env.local e2e/onboarding.mjs`: 16 checks, all pass

`tsc --noEmit`, `eslint` and `npm run build` are clean. The first run on the dev server (before the review fixes) passed 75 of 76; the one failure was a timing issue in the conflict message, fixed in the container.

| Area | What is checked |
| --- | --- |
| Overview | "Upcoming events" card, empty and with events; links to the timeline; screen readers get each event's date; sidebar Events is a link; "Soon" tags stay inside the sidebar |
| Events list | Empty state; suggestion chips fill the name; time zone named in the panel; missing date and time errors, focus on the first bad field; a past date refused by the server; "Sangeet added"; card shows "Main lawn · 7:00 PM – midnight"; focus back on "+ New event"; time order; "3 events over 3 days"; "4:00 – 9:00 PM" says the period once |
| API rules (422) | End equal to start; "25:00"; 30 February; unknown fields; an 81-character name; a date 6 years ahead |
| Times | An end before the start ends the next day ("9:30 PM – 1:00 AM") |
| Timeline | Every event with its range; Timeline marked current; back to List |
| Event page | Name, header with day, time and place; "Soon" on unbuilt tabs; empty schedule prompt; tab title is the event name; one `h1` while editing |
| Schedule | Add rows, a row without a title is refused, "Schedule saved", rows put in time order; unsaved rows survive switching tabs; overview shows "7:00 Welcome drinks…" |
| Schedule order | Rows before a same-day start sort first (17:00 on an 18:00 – 21:00 event); after-midnight rows sort last (00:30 on a 21:30 – 01:00 event) |
| Edit | Form is filled in; admins see Delete; "Sangeet is up to date"; header updates; focus back on "Edit event"; a no-change save keeps the version; changing only the place keeps the address |
| Two people editing | A save with an old version is refused (409 `edited_elsewhere`); a stale form shows "Someone else just changed this event" and loads their version; a schedule draft saves over an unrelated change and keeps the other person's change |
| Permissions | A member can list, add and edit events, can't delete (403) and sees no Delete button |
| Isolation | An outsider gets 404 for another wedding's events, read, edit and delete, also when the event id is put under their own wedding; their page says "This event isn't here"; signed out gets 401 |
| Phone (390px) | No sideways scroll on the list, event page, schedule and overview |
| Delete | Without `confirm=true` refused (409); confirm step with focus on Delete; the list says "Sangeet night deleted." and the event is gone (API 404) |
| Limit | The 31st event is refused (409 `too_many_events`); "+ New event" is disabled with a note |
| Activity log | Creates, edits and deletes are logged |

Notes:

- `next start` needs `APP_URL` locally (Vercel sets the address itself), or member invites fail to build their link. Next renames its server process to `next-server`, so stop a local test server by its port, not by `pkill -f "next start"`.
- After pulling this branch, **restart the dev server**: the Wedding model gained `eventCount`, and a running dev server keeps the old model.
- Screenshots: `e2e/screenshots/events/` (gitignored), desktop and phone.
