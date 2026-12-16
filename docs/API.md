# WeddingOS API Reference v1

Dec 4, 2026 · Siddharth Singh

WeddingOS V1 exposes a full REST API of 110 endpoints under `/api/v1`, built entirely with Next.js route handlers and deployed on Vercel with no separate backend server.

**Implements:** PRD v1.3, ERD v1.0 and Database Design v1.0 (all locked) · **Status:** Locked on 5 Dec 2026 · **Companion file:** WeddingOS API v1 Postman collection (111 ready-to-run requests)

The dashboard UI calls these same endpoints, so everything the app does can be tested in Postman. Endpoints fall into three groups: signed-in dashboard endpoints (session cookie), public token endpoints for guests and photographers (token in the URL), and system endpoints (webhook, cron, health).

| Section | Endpoints |
| --- | --- |
| Auth | 7 |
| Weddings, members and invites | 16 |
| Events and live streams | 11 |
| Tasks | 5 |
| Households, guests, invitations and reminders | 18 |
| Emails | 4 |
| Budget and expenses | 13 |
| Vendors | 9 |
| Gallery, uploads and upload links | 14 |
| Activity | 1 |
| Public token endpoints | 9 + upload steps |
| System | 3 |

## 1. Conventions

| Topic | Rule |
| --- | --- |
| Base URL | `{baseUrl}/api/v1`, e.g. `http://localhost:3000/api/v1` or the Vercel production URL |
| Implementation | Next.js route handlers (`app/api/v1/**/route.ts`), deployed on Vercel with the rest of the app. No separate server |
| Format | JSON request and response bodies (`Content-Type: application/json`), except CSV export |
| Auth (dashboard) | Session cookie `wos_session`, set by sign-in, HttpOnly. Postman keeps it automatically after the Sign in request |
| Auth (public) | The token in the URL path (household or photographer link). No cookie needed |
| Permissions | Each endpoint lists the module and action it needs (ERD Section 5.2). `owner` means bride or groom only |
| Success shape | Single item: `{ "data": { ... } }`. Lists: `{ "data": [ ... ], "nextCursor": "..." or null }`. Small bounded lists that come with counts return an object instead, e.g. `W/events` → `{ "data": { "events": [...], "summary": {...} } }` |
| Dates and times | ISO strings in UTC, except event times: those are calendar values in the wedding's time zone (`date: "2027-02-13"`, `startTime: "19:00"`), since that is how people plan them, with ready-made labels in `display` |
| Pagination | `?limit=` (default 50, max 100) and `?cursor=` from the previous page's `nextCursor` |
| Errors | `{ "error": { "code": "validation_error", "message": "...", "details": { ... } } }` |
| Status codes | 200 OK · 201 Created · 204 No Content · 400 Bad request · 401 Not signed in · 403 No permission · 404 Not found (also for weddings you are not in) · 409 Conflict · 410 Link revoked or expired · 422 Validation failed · 429 Rate limited |
| Idempotency | Every endpoint that sends email accepts an `Idempotency-Key` header; the key is passed on to Resend, which ignores a repeat of the same key within 24 hours, so a double click never sends twice |
| Money | Integer paise in fields ending `Paise` |
| Dates | ISO 8601 strings in UTC; the wedding's `timezone` is used for display |

## 2. Auth

No permission needed except where noted. All are rate limited per IP and per email.

| Method | Path | Purpose | Body → Response |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Create an account and sign in | `{ name, email, password }` → 201 `{ user }` + session cookie |
| POST | `/auth/signin` | Sign in | `{ email, password }` → 200 `{ user }` + cookie; 401 `invalid_credentials` |
| POST | `/auth/signout` | Sign out this session | → 204, cookie cleared |
| GET | `/auth/me` | Current user and their weddings | → `{ user, weddings: [{ id, name, role }] }` |
| POST | `/auth/forgot-password` | Email a reset link | `{ email }` → always 202 |
| POST | `/auth/reset-password` | Set a new password from the emailed link | `{ token, password }` → 200 + new cookie; 410 if expired or used |
| POST | `/auth/change-password` | Change password while signed in (signed in) | `{ currentPassword, newPassword }` → 204; other sessions signed out |

## 3. Weddings, members and invites

In the tables below, `W` stands for `/weddings/{weddingId}`.

