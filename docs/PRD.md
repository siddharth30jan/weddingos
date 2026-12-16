# WeddingOS PRD v1.3

Dec 4, 2026 Â· Siddharth Singh

WeddingOS V1 is a multi-user wedding planning platform; v1.3 removes accommodation, adds explicit sign-up, sign-in and password reset, and fixes the gallery's upload and viewing rules.

**Version:** 1.3 Â· **Status:** Final V1 product specification, locked on 4 Dec 2026 Â· **Audience:** Engineering, Product Design and Development Â· **Companion document:** WeddingOS ERD v1.0 Â· Project context: a portfolio project deployed to production, built end to end as a customer-ready product so it can scale into a business later

## Changes from v1.2

| Area | v1.2 | v1.3 |
| --- | --- | --- |
| Accommodation | Discovery of hotels and rentals, guest room allocation | Removed from V1 entirely (module, entities, navigation, dashboard card, build phase) |
| Authentication | "Secure authentication" and "password recovery or alternatives" | Email and password sign-up and sign-in; no email verification; no Google or social login; Forgot password via emailed reset link; change password in Settings |
| Vendor discovery | Location, category, ratings, pricing | Location and category search from an open map data source; ratings and pricing only where the source has them; manual vendor entry is first-class |
| Gallery uploads | Three upload sources | Guest uploads are compressed on the guest's device; photographer and couple uploads are kept at full original quality |
| Gallery viewing | Audience policy to be decided before launch | Couple and members see it in the dashboard; guests view it through their own household invitation link; no public gallery link; not indexed by search engines |
| Communication | Email with retries | Email sends and reminders are user-triggered; failed sends are retried by the user, not automatically |
| Cost constraint | Not stated | V1 is built and tested entirely on free tiers of its services |

**Update, 13 Dec 2026 (invitations):** adding a household emails that family its invitation straight away, so the primary recipient's email is required. There is no separate "send" step; "Send invitation again" retries a failed send or re-sends after an email change. WhatsApp sharing moves to V2: in V1 invitations go by email only (Sections 7.2, 8.3, 8.4).

**Update, 13 Dec 2026:** in the Gallery section, the bride and groom type a photographer's email address and WeddingOS emails the photographer an upload link (no sign-in, full original quality). Only the couple can do this; members never see it. Photographer links can't be switched off in V1; revoking them is deferred to V2 (Sections 12.1, 12.3 and 16). Live-stream links also show on the invitation page of every household invited to that event, whatever they replied (Section 13.2).

**Update, 12 Dec 2026:** the guest upload QR code is removed from V1. Instead, the morning after each event, every household with at least one guest attending it gets a "Share your photos" email whose button opens their own upload page, with no sign-in (Sections 8.2, 12.1 and 14).

## 1. Product overview

### 1.1 Vision

WeddingOS gives a couple one workspace to plan, coordinate and run their whole wedding, replacing spreadsheets, chat threads, phone calls and disconnected tools. It covers events, tasks, guests, digital invitations, RSVPs, budget, vendors, the photo and video gallery, and live-stream links.

WeddingOS is the single source of truth for the wedding.

### 1.2 Target users

- Bride and groom (primary users).
- Parents and other family members.
- Siblings and close friends.
- Professional wedding planners.
- Wedding photographers (upload only, no account).
- Invited guests (invitation link only, no account).

### 1.3 Core product principles

1. Centralized wedding management.
2. Role-based collaboration.
3. Minimal friction for guests: no guest accounts.
4. Event-centric planning.
5. Transparent, purely informational financial tracking.
6. Email as the only invitation channel in V1; WhatsApp sharing is deferred to V2.
7. Architecture that scales across weddings of different sizes.
8. Zero running cost during V1 build and testing.

## 2. V1 modules

V1 has eleven modules. Accommodation Management, listed in v1.2, is removed.

1. Authentication and Account.
2. Wedding Workspace and Dashboard.
3. Event Management.
4. Task and Collaboration Management.
5. Guest Management.
6. Digital Wedding Invitations (by email; WhatsApp sharing in V2).
7. RSVP Management (including reminders).
8. Budget Management.
9. Vendor Discovery and Management.
10. Wedding Gallery and Media Management.
11. YouTube Live Streaming Management.

