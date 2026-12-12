# 06 · Events

Branch: `feature/events`
Spec: PRD 5 (Event management), 3.7 (who can do what), 4.1 (dashboard); Database design 5.1; API 4; design boards "Events" and "Event · Sangeet" on the Dashboard page, and the "Upcoming events" card on "Dashboard"
Status: in review (fixes from code review done, tests passing)

## Scope of this feature

Events come first because tasks, guests, budget, vendors, the gallery and live streams all link to an event. This feature builds the event itself and everything that doesn't depend on a later section.

In:

- **Events list (`/dashboard/events`).** Events grouped by day, each with its start time, name, where, time range and description, and an Open button. A header line such as "5 events over 3 days · 12 – 14 February 2027". A List / Timeline switch.
- **Timeline view.** Every event on one vertical line, day by day, with each event's schedule under it. This is the PRD's "master timeline"; it reads live, so edits show at once.
- **New event.** "+ New event" opens a panel: name, date, start and end time, where (the place within the venue), address (optional), description (optional). An empty wedding gets suggestions (Mehendi, Haldi, Sangeet, Wedding ceremony, Reception) that fill in the name.
- **Event page (`/dashboard/events/{id}`).** Breadcrumb, blush header with name, date, time and place, "Edit event". Tabs: Overview and Schedule work; Tasks, Vendors, Guests, Budget and Live stream show "Soon" until those sections ship. Overview shows the schedule, the details (description, place, address) and one note listing what will appear here later.
- **Schedule.** The hour-by-hour plan of an event ("7:00 Welcome drinks", "7:45 Family performances"). Edited in the Schedule tab: add, change and remove rows, then Save. Rows are kept in time order, counting times after midnight as the next morning when the event runs past midnight.
- **Edit and delete.** "Edit event" opens the same form in place of the header. Admins also see "Delete event", with a confirm step. Members can create and edit but never delete (PRD 3.7).
- **Overview card.** The dashboard's overview gets the designed "Upcoming events" card: date badge, name, time and place for the next five events, and "Open timeline".
- **Sidebar.** Events is no longer "Soon". The "Soon" tag on "Guests & invitations" no longer runs past the sidebar's edge.

Out (comes with the section it depends on):

- Attending counts, open tasks, budget, vendors and live-stream chips on event cards and the event page.
- The deletion-impact counts and the "event cancelled" email to invited households (Guests). Deleting still requires `?confirm=true`, so the API contract doesn't change later.
- "+ Add task" on the event page (Tasks).

## Rules

| Rule | Value | Why |
| --- | --- | --- |
| Name | 1–80 characters | Fits the card title |
| Description | up to 500 characters | A line or two on the card; DATABASE allows 2,000, we keep the card readable |
| Where / address | up to 120 / 300 characters | Same limits as the wedding venue |
| Date | a real day; new or moved events can't be in the past (wedding time zone) or more than 5 years ahead | Same as onboarding; an event already in the past can still be edited without moving it |
| Times | `HH:mm`, 24-hour; end must differ from start; an end before the start means the event ends after midnight (max 24 h) | "7:00 PM – midnight", "9:30 PM – 1:00 AM" |
| Events per wedding | 30 | Generous for any wedding; keeps lists and the timeline bounded |
| Schedule rows | up to 30, each a time and a title of 1–120 characters | |
| Writes | 200 event writes a day per wedding | Stops a runaway client; far above normal use |

Times are entered and shown in the wedding's time zone (Asia/Kolkata in V1) and stored as UTC `startAt` / `endAt`, as DATABASE.md says. The server formats every date and time it returns ("Saturday, 13 February", "7:00 PM – midnight"), so the browser does no date maths.

