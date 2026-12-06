# 02 · Sign in, sign up and password reset

Branch: `feature/auth`
Spec: PRD 3.3 and 3.4, API Reference section 2, design boards on the "Sign in and sign up" page
Status: frozen (merged into main on 5 Dec 2026)

## What was built

| Route | Screens (design boards) |
| --- | --- |
| `/signin` | Sign in; field errors; signing in; wrong email or password; too many attempts (live countdown); connection problem |
| `/signup` | Sign up; field errors; email already registered; creating account |
| `/forgot-password` | Forgot password; email sent (same message whether or not the account exists) |
| `/reset-password?token=…` | Choose a new password with field errors; link expired; password updated |
| `/dashboard` | Temporary "You're in" page so sign-in and sign-up have somewhere to land |

Joining a wedding from an invite (the last two auth boards) belongs with Members and is not in this feature.

## How it is structured

| Layer | Files |
| --- | --- |
| Routes | `src/app/{signin,signup,forgot-password,reset-password,dashboard}/page.tsx` render a container only (reset reads `token` from the URL first) |
| Containers | `src/containers/auth/`: one container per screen with all state and decisions; `authContent.ts` holds every string; `validation.ts` the client-side rules; `errors.ts` maps API errors to what the screen shows; `hooks.ts` form state, focus requests and the lockout countdown |
| Presentation | `src/presentation/auth/`: `AuthShell` (olive panel + form column), `AuthFormView` (any of the four forms), `Field`, `Alert`, `StatusView` (email sent, link expired, password updated), icons, button styles |
| Shared presentation | `src/presentation/shared/`: `NavLink`, `EmphasisTitle` and `RichText` types, `TitleText`, `RichTextView`, `ComingSoon`; the homepage now imports these too |
| Services | `src/services/api/` (fetch wrapper, `ApiError`, `NetworkError`) and `src/services/auth/` (real HTTP client for `/api/v1/auth/*` plus a development mock) |
| Routes list | `src/lib/routes.ts`, used by both features |

## Decisions and trade-offs

- **Mock API in development.** The backend does not exist yet, so `npm run dev` uses `mockAuthService`. Production builds always call the real API. Set `NEXT_PUBLIC_API_MOCK=false` to use the real API in development once it exists. Inputs that trigger each state are listed below.
- **Validation runs twice.** The browser checks for instant feedback (required fields, email format, 8-character minimum, matching passwords, 80-character name). The API stays the source of truth: a 422 response's `details` are shown on the matching fields.
- **The only front-end "calculations"** are display ones: counting the lockout down and formatting it as mm:ss, and counting password characters for the error message.
- **Presentation keeps only visual state:** whether a password is shown, and where keyboard focus goes when the container asks.
- **Wrong password** clears the password field and puts the cursor back in it, as in the design.
- **Locked out (429):** inputs are disabled and the button counts down using the API's `Retry-After` (15 minutes if absent).
- **Connection problem:** the banner says nothing typed was lost, and the button becomes "Try again". A 5xx error shows a similar neutral banner ("Something went wrong on our side"), which the design did not cover.
- **Accessibility:** errors are linked to inputs with `aria-describedby` and `aria-invalid`; focus moves to the first invalid field; banners use `role="alert"`; the status screens move focus to their heading; the show-password button has `aria-pressed`; the spinner stops with reduced motion.

## Differences from the design

| Design | Built | Why |
| --- | --- | --- |
| Reset screen subtitle "For meera@example.com" | No subtitle | The locked API has no endpoint to look up a token's email. Adding `GET /auth/reset-password/{token}` would allow this, and would also let the expired screen show on page load instead of after submitting |
| Reset form has no hint | "At least 8 characters." under the new password | Same rule as sign up, said before the error rather than after |
| Sign-up rate limit, offline and server errors | Banners reusing the sign-in styles | Not drawn on the boards |

## How to run and check it

```
git checkout feature/auth
npm install
npm run dev
```

Mock inputs (development only):

| Input | Result |
| --- | --- |
| password `wrong-password` | Sign in: wrong email or password |
| email `locked@example.com` | Sign in: too many attempts, 15-minute countdown |
| email `offline@example.com` | Sign in, sign up or forgot password: connection problem |
| email `error@example.com` | Sign in or sign up: server error |
| email `taken@example.com` | Sign up: email already registered |
| `/reset-password?token=expired` | Reset: link expired after submitting |
| `/reset-password` (no token) | Reset: link expired straight away |
| anything else | Success after about 1 second |

## Fixes after code review

| Review | Fix |
| --- | --- |
| 1 (blocker) | Forms use `method="post"`, so a submit before the page finishes loading never puts the password in the URL |
| 2 | Links default to olive (a base-layer `a` rule), so "Forgot password?", "Back to sign in" and footer links match the boards |
| 3 | Lockout countdown works from a deadline, so it stays right in background tabs |
| 4 | Success responses with no body (reset-password) no longer throw |
| 5 | Invalid fields get the pale danger background (white is now only on valid fields) |
| 6 | Lockout clears the typed password, as on the board |
| 7 | Submit button uses `aria-disabled`, so keyboard focus stays on it while waiting |
| 8 | Forgot password shows a 422 on the email field |
| 9 | Forgot password sends an `Idempotency-Key`, reused on retry of the same email |
| 10 | "Password updated" uses the "Welcome back. Let's keep planning." panel |
| 11, 12 | Waiting button at 85% opacity (5.07:1); placeholder at 80% (5.27:1) |
| 14 | Show-password button keeps one label and uses `aria-pressed` |
| 18, 19 | Reset page sends no referrer; sign-in and sign-up use `router.replace` |
| 24 | Input map created once |

Not changed: 13 (input border contrast comes from the design; for the designer), 15 (production never takes the mock branch; the build drops it), 16, 17, 20-23 (style nits, left for a later tidy-up).

## Fixes after QA

| QA | Fix |
| --- | --- |
| 1, 2 (major) | Next.js keeps a page's state when you navigate away and back. Auth pages are wrapped in `FreshOnReturn`, which remounts them when hidden, so old errors, the typed password and the "Check your email" screen never come back |
| 3 | While waiting, inputs are read-only instead of disabled, so focus stays where the user was after pressing Enter |
| 4 | The global focus ring moved into the base CSS layer, so `outline-none` on the status headings works; a status heading only takes focus after an action, not on first load |
| 5 | The tab title follows the screen (Check your email, This link has expired, Password updated) |
| 6 | `data-scroll-behavior="smooth"` on `<html>` silences the Next.js warning |

## Decisions after freeze

- **Reset-link lookup endpoint: skipped for V1** (Siddharth, 5 Dec 2026). The reset screen keeps no "For <email>" line, and an expired link shows as expired after submitting rather than on page load.

## Known gaps

- Sessions are not real until the backend exists, so `/dashboard` is open to anyone and signing in again works while "signed in".
- Joining a wedding from an invite comes with the Members feature.
