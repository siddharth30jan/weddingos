# WeddingOS ERD v1.0

Dec 4, 2026 · Siddharth Singh

WeddingOS V1 is one Next.js app on Vercel, backed by MongoDB Atlas through Mongoose, with media in Cloudflare R2, email through Resend and vendor search through Geoapify, all on free tiers and with no background job queue.

**Implements:** WeddingOS PRD v1.3 · **Status:** Locked on 4 Dec 2026 · **Next phase after lock:** detailed database design · Project context: a portfolio project deployed to production and built to real-product standards, so it can scale into a business later

## Locked architecture decisions

| # | Decision | Choice | Why |
| --- | --- | --- | --- |
| 1 | Frontend and backend | Next.js (App Router), one codebase | One deployable app; a full REST API under /api/v1 built with route handlers, no separate backend server (see WeddingOS API Reference v1) |
| 2 | Database | MongoDB Atlas (free cluster) via Mongoose | Hosted, no local database |
| 3 | Hosting | Vercel (Hobby plan) | Native Next.js hosting, free for build and testing |
| 4 | Background jobs | None in V1 | Sends are user-triggered and small (about 50 reminders); media work happens in the browser |
| 5 | Media storage | Cloudflare R2 | S3-compatible, no download (egress) fees |
| 6 | Email | Resend | React email templates, batch sending, delivery webhooks |
| 7 | Vendor discovery | Geoapify Places (OpenStreetMap data) + manual entry | Free with no card; replaces Google Places |
| 8 | Accommodation | Removed from V1 | No usable open hotel or rental API |
| 9 | Login | Email and password; no verification; no Google login | Simplest V1 flow |
| 10 | Password reset | Emailed one-time link, 1 hour expiry | Required so users are never locked out |
| 11 | Upload quality | Guests compressed in browser; photographer and couple at full quality | Keep originals where quality matters |
| 12 | Gallery viewing | Dashboard for couple and members; household invitation link for guests; no public link | Only invited households can see photos |
| 13 | Cost | Zero cost during build and testing | Every service on its free tier |

## 1. Tech stack

| Layer | Choice | Free-tier limit that matters (approximate, recheck before launch) |
| --- | --- | --- |
| Framework | Next.js (App Router), TypeScript, React | Open source |
| UI | Tailwind CSS + a headless component library (for example shadcn/ui) | Open source |
| Validation | Zod, shared by forms and server | Open source |
| Database | MongoDB Atlas free cluster (M0) | About 512 MB storage; about 500 connections |
| ODM | Mongoose | Open source |
| Hosting | Vercel Hobby | Non-commercial use only; function time and request body size limits (about 4.5 MB per request) |
| Media storage | Cloudflare R2 | About 10 GB stored; no egress fees; monthly operation allowances |
| Email | Resend + React Email | About 3,000 emails a month, 100 a day; a verified sending domain is needed to email real guests |
| Vendor search | Geoapify Places and Geocoding APIs | About 3,000 credits a day; OpenStreetMap attribution required |
| Password hashing | bcryptjs | Open source |
| Image compression | browser-image-compression | Open source, runs on the guest's device |
| Uploads to R2 | AWS SDK v3 S3 client + request presigner | Open source |
| Collection downloads | client-zip (zip built in the browser) | Open source |
| Testing | Vitest, Playwright | Open source |

## 2. System architecture

Clients: couple and members (signed-in dashboard), guests (their household invitation link), photographer (upload link, no account). All of them talk to one Next.js app on Vercel (server components, REST API under `/api/v1`, Resend webhook and daily cron), and every request passes a session or token check, a permission check and `weddingId` scoping. The app talks to MongoDB Atlas (all app data), Resend (email and delivery webhooks) and Geoapify (vendor search), and signs URLs for Cloudflare R2.

Browsers upload and download photos and videos straight from R2 with short-lived signed URLs; all other reads and writes pass through the Next.js app's permission check. WhatsApp and YouTube links open directly in the user's browser or app, outside WeddingOS.

## 3. Application structure

One Next.js App Router project. All data access goes through a versioned REST API, so every feature can be tested in Postman:

- **Route handlers** (`app/api/v1/**/route.ts`) implement every endpoint: dashboard, public token pages, uploads, the Resend webhook, cron and health. Each validates input with Zod, checks session or token and permission, calls the module service, and records activity.
- **Pages** are React components that call the REST API (server components fetch on the server for first load; client components call it for interactions).
- **Module services** hold the business logic and are the only code that touches Mongoose models, so route handlers stay thin.

