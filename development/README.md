# Development

One note per feature, written by the developer when the feature is ready for review. The code itself lives in `src/`; this folder records what was built and why.

## How every feature moves

1. **Development**: build on a branch named `feature/<name>`, then add `development/NN-<name>.md` using the template below.
2. **Code review**: a reviewer who did not write the code reviews the branch and saves `code-review/NN-<name>.md`.
3. **Testing**: at the same time, a QA tester tests the running app by hand and saves `testing/NN-<name>.md`.
4. **Fixes**: the developer fixes what the review and QA found, and both re-check.
5. **Freeze**: Siddharth looks at the result and says when to freeze it. Only then is the branch merged into `main`.

## Front-end code rules

- **Presentation components** (`src/presentation/<feature>/`) are UI only. They receive everything through props and hold no data, fetching, state logic or calculations.
- **Container components** (`src/containers/<feature>/`) own the data and any front-end logic (formatting, small derived values, wiring API calls and state), then pass plain props to the presentation layer. They contain no markup beyond rendering their presentation component.
- **Calculations belong in the backend.** Totals, counts, budgets, RSVP numbers and permission checks come from the API. The front end only does what cannot sensibly happen on the server (formatting, display percentages, form state).
- `src/app/` route files stay thin: they render a container and nothing else.

## Template

```
# NN · Feature name

Branch: feature/<name>
Spec: PRD section, API endpoints used
Status: in review | fixes in progress | ready to freeze | frozen

## What was built
## Files
## Decisions and trade-offs
## How to run and check it
## Known gaps
```
