# 02 · Sign in, sign up and password reset: QA report

Tester: Independent QA (Claude agent)
Build: feature/auth @ ad44f3c, https://psychic-waddle-x97gp7w9gqxfp6rj-3000.app.github.dev (dev server, mock API)
Result: pass with issues

Tested by hand in Chrome on 5 December 2026. The window was 1440px wide, with a viewport 670px tall that became 614px partway through. I checked 1280, 768 and 390px in same-origin iframes of those widths. Chrome's own password manager autofilled saved test credentials on some page loads. I cleared those fields before each test and did not count the autofill as an app behaviour. I did not log the differences listed in the developer notes ("Differences from the design" in development/02-auth.md).

## Test cases
| # | Area | Steps | Expected | Actual | Result |
|---|---|---|---|---|---|
| 1 | Sign in · design | Open /signin at 1440 | Matches SignIn board: olive panel, "Welcome back", copy, placeholders, Forgot password?, Create an account | Matches. Copy, fonts, colours and layout as designed | Pass |
| 2 | Sign in · empty submit | Click Sign in with both fields empty | "Enter your email address" and "Enter your password", invalid styling, focus on email | Both errors shown with pale danger background and aria-invalid/aria-describedby. Focus moved to email | Pass |
| 3 | Sign in · invalid email | Submit `meera@gmail`, then `meera.kapoor@gmailcom` | "Enter a valid email address, like name@example.com" | Shown for both. Focus on email | Pass |
| 4 | Sign in · errors clear | After empty submit, type in email, then password | Each field's error clears as you type | Each error cleared on the first keystroke and the field returned to white | Pass |
| 5 | Sign in · first invalid field | Valid email, empty password, press Enter in email | Focus goes to password | Focus moved to password, "Enter your password" shown | Pass |
| 6 | Sign in · loading | Submit valid details | "Signing in…" with spinner, Forgot link hidden, inputs locked, button keeps focus | Matches SignInLoading. Button has aria-disabled="true" and kept focus. A second click while waiting did nothing | Pass |
| 7 | Sign in · success | `Meera@Example.com` with spaces around it, any password | Goes to /dashboard after about 1s | Went to /dashboard and showed "You're in" | Pass |
| 8 | Sign in · password not in URL | Check the URL after every submit (error, success, Enter and click) | No password or email in the query string | Never in the URL. Form has method="post" | Pass |
| 9 | Sign in · Back after success | / → /signin → sign in → browser Back | Does not return to the sign-in form | Back went to / (sign-in history entry was replaced) | Pass |
| 10 | Sign in · wrong password | Password `wrong-password` | Red banner "That email and password don't match…", password cleared, focus in password | As designed. Email kept, password emptied and focused | Pass |
| 11 | Sign in · "reset your password" in banner | Click the link in the wrong-password banner | /forgot-password | Went to /forgot-password | Pass |
| 12 | Sign in · offline | `offline@example.com` | Grey banner "We couldn't reach WeddingOS…", button "Try again", nothing lost | Matches SignInOffline. Email and password kept. When submitted with the mouse, focus stayed on "Try again" | Pass |
| 13 | Sign in · offline, keyboard | `offline@example.com`, press Enter in the password field | Focus stays somewhere useful | Focus fell to `<body>` after the response (bug 3) | Fail |
| 14 | Sign in · server error | `error@example.com` | Neutral "Something went wrong on our side" banner, "Try again" | Shown as described in dev notes. Values kept, focus on Try again | Pass |
| 15 | Sign in · lockout | `locked@example.com` | Amber banner, inputs disabled, password cleared, Forgot link hidden, "Try again in 14:59" counting down | Matches SignInLocked. Counted 14:59 → 14:56 → 14:49 live. Clicking or pressing Enter on the button did nothing | Pass |
| 16 | Sign in · lockout link | Click "reset your password" in the lockout banner | /forgot-password | Went to /forgot-password | Pass |
| 17 | Sign in · show/hide | Type a password, Tab to the eye button, press Space twice. Then press Enter on it | Toggles text/password, aria-pressed changes, label stays "Show password", Enter does not submit | Toggled correctly with aria-pressed true/false. Enter toggled it and did not submit | Pass |
| 18 | Sign in · Tab order | Tab from the top of the page | Logo → Email → Forgot password? → Password → Show password → Sign in → Create an account | That order. "Forgot password?" comes before the password field, as in the board's DOM order | Pass |
| 19 | Sign in · focus rings | Tab through every control | Visible ring on each, including the logo on the olive panel | Light ring on the WeddingOS logo over olive. Olive rings on inputs, links, eye button and the pill button | Pass |
| 20 | Sign in · Create an account | Click footer link | /signup | Went to /signup | Pass |
| 21 | Links · returning to a screen | /signin wrong password → Forgot password? → Back to sign in | A fresh sign-in form | The old wrong-password banner and the typed password were still there (bug 1) | Fail |
| 22 | Links · Forgot password? twice | Send a reset link → Back to sign in → Forgot password? | A fresh forgot-password form | Still showed "Check your email" for the earlier address, so you can't request another link (bug 2) | Fail |
| 23 | Sign up · design | Open /signup | Matches SignUp board | Matches: panel copy, "Create your account", placeholders, "At least 8 characters." hint | Pass |
| 24 | Sign up · empty submit | Click Create account with everything empty | Errors on all three fields, focus on name | "Enter your name", "Enter your email address", "Create a password". Focus on name | Pass |
| 25 | Sign up · invalid email + short password | `meera.kapoor@gmailcom`, password `abcde` | Email format error, "Use at least 8 characters. You've used 5." | Both shown, matching SignUpErrors copy. Focus on email (first invalid) | Pass |
| 26 | Sign up · name rules | Name of three spaces, then a name of 84 characters | Rejected as empty, then the 80-character limit | "Enter your name", then "Use 80 characters or fewer". Focus on name | Pass |
| 27 | Sign up · loading | Submit valid details | "Creating your account…" | Shown with spinner and inputs locked | Pass |
| 28 | Sign up · email taken | `taken@example.com` | Error under email with "Sign in instead" and "reset your password" links. Focus on email | Matches SignUpTaken. Error cleared on the next keystroke in email | Pass |
| 29 | Sign up · links in taken error | Click "reset your password", go Back, click "Sign in instead" | /forgot-password and /signin | Both went to the right page | Pass |
| 30 | Sign up · offline / server error | `offline@example.com`, then `error@example.com` | Banners reusing the sign-in styles, "Try again" | Both banners shown, values kept, focus on Try again | Pass |
| 31 | Sign up · success | `newcouple@example.com`, valid name and password | /dashboard | "Creating your account…" then /dashboard. Old banner cleared on submit | Pass |
| 32 | Sign up · Sign in link | Click "Sign in" in footer | /signin | Went to /signin | Pass |
| 33 | Forgot · design | Open /forgot-password | Matches Forgot board: Back to sign in, heading, copy, Send reset link | Matches | Pass |
| 34 | Forgot · empty and invalid | Submit empty, then `meera@gmail` | Field errors, focus on email | "Enter your email address", then the format error. Error cleared when the field was emptied | Pass |
| 35 | Forgot · offline | `offline@example.com` | Connection banner, "Try again" | Banner shown, email kept. After pressing Enter, focus fell to `<body>` (bug 3) | Pass with issue |
| 36 | Forgot · sent | `meera@example.com` | "Check your email" with the address in bold, 1-hour note, Back to sign in, try another email | Matches ForgotSent. Focus moved to the heading | Pass |
| 37 | Forgot · try another email | Click "try another email" | Back to an empty form, focus in email | Empty form, email focused | Pass |
| 38 | Forgot · Back to sign in | Click the link above the heading, and the button on the sent screen | /signin | Both went to /signin | Pass |
| 39 | Reset · design | /reset-password?token=abc123 | Reset board, minus subtitle and plus hint (listed in dev notes) | Matches. Page sends no referrer (`<meta name="referrer" content="no-referrer">`) | Pass |
| 40 | Reset · empty submit | Click Update password | Errors on both fields, focus on new password | "Enter a new password", "Confirm your new password". Focus on new password | Pass |
| 41 | Reset · short and mismatched | New `abcdefg`, confirm `abcdefh` | "Use at least 8 characters. You've used 7." and "The passwords don't match" | Both shown as on the board. Focus on new password | Pass |
| 42 | Reset · errors clear | Fix new password, then confirm | Errors clear | Length error cleared while typing new password. Mismatch cleared once confirm was retyped | Pass |
| 43 | Reset · show/hide | Click the eye on new password | New password shown | New password switches to text. Confirm stays hidden (only one eye, as on the board) | Pass |
| 44 | Reset · success | Matching 10-character passwords, submit | "Updating…", then "Password updated" with the "Welcome back. Let's keep planning." panel | As designed. Focus on heading | Pass |
| 45 | Reset · Go to your dashboard | Click button | /dashboard | Went to /dashboard | Pass |
| 46 | Reset · expired after submit | /reset-password?token=expired, valid passwords, submit | "This link has expired" | Shown after submit, matching ResetExpired | Pass |
| 47 | Reset · no token | /reset-password | Expired screen straight away | Shown on load, but with a focus box around the heading before any interaction (bug 4) | Pass with issue |
| 48 | Reset · expired links | Click "Send a new link", go Back, click "Sign in" | /forgot-password, /signin | Both went to the right page | Pass |
| 49 | Page titles | Check tab titles across states | Title matches the screen | Expired and Password updated screens keep the title "Choose a new password · WeddingOS" (bug 5) | Fail |
| 50 | Layout 1440 / 1280 | All five routes | No horizontal scroll | scrollWidth = clientWidth on every route | Pass |
| 51 | Layout 768 | All five routes | Panel stacks above form, no horizontal scroll | Panel stacks on top, form centred, no horizontal scroll | Pass |
| 52 | Layout 390 | All routes, plus the lockout banner and a field error | Readable, 24px gutters, no horizontal scroll | No horizontal scroll. Banner and errors wrap cleanly. Inputs and buttons span the full width | Pass |
| 53 | Console | Watch console through all flows | No errors or warnings | No errors. One Next.js warning about `scroll-behavior: smooth` on `<html>` without `data-scroll-behavior` (bug 6). Otherwise only "[HMR] connected" logs | Pass with issue |