### 3.1 Route groups

| Group | Paths (indicative) | Who |
| --- | --- | --- |
| `(auth)` | `/signup`, `/signin`, `/forgot-password`, `/reset-password`, `/join/[inviteToken]` | Anyone |
| `(app)` | `/w/[weddingId]/overview`, `/events`, `/events/[eventId]`, `/tasks`, `/guests`, `/budget`, `/vendors`, `/gallery`, `/live`, `/members`, `/settings` | Signed-in members of that wedding |
| `(guest)` | `/i/[householdToken]` (invitation, RSVP, gallery, upload) | Holders of a valid token |
| `(photographer)` | `/p/[uploadLinkToken]` | Holder of a valid photographer link |
| `api` | `/api/v1/*` | Per handler |

### 3.2 Code layout

```
src/
  app/                 pages, layouts, and app/api/v1 route handlers
  modules/             one folder per module: schema, service, API handlers, components
    auth/ workspace/ events/ tasks/ guests/ invitations/ rsvp/
    budget/ vendors/ gallery/ livestream/ notifications/ activity/
  lib/
    db.ts              cached Mongoose connection
    auth/              session, password hashing, current user
    authz/             permission checks, wedding scoping
    tokens.ts          token generation, hashing, encryption
    r2.ts              presigned URLs, multipart helpers
    email/             Resend client, templates, send + record
    geoapify.ts        vendor search proxy
  models/              Mongoose models
```

Every service function takes the wedding id and the acting user, so wedding scoping and permission checks cannot be skipped.

## 4. Authentication

Custom email and password auth, built in-app with database-backed sessions. No third-party auth service, so no extra cost or vendor limits.

### 4.1 Sign up and sign in

1. Sign up takes name, email and password (minimum 8 characters). Email is lowercased, trimmed and must be unique.
2. The password is hashed with bcryptjs (cost 12) and only the hash is stored.
3. Sign in compares the hash. Wrong email and wrong password give the same "Invalid email or password" message.
4. On success the server creates a Session record and sets a cookie holding a random 32-byte session token. The database stores only the SHA-256 hash of that token.
5. Cookie flags: HttpOnly, Secure, SameSite=Lax, 30-day expiry; the expiry slides forward on use.
6. Sign out deletes the session record and clears the cookie. Expired sessions are removed automatically by a MongoDB TTL index.

### 4.2 Password reset

1. The user submits their email on Forgot password. The response is always "If an account exists, we've emailed a link."
2. If the account exists, the server creates a random 32-byte token, stores its SHA-256 hash with a 1-hour expiry, and emails `/reset-password?token=...` through Resend.
3. Any earlier unused reset tokens for that user are invalidated.
4. On the reset page, the token hash must match, be unexpired and unused. The user sets a new password.
5. The server updates the hash, marks the token used, and deletes all of that user's sessions, then signs them in fresh.

### 4.3 Change password

In Settings, the user enters their current and new password. On success, all other sessions are signed out.

### 4.4 Abuse protection

Sign-in, sign-up and reset requests are rate limited per IP and per email (for example 5 sign-in attempts per 15 minutes) using a MongoDB counter collection with a TTL index. No extra service is needed.

### 4.5 Workspace invites

A member invite stores the invitee's name, email, role (always `member`) and a hashed token, and emails a `/join/[token]` link valid for 7 days. Opening it routes to sign up or sign in (the invited email is pre-filled); once signed in with the invited email, the invite is accepted and a member WorkspaceMember record is created. A different account is refused. Resending issues a new link and the old one stops working.

## 5. Authorization and workspace isolation

### 5.1 Roles

- **Owner:** the bride and groom (up to two owners per wedding). Full access to everything, including members, permissions and deleting the wedding. No member can ever be promoted to owner.
- **Member:** everyone else. Every invite creates a member; there is no role picker and no per-member permission editing in V1.

### 5.2 Permission model

Permissions come from the role, defined once in code (`MEMBER_PERMISSIONS`), not stored per member. Owners can do everything.

| Module | Member actions | Owner-only actions |
| --- | --- | --- |
| Events | view, create, edit | delete |
| Tasks | view, create, edit | delete, assign |
| Guests and Invitations | view, create (sends the invitation email), edit, send again | delete, publish invitation, reminders, export |
| Budget | none | view, edit |
| Vendors | view, create, edit | delete, payments |
| Gallery | view, upload | delete, manage links |
| Live Streaming | view | edit, send |
| Members | view list | invite, revoke, remove |

