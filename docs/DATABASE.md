# WeddingOS Database Design v1.0

Dec 4, 2026 · Siddharth Singh

WeddingOS V1 stores its data in 19 MongoDB collections on the Atlas free cluster, every wedding-owned document carrying `weddingId`, with small bounded data embedded and anything large or growing in its own collection.

**Implements:** PRD v1.3 and ERD v1.0 (both locked) · **Status:** Locked on 4 Dec 2026 · **Database:** MongoDB Atlas via Mongoose

## Changes from the ERD's proposed list

Six proposed collections are folded into others, because their data is small, bounded and always read with its parent.

| ERD proposal | Where it lives now | Why |
| --- | --- | --- |
| rsvps | `guests.attendance[]` | Each guest has one entry per invited event; RSVP edits rewrite one household's guests together |
| invitationThemes | Code constants | Exactly three fixed themes; nothing to edit at runtime |
| liveStreams | `events.liveStreams[]` | One or two links per event, always shown with the event |
| streamRecipients | `emailMessages` (type `stream_link`) | Each recipient is already one email record with delivery status |
| vendorBookings | `vendors.eventLinks[]` | A vendor serves a few events at most |
| budgets | `weddings.budget` | One budget per wedding |

## 1. At a glance

- **Wedding-scoped (each document has `weddingId`):** workspaceMembers, workspaceInvites, events, tasks, households, guests, budgetAllocations, expenses, vendors, mediaAssets, uploadLinks, emailMessages, activityLogs — plus `weddings` itself.
- **Not tied to one wedding:** users, sessions, passwordResetTokens (accounts); rateLimits, vendorSearchCache (system).

Fourteen collections belong to a wedding and are always queried with its `weddingId`; accounts and system helpers sit outside, and members link users to weddings.

## 2. Conventions

| Topic | Rule |
| --- | --- |
| Ids | MongoDB `ObjectId` `_id` on every document; references are `ObjectId` fields named `<thing>Id` |
| Tenancy | Every wedding-owned document has `weddingId` (required, indexed first). Every query includes it |
| Timestamps | Mongoose `timestamps: true` adds `createdAt` and `updatedAt` everywhere |
| Money | Integers in the smallest unit (paise for INR). Field names end in `Paise`, e.g. `amountPaise` |
| Dates and times | Stored as UTC `Date`. Each wedding stores an IANA `timezone` (default `Asia/Kolkata`); event times are entered and shown in it |
| Text search | Lowercased copies (`nameLower`, `emailLower`) for prefix search with ordinary indexes; no paid search features |
| Deletion | Hard delete for most records. Media uses soft delete (`status: deleted`) so R2 files can be removed by the daily clean-up |
| Tokens | Never stored in plain text. `tokenHash` (SHA-256, unique index) for lookup; `tokenEnc` (AES-256-GCM) only where the link must be re-sent |
| Enums | Stored as lowercase strings, validated by Mongoose `enum` |
| Users | User references are `userId`, not member ids, so history survives a member being removed |
| Embedded arrays | Only when bounded; each has a stated cap enforced in the service layer |

## 3. Accounts and auth

### 3.1 users

| Field | Type | Rules |
| --- | --- | --- |
| name | String | Required, 1 to 80 chars |
| email | String | Required, stored lowercased and trimmed, unique |
| passwordHash | String | Required, bcrypt (cost 12); never returned by queries (`select: false`) |
| passwordChangedAt | Date | Set on reset or change |
| lastLoginAt | Date | |

Indexes: `{ email: 1 }` unique.

### 3.2 sessions

| Field | Type | Rules |
| --- | --- | --- |
| userId | ObjectId → users | Required |
| tokenHash | String | Required, unique |
| expiresAt | Date | Required; 30 days, slides forward on use |
| lastSeenAt | Date | Updated at most once an hour to limit writes |
| userAgent | String | Optional, for a future "your sessions" screen |

Indexes: `{ tokenHash: 1 }` unique · `{ userId: 1 }` · `{ expiresAt: 1 }` TTL (`expireAfterSeconds: 0`).