## Bugs
| # | Severity | Where | What happens | Expected | Screen size |
|---|---|---|---|---|---|
| 1 | major | /signin, /signup (returning by in-app link) | A screen you leave by an in-app link stays in memory, hidden, and comes back exactly as you left it. Steps: on /signin trigger "wrong-password", type a new password, click "Forgot password?", then "Back to sign in". The red "That email and password don't match" banner and the typed password are still there. While you are on /forgot-password, the hidden sign-in form still holds that password in the DOM. Same on /signup: the "An account with this email already exists" error is still showing after going to /signin and clicking "Create an account". | Each auth screen opens fresh when you navigate to it: no old errors, and no password left in the page | All |
| 2 | major | /forgot-password | After "Check your email", clicking "Back to sign in" and then "Forgot password?" shows the old "Check your email" screen for the earlier address, not the form. The only way to the form is "try another email" or a full page reload. | "Forgot password?" always opens the empty email form | All |
| 3 | minor | /signin, /forgot-password (keyboard submit) | Pressing Enter in a field disables the inputs while waiting, so focus drops to `<body>`. After an offline or server-error response, focus stays on `<body>`. Seen on sign-in offline and forgot-password offline. Wrong password is fine, because focus goes to the password field. | Focus goes to "Try again" or the banner, as it does when submitting with the mouse, so keyboard and screen-reader users keep their place | All |
| 4 | cosmetic | /reset-password (no token) | The expired screen moves focus to the heading on page load. Chrome then draws a dark rectangle around "This link has expired" before the user has touched anything. After a keyboard submit, the same box appears on the "Check your email", "This link has expired" and "Password updated" headings. Not seen after a mouse submit. | No visible focus box on a non-interactive heading (for example `outline: none` on headings with `tabindex="-1"`), so the screen looks as on the board | All |
| 5 | minor | /reset-password | The tab title stays "Choose a new password · WeddingOS" on the "This link has expired" and "Password updated" screens, including when the page opens without a token. | The title follows the screen, for example "Link expired · WeddingOS" and "Password updated · WeddingOS" | All |
| 6 | minor | All auth routes (client-side navigation) | Console warning: "Detected `scroll-behavior: smooth` on the `<html>` element. To disable smooth scrolling during route transitions, add `data-scroll-behavior="smooth"`…". `<html>` has smooth scrolling and no `data-scroll-behavior` attribute. | No console warnings | All |

Notes, not logged as bugs:
- The board shows the sign-up password with no hint or eye button in the email-taken state. The build keeps both. This looks like a simplification on the board.
- The sign-in banner (wrong password, offline) stays while you retype and clears on the next submit. The design doesn't cover this, and it seems reasonable.

## Re-test after fixes
