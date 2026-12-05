# 01 · Homepage

Branch: `feature/homepage-structure`
Spec: PRD section on the public site; design canvas board "Main"
Status: in review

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

## Known gaps

- "Sign in" and "Get started" go to `/signin` and `/signup`, which are the next feature.
- No mobile menu yet; on phones the header shows only Sign in and Get started.