### 3.1 Weddings and dashboard

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/weddings` | Signed in | Weddings I belong to |
| POST | `/weddings` | Signed in | Onboarding (PRD 3.9): create a wedding; creator becomes owner. Body: `{ brideName, groomName, creatorRole: "bride" or "groom", story, startDate, endDate, city, venueName }` with dates as `YYYY-MM-DD`. Response includes `daysToGo`, computed in the wedding's time zone. Rules: start not in the past and within 5 years; at most 30 days long. Responses: 201 created; 200 with the existing wedding if this user already created one (repeat submit); 409 `wedding_exists` if the user already belongs to another wedding; 422 field errors |
| POST | `/weddings/active` | Signed in | Choose which of my weddings the dashboard shows. Body `{ weddingId }`; sets the `wos_wedding` cookie (also set on create and on accepting an invite). 404 if not a member |
| GET | `W` | Any member | Wedding details |
| PATCH | `W` | owner | Update details, venue, `budget.totalPaise`, `invitation` settings, `rsvp.deadline` |
| DELETE | `W` | owner | Delete the wedding and all its data |
| GET | `W/dashboard` | Any member | Counts for the dashboard: guests, RSVPs per event, tasks by status, budget totals, vendor bookings, recent activity |

### 3.2 Members

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/members` | Any member | `{ members: [{ id, name, email, role, partnerRole, joinedOn, isYou }], invites, you: { role } }`. Owners first. `invites` (open ones) is filled for owners only |
| DELETE | `W/members/{memberId}` | owner | Remove a member. 204; 403 `cannot_remove_admin` for an owner; 404 if not in this wedding |
| POST | `W/members/me/leave` | Member | Leave the wedding. 204; 403 `admins_cannot_leave` for owners |

### 3.3 Workspace invites

Every invite is for the `member` role; an invite can never grant owner access (PRD 3.5). Invites and resends share one daily email budget per wedding (30).

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/invites` | owner | Open invites (pending, including expired ones), newest first: `[{ id, name, email, role, invitedOn, expiresOn, expired }]` |
| POST | `W/invites` | owner | Invite by email and send the join email. Body: `{ name, email }` only; any other field (such as `role`) is a 422. 201 `{ invite, emailSent }`; 409 `already_member` or `already_invited` (with `details.email`); 429 over the daily budget. An expired open invite to the same email is renewed |
| POST | `W/invites/{inviteId}/resend` | owner | New link, 7 more days; the old link stops working. 200 `{ invite, emailSent }`; 404 if withdrawn or accepted; 429 (budget, or 5 a day per invite) |
| DELETE | `W/invites/{inviteId}` | owner | Withdraw; the link stops working. 204; 404 |
| GET | `/invites/{token}` | Public | Preview `{ couple, invitedBy, email, name, role, startDate, endDate, city, expiresOn }`. 410 `invite_gone` for wrong, used, withdrawn or expired links. 60 per 10 minutes per IP |
| POST | `/invites/{token}/accept` | Signed in | Join as a member. Must be signed in with the invited email: 403 `wrong_account`. 410 `invite_gone`. Repeating it returns 200 while still a member. Sets the active-wedding cookie |


## 4. Events and live streams

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/events` | events.view | All events in time order (the master timeline): `{ events, summary: { count, zone, days, firstDate, lastDate } }`. At most 30, so no pagination |
| POST | `W/events` | events.create | Create. Body: `{ name, description?, date, startTime, endTime, venue?: { name, address } }`, times in the wedding's zone; an end before the start ends the next day. 201 `{ event }` · 409 `too_many_events` (30 per wedding) · 422 (also a past date, or more than 5 years ahead) |
| GET | `W/events/{eventId}` | events.view | One event: `{ event }`. Live streams are added with Live streaming |
| PATCH | `W/events/{eventId}` | events.edit | Body: `version` (required, from the last read) plus any of `name`, `description`, `date`, `startTime`, `endTime`, `venue: { name?, address? }` (only the keys sent change), `schedule: [{ time, title }]` (max 30, replaces the schedule). 409 `edited_elsewhere` if the event changed since `version`. A body that changes nothing returns the event unchanged |
| GET | `W/events/{eventId}/deletion-impact` | events.delete | *With Guests.* Counts shown before deleting: invited households, attending guests, linked tasks, allocations, vendors |
| DELETE | `W/events/{eventId}?confirm=true` | events.delete | Delete (204). Without `confirm=true` returns 409 `confirm_required`. *With Guests:* emails an "event cancelled" notice to every invited household, and the 409 includes the impact counts |
| POST | `W/events/{eventId}/live-streams` | live.edit | Add a YouTube Live link. Body: `{ label, url }` |
| PATCH | `W/events/{eventId}/live-streams/{streamId}` | live.edit | Edit label or URL |
| DELETE | `W/events/{eventId}/live-streams/{streamId}` | live.edit | Remove the link |
| POST | `W/events/{eventId}/live-streams/{streamId}/send` | live.send | Email the link. Body: `{ householdIds: [] }` and/or `{ emails: [] }` |
| GET | `W/events/{eventId}/live-streams/{streamId}/recipients` | live.view | Who was sent this link, with delivery status |

