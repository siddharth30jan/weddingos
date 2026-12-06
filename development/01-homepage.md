# 01 · Homepage

Branch: `feature/homepage-structure`
Spec: Design board "Main"; no PRD section (marketing page)
Status: frozen (merged into main on 5 Dec 2026)

## What was built

The public homepage, matching the approved design: header, hero with the sample dashboard card, eight feature tiles, the "Planned together" members section, the guest steps, the gallery section, "Begin in an evening", the closing call to action and the footer.

## Files

| Layer | Files |
| --- | --- |
| Route | `src/app/page.tsx` renders `HomeContainer` only |
| Container | `src/containers/home/HomeContainer.tsx` builds every prop; `homeContent.ts` holds the copy and sample data |
| Presentation | `src/presentation/home/*`: one component per section, `HomePage.tsx` to lay them out, `types.ts` for props, `tones.ts` mapping colour names to classes |
| Theme | `src/app/globals.css` (Tailwind v4 `@theme` tokens), `src/app/layout.tsx` (Cormorant Garamond and Inter via `next/font`) |

## Decisions and trade-offs

- The homepage has no backend data, so the only front-end logic is small: initials from member names, step numbers, and bar widths in the sample card (attendance as a share of invited guests).
- The container passes colour *names* (`sage`, `blush`, ...), and presentation decides the actual classes, so styling never leaks into the container.
- The sample couple, counts and members are illustrative and labelled as such in code.
- Headings use `clamp()` so the 80px hero title scales down on phones; section links in the header hide below 768px.

## How to run and check it

```
git checkout feature/homepage-structure
npm install
npm run dev
```

Open port 3000. Check every section against the "Main" board, and the anchors in the header and footer.

## Fixes after review and QA

| Source | Fix |
| --- | --- |
| Review 1, QA 1 | Focus ring switches to cream on dark surfaces (`data-surface="dark"`), so it is visible in the call to action and footer |
| Review 2 | Call-to-action "Sign in" has a solid olive background; decorative circles sit behind content (`isolate`, `-z-10`) |
| Review 3, QA 3 | Initials are sample data; "P" for Wedding planner; `toInitials` removed |
| Review 4 | Stat values are `text-xl` on phones so "31/46" fits |
| Review 5-7 | Guest steps have their own type; every string, including button labels and the preview label, lives in `homeContent.ts`; footer links are built from `sectionLinks` |
| Review 8 | No raw hex in presentation: new `blush-text`, `blush-label`, `sand-label` tokens; SVGs use `fill-*` classes |
| Review 9, QA 2 | Skip link to `<main id="main">`; feature tiles and guest steps are lists (`ul`, `ol`); members card title is an `h3`; footer links are in `nav aria-label="Footer"` |
| Review 10-11 | All tone maps in `tones.ts`; shared `Container`, `SectionHeading`, `TitleText`, `PillLink`, `TextLink` in `primitives.tsx`; one `EmphasisTitle` type |
| Review 12 | Phones get the four section links in a second header row (no JavaScript menu needed) |
| Review 14-16 | Helpers no longer exported; duplicate import gone; spec line corrected |
| QA 5 | On phones the leaf sprig moves up and the hero card moves down, so both stay visible over the arch |
| QA 4 | Not changed: the footer "Sign in" goes to the real `/signin` page instead of the in-page button, which is more useful once sign-in exists |

## Known gaps (for the product owner)

- "Sign in" and "Get started" go to `/signin` and `/signup`, which are the next feature and 404 until then.
- Design copy says guests receive the invitation "shared on WhatsApp in a single tap". PRD §8.4 is a hand-off (open WhatsApp, then press Send). Keep or soften the wording?
