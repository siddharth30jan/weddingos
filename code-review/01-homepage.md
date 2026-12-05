# 01 · Homepage: code review

Reviewer: Independent reviewer (Claude agent)
Branch and commit: feature/homepage-structure @ f337c00
Verdict: approve with fixes

Reviewed by reading only. I did not run `npm`. The developer reports that `tsc`, `eslint` and `next build` pass. I compared the code with `docs/PRD.md` v1.3, the "Main" design board, `development/README.md` and `development/01-homepage.md`. I checked colour contrast numerically with the WCAG 2.x relative-luminance formula. The figures are in the notes under the table.

## Findings

| # | Severity | File:line | Finding | Suggested fix |
| --- | --- | --- | --- | --- |
| 1 | major | `src/app/globals.css:43-46`, `src/presentation/home/CallToAction.tsx:18-29`, `src/presentation/home/SiteFooter.tsx:12-18` | The only focus style is a global `outline: 2px solid var(--color-olive)`. Inside the olive call-to-action card (`bg-olive`, #4E5B30) the outline is the same colour as the background, so the contrast is **1.00:1** and keyboard users cannot see focus on "Create your workspace" or "Sign in". The 3px offset puts the ring on the olive card, not on the button. In the footer (`bg-olive-deep`, #2F3A1C) the ring is **1.64:1**. This fails WCAG 2.4.7 (Focus Visible) and 1.4.11 (Non-text Contrast, 3:1). The design board has no focus states, so this is ours to get right. | Add a light focus ring for dark surfaces, for example a `--color-focus-on-dark: var(--color-cream)` token and `focus-visible:outline-cream` on links inside `CallToAction` and `SiteFooter`. Cream on olive is 6.92:1 and cream on olive-deep is 11.37:1. A simpler alternative is a two-tone ring (`outline` plus a contrasting `box-shadow`) in `globals.css` that works on every background. Check it by tabbing through the whole page. |
| 2 | minor | `src/presentation/home/CallToAction.tsx:8`, `:24-29` | On phone widths the two buttons wrap onto separate lines, and the transparent "Sign in" button probably sits over the 35% sage circle in the bottom-left corner. Cream text on the blended colour (about #737F55) is **4.05:1**, below 4.5:1 for 16px text. The intro paragraph near the top-right terracotta circle is about 3.35:1 if the two overlap, but at the current sizes it sits below the circle. This is an estimate from the geometry. QA should confirm it at 360px and 390px. | Give the secondary button a solid background (`bg-olive`, which gives cream at 6.92:1). Another option is a `z-` order or `isolate` so the circles cannot sit behind button text. |
| 3 | minor | `src/containers/home/HomeContainer.tsx:20-23`, `:76`; `src/containers/home/homeContent.ts:53` | The output does not match the design. `toInitials("Wedding planner")` returns **"W"**, but the board shows **"P"**. The helper only handles the "A & B" and "Name, relation" forms. Here it adds logic and a bug to data that is fixed copy. | The members are static sample copy, so put `initials` in `sampleMembers` and delete `toInitials`. If a real initials helper is needed later for the dashboard, it belongs in a shared `src/lib/format.ts` with tests. |
| 4 | minor | `src/presentation/home/Hero.tsx:34-38` | Probable overflow in the stat tile on phones. The card is `max-w-[92%]`, so at a 360px viewport each of the three tiles has about 57px of content width. "31/46" at `text-2xl` semibold Inter is about 64px wide, so it runs past its tile. At 390px it only just fits. | Use `text-xl sm:text-2xl` for the value, or reduce the tile padding to `p-2.5` below `sm`. Check at 360px and 390px. |
| 5 | minor | `src/containers/home/HomeContainer.tsx:82`; `src/presentation/home/types.ts:83-94`; `src/presentation/home/GuestsSection.tsx:13-18` | Dead data. The container sets `tone: "blush"` on every guest step only because `GuestsProps` reuses `NumberedStep`, which requires `tone`. `GuestsSection` never reads it. | Give guests their own `GuestStep` type (`label`, `title`, `text`) and keep `tone` only on the steps in How it works. Remove `tone: "blush"` from the container. |
| 6 | minor | `src/presentation/home/SiteHeader.tsx:27-34`, `src/presentation/home/Hero.tsx:26` | Copy is hard-coded in the presentation layer: "Sign in", "Get started" and the `aria-label` "Example wedding dashboard". All other copy arrives through props, so this breaks the props-only rule, and `HeaderProps` passes the hrefs but not the labels. | Change `HeaderProps` to `signIn: NavLink; signUp: NavLink` (or `actions: NavLink[]`). Add `previewLabel` to `HeroProps`. Set all of them in the container. |
| 7 | minor | `src/containers/home/HomeContainer.tsx:36-108` vs `src/containers/home/homeContent.ts:1-4` | Copy lives in two places. `homeContent.ts` says it holds the homepage copy "so wording can change without touching UI code", but about half of it (hero, section titles, paragraphs, call to action, footer links) is inline in `buildHomePageProps`. The footer links at `HomeContainer.tsx:103-107` also repeat entries from `sectionLinks`. | Move all strings into `homeContent.ts`, for example as a `homeCopy` object. Keep only the mapping and derived values in `buildHomePageProps`. Build the footer links from `sectionLinks` plus `routes.signIn`. |
| 8 | minor | `src/presentation/home/GuestsSection.tsx:10`; `src/presentation/home/tones.ts:37-40`; `src/presentation/home/Hero.tsx:14-17`; `src/presentation/home/LogoMark.tsx:4-5` | Raw hex values bypass the `@theme` tokens: `text-[#4A3A33]`, `text-[#7A3F2A]`, `text-[#6A5428]`, and SVG fills `#B7C29A`, `#D5DCBF` and `#EBC9BE`, even though `sage`, `sage-soft` and `blush` tokens exist. A palette change would miss these. | Add tokens such as `--color-blush-text`, `--color-blush-label` and `--color-sand-label` in `globals.css`. In the SVGs use `fill="var(--color-sage)"` or `className="fill-sage"`. |
| 9 | minor | `src/presentation/home/GuestsSection.tsx:12-19`; `src/presentation/home/Together.tsx:31`; `src/presentation/home/SiteFooter.tsx:9`; `src/presentation/home/HomePage.tsx:38-39` | Semantics. (a) The three guest steps are an ordered sequence ("01-03") but are plain `div`s. (b) The "Workspace members" card title is a `div`, so the members list has no heading. (c) The footer links are not inside a `nav`. (d) There is no skip link, so keyboard users tab through 6 header links on every visit. | (a) Use `<ol>` / `<li>` as in `HowItWorks`. (b) Make the title an `<h3>`. (c) Wrap the footer links in `<nav aria-label="Footer">`. (d) Add a visually hidden "Skip to content" link before the header that targets `<main id="main">`. The existing `id="top"` is not linked from anywhere. |
| 10 | minor | `src/presentation/home/Together.tsx:5-13` vs `src/presentation/home/tones.ts` | `rowTint` is a seventh tone map defined in a component, while all the others live in `tones.ts`. It nearly duplicates `toneTint` (they differ only for `olive` and `terracotta`). | Move it to `tones.ts` as `toneRowTint` so all tone mappings are in one file. |
| 11 | minor | `src/presentation/home/Features.tsx:9`, `Together.tsx:20`, `GuestsSection.tsx:7`, `GallerySection.tsx:24`, `HowItWorks.tsx:8`; section wrappers in `Features.tsx:7`, `Together.tsx:18`, `GuestsSection.tsx:6`, `HowItWorks.tsx:7` | Duplication. The section heading class string `m-0 font-serif text-[clamp(2.4rem,6vw,3.375rem)] font-medium leading-[1.05]` appears 5 times. The section container `mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-[104px]` appears 4 times, and the pill button styles repeat across Header, Hero and CallToAction. The `titleStart` / `titleEmphasis` / `titleEnd` triple is redeclared in 4 prop types. | Add small presentation primitives: `SectionHeading`, `SectionContainer` and `PillLink` (`variant="primary" | "secondary" | "onDark"`). Add one shared `EmphasisTitle` type, `{ start; emphasis; end? }`. The next features will reuse these. |
| 12 | minor | `src/presentation/home/SiteHeader.tsx:22`; `development/01-homepage.md` "Known gaps" | Below 768px the four section links are hidden and nothing replaces them. The footer offers only Features and Guests. The gap is documented, but it is a visible hole on a customer-ready page. `/signin` and `/signup` also 404 until the next feature. | Either add a simple disclosure menu before freeze, or show the section links in a wrapping second row on phones. Do not merge to `main` while the auth links 404, or point them at a placeholder page. |
| 13 | nit | `src/containers/home/homeContent.ts:57` | Product claim to check with the product owner. "shared on WhatsApp in a single tap" does not quite match PRD §8.4: the member clicks Send via WhatsApp and then presses Send inside WhatsApp, which is a hand-off and not one tap. The copy matches the approved design, so this is for the product owner to decide. Every other claim matches PRD v1.3. | Consider "or shared on WhatsApp from your phone" if the product owner agrees. |
| 14 | nit | `src/containers/home/HomeContainer.tsx:20`, `:26`, `:31` | `toInitials`, `toPercent` and `buildHomePageProps` are exported, but nothing imports them and there are no tests. | Stop exporting them, or add the unit tests they seem to be exported for. |
| 15 | nit | `src/presentation/home/Together.tsx:1-2` | There are two `import type` lines from the same module. | Merge them: `import type { Tone, TogetherProps } from "./types";`. |
| 16 | nit | `development/01-homepage.md:4` | "Spec: PRD section on the public site": PRD v1.3 has no such section. The homepage is specified only by the design board. | Change the spec line to "Design board 'Main'; no PRD section (marketing page)". |

### Contrast figures (WCAG AA: 4.5:1 for normal text, 3:1 for large text and UI)

All text sits on a flat colour, and every combination passes, so the colour tiles are fine.

| Where | Text on background | Ratio |
| --- | --- | --- |
| Feature tiles | ink-soft on sage-tint / blush-tint / sand | 8.63 / 8.44 / 8.65 |
| Feature tiles | on-olive on olive; cream heading on olive | 6.06; 6.92 |
| Feature tiles | ink on terracotta | 5.59 |
| Hero stat labels (11px) | olive-text on sage-tint; #7A3F2A on blush-tint; #6A5428 on sand | 7.52; 6.32; 5.72 |
| Hero countdown (12px) | terracotta-text on cream | 5.39 |
| Guests | #4A3A33 on blush-tint; terracotta-text step numbers on cream | 8.37; 5.39 |
| Together | on-deep / sage-soft / cream on olive-deep | 8.60 / 8.50 / 11.37 |
| Member avatars (13px) | ink on terracotta / gold / sage; white on olive | 5.59 / 6.94 / 7.67; 7.33 |
| Body copy | muted on cream / page / sand / blush-tint | 8.77 / 7.98 / 7.38 / 7.20 |
| Buttons | white on olive; olive-deep on cream | 7.33; 11.37 |
| **Fails** | focus ring olive on olive / on olive-deep (finding 1) | **1.00 / 1.64** |
| **Fails** | cream on sage-over-olive blend (finding 2) | **4.05** |

## What is good

- **Layers are split correctly.** `src/app/page.tsx` only renders `HomeContainer`. The container has no markup beyond `<HomePage {...props} />`. Presentation components take typed props and have no state, effects or data imports.
- **Calculations.** There is no backend data, and the only derived values are display-level: bar widths and step labels. These are allowed by the rules. The computed bar widths (58 / 81 / 94%) match the design (58 / 80 / 94%).
- **Tone names.** Passing tone names (`sage`, `blush`, ...) instead of class names keeps styling out of the container.
- **Everything is a server component.** There is no `"use client"`, so the page ships almost no JavaScript.
- **Matches the design.** The copy matches the "Main" board word for word, the section order and anchors are the same, and the token values match the board's hex colours.
- **Product claims.** Nothing on the page claims a feature that is out of scope: no accommodation, social login, automatic WhatsApp or automatic reminders. The gallery, guest-link, live-stream and budget wording all fits PRD v1.3.
- **Structure for assistive technology.** Headings go h1 → h2 → h3 in order. The landmarks are there (`header`, `nav aria-label="Main"`, `main`, `footer`). Decorative shapes, SVGs and dots are `aria-hidden`, and the sample dashboard is one labelled image instead of a confusing run of numbers.
- **Responsive behaviour.** Fluid `clamp()` headings, `flex-basis` and `auto-fit` grids with `min-w-0`, and `overflow-x-hidden` should prevent sideways scrolling. Smooth scrolling turns off under `prefers-reduced-motion`.
- **Text contrast.** Every text-on-tile combination passes WCAG AA (see the table above).
- **Fonts.** They load through `next/font` with `display: swap`, and `lang="en"` and the metadata are set.

## Re-check after fixes

- [ ] Tab through the whole page at 1440px and 390px. A visible focus ring appears on every link, especially the two in the call-to-action card and the footer links (finding 1).
- [ ] At 360px and 390px, the call-to-action "Sign in" text sits on a solid background (finding 2), and "31/46" stays inside its tile (finding 4).
- [ ] The workspace members card shows "P" for Wedding planner, and `toInitials` is gone or tested (finding 3).
- [ ] There is no `tone` on guest steps. All copy, including header button labels and the preview label, comes from `homeContent.ts` through props (findings 5-7).
- [ ] There are no raw hex values in `src/presentation` (`grep -rn "#[0-9A-Fa-f]\{6\}" src/presentation`) (finding 8).
- [ ] Guest steps are an `<ol>`, the members card has an `<h3>`, the footer has `nav aria-label="Footer"`, and a skip link reaches `<main>` (finding 9).
- [ ] `rowTint` is moved to `tones.ts`, and the shared heading, container and pill pieces are extracted (findings 10-11).
- [ ] The decision on phone navigation and the 404 auth links is recorded before freeze (finding 12).
- [ ] `tsc --noEmit`, `eslint` and `next build` still pass.