Workspace Members and Permissions is part of module 2.

## 3. Users, authentication and access

### 3.1 Primary users

The bride and groom own the wedding workspace and have full administrative access. Ownership stays with them only; no parent, planner or other member can ever become an owner. They create and configure the wedding, manage events, guests, invitations, budget, vendors, gallery and live-stream links, invite workspace members and monitor all tasks and activity. In the product they are the **admins**: the only accounts with full access.

### 3.2 Secondary users

Parents, siblings, other family members, close friends and professional planners can collaborate in the same workspace. Each has an individual account.

### 3.3 Sign up and sign in

- **Sign up:** name, email address and password. No email verification step in V1.
- **Sign in:** email address and password.
- **No Google or other social login** in V1.
- Email addresses are unique across accounts.
- Passwords have a minimum length of 8 characters.

### 3.4 Password reset

- A **Forgot password** link on the sign-in page asks for the email address and sends a password reset link by email.
- The screen shows the same confirmation whether or not an account exists for that email.
- The reset link works once and expires after 1 hour.
- After a reset, the user sets a new password and all of their existing sessions are signed out.
- Signed-in users can change their password from Settings by entering their current password.

### 3.5 Joining a workspace

- The couple invites people from the **Members** section of the dashboard (an invite panel inside the dashboard, not a separate page) by entering a name and email address.
- **Every invite is for the Member role.** There is no role or permission picker, and an invite can never grant admin (owner) access. The couple does not invite each other: in V1 the bride and groom share one account (decided 7 Dec 2026), so invites are only for family, friends and planners.
- The invitee receives an email with a join link.
- If they have no account, they sign up; if they do, they sign in. Either way they are added to the wedding as a Member.
- One user account can belong to more than one wedding workspace.

### 3.6 Who does not need an account

- **Guests** use their household invitation link for the invitation, RSVP, gallery viewing and guest uploads.
- **Photographers** use a dedicated upload link.

### 3.7 Role-based access control

V1 has exactly two roles, and nobody chooses between them when inviting:

- **Admin (owner):** the bride and groom only. Full access to every module, members, settings and deleting the wedding.
- **Member:** everyone who is invited (parents, siblings, friends, planners). One fixed set of limited actions, the same for every member; it cannot be raised, and a member can never be promoted to admin.

What a member can do:

| Module | Member can | Admin only |
| --- | --- | --- |
| Overview and timeline | View | |
| Events | View, create, edit | Delete (and the cancellation emails it sends) |
| Tasks | View, create and edit any task, including its status | Delete, assign and reassign |
| Guests and Invitations | View, add and edit households (which emails their invitation), send an invitation again | Delete households, design and publish the invitation, send reminders, export CSV |
| Budget | Nothing (section hidden) | Everything |
| Vendors | View, add, edit, shortlist | Delete, record payments |
| Gallery | View, upload | Delete media, manage upload links |
| Live Streaming | View | Add and edit links, send links |
| Members | See who is in the wedding | Invite, resend, revoke, remove |
| Settings | Leave the wedding | Wedding details, delete the wedding |

Permissions are enforced on the server; the UI hides what a member can't do. Per-member custom permissions are out of scope for V1.

### 3.8 Activity tracking

Important operations are recorded with who did it, what they did and when. Examples: a sibling creates a task, a planner edits a vendor, the bride changes an event schedule.

### 3.9 Onboarding: create your wedding

Added 6 Dec 2026. After signing up, a user with no wedding sees one screen, **Create your wedding**:

- **The couple:** bride's name and groom's name (both required), and "You are the bride / groom" so the system knows which owner the account is. The couple shares this one account in V1; the partner signs in with the same email and password.
- **About the two of you:** optional, up to 300 characters, shown on invitations.
- **The wedding:** start and end date (end defaults to the start; a single-day wedding keeps both the same), city (required) and venue (optional). The start date can't be in the past or more than 5 years ahead.
- Time zone (India) and currency (â¹) default and can be changed later in Settings. The workspace is named "<first names>'s wedding", renamable in Settings.
- **Create wedding** creates the workspace with the user as owner and shows a confirmation: congratulations, days to go, three suggested first steps (add events, invite your family and planner, start the guest list) and **Go to your dashboard**.
- Signing in without any wedding also leads here; anyone who already belongs to a wedding goes straight to the dashboard.
- In V1 an account creates at most one wedding (it can still join others by invitation).

