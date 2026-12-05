# 01 · Homepage: QA report

Tester: Independent QA (Claude agent)
Build: `feature/homepage-structure` @ f337c00, https://psychic-waddle-x97gp7w9gqxfp6rj-3000.app.github.dev/ (Next.js dev server)
Result: pass with issues

Tested 2026-12-05 in Chrome (Claude in Chrome). Compared against the approved design `Main.dc.html`.

Test notes:
- 1440, 1280 and 768 were tested by resizing the real window. Chrome will not make the window narrower than 500px, so 390 was tested by loading the page in a same-origin iframe exactly 390px wide and checking its layout and screenshots.
- `/signin` and `/signup` return 404. This is the expected known gap (those pages are not built yet), not a bug.

## Test cases
| # | Area | Steps | Expected | Actual | Result |
|---|------|-------|----------|--------|--------|
| 1 | Page title / meta | Load `/`, check `<title>`, `lang`, meta tags | Meaningful title, `lang="en"`, viewport and description | Title "WeddingOS · Your wedding, beautifully organised"; `lang="en"`; viewport `width=device-width`; meta description present ("Events, guests, invitations, budget, vendors and every photo, in one workspace you share with the people who matter."); favicon present. No Open Graph tags (not in the design either). | Pass |
| 2 | Sections render | Scroll the whole page at 1440 | Header, hero, Features, Collaboration (#together), Guests, Gallery, How (#how), sign-up CTA, footer | All 9 blocks render in design order with the design's ids (`#top`, `#features`, `#together`, `#guests`, `#gallery`, `#how`) | Pass |
| 3 | Copy vs design | Script compared every text node on the live page, in order, with every text node in `Main.dc.html` (107 strings) | Word-for-word match | 106/107 match exactly, including punctuation and apostrophes. One difference: the "Wedding planner" avatar shows **W**, the design shows **P** (Bug 3). | Pass with issue |
| 4 | Colours | Read the computed background of each section and the key colours | Match the design hex values | Body #F3EDE2, text #2B2A24, features #FBF8F2, together #2F3A1C, guests #F4DED6, how #EFE4CF, CTA card #4E5B30, footer #2F3A1C, h1 em #4E5B30. All match. | Pass |
| 5 | Fonts | `document.fonts`, computed `font-family` | Headings in Cormorant Garamond, body in Inter | h1/h2 use Cormorant Garamond (500 regular/italic and 600 loaded); body/p use Inter (400/500/600 loaded). h1 80px/500 and h2 54px (CTA 64px), as in the design. | Pass |
| 6 | Header anchors | At 1440, click Features, Collaboration, Guests, Gallery | Smooth scroll to the section, heading fully visible | Each one updates the hash and scrolls smoothly. The section top lands 16px from the viewport top (`scroll-margin-top: 16px`) and the h2 is 104–175px from the top. The header is not sticky, so nothing covers the heading. | Pass |
| 7 | "See how it works" | Click the hero button | Scrolls to #how, "Begin in an evening" visible | Hash `#how`; h2 is 120px from the top | Pass |
| 8 | Footer links | Click footer Features, Guests, Sign in | Features and Guests scroll to their sections; Sign in follows the design | Features and Guests work (h2 120px from the top). Footer **Sign in** goes to `/signin` (404, known gap). The design links it to the in-page `#signin` button in the CTA section (Bug 4). | Pass with issue |
| 9 | Sign-up/sign-in CTAs | Click header Sign in and Get started; check hrefs of Begin planning, Create your workspace, CTA Sign in | `/signin` / `/signup` (known gap) | Header Sign in goes to `/signin` and Get started goes to `/signup`; both are Next.js 404s, as expected. Begin planning and Create your workspace link to `/signup`; CTA Sign in links to `/signin`. | Pass (known gap) |
| 10 | Logo link | Check the logo href | Returns to the top | `href="/"` (the design uses `#top`). Same result. | Pass |
| 11 | Back / refresh | Anchor nav, then go to /signin, press Back; reload | Returns to the homepage at the previous anchor | Back returned to `/#guests` at the same scroll position. Reloading `/` renders cleanly. | Pass |
| 12 | 1440 layout | Resize the window to 1440, screenshot each section | No sideways scroll; hero card overlaps the arch as designed | scrollWidth = innerWidth = 1440. The hero card sits over the left part of the arch, as in the design. Features grid is 4×2, gallery mosaic and text are side by side. Nothing is clipped. | Pass |
| 13 | 1280 layout | Same at 1280 | Same | scrollWidth 1280, no overflowing elements; same layout as 1440 | Pass |
| 14 | 768 layout | Same at 768 | No sideways scroll; header links still shown (≥768) | scrollWidth 768. Header wraps to two rows (logo, then links and Get started) and all section links show. Hero stacks with the card over the bottom-left of the arch. Members card goes full width, gallery mosaic sits above the text, steps are 2×2. The only elements past the edge are the two decorative CTA circles, which `overflow:hidden` clips, so they cause no scroll. | Pass |
| 15 | 390 layout | 390px iframe, scroll the full page | No sideways scroll; section links hidden; readable text | scrollWidth 390. Features/Collaboration/Guests/Gallery are hidden (intended), and Sign in and Get started stay visible. h1 48px, h2 38.4px, no clipped text. Members rows wrap ("Wedding / planner"). Gallery mosaic stays 3 columns with no overlap. Footer links fit. The hero card covers about 80% of the arch width and hides the leaf sprig completely (Bug 5). | Pass with issue |
| 16 | Keyboard order | Tab from the top through the page | Logical order with visible focus | Order: logo, Features, Collaboration, Guests, Gallery, Sign in, Get started, Begin planning, See how it works, Create your workspace, CTA Sign in, footer Features, Guests, Sign in. Logical. Hidden header links at 390 are `display:none` and are skipped. Focused off-screen elements scroll into view, with the smooth scroll. | Pass |
| 17 | Focus visible | Check each focused element in screenshots | Clear focus ring on every control | A 2px outline with 3px offset is visible on header links, Get started, Begin planning, See how it works, CTA Sign in and footer links. On **Create your workspace** the ring is invisible: its outline colour #4E5B30 is the same as the CTA card background (Bug 1). | Fail |
| 18 | Skip link | First Tab press on load | "Skip to content" link | None. The first focusable element is the logo (Bug 2). | Fail |
| 19 | Landmarks / a11y basics | Inspect the DOM | header, nav with label, main, footer; decorative shapes hidden | `<header>`, `<nav aria-label="Main">`, `<main id="top">`, `<footer>` present. Heading order h1, then h2, then h3. The hero dashboard is `role="img"` with label "Example wedding dashboard". | Pass |
| 20 | Console | Reload with console capture on, use the page, read errors and warnings | No errors or warnings | Only `[HMR] connected` (dev server log). No errors, no warnings. | Pass |

## Bugs
| # | Severity | Where | What happens | Expected | Screen size |
|---|----------|-------|--------------|----------|-------------|
| 1 | Major | Sign-up CTA section, "Create your workspace" button | On keyboard focus (`:focus-visible` is true) the outline is `2px solid rgb(78,91,48)` (#4E5B30), the same colour as the green CTA card behind it, so no focus ring shows. The other buttons show their rings. | A focus ring that contrasts with the green card, for example #FBF8F2 like the CTA Sign in button | All |
| 2 | Minor | Top of page | There is no skip link. Keyboard users must Tab through 7 header controls before reaching the hero. | A "Skip to main content" link as the first focusable element, targeting `<main>` | All |
| 3 | Cosmetic | Collaboration section, Workspace members card, 4th row | The avatar for "Wedding planner" shows **W** | **P**, as in the design | All |
| 4 | Cosmetic | Footer "Sign in", sign-up CTA section | Footer Sign in goes to `/signin`. The CTA section has no `id="signup"` and its Sign in button has no `id="signin"`, unlike the design. | The design links footer Sign in to `#signin` (scrolls to the CTA). Keep or change this as a product decision, but it differs from the board. | All |
| 5 | Cosmetic (design to confirm) | Hero illustration | At 390 the dashboard card (max-width 92%) covers most of the arch (max-width 80%), and the leaf sprig is fully hidden behind the card. This follows the design's own sizing rules. | Designer to confirm. The board only shows 1440. | 390 |

Known gap (not a bug): Sign in, Get started, Begin planning, Create your workspace and CTA Sign in go to `/signin` and `/signup`, which return 404 because those pages are not built yet.

## Re-test after fixes
_Pending._