Task edit rule: a member can always update the status of a task assigned to them, even without task edit permission.

### 5.3 Enforcement

- One helper, `requirePermission(weddingId, module, action)`, runs at the start of every server component data load and route handler. It loads the session, the membership for that wedding, and checks the permission. Failure returns 403 (or 404 for weddings the user is not in).
- Every database query filters by `weddingId`. Shared query helpers add it, so no query can read across weddings.
- The UI hides actions the user lacks, but the server check is the source of truth.

### 5.4 Activity log

Mutating service functions write an ActivityLog entry (wedding, actor, module, action, target, short summary, timestamp) in the same database transaction as the change.

## 6. Token-based access (guests and photographers)

Guests and photographers never sign in. Each link carries a random token that grants a narrow, revocable set of actions for one wedding.

| Token | Scope | What it allows | Storage |
| --- | --- | --- | --- |
| Household invitation token | One household | View invitation and its invited events, submit and edit RSVP (until deadline), view gallery, upload guest media (compressed) | SHA-256 hash for lookup + AES-256-GCM encrypted copy so the same link can be re-sent in reminders and WhatsApp |
| Photographer upload link | One wedding | Upload full-quality media. No gallery view. Created by the bride or groom from the photographer's email and sent by email; not revocable in V1 (V2) | Hash + encrypted copy |

Rules for all tokens:

- 32 random bytes, base64url encoded (about 43 characters), from a cryptographically secure generator.
- Looked up by hash; the plain token never appears in logs.
- Revoking sets `revokedAt`; the couple can then issue a replacement. Revoked tokens return a friendly "This link is no longer active" page.
- Guest pages read only data for that token's household and wedding, and never render admin actions.
- All token pages send `noindex, nofollow` headers, and `robots.txt` disallows `/i/`, `/u/` and `/p/`.
- Token endpoints are rate limited per IP to block guessing and upload abuse.

## 7. Email system (Resend)

Every email is sent directly from a request when a user clicks; there is no queue or scheduler.

### 7.1 Sending

1. The handler builds the email from a React Email template (invitation, reminder, RSVP confirmation, stream link, member invite, password reset, task assigned, event cancelled).
2. It creates an EmailMessage record first with status `queued`, the type, recipient, related household or user, and the wedding.
3. It calls Resend: single send for one email, the batch endpoint (up to 100 per call) for bulk reminders or invitations. Each email carries an idempotency key built from the EmailMessage id, so a double click never sends twice.
4. It stores Resend's message id and sets status `sent`, or `failed` with the error.

### 7.2 Delivery status

- `/api/v1/webhooks/resend` receives delivery events (delivered, bounced, complained, delayed). The handler verifies the webhook signature, finds the EmailMessage by Resend id and updates its status and timestamp.
- Status values: queued, sent, delivered, delayed, bounced, complained, failed.
- The UI shows status per household and per reminder; failed and bounced rows show **Retry**, which creates a new EmailMessage linked to the original attempt.

### 7.3 Daily limit handling

The free tier allows about 100 emails a day. The app counts today's sends per sending account and, before a bulk send, shows how many can go today. A send that would exceed the limit is stopped with a clear message instead of failing partway. This counter is removed or raised when a paid plan is used.

### 7.4 Sending domain

V1 uses Resend's free test sender, with no paid domain. Emails then only reach the Resend account owner's own inbox, which is enough for a portfolio demo. Adding a domain later is a configuration change (sender address and DNS records), not a code change.

## 8. Media pipeline

Files go straight from the browser to R2; the Vercel app only signs URLs and records metadata. This avoids Vercel's request size limit and keeps media off the app server.

### 8.1 Upload flow

1. **Prepare in browser.** Guest photos are compressed with browser-image-compression (longest side 2560 px, quality about 0.8, target 1 to 2 MB). Photographer and couple photos are not compressed. HEIC photos (the iPhone default) are first converted to JPEG in the browser by a HEIC decoder that loads only when such a file is picked: guest photos are then compressed as usual, and photographer and couple photos are converted at high quality (0.95) so they display on every device. This runs the same way on iPhone, Android and desktop browsers. For every photo, the browser also draws a 480 px WebP thumbnail on a canvas. For videos, it captures one frame as a poster image where the browser can.
2. **Request upload.** The client calls the uploads endpoint with file name, type, size and its token or session. The server checks access, file type and size, and creates a MediaAsset in status `uploading` with its R2 keys.
3. **Upload to R2.** Files up to 20 MB use one presigned PUT URL. Larger files use multipart upload: the server returns presigned URLs per 10 MB part, the browser uploads parts (3 at a time) and retries a failed part up to 3 times without restarting the file.
4. **Complete.** The client calls the complete endpoint; the server finishes the multipart upload if used, confirms the object exists, and marks the asset `ready`.