## 4. Wedding workspace and dashboard

The dashboard is the command center and shows the whole wedding at a glance.

### 4.1 Dashboard components

- Wedding name, basic details and dates.
- Upcoming events and the master timeline.
- Total invited households and guests.
- Confirmed RSVP numbers, overall and per event.
- Task completion statistics and overdue tasks.
- Budget overview.
- Vendor booking overview.
- Recent workspace activity.

### 4.2 Navigation

Sidebar sections: Overview, Events, Tasks, Guests and Invitations, Budget, Vendors, Gallery, Live Streaming, Workspace Members, Settings. The UI is responsive on desktop and mobile.

## 5. Event management

A wedding holds up to 30 events, such as Mehendi, Haldi, Sangeet, Wedding Ceremony and Reception. An empty wedding is offered those five names to start from.

### 5.1 Event fields

Name, description, date, start and end time, venue, address, event budget allocation, associated vendors, invited guests, tasks, and YouTube Live link.

Times are entered and shown in the wedding's time zone (India Standard Time in V1), and every screen with times says so. An end time earlier than the start means the event ends after midnight ("9:30 PM â 1:00 AM"). A new or moved event can't be in the past or more than 5 years ahead; an event that has already happened can still be edited without moving it.

### 5.2 Event workspace

Each event has its own page with Overview, Schedule, Tasks, Vendors, Guests, Budget and Live Stream sections. Members can create and edit events; only the couple can delete them.

- **Schedule:** the event's hour-by-hour plan, as rows of a time and what happens ("7:00 PM Welcome drinks on the lawn"), up to 30. Rows are kept in time order; rows after midnight sort after the evening when the event runs past midnight.
- **Editing together:** if two people edit the same event, the second save is refused with "Someone else just changed this event" and their version is shown, rather than one silently overwriting the other. When the other change touched a different part (the address while you were editing the schedule), your save goes through.
- Until Tasks, Vendors, Guests, Budget and Live Streaming are built, those tabs show "Soon".

### 5.3 Master timeline

The Events section shows every event as a list grouped by day or as one timeline with each event's schedule, and the dashboard overview shows the next five under "Upcoming events". Changes to an event appear there immediately. If the couple deletes an event, they confirm first, and every household invited to it then receives an email saying the event is cancelled; the invitation card itself is not changed or re-sent.

## 6. Task and collaboration management

### 6.1 Task creation

Any member can create tasks; it is not limited to the couple. Each task has a title, description, associated event (optional), assignee, creation date, deadline, priority and status.

### 6.2 Statuses

Pending, In Progress, Completed, Delayed. A task past its deadline and not Completed is shown as overdue.

### 6.3 Assignment

The couple assigns or reassigns tasks to any workspace member. The assignee gets an email notification.

### 6.4 Couple controls

The couple can view, edit, delete and reassign any task across all events, monitor progress and see overdue tasks.

### 6.5 Task history

The system records the creator, assignee, last editor, every status change and their timestamps.

## 7. Guest management

### 7.1 Household model

Invitations go to households. One primary recipient (for example "Mr. Sharma and Family") represents the household and manages its RSVP.

### 7.2 Household records

- One primary recipient, with a required email address (the invitation is emailed there as soon as the household is added) and an optional mobile number.
- Accompanying guest records, added by the host or by the household through the RSVP.
- Event-wise invitation and attendance.
- No product-imposed maximum on accompanying guests; technical safeguards block abusive or invalid submissions.

### 7.3 Guest dashboard

Authorized members can add and edit households and guests, view household membership, RSVP status and event-wise attendance, search and filter, paginate large lists, and export guest data as CSV.

## 8. Digital wedding invitations

### 8.1 Themes â deferred to V2

Decided 15 Dec 2026: V1 uses the single WeddingOS invitation design already built (olive card, serif names). Choosing between themes moves to V2, where V2 offers three visually distinct themes.

### 8.2 Creating an invitation

In V1 the invitation uses the one built-in design and the wedding's details; it is sent when the household is added (Section 8.3). Choosing a theme, customizing and previewing come with themes in V2. Every invitation shows the household's name, the events that household is invited to, an RSVP button and a gallery link. There is no QR code in V1.