An event in responses:

```json
{
  "id": "…", "name": "Sangeet", "description": "Family performances, DJ and dinner.",
  "date": "2027-02-13", "startTime": "19:00", "endTime": "00:00", "endsNextDay": true,
  "venue": { "name": "Main lawn", "address": "" },
  "schedule": [{ "id": "…", "time": "19:00", "title": "Welcome drinks", "label": "7:00", "fullLabel": "7:00 PM" }],
  "version": "2026-12-12T09:30:00.000Z",
  "display": { "day": "Saturday, 13 February", "badge": { "month": "FEB", "day": "13" }, "clock": "7:00", "period": "PM",
               "startLabel": "7:00 PM", "timeRange": "7:00 PM – midnight", "zone": "India Standard Time" }
}
```

Event writes (create, edit, delete) share a budget of 200 a day per wedding (429 after that).

## 5. Tasks

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/tasks` | tasks.view | The whole board: `{ tasks, summary: { total, done, overdue, byStatus }, options: { events, people } }`, without history. At most 500 tasks, so no paging; the board filters (event, assignee, mine, overdue) are applied in the browser |
| POST | `W/tasks` | tasks.create | Body: `{ title, description?, eventId?, assigneeId?, priority?, status?, deadline? }` (`deadline` is a day, `"2027-02-20"`; a past day or one more than 5 years ahead is refused). Setting `assigneeId` needs tasks.assign (403 `assign_forbidden`) and emails the assignee, unless it's you. 201 `{ task, emailSent? }` · 409 `too_many_tasks` · 422 |
| GET | `W/tasks/{taskId}` | tasks.view | One task with its history |
| PATCH | `W/tasks/{taskId}` | tasks.edit | Body: `version` (required, from the last read) plus any field; `null` clears `eventId`, `assigneeId` or `deadline`. Changing `assigneeId` needs tasks.assign (403 `assign_forbidden`) and emails the new assignee. 409 `edited_elsewhere` if the task changed since `version`; a body that changes nothing returns the task unchanged |
| DELETE | `W/tasks/{taskId}` | tasks.delete | Delete (204) |

A task in responses: `{ id, title, description, status, priority, deadline, event: { id, name } | null, assignee: { id, name } | null, version, display: { due: "2 days overdue", dueTone, overdue }, history?: [{ id, text: "Priya moved it to In progress", when: "3 Dec, 4:15 PM" }] }`. Overdue means the deadline is before today in the wedding's time zone and the task isn't Completed. Task writes share a budget of 500 a day per wedding; assignment emails, 50 a day (past that the task is still assigned and `emailSent` is false).

## 6. Households, guests, invitations and reminders

`H` stands for `W/households/{householdId}`.

### 6.1 Households and guests

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/households` | guests.view | One page of households with the RSVP totals and the wedding's events. Query: `rsvpStatus`, `eventId`, `search`, `page` (50 per page; this list uses page numbers, not cursors, because it comes with totals) |
| POST | `W/households` | guests.create | Create with primary guest and email the invitation straight away. Body: `{ displayName, primaryGuestName, email, invitedEventIds, phone?, notes? }`; 201 `{ household, link, invitation: { sent, reason? } }`. Up to 1,000 households per wedding |
| GET | `H` | guests.view | Household with guests, attendance and email history summary |
| PATCH | `H` | guests.edit | Edit name, contact, invited events, notes. Body must include `version` (the household's `version` from the last read); 409 `edited_elsewhere` if it changed since |
| DELETE | `H` | guests.delete | Delete household and its guests |
| POST | `H/guests` | guests.edit | Add an accompanying guest. Body: `{ version, name, notes? }` |
| PATCH | `H/guests/{guestId}` | guests.edit | Edit a guest's `name`, `notes` or `attendance: [{ eventId, status: attending \| not_attending }]` (host-side change, allowed after the deadline). Body includes `version` |
| DELETE | `H/guests/{guestId}?version=…` | guests.edit | Remove a guest (not the primary). 200 with the household |
| POST | `H/rsvp/reopen` | guests.edit | Let this household edit their RSVP again after the deadline (409 `rsvp_open` before it). Body: `{ version }`. Changing the deadline clears every reopen |
| POST | `H/invite-link/rotate` | guests.edit | Replace the current link with a new one (the old one stops working at once) and email the new link to the family. Body: `{ version }`; returns `{ household, link, invitation }` |
| GET | `H/invite-link` | guests.view | The household's invitation URL (decrypted) for copying; `link: null` if the stored copy can't be read (make a new link) |
| GET | `W/rsvp-summary` | guests.view | Totals: households, guests, attending per event, pending, declined |
| GET | `W/guests/export` | guests.export (bride and groom only) | CSV download: one row per person, a column per event |
| PATCH | `W` | settings.edit (bride and groom only) | Set or clear the RSVP deadline. Body: `{ rsvpDeadline: "2027-01-31" or null }`; the day is inclusive, in the wedding's time zone, and can't be in the past or after the wedding starts |

### 6.2 Sending invitations and reminders

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| POST | `H/invitation/send` | guests.send | Email this household's invitation again (it is sent automatically when the household is created). Returns `{ household, invitation: { sent, reason? } }`; `reason`: `failed`, `daily_limit` (100 a day per wedding, 5 a day per household), `link_unreadable`, `no_email`. Members can only retry a failed send or send to a changed address; sending again to an address that already has it is a reminder, bride and groom only (403 `reminder_owner_only`) |
| POST | `W/invitations/send` | guests.send | Bulk email. Body: `{ householdIds: [] }`; returns per-household result and remaining daily quota |
| GET | `H/whatsapp-link` (V2) | guests.send | Returns the `wa.me` URL with the prefilled message and records "WhatsApp share opened". Never marks anything as sent |
| POST | `H/reminders` | guests.send | Email a reminder with the original link; 409 if the household already responded |
| POST | `W/reminders` | guests.send | Bulk reminders. Body: `{ householdIds: [] }`; responded households are skipped and listed in the response |

## 7. Emails

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/emails` | guests.view | Email log. Filters: `type`, `status`, `householdId`, `eventId` |
| GET | `W/emails/{emailId}` | guests.view | One email with its status history |
| POST | `W/emails/{emailId}/retry` | guests.send (or live.send for stream links) | Resend a failed or bounced email; creates a new record linked by `retryOf` |
| GET | `W/emails/quota` | Any member | Emails sent today and remaining under the daily cap |

## 8. Budget and expenses

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/budget` | budget.view | The whole page in one call: summary (total, allocated, committed, paid, still to pay, left to commit, totals by category and by event), allocations, expenses (newest first) and events. The page filters the expense list itself; a filtered `GET W/expenses` and a separate allocations list are not in V1 |
| PATCH | `W/budget` | budget.edit | Set `{ totalPaise }` (or `null` to clear) |
| POST | `W/budget/allocations` | budget.edit | Body: `{ category, eventId, amountPaise, notes }` |
| PATCH | `W/budget/allocations/{allocationId}` | budget.edit | Update |
| DELETE | `W/budget/allocations/{allocationId}` | budget.edit | Delete |
| POST | `W/expenses` | budget.edit | Body: `{ title, category, committedPaise, eventId?, estimatedPaise?, actualPaise?, notes? }` (`vendorId?` is added with Vendors); `committedPaise` (the agreed quote) is required |
| GET | `W/expenses/{expenseId}` | budget.view | One expense with payments and computed outstanding |
| PATCH | `W/expenses/{expenseId}` | budget.edit | Update |
| DELETE | `W/expenses/{expenseId}` | budget.edit | Delete |
| POST | `W/expenses/{expenseId}/payments` | budget.edit | Record a payment. Body: `{ amountPaise, paidAt, method, note }` |
| DELETE | `W/expenses/{expenseId}/payments/{paymentId}` | budget.edit | Remove a payment |

## 9. Vendors

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/vendors/search` | vendors.view | Geoapify search near the venue. Query: `category`, `text`, `radiusKm` (default 25), optional `lat`, `lng`. Results are not saved until added |
| GET | `W/vendors` | vendors.view | Saved vendors. Filters: `category`, `status`, `eventId`, `search` |
| POST | `W/vendors` | vendors.create | Add manually, or save a search result with `{ sourcePlaceId, ... }`; 409 if already saved |
| GET | `W/vendors/{vendorId}` | vendors.view | One vendor with quotes, event links and linked expenses |
| PATCH | `W/vendors/{vendorId}` | vendors.edit | Update details or `status` |
| DELETE | `W/vendors/{vendorId}` | vendors.delete | Delete; linked expenses keep their amounts but lose the vendor link |
| POST | `W/vendors/{vendorId}/quotes` | vendors.edit | Record a quote. Body: `{ amountPaise, note, receivedAt }` |
| DELETE | `W/vendors/{vendorId}/quotes/{quoteId}` | vendors.edit | Remove a quote |
| PUT | `W/vendors/{vendorId}/event-links` | vendors.edit | Replace the vendor's events. Body: `{ links: [{ eventId, status, notes }] }` |

## 10. Gallery, uploads and upload links

### 10.1 Gallery

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/media` | gallery.view | Ready media, newest first. Filters: `eventId`, `source`, `kind`, `favourite=true`. Each item has short-lived `thumbUrl` |
| GET | `W/media/{mediaId}` | gallery.view | One item with a short-lived `originalUrl` |
| PATCH | `W/media/{mediaId}` | gallery.upload (own) or owner | Set `eventId`; owners can set `isFavourite` |
| DELETE | `W/media/{mediaId}` | gallery.delete | Soft delete; R2 files removed by the daily clean-up |
| POST | `W/media/download-urls` | gallery.view | Body: `{ mediaIds: [] }` (max 200); returns signed URLs for zipping in the browser |

### 10.2 Couple uploads

The same three-step flow is used by all upload routes (dashboard, guest, photographer).

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| POST | `W/uploads` | gallery.upload | Start. Body: `{ fileName, mimeType, sizeBytes, kind, eventId, hasThumb }` → `{ mediaId, mode: "single" or "multipart", uploadUrl or partSize, thumbUploadUrl }` |
| POST | `W/uploads/{mediaId}/parts` | gallery.upload | Multipart only. Body: `{ partNumbers: [] }` → signed URL per part |
| POST | `W/uploads/{mediaId}/complete` | gallery.upload | Finish. Body for multipart: `{ parts: [{ partNumber, etag }] }`; marks the item ready |
| POST | `W/uploads/{mediaId}/abort` | gallery.upload | Cancel and discard |

### 10.3 Upload links

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/upload-links` | gallery.manage_links | Photographer links, with upload counts |
| POST | `W/upload-links` | gallery.manage_links (bride and groom only) | Create a photographer link and email it. Body: `{ email, label? }` |
| POST | `W/upload-links/{linkId}/resend` | gallery.manage_links | Email the same link again |
| GET | `W/upload-links/{linkId}` | gallery.manage_links | Link URL (decrypted) for copying |

## 11. Activity

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `W/activity` | Any member | Activity feed, newest first. Filters: `module`, `actorUserId`; only modules the member can view are returned |

## 12. Public token endpoints

No account or cookie. The token in the path is the only credential. A household link that was replaced, or never existed, returns 404 `link_not_found` (the page shows "This invitation link doesn't work" with no wedding details). Responses never include other households' data or admin actions.

### 12.1 Household invitation link (`/public/invitations/{token}`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/public/invitations/{token}` | Invitation: wedding details, theme, the household's invited events, its guests and current RSVP, deadline, whether editing is open |
| PUT | `/public/invitations/{token}/rsvp` | Submit or replace the household RSVP. Body: `{ version, declined, note, guests: [{ id or null, name, notes, attending: [eventId] }] }`; every invited event not listed for a person counts as "not attending"; the main contact can't be removed; max 50 guests; 409 `edited_elsewhere` for a stale `version`, 409 `rsvp_closed` after the deadline unless reopened; sends a confirmation email after saving (no `Idempotency-Key`: the `version` makes a repeat submit a 409) |
| GET | `/public/invitations/{token}/gallery` | Gallery for guests (ready media, thumbnails, paginated) |
| GET | `/public/invitations/{token}/gallery/{mediaId}` | Full-size signed URL for one item |
| POST | `/public/invitations/{token}/uploads` | Start a guest upload (compressed limits apply); then `/parts`, `/complete`, `/abort` as in Section 10.2 |

### 12.2 Photographer link (`/public/photographer/{token}`)

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/public/photographer/{token}` | Wedding name, events and the link's label |
| POST | `/public/photographer/{token}/uploads` | Start a full-quality upload; then `/parts`, `/complete`, `/abort` |

## 13. System

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/webhooks/resend` | Resend webhook signature | Delivery events (delivered, bounced, complained, delayed); updates the email record |
| GET | `/cron/cleanup` | `Authorization: Bearer {CRON_SECRET}` (sent by Vercel Cron) | Daily: remove stuck uploads, delete R2 files for deleted media, and send photo request emails for events that ended the previous day |
| GET | `/health` | None | Returns `{ ok: true }` and database reachability, for uptime checks |