## API

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| GET | `W/events` | events.view | `{ events, summary: { count, days, firstDate, lastDate } }`, sorted by start |
| POST | `W/events` | events.create | `{ name, description, date, startTime, endTime, venue: { name, address } }` → 201 `{ event }`; 409 `too_many_events` at 30 |
| GET | `W/events/{eventId}` | events.view | `{ event }` |
| PATCH | `W/events/{eventId}` | events.edit | Any of the fields above, and/or `schedule: [{ time, title }]`. Requires `version` (the event's last `version`); 409 `edited_elsewhere` if someone saved in between |
| DELETE | `W/events/{eventId}?confirm=true` | events.delete (admins) | 204; without `confirm=true` 409 `confirm_required` |

Every call goes through `requireWeddingAccess` (401 → 404 → 403). An event id from another wedding is 404. Creating, editing and deleting are written to the activity log.

## Decisions and trade-offs

- **Optimistic concurrency.** Each draft (the edit form, the schedule) remembers the version it started from. If someone else saved in between, the save is refused with "Someone else just changed this event" and their version is shown, instead of silently overwriting. If they changed a *different* part (the address while you edit the schedule), the page saves your change on top of theirs. A save that changes nothing doesn't change the version. `version` is the event's `updatedAt`.
- **Tabs switch in place** (the address updates with `history.replaceState`), so unsaved rows and an open form survive switching between Overview and Schedule.
- **Each write and its activity entry are one transaction**, and the 30-event limit is a counter on the wedding (`eventCount`) changed in the same transaction, so two people adding the 30th event at once can't make 31.
- **The schedule is embedded in the event** (`events.schedule[]`), like live streams: it's always read with the event and is small.
- **Days are calendar days in the wedding's time zone**, so an event at 11:30 PM groups under the right day.
- **Delete is a hard delete** with the activity entry kept. Nothing links to events yet; when Guests and Tasks exist, deleting will also unlink them and send cancellations, as DATABASE.md section 10 describes.

## Files

| Layer | Files |
| --- | --- |
| Shared | `src/lib/eventRules.ts` (limits, time checks, schedule order); `src/lib/routes.ts` (`events`, `timeline`, `eventRoute`, `eventsWithNotice`) |
| Routes | `src/app/dashboard/events/page.tsx`, `src/app/dashboard/events/[eventId]/page.tsx`, `src/app/api/v1/weddings/[weddingId]/events/route.ts`, `…/events/[eventId]/route.ts` |
| Containers | `src/containers/events/` (gates, list, event page, form hook, validation, cards, copy); `src/containers/dashboard/` (Events in the sidebar, upcoming events on the overview); `src/containers/shared/dates.ts` (`formatDateRange`, moved from onboarding) |
| Presentation | `src/presentation/events/` (list and timeline, event page, form panel, schedule editor, upcoming card, notice, not found); `src/presentation/shared/useFocusOnce.ts`; sidebar "Soon" tag fix and overview layout in `src/presentation/dashboard/` |
| Server | `src/server/models/Event.ts`; `src/server/models/Wedding.ts` (`eventCount`); `src/server/events/` (time zones, schemas, API shape, reads and writes) |
| Services | `src/services/events/` |
| Scripts, tests | `scripts/sync-indexes.mjs` (events index), `e2e/events.mjs` |
| Docs | PRD 5, API 1 and 4, DATABASE 4.1, 5.1 and 12.2, Postman (create and update bodies, `eventVersion`) |

## How to run and check it

1. Restart the dev server after pulling (the Wedding model changed). Optionally `node --env-file=.env.local scripts/sync-indexes.mjs`.
2. Sign in, open **Events**, add an event, open it and plan its schedule.
3. `node --env-file=.env.local e2e/events.mjs` with the app running.

## Fixes after code review

| Review | Fix |
| --- | --- |
| 1 (major) | Schedule rows count as "next morning" only when the event runs past midnight and the row is between midnight and the end; everything else sorts by clock time |
| 2 (major) | Overview and Schedule switch in place, so drafts survive; a fresh copy from the server is taken only when it's newer, and never over unsaved rows |
| 3, 4 | Drafts carry the version they started from; a conflict caused by another part of the event is saved on top, one in the same part loads their version and says so |
| 5 | Editing only `venue.name` or `venue.address` keeps the other |
| 6 | The time zone ("India Standard Time") is named in the form, the schedule and the event details; the API returns it |
| 7 | Each write and its activity entry are one transaction; the 30-event limit uses a counter on the wedding inside the same transaction |
| 8 | Focus goes back to "Delete event" after Keep, to "Add a row" after Discard, to the empty-state button on an empty wedding; focus requests act once, so returning to a page doesn't move focus |
| 9 | The `h1` stays while editing; list days are `h2` with events `h3`; the overview card reads each event's date to screen readers |
| 10 | Deleting (yours or someone else's) lands on the list with a message; a create that gets 403/404 says so; a failed list refresh after a create reloads the page |
| 11 | PRD 5, API 1 and 4, DATABASE 4.1, 5.1 and 12.2, and the Postman collection updated |
| 12 | A save that changes nothing writes nothing and keeps the version |
| 14 | Tabs scroll sideways on phones instead of wrapping |
| 15 | Unused prop and values removed, the schedule title limit comes from one constant, `formatDateRange` moved to `containers/shared` |

Not changed: 13 (an event link from another of your weddings still says "This event isn't here" with a 200; offering "Switch to that wedding" fits better with Settings).

## Known gaps

- Counts on cards (attending, tasks, budget, vendors, live stream) arrive with those sections.
- Deleting doesn't email invited households yet; that needs Guests.
- The time zone is fixed to India Standard Time until Settings lets the couple change it.