### 3.3 passwordResetTokens

| Field | Type | Rules |
| --- | --- | --- |
| userId | ObjectId → users | Required |
| tokenHash | String | Required, unique |
| expiresAt | Date | Required; 1 hour after creation |
| usedAt | Date | Set when used; a used token is rejected |

Indexes: `{ tokenHash: 1 }` unique · `{ userId: 1 }` · `{ expiresAt: 1 }` TTL. Creating a new token deletes the user's other unused tokens.

## 4. Wedding and workspace

### 4.1 weddings

| Field | Type | Rules |
| --- | --- | --- |
| name | String | Required, generated at onboarding as "<bride first name> & <groom first name>'s wedding", e.g. "Meera & Aarav's wedding" |
| partners | [{ name, role }] | 1 to 2 entries; `role` is `bride` or `groom`; shown on invitations |
| story | String | Optional "about the two of you", up to 300 chars (onboarding, PRD 3.9) |
| startDate, endDate | Date | Wedding date range |
| timezone | String | IANA zone, default `Asia/Kolkata` |
| currency | String | ISO code, default `INR` |
| venue | { name, city, address, location } | `location` is GeoJSON Point from Geoapify geocoding; used as the default vendor search centre |
| budget | { totalPaise } | Embedded; the couple's own total, may be empty |
| invitation | { themeKey, headline, message, published } | `themeKey` is one of the three code themes |
| rsvp | { deadline } | Optional; after it, guest-side RSVP edits are locked |
| eventCount | Number | How many events the wedding has (max 30); kept in step with `events` in the same transaction |
| createdBy | ObjectId → users | Unique: one created wedding per account in V1 (PRD 3.9) |

Indexes: `{ createdBy: 1 }` unique. Weddings are found through `workspaceMembers`, not by scanning this collection.

### 4.2 workspaceMembers

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| userId | ObjectId → users | Required |
| role | `owner` \| `member` | Owners are the bride and groom only, at most 2 per wedding; a member can never be promoted to owner (service check) |
| partnerRole | `bride` \| `groom` | Owners only: which partner this account is |
| invitedBy | ObjectId → users | |
| joinedAt | Date | |

Permissions are not stored: they follow from `role` (ERD Section 5.2). Every invited person is a `member`.

Indexes: `{ weddingId: 1, userId: 1 }` unique · `{ userId: 1 }` (list my weddings) · `{ weddingId: 1, partnerRole: 1 }` unique for owners (one bride, one groom).

### 4.3 workspaceInvites

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| email | String | Lowercased invitee email |
| name | String | Invitee's name, shown in the members list while pending |
| role | `member` | Always `member` |
| tokenHash | String | Unique |
| status | `pending` \| `accepted` \| `revoked` | |
| sentAt | Date | Last time the link was (re)sent |
| expiresAt | Date | 7 days after `sentAt` |
| invitedBy, acceptedBy | ObjectId → users | |
| acceptedAt | Date | |

Indexes: `{ tokenHash: 1 }` unique · `{ weddingId: 1, email: 1 }` unique where `status = pending` (one open invite per email) · `{ weddingId: 1, status: 1, sentAt: -1 }` (Waiting to join). Expired invites stay pending until resent or withdrawn and are shown as expired; no TTL.

## 5. Events and tasks

### 5.1 events

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| name | String | Required, up to 80 chars, e.g. "Sangeet" |
| description | String | Up to 500 chars |
| startAt, endAt | Date | Both required; `endAt` after `startAt`, at most 24 h later. Entered as a day and times in the wedding's zone |
| venue | { name, address } | Optional, empty by default: the place within the venue ("Main lawn", up to 120) and an address (up to 300) |
| schedule | [{ _id, time, title }] | Embedded, max 30. `time` is `HH:mm` in the wedding's zone; rows are stored in the order they happen |
| liveStreams | [{ _id, label, url, createdBy, createdAt }] | *With Live streaming.* Embedded, max 5; URL must be youtube.com or youtu.be |
| createdBy, updatedBy | ObjectId → users | Who added it and who changed it last |