### 8.2 Storage layout

`weddings/{weddingId}/media/{assetId}/original.{ext}` and `.../thumb.webp` (and `poster.webp` for video). The bucket is private.

### 8.3 Limits

| Source | Photo max | Video max | Photo handling |
| --- | --- | --- | --- |
| Guest | 25 MB before compression | 200 MB | Compressed in browser |
| Couple | 50 MB | 1 GB | Original kept |
| Photographer | 100 MB | 2 GB | Original kept |

Accepted types: JPEG, PNG, WebP, HEIC (photos; HEIC is converted to JPEG before upload); MP4, MOV (videos).

### 8.4 Viewing and downloading

- The server checks access, then returns short-lived (about 15 minute) presigned GET URLs. Grids load thumbnails; the viewer loads the original.
- Collection downloads are zipped in the browser with client-zip, streaming files from presigned URLs, so no server work is needed.

### 8.5 Clean-up

- An R2 lifecycle rule aborts unfinished multipart uploads after 7 days.
- A Vercel cron job (once a day, free) removes MediaAsset records stuck in `uploading` for over 24 hours, and deletes R2 objects for media the couple deleted.
- The same daily job sends photo request emails: for each event that ended the previous day, every household with at least one guest attending it and an email address gets one "Share your photos" email linking to `/i/[householdToken]` (upload section). An EmailMessage of type `photo_request` per household and event makes it once only, even if the job runs twice.

## 9. Module engineering notes

### 9.1 Dashboard

Counts (guests, RSVPs per event, tasks by status, budget totals, vendor bookings) are computed with MongoDB aggregation queries scoped by wedding. The master timeline is the wedding's events sorted by date and start time; it is always read live, so event edits show immediately.

### 9.2 Events and tasks

Plain CRUD through the REST API. Deleting an event sends an event-cancelled email to each invited household once the deletion commits, counted against the daily email cap. Overdue = deadline passed and status not Completed, computed at read time (no background job). Task assignment sends an email and writes activity. Status changes append to the task's history.

### 9.3 Guests and RSVP

- A household holds the primary recipient, contacts, invited event ids, RSVP state (not responded, responded, declined) and the invitation token.
- An RSVP submission replaces the household's guest list and per-guest event attendance in one MongoDB transaction, then sends a confirmation email.
- Safeguards: maximum 50 accompanying guests per submission, name length limits, and per-token rate limits. These are technical limits, not product caps, and are configurable.
- After the wedding's RSVP deadline, guest-side writes are rejected unless the couple has reopened that household.
- CSV export is generated on request from the guest list query.

### 9.4 Invitations

- Creating a household commits it, then emails its invitation (Resend) with the household's link; the outcome is stored in `households.invitation` without changing the household's version. "Send invitation again" and "Make a new link" send it again. WhatsApp sharing (below) is deferred to V2.

- The invitation page renders the chosen theme (one of three React components) with the household's data.
- WhatsApp share builds `https://wa.me/{digits}?text={encoded message}` when a number is stored, or `https://wa.me/?text={encoded message}` to open the contact picker. It opens in a new tab/app; the button never marks anything as sent. A Copy link fallback is always shown. An optional ActivityLog entry records "WhatsApp share opened".
- There is no QR code in V1 (removed 12 Dec 2026). Guests reach the upload page through their household link, from the invitation page or the photo request email.

### 9.5 Reminders

The pending list query returns households with RSVP state "not responded". Bulk send uses one Resend batch call per 100 households, each email reusing the household's existing link (decrypted from storage). Each attempt is an EmailMessage of type reminder.

### 9.6 Budget

All money stored as integers in the smallest currency unit (paise) to avoid rounding errors. Totals are aggregation queries. No logic ever produces recommendations or warnings.

### 9.7 Vendors

- The vendor search endpoint proxies Geoapify so the API key stays on the server. The wedding venue address is geocoded once with Geoapify and stored as coordinates; searches default to a radius around it.
- Our vendor categories map to Geoapify place categories where they exist; otherwise the search uses the category word as text. Results show OpenStreetMap attribution.
- Search results are cached in MongoDB for 24 hours per query to save the daily credit allowance.
- Saving a result copies its fields into the wedding's own Vendor record, keeping the source place id for reference.