### 8.3 Email distribution

Adding a household sends its invitation to the primary recipient's email straight away; there is no separate send step. The email shows the couple, the dates, only the events that household is invited to, the RSVP deadline and the household's private link. Each send records its status (sent or failed, then delivered or bounced once delivery tracking is added), shown as the household's "Invitation" column. A failed send is visible and can be retried with **Send invitation again**, which is also how to re-send after the email address changes. Making a new link emails the new link straight away. Invitation emails count towards the 100-a-day email allowance.

### 8.4 WhatsApp sharing (user-initiated) â deferred to V2

Decided 13 Dec 2026: V1 sends invitations by email only. The flow below is kept for V2.

1. A member opens a household in Guests and Invitations and clicks **Send via WhatsApp**.
2. WeddingOS builds a prefilled message containing the household's own invitation URL.
3. WhatsApp (app on mobile, WhatsApp Web on desktop) opens with the message prefilled, to the stored number's chat if one exists, otherwise to the contact picker.
4. The user reviews and presses Send inside WhatsApp.

Example message: "Hi Mr. Sharma and Family! We'd love to have you celebrate with us. Here's our wedding invitation and RSVP link: [household invitation URL]"

WeddingOS must not send WhatsApp messages automatically, use the WhatsApp Business API, require a business account, or claim a message was sent, delivered or read. If WhatsApp cannot open, the user sees a clear fallback with a Copy link option.

### 8.5 Household invitation link

- Every household gets one unique, secure, unguessable token.
- The same link is used for email, WhatsApp and reminders.
- The link opens the invitation, the RSVP form, the household's invited events, the gallery (view) and guest uploads.
- It never exposes other households' data or any admin functionality.
- The couple can revoke a household's link and issue a replacement.

## 9. RSVP management

### 9.1 Event-specific RSVP

The primary recipient chooses, for themselves and each accompanying guest, which of the household's invited events they will attend, or declines.

### 9.2 Accompanying guests

The recipient can add accompanying guests with names and relevant details and pick events for each. No fixed product cap; technical safeguards apply.

### 9.3 Changing an RSVP

Recipients can add or remove guests, change event attendance and update details after submitting. The couple can set an RSVP deadline; after it, guest-side changes are locked unless the couple reopens access or edits it themselves. Each submission or change triggers a confirmation email.

### 9.4 RSVP dashboard

Shows total households, total accompanying guests, confirmed attendees, attendance per event, pending (no response) and declined households. Counts are calculated separately per event, and households with no response are clearly separated from those that responded.

### 9.5 Reminders

- **Individual:** from a pending household's record, click **Send Reminder** to email the original invitation link.
- **Bulk:** the pending list shows only households with no RSVP; select several and click **Send Reminders**.
- Reminders reuse the original link and token; no new token is created.
- No reminder count limit. Every attempt, its timestamp and delivery status are recorded.
- Failed reminders are visible and retryable by the user.
- Only the couple can send reminders.
- Reminders are always triggered by a user. There is no automatic or scheduled reminder sending in V1, and no WhatsApp reminders.

## 10. Budget management

The budget is strictly informational. WeddingOS never tells the couple how much to spend.

### 10.1 Configuration

The couple enters their own total budget. No mandatory maximum, spending caps, recommendations, warnings or automatic redistribution.

### 10.2 Allocation

Money can be allocated across categories (for example Venue, Catering, Decoration, Photography, Entertainment, Accommodation, Other) and across events. Categories are free text, so the couple can add their own; Accommodation stays available as an expense category even though the Accommodation module is removed.

### 10.3 Expense tracking

