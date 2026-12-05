# Code review

One review per feature, saved as `code-review/NN-<name>.md`. The reviewer is never the person (or agent) who wrote the code, and reads the code fresh.

## What the reviewer checks

1. **Matches the spec**: PRD, API Reference and the approved design.
2. **Container and presentation split**: presentation components are props-only UI; containers hold the front-end logic; route files stay thin.
3. **Calculations**: anything that should be computed by the backend is not being computed in the browser.
4. **Correctness**: bugs, edge cases, empty and error states, TypeScript types.
5. **Accessibility**: headings in order, labels, alt text, focus states, colour contrast.
6. **Security** (once there is backend code): auth, permission checks, tenancy (`weddingId` on every query), input validation.
7. **Readability**: naming, duplication, dead code.

## Report format

```
# NN · Feature name: code review

Reviewer: <who>
Branch and commit: <branch @ sha>
Verdict: approve | approve with fixes | changes needed

## Findings
| # | Severity | File:line | Finding | Suggested fix |
Severity: blocker, major, minor, nit

## What is good
## Re-check after fixes
```