Events at the same time are ordered by `_id` (the one added first). `updatedAt` is the event's `version` for edits: a save made from an older version is refused. A wedding has at most 30 events, enforced with `weddings.eventCount`, which changes in the same transaction as the insert or delete.

The event's budget comes from `budgetAllocations` with this `eventId`; its vendors from `vendors.eventLinks`; its guests from `households.invitedEventIds`; its tasks from `tasks.eventId`.

Indexes: `{ weddingId: 1, startAt: 1 }` (master timeline).

### 5.2 tasks

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| eventId | ObjectId → events | Optional |
| title | String | Required, up to 200 chars |
| description | String | Up to 2,000 chars |
| assigneeId | ObjectId → users | Optional; must be a member of the wedding. Cleared when that person leaves or is removed |
| priority | `low` \| `medium` \| `high` \| `urgent` | Default `medium` |
| status | `pending` \| `in_progress` \| `completed` \| `delayed` | Default `pending` |
| deadline | Date | Optional; a calendar day stored at 00:00 UTC |
| completedAt | Date | Set when status becomes completed, cleared when it leaves |
| createdBy, updatedBy | ObjectId → users | |
| history | [{ at, by, byName, field, from, to }] | Embedded record of creation (`field: created`), status and assignee changes; keeps the latest 100 |

Overdue is computed at read time: the deadline day is before today in the wedding's time zone, and status is not `completed`. A wedding has at most 500 tasks. Deleting an event unsets `eventId` on its tasks in the same transaction.

Indexes: `{ weddingId: 1, status: 1, deadline: 1 }` · `{ weddingId: 1, assigneeId: 1, status: 1 }` · `{ weddingId: 1, eventId: 1 }`.

## 6. Households, guests and RSVP

### 6.1 households

One document per invited household; it owns the invitation link and the household's RSVP state.

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| displayName | String | Required, e.g. "Mr. Sharma and Family" |
| nameLower | String | Lowercased `displayName` for search |
| email | String | Primary recipient's email, lowercased; needed for email invites |
| phone | String | Optional, E.164 digits (for WhatsApp sharing in V2) |
| invitedEventIds | [ObjectId → events] | Which events this household is invited to |
| invite | { tokenHash, tokenEnc, issuedAt } | `tokenHash` unique across all households. Making a new link replaces all three, so the old link stops working |
| rsvp | { status, firstRespondedAt, lastRespondedAt, reopenedAt, note } | `status` is worked out from the guests: anyone attending → `responded`; anyone still `pending` → `not_responded`; everyone answered no → `declined`. `reopenedAt` is cleared when the deadline changes |
| invitation | { status, lastSentAt, sentTo, lastAttemptAt, attempts } | The invitation email: `status` `not_sent` \| `sent` \| `failed`. Updated without changing the household's version |
| emailSummary | { reminderCount, lastReminderAt } | Added with reminders; denormalized from `emailMessages` for fast lists |
| notes | String | Host-only |
| createdBy | ObjectId → users | |

Indexes: `{ invite.tokenHash: 1 }` unique · `{ weddingId: 1, rsvp.status: 1, nameLower: 1 }` (pending reminder list, filters) · `{ weddingId: 1, nameLower: 1 }` (search and sorted list).

### 6.2 guests

One document per person, including the primary recipient. Attendance is embedded, replacing the ERD's separate RSVP collection.

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| householdId | ObjectId → households | Required |
| name | String | Required, up to 80 chars |
| isPrimary | Boolean | Exactly one per household |
| notes | String | Optional (e.g. dietary needs) |
| addedBy | `host` \| `guest` | Who created the record |
| attendance | [{ eventId, status, updatedAt }] | One entry per invited event; `status`: `attending` \| `not_attending` \| `pending` |

Caps: 50 guests per household per RSVP submission (abuse safeguard, configurable).