### 9.8 Live streaming

Each event stores YouTube Live URLs (validated as youtube.com or youtu.be). Sending creates an EmailMessage per recipient.

## 10. Data layer approach

The detailed schema is in Database Design v1.0. These rules frame it.

- **Connection:** one Mongoose connection cached on `globalThis` so serverless invocations reuse it; small pool size (for example 5) to stay well inside the free cluster's connection limit.
- **Tenancy:** every wedding-owned document carries `weddingId`, indexed first in compound indexes.
- **Embed vs reference:** embed small, bounded data always read with its parent; separate collections for anything large, growing or queried on its own.
- **Transactions:** used where several documents must change together: RSVP submission, accepting a workspace invite, password reset, and any change plus its activity log entry.
- **Validation:** Zod at the edge for input; Mongoose schemas with required fields, enums and lengths as the last check.
- **Timestamps** on every document; **TTL indexes** for sessions, reset tokens, rate-limit counters and the vendor search cache.
- **Size budget:** the free cluster holds about 512 MB. Media files are never stored in MongoDB, so data stays small; the activity log and email records are the main growth to watch.

## 11. Security, performance, deployment and testing

### 11.1 Security

- All secrets (database URI, R2 keys, Resend key, Geoapify key, token encryption key, webhook secret) live in Vercel environment variables, never in code.
- Atlas network access must allow Vercel's changing IP addresses (0.0.0.0/0 on the free tier), so the database user gets a long random password and only the permissions the app needs.
- Route handlers that change data verify the session or token.
- Security headers: strict Content-Security-Policy, X-Frame-Options DENY on the dashboard, HSTS.
- Upload checks: file type by MIME and extension, size limits per source, and object size confirmed in R2 on completion.

### 11.2 Performance

- Guest lists, tasks, email history and gallery use cursor pagination (50 per page; gallery 60 thumbnails).
- Dashboard data loads in parallel server-side; thumbnails are lazy-loaded.
- Media is served straight from R2, never through Vercel functions.

### 11.3 Environments and deployment

| Environment | App | Database | Storage | Email |
| --- | --- | --- | --- | --- |
| Local / Codespaces | `next dev` | Atlas free cluster, `weddingos_dev` database | R2 `weddingos-dev` bucket | Resend test sender |
| Preview | Vercel preview per pull request | Same dev database | Dev bucket | Resend test sender |
| Production | Vercel, `main` branch | Separate free Atlas project/cluster | R2 `weddingos-prod` bucket | Resend test sender (domain optional later) |

Code lives on GitHub; Vercel deploys on push. Atlas free clusters have no automated backups, so a manual `mongodump` export is taken before every production release.

### 11.4 Testing

- **Unit (Vitest):** permission checks, token handling, RSVP logic, budget totals.
- **End to end (Playwright):** sign up, sign in, password reset, create wedding, invite member, create household, guest RSVP via token, send reminder, guest upload with compression, photographer full-quality upload.
- Every acceptance criterion in PRD v1.3 Section 19 maps to at least one end-to-end test.

### 11.5 Monitoring

Vercel's built-in logs and analytics on the free tier. Errors are logged with request id, wedding id and user id, never with tokens or passwords.

## 12. Risks and open items

All decisions are resolved; the rest are known limits of the zero-cost setup.

### 12.1 Resolved decisions

- **Email sending domain:** V1 uses Resend's free test sender, no paid domain.
- **Free email volume vs. first invite send:** accepted for V1. The daily-limit counter (Section 7.3) stops sends cleanly at the cap.
- **HEIC photos from iPhones:** converted to JPEG in the browser before upload (Section 8.1).
- **Upload size limits:** confirmed as listed in Section 8.3.

### 12.2 Known limits

| Limit | Effect | When it bites |
| --- | --- | --- |
| Vercel Hobby is non-commercial | Paid Vercel plan needed | At commercial launch |
| R2 about 10 GB free | Full-quality photographer uploads fill it fastest; a single wedding shoot can be several GB | After a few real weddings |
| Atlas free cluster about 512 MB, no automated backups | Manual exports before releases | Only with heavy usage |
| Geoapify data has no ratings and patchy wedding-vendor coverage | Manual vendor entry carries more of the load | From day one |
| No background jobs | Very large bulk sends (thousands) would need a queue later | Not in V1 scale |
| No video processing | Large videos stream as uploaded; playback may be slow on weak connections | Guest and photographer videos |
