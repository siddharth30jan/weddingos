# 03 · Auth backend (MongoDB)

Branch: `feature/auth-backend`
Spec: PRD 3.3 and 3.4, ERD 4 (auth), API Reference section 2, Database design 3 and 11.2
Status: in review

## What was built

The real backend behind the sign-in, sign-up and password-reset screens, on MongoDB Atlas through Mongoose.

| Endpoint | Behaviour |
| --- | --- |
| `POST /api/v1/auth/signup` | Validates, rejects a taken email (409 `email_taken`), hashes with bcryptjs (cost 12), creates the user and a session, sets the cookie. 10 per IP per hour |
| `POST /api/v1/auth/signin` | Same 401 `invalid_credentials` for a wrong email or a wrong password, and the same timing (a dummy hash is checked when no user matches). 5 per email and 20 per IP every 15 minutes; 429 sends `Retry-After` |
| `POST /api/v1/auth/signout` | Deletes the session and clears the cookie |
| `GET /api/v1/auth/me` | The signed-in user (weddings list arrives with the workspace feature) |
| `POST /api/v1/auth/forgot-password` | Always 202. If the account exists: replaces older unused links, stores the SHA-256 of a new 32-byte token for 1 hour, emails the link |
| `POST /api/v1/auth/reset-password` | In one transaction: marks the token used, sets the new password, deletes every session. Then signs in fresh. 410 `token_invalid` for a used, expired or unknown link |
| `POST /api/v1/auth/change-password` | Signed in; checks the current password; signs out every other session (for Settings later) |
| `GET /api/v1/health` | `{ ok, database }` for uptime checks |

Sessions follow ERD 4.1: a random 32-byte token in the `wos_session` cookie (HttpOnly, Secure, SameSite=Lax, 30 days); the database stores only its SHA-256 hash; the expiry slides forward at most once an hour; a TTL index removes expired sessions.

`/dashboard` now reads the session on the server and sends anyone not signed in to `/signin`. It shows the user's name and a **Sign out** button.

## Files

| Layer | Files |
| --- | --- |
| Routes | `src/app/api/v1/auth/*/route.ts`, `src/app/api/v1/health/route.ts` |
| Server | `src/server/db/connect.ts` (cached connection), `src/server/models/` (User, Session, PasswordResetToken, RateLimit, EmailMessage), `src/server/auth/` (password, tokens, session, rateLimit, schemas), `src/server/email/` (Resend sender, templates), `src/server/http/` (response helpers, app URL) |
| Front end | `services/auth` calls the real API by default and gains `signOut`; `SignOutContainer` + `SignOutButton`; the dashboard placeholder container reads the session |
| Config | `.env.example` (committed), `.env.local` (secrets, never committed) |

Every server module starts with `import "server-only"`, so it can never be bundled into the browser.

## Decisions and trade-offs

- **Mock is now opt-in.** Development uses the real database. Set `NEXT_PUBLIC_API_MOCK=true` to use the mock instead.
- **Email.** Without `RESEND_API_KEY`, reset emails are printed in the Codespace terminal (and recorded as `failed` in `emailMessages`), so the whole flow can be tested before Resend is set up.
- **Rate limits** use one MongoDB document per key per time window, so an old window never blocks a new one and the TTL index cleans up.
- **Reset returns 204** with the new cookie (the API reference says 200 with no body; the client treats both the same).
- **Cookie expiry** is set at sign-in for 30 days; the database session slides, the browser cookie does not yet (route handlers can refresh it later).

## How to run and check it

1. Copy `.env.example` to `.env.local` and paste the Atlas connection string with the database user's password.
2. `npm install` then `npm run dev`.
3. `GET /api/v1/health` should return `{"ok":true,"database":"reachable"}`.

## Known gaps

- Resend is not set up yet (needs an account and API key).
- Atlas network access is open to all IPs (`0.0.0.0/0`), protected by the database password; Vercel and Codespaces have no fixed IPs on free plans.