Indexes: `{ householdId: 1 }` (a household's people) · `{ weddingId: 1, householdId: 1 }` · `{ weddingId: 1, attendance.eventId: 1, attendance.status: 1 }` (per-event headcounts).

### 6.3 How an RSVP is saved

In one transaction: claim the household's `version` (a stale one is refused), replace the guests' attendance (insert added people, delete removed ones, whoever added them, except the main contact, and update the rest), set `households.rsvp`, and write an activity entry. The confirmation email is sent after the commit.

## 7. emailMessages

Every email the system sends is one document: invitations, reminders, RSVP confirmations, live-stream links, member invites, password resets, task notices and event cancellations. A retry is a new document pointing at the attempt it retries.

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Empty only for password resets |
| type | `invitation` \| `reminder` \| `rsvp_confirmation` \| `stream_link` \| `member_invite` \| `password_reset` \| `task_assigned` \| `event_cancelled` \| `photo_request` \| `photographer_link` | Required |
| to | String | Recipient email |
| subject | String | |
| householdId | ObjectId → households | For invitation, reminder, RSVP, stream and cancellation emails |
| userId | ObjectId → users | For member invite, reset and task emails |
| eventId, streamId | ObjectId | For `stream_link` (replaces streamRecipients) and `photo_request` (one per household and event); `event_cancelled` emails also store `eventName`, since the event no longer exists |
| taskId | ObjectId → tasks | For `task_assigned` |
| status | `queued` \| `sent` \| `delivered` \| `delayed` \| `bounced` \| `complained` \| `failed` | Default `queued` |
| statusHistory | [{ status, at }] | Embedded, max 10 |
| resendId | String | Resend's message id |
| error | String | Error text for `failed` |
| retryOf | ObjectId → emailMessages | Set on retries |
| sentBy | ObjectId → users | Empty for guest-triggered RSVP confirmations |
| sentAt | Date | When Resend accepted it |

Indexes: `{ resendId: 1 }` unique, sparse (webhook lookup) · `{ weddingId: 1, householdId: 1, type: 1, createdAt: -1 }` (household history) · `{ weddingId: 1, type: 1, status: 1 }` (failed list, stream recipients) · `{ sentAt: 1 }` (today's count against the 100-a-day cap).

After each send or webhook update, the matching `households.emailSummary` fields are updated.

## 8. Budget and expenses

The wedding's total lives in `weddings.budget.totalPaise`. All amounts are integers in paise.

### 8.1 budgetAllocations

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| category | String | Required, free text (Venue, Catering, Accommodation, ...) |
| categoryLower | String | For grouping |
| eventId | ObjectId → events | Optional; empty = whole-wedding allocation |
| amountPaise | Number (integer) | Required, ≥ 0 |
| notes | String | |

Indexes: `{ weddingId: 1, categoryLower: 1 }` · `{ weddingId: 1, eventId: 1 }`.

### 8.2 expenses

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| title | String | Required |
| category, categoryLower | String | Same values as allocations |
| eventId | ObjectId → events | Optional |
| vendorId | ObjectId → vendors | Optional |
| estimatedPaise | Integer | Optional |
| committedPaise | Integer | Required, the agreed quote (the vendor's quotation and the confirmed commitment are one amount since 15 Dec 2026) |
| actualPaise | Integer | Optional, the final cost |
| payments | [{ _id, amountPaise, paidAt, method, note }] | Embedded, max 50 |
| paidPaise | Integer | Sum of `payments`, kept in sync on every change |

Outstanding is computed, never stored: (actual, else committed) minus paid, floored at zero.

Indexes: `{ weddingId: 1, categoryLower: 1 }` · `{ weddingId: 1, eventId: 1 }` · `{ weddingId: 1, vendorId: 1 }`.

## 9. vendors

The wedding's own vendor records, added by hand or saved from a Geoapify search. Event links replace the ERD's vendorBookings collection; payments are expenses linked by `vendorId`.

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| name, nameLower | String | Required |
| category | `venue` \| `caterer` \| `photographer` \| `videographer` \| `decorator` \| `makeup` \| `entertainment` \| `florist` \| `other` | Required |
| source | `manual` \| `geoapify` | |
| sourcePlaceId | String | Geoapify place id when saved from search |
| contact | { person, phone, email, website } | All optional |
| address | String | |
| location | GeoJSON Point | Optional |
| rating, priceInfo | Number, String | Only when the source has them |
| status | `shortlisted` \| `contacted` \| `quoted` \| `booked` \| `rejected` | Default `shortlisted` |
| quotes | [{ _id, amountPaise, note, receivedAt }] | Embedded, max 20 |
| eventLinks | [{ eventId, status, notes }] | Embedded, one per event the vendor serves |
| notes | String | |
| createdBy | ObjectId → users | |

Indexes: `{ weddingId: 1, category: 1, status: 1 }` · `{ weddingId: 1, nameLower: 1 }` · `{ weddingId: 1, eventLinks.eventId: 1 }` · `{ weddingId: 1, sourcePlaceId: 1 }` unique where `sourcePlaceId` exists (no duplicate saves).

## 10. Media and upload links

### 10.1 mediaAssets

One document per photo or video. The files themselves live in R2.

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| eventId | ObjectId → events | Optional, picked at upload |
| source | `photographer` \| `couple` \| `guest` | Required |
| uploader | { userId, householdId, uploadLinkId, displayName } | One of the three ids by source; `displayName` shown in the gallery |
| kind | `photo` \| `video` | |
| mimeType, originalName | String | Original name before any HEIC conversion |
| sizeBytes | Number | Stored size after compression or conversion |
| width, height, durationSec | Number | Optional, read in the browser |
| r2Key, thumbKey, posterKey | String | Object keys in R2 (ERD Section 8.2) |
| status | `uploading` \| `ready` \| `failed` \| `deleted` | Default `uploading` |
| multipart | { uploadId, partSizeBytes } | Only during large uploads |
| isFavourite | Boolean | Couple's favourites |
| takenAt | Date | Optional, from photo metadata |
| deletedAt, deletedBy | Date, ObjectId | Set on delete; R2 files removed by the daily clean-up |

Indexes: `{ weddingId: 1, status: 1, createdAt: -1 }` (gallery, newest first) · `{ weddingId: 1, status: 1, eventId: 1, createdAt: -1 }` · `{ weddingId: 1, status: 1, source: 1, createdAt: -1 }` · `{ weddingId: 1, isFavourite: 1 }` · `{ status: 1, updatedAt: 1 }` (clean-up job).

### 10.2 uploadLinks

Photographer upload links. The bride or groom enters the photographer's email and the link is emailed to them. Not revocable in V1 (deferred to V2, so `revokedAt` stays unset). (The guest QR link was removed from V1 on 12 Dec 2026; guests upload through their household link.)

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| kind | `photographer` | The only kind in V1 |
| email | String | The photographer's email, required; the link is sent here |
| label | String | Optional, e.g. "Studio Lens, Reception" |
| tokenHash | String | Unique |
| tokenEnc | String | So the link can be shown again |
| revokedAt | Date | Reserved for V2 (revoking); never set in V1 |
| uploadCount | Number | Incremented per finished upload |
| lastUsedAt | Date | |
| createdBy | ObjectId → users | |

Indexes: `{ tokenHash: 1 }` unique · `{ weddingId: 1, kind: 1, revokedAt: 1 }`.

## 11. Activity log and system collections

### 11.1 activityLogs

| Field | Type | Rules |
| --- | --- | --- |
| weddingId | ObjectId → weddings | Required |
| actor | { kind, userId, householdId, uploadLinkId, name } | `kind`: `user` \| `guest` \| `photographer` \| `system`; `name` kept so entries read correctly if a member leaves |
| module | String | `events`, `tasks`, `guests`, `budget`, `vendors`, `gallery`, `live`, `members`, `wedding` |
| action | String | e.g. `created`, `updated`, `deleted`, `assigned`, `status_changed`, `rsvp_submitted`, `whatsapp_share_opened` |
| target | { kind, id, label } | What was acted on, with a readable label |
| summary | String | One line for the activity feed, e.g. "Priya assigned 'Book DJ' to Rohan" |
| meta | Object | Small extra details (old and new values) |

Indexes: `{ weddingId: 1, createdAt: -1 }` (dashboard feed) · `{ weddingId: 1, module: 1, createdAt: -1 }`. No expiry in V1; it is the main growth to watch.

### 11.2 rateLimits

| Field | Type | Rules |
| --- | --- | --- |
| key | String | e.g. `signin:ip:203.0.113.7`, `reset:email:x@y.com`, `rsvp:token:<hash>` |
| count | Number | Incremented atomically |
| expiresAt | Date | End of the window |

Indexes: `{ key: 1 }` unique · `{ expiresAt: 1 }` TTL.

### 11.3 vendorSearchCache

| Field | Type | Rules |
| --- | --- | --- |
| key | String | SHA-256 of the normalized query (category, text, centre, radius) |
| results | Array | Trimmed Geoapify results |
| expiresAt | Date | 24 hours after fetch |

Indexes: `{ key: 1 }` unique · `{ expiresAt: 1 }` TTL.

## 12. Queries, transactions and size

### 12.1 Key queries and the index each uses

| Screen or action | Query | Index |
| --- | --- | --- |
| My weddings | workspaceMembers by `userId`, then weddings by id | `{ userId: 1 }` |
| Master timeline | events by wedding, sorted by `startAt` | `{ weddingId, startAt }` |
| Headcount per event | Aggregate guests: unwind `attendance`, group by `eventId` and `status` | `{ weddingId, attendance.eventId, attendance.status }` |
| RSVP totals | Count households by `rsvp.status` | `{ weddingId, rsvp.status, nameLower }` |
| Pending reminder list | households with `rsvp.status = not_responded`, sorted by name, paginated | same |
| Open guest link | households by `invite.tokenHash`, check not revoked | `{ invite.tokenHash }` unique |
| Tasks board and overdue | tasks by wedding and status, sorted by deadline | `{ weddingId, status, deadline }` |
| My tasks | tasks by wedding and assignee | `{ weddingId, assigneeId, status }` |
| Budget dashboard | Sum allocations; sum expense amounts and `paidPaise` | `{ weddingId, categoryLower }` |
| Gallery, filtered | mediaAssets ready, by event or source, newest first, cursor on `createdAt` | the three gallery indexes |
| Activity feed | latest 20 activityLogs | `{ weddingId, createdAt: -1 }` |
| Resend webhook | emailMessages by `resendId` | `{ resendId }` unique |
| Daily email cap | Count emailMessages with `sentAt` since midnight | `{ sentAt }` |

### 12.2 Transactions

The Atlas free cluster is a replica set, so multi-document transactions are available. Used for:

1. RSVP submission (guests, household RSVP state, activity).
2. Accepting a workspace invite (invite status, new member).
3. Password reset (token used, password hash, delete sessions).
4. Creating or deleting an event (the event, `weddings.eventCount` and the activity entry). Once those sections exist, deleting also unlinks tasks, allocations, expenses, vendor links, media `eventId`, household invitations and guest attendance; live streams go with the event. Cancellation emails go out after the commit.
5. Any write plus its activity entry.

### 12.3 Size estimate (approximate)

For a wedding with about 100 households, 300 guests, 600 emails, 2,000 activity entries and 3,000 photos, documents come to about 3 to 4 MB, or about 5 MB with indexes. The free cluster's 512 MB therefore holds on the order of 100 such weddings; R2's 10 GB of media will run out far sooner.

## 13. Resolved questions

- **Owners per wedding:** ownership stays with the bride and groom only, at most two owners per wedding. Members can never be promoted to owner.
- **Deleting an event with RSVPs:** deletion is allowed after the couple confirms. The event's attendance entries are removed, and every household invited to it receives an "event cancelled" email. The invitation itself is not edited or re-sent.
- **Activity log retention:** keep every entry in V1, with no automatic deletion. A TTL index can be added later if the database grows.