Each expense records an agreed quote (required: the amount settled with the vendor, which also covers the vendor's quotation), an optional estimate, an optional final cost, the payments made and the outstanding amount, and can link to a vendor and an event. Decided 15 Dec 2026: the separate vendor quotation and confirmed commitment are merged into the agreed quote.

### 10.4 Budget dashboard

Shows total budget, total allocated, total expenditure, amount paid, outstanding payments and remaining amount, without suggesting any change to spending. Amounts are in a single currency per wedding, chosen at setup (default INR).

### 10.5 Change history — deferred to V2

Decided 16 Dec 2026: every budget change is already saved in the activity log (who changed what, and when), but V1 shows no history list on the Budget page. A history list on each expense, like the one on tasks, is deferred to V2.

## 11. Vendor discovery and management

### 11.1 Categories

Venues, caterers, photographers, videographers, decorators, makeup artists, DJs and entertainers, florists, and other service providers.

### 11.2 Discovery

Users search for vendors near a location (defaulting to the wedding venue) by category and keyword. Results come from an open map data source and show name, address, location, and contact details where available. Ratings, reviews and pricing are shown only where the source provides them; many listings will not have them. Coverage of some categories (for example makeup artists and decorators) may be limited, so manual entry is a first-class path.

### 11.3 Management

Authorized members can add vendors manually, save a discovered vendor to the wedding, shortlist vendors, record quotations, track booking status (Shortlisted, Contacted, Quoted, Booked, Rejected), link vendors to events, record payments, and keep contact details. A saved vendor is the wedding's own record and stays even if the source listing changes.

## 12. Wedding gallery and media

### 12.1 Upload sources and quality

| Source | How they get in | Account needed | Photo quality stored |
| --- | --- | --- | --- |
| Photographer | The couple enters the photographer's email in the Gallery section; WeddingOS emails them a dedicated upload link | No | Full original, no compression |
| Couple | Upload from the dashboard Gallery section | Yes | Full original, no compression |
| Guests | The "Share your photos" email sent after each event, or the upload option on their household invitation page; both use the household's own link | No | Compressed on the guest's device before upload |

- Guest compression runs automatically in the browser on any device (iPhone, Android or computer); guests install nothing. iPhone HEIC photos from any upload source are converted to JPEG automatically before upload.
- Guests can optionally pick the event a photo belongs to, from the events their household was invited to.
- **Photo request email:** the morning after each event ends, WeddingOS emails every household with at least one guest marked as attending that event. The email has one "Share your photos" button that opens the household's upload page through its invitation link. Each household gets it once per event.
- **Photographer link:** only the bride and groom see the "Invite a photographer" box in the Gallery section (members don't). They enter the photographer's email address (and optionally a label such as "Studio Lens, Reception"); WeddingOS creates a link for that photographer and emails it. Opening the link needs no account. The photographer picks the event, if any, and uploads photos and videos at full original quality, with no compression. The couple can copy the link again or re-send the email. In V1 the link keeps working and cannot be switched off; revoking it is deferred to V2.
- Large files upload in parts, so a dropped connection resumes rather than restarting.
- A small thumbnail is created for every photo for fast gallery browsing.
- Videos are stored as uploaded, without processing, within a per-file size limit.

### 12.2 Organization

The gallery combines all three sources and can be organized and filtered by event, upload source, media type (photo/video) and date.

### 12.3 Who can view

- **Couple:** the full Gallery section in the dashboard.
- **Workspace members:** the same gallery; they can upload, and only the couple can delete media or invite photographers.
- **Guests:** view the gallery through their own household invitation link.
- **Photographers:** upload only; their link does not open the gallery.
- There is no standalone public gallery link, and gallery pages are hidden from search engines. Replacing a household's link removes the old link's gallery access.
- All photos are visible to everyone with gallery access. Per-photo privacy controls are deferred.

### 12.4 Couple's gallery management

View all media, filter by source and event, open photos, play videos, download single files and collections, mark favourites, and delete unwanted media.

### 12.5 Media rules

Media files live in object storage, never in the database. Uploads are validated for file type and size.

## 13. YouTube live streaming

### 13.1 Per-event links

Every event can have its own YouTube Live link. The couple creates the broadcast on YouTube, copies the URL and saves it on the event. WeddingOS does not create broadcasts.

### 13.2 Distribution

The couple selects guests (or enters email addresses) per event and sends them the viewing link by email. Different events can go to different lists. Sends and delivery status are recorded.

Once a link is saved, it also shows as a "Watch live" button on the invitation page of every household invited to that event, whether they replied yes or no (mainly for those who can't attend). Workspace members see it on the event in the dashboard.

### 13.3 Limits

YouTube controls stream availability and viewing restrictions. Emailing a link is not viewer authentication; an unlisted link can be forwarded.

## 14. Notifications and communication

Email is the only system-managed channel in V1. Every email is triggered by a user action, with one exception: the photo request email sent automatically the morning after each event (Section 12.1). There are no other scheduled or automatic sends.

### 14.1 Emails WeddingOS sends

- Household invitations.
- RSVP submission and modification confirmations.
- Invitation reminders (individual and bulk).
- YouTube Live link distribution.
- Workspace member invitations.
- Password reset links.
- Task assignment notifications, and event cancellation notices to invited households.
- "Share your photos" requests after each event (automatic, Section 12.1).

Each send records delivery status (sent, delivered, bounced, failed). Failed sends are shown with a Retry action.

### 14.2 Channel boundaries

| Channel | V1 scope |
| --- | --- |
| Email | System-managed sending with delivery tracking |
| WhatsApp invitations | Deferred to V2 (user-initiated sharing handoff only) |
| WhatsApp reminders | Not included |
| WhatsApp Business API | Not included |
| Instagram | Not included |
| In-app notifications | Activity feed on the dashboard only |

## 15. UI/UX requirements

Modern SaaS dashboard design with a persistent sidebar (Section 4.2). The dashboard emphasizes upcoming events, guest attendance, task completion, budget overview and recent activity.

Design principles: clean interface, consistent navigation, reusable components, responsive layouts, clear status indicators, simple data entry, contextual actions, accessible forms and controls.

Guest-facing pages (invitation, RSVP, gallery, guest upload) are mobile-first. Authentication pages are Sign up, Sign in, Forgot password and Reset password. Visual theme, typography, colours and wireframes are defined separately.

## 16. Core data entities

These are the product's main entities. The database design (collections, embedding, indexes) is done in a separate phase after the ERD is locked.

| Entity | Purpose |
| --- | --- |
| User | Individual account (email, hashed password) |
| Session | Signed-in session for a user |
| PasswordResetToken | One-time, expiring password reset link |
| Wedding | The wedding workspace |
| WorkspaceMember | A user's membership and role (owner or member) in a wedding |
| WorkspaceInvite | Pending invitation for someone to join a wedding |
| Event | Individual wedding event |
| Task | Wedding or event task, with assignee and history |
| Household | Household invitation, primary recipient and invitation token |
| Guest | Primary and accompanying guest records |
| RSVP | Event-wise attendance per guest |
| InvitationTheme | The three available themes (V2) |
| EmailMessage | Every email sent, with type and delivery status (invitations, reminders, stream links, member invites, resets, task notices) |
| Budget | Total budget and currency |
| BudgetAllocation | Allocation by category and event |
| Expense | Expense, quotation and payment tracking |
| Vendor | The wedding's saved vendor records |
| VendorBooking | Vendor linked to an event, with booking status |
| MediaAsset | Uploaded photo or video, with source and event |
| PhotographerUploadLink | A photographer's upload authorization, created from their email (not revocable in V1) |
| LiveStream | Event-specific YouTube Live link |
| StreamRecipient | Who received a live-stream link |
| ActivityLog | Important workspace activity |

Removed from v1.2: Accommodation, AccommodationAssignment. Guest uploads are authorized by the household invitation token rather than a separate per-guest entity.

## 17. Security and non-functional requirements

### 17.1 Authentication

Email and password accounts; passwords stored only as strong one-way hashes; secure, HTTP-only session cookies; sign-out; password reset by emailed one-time link (1 hour expiry); change password in Settings; rate limiting on sign-in, sign-up and reset requests.

### 17.2 Authorization

Role-based access control enforced on the server for every request; strict isolation between weddings; secure invitation tokens; photographer upload links (not revocable in V1) and replaceable household links; guest pages never expose admin functionality or other households' data.

### 17.3 Performance

Fast dashboard loading, efficient guest and task queries, pagination for large lists, thumbnails for gallery browsing, and media delivered straight from storage rather than through the app server.

### 17.4 Scalability

Supports many weddings, large guest lists and large media collections without assuming small numbers of events, guests or uploads.

### 17.5 Reliability

Recorded email delivery status with user-triggered retry, resumable uploads for large files, validation of all input, clear error handling, managed database backups, and audit history for important operations.

### 17.6 Privacy

Wedding data, guest details and media are never publicly discoverable. Guest-facing and gallery pages are excluded from search engines.

### 17.7 Cost

V1 is built and tested on free tiers of every service it uses. Free-tier limits (database size, storage, emails per day, map searches per day) are tracked, and moving to paid tiers is a launch decision.

## 18. Outside V1 scope

1. Accommodation discovery and guest room allocation.
2. Automated hotel or rental bookings, guest travel and transportation.
3. Direct WhatsApp messaging, WhatsApp Business API, automated WhatsApp invitations or reminders, WhatsApp delivery and read tracking.
4. Instagram integration.
5. Google or other social login.
6. Email address verification at sign-up.
7. Scheduled or automatic email sending, including automatic reminders and automatic retries.
8. Server-side video processing (transcoding, video thumbnails).
9. Automated YouTube broadcast creation.
10. Per-photo private/public controls.
11. AI budget recommendations, budget warnings or spending limits.
12. Advanced seating arrangements.
13. Advanced AI planning assistance.

User-initiated WhatsApp invitation sharing (Section 8.4) is deferred to V2; V1 invitations go by email only.

## 19. V1 acceptance criteria

### Accounts

- [ ] A user can sign up with name, email and password, and sign in.
- [ ] A user can reset a forgotten password through an emailed one-time link that expires after 1 hour.
- [ ] A signed-in user can change their password from Settings.

### Workspace and collaboration

- [ ] A couple can create a wedding workspace and invite members by email.
- [ ] Invited members join after signing up or signing in.
- [ ] Invites always create Members (never admins), and the fixed member permissions are enforced on the server.
- [ ] Authorized members create tasks; the couple monitors, edits, reassigns and deletes them.

### Events

- [ ] Multiple events with schedules, budgets, tasks and live-stream links.
- [ ] The master timeline reflects every event change.

### Guests, invitations and RSVP

- [ ] Households are created with a primary recipient and a unique token.
- [ ] Invitations are emailed, with delivery status recorded and failures retryable.
- [ ] Adding a household emails its invitation with the correct household link and only its events; a failed send can be sent again.
- [ ] Recipients add accompanying guests without a fixed cap and submit event-wise RSVPs.
- [ ] Recipients change responses until the deadline.
- [ ] The couple sees attendance per event, pending and declined households.

### Reminders

- [ ] The pending list shows only households with no RSVP.
- [ ] Individual and bulk reminders reuse the original link.
- [ ] Attempts, timestamps and delivery status are recorded; failures are retryable.

### Budget

- [ ] The couple sets a budget, allocations and expenses; totals are accurate; no limits or warnings.

### Vendors

- [ ] Vendors can be discovered by location and category, added manually, shortlisted, quoted, booked and linked to events.

### Gallery

- [ ] Photographer uploads via the dedicated link are stored at full quality.
- [ ] Couple uploads via the dashboard are stored at full quality.
- [ ] Guest uploads through the household link are compressed on the device.
- [ ] The morning after each event, attending households get one "Share your photos" email.
- [ ] All three sources appear in one gallery, filterable by event, source and type.
- [ ] Guests view the gallery through their household invitation link; there is no public gallery link.

### Live streaming

- [ ] Each event can hold a YouTube Live link that is emailed to selected guests.

### Cost

- [ ] The full V1 runs on free tiers during build and testing.

## 20. Development workstreams

| Phase | Workstream |
| --- | --- |
| 1 | Authentication (sign up, sign in, password reset), workspace and permissions |
| 2 | Dashboard and event management |
| 3 | Task and collaboration management |
| 4 | Guests, invitations by email, RSVP and reminders |
| 5 | Budget management |
| 6 | Vendor discovery and management |
| 7 | Gallery, uploads (photographer, couple, guest) and media, photo request emails |
| 8 | YouTube Live link management |
| 9 | Email notifications, testing and release |

Phases are a suggested sequence, not a delivery schedule. The former accommodation phase is removed.

## 21. Final product definition

WeddingOS V1 is a multi-user wedding management platform that lets couples plan and run their wedding from one workspace, connecting the operational side with the guest-facing experience.

**One wedding. One workspace. Multiple collaborators. Complete visibility for the couple.**
