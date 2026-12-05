# Testing

One manual QA report per feature, saved as `testing/NN-<name>.md`. The tester runs the real app and uses it the way a couple, family member or guest would. Testing runs at the same time as code review.

## What the tester covers

1. **Every user flow** in the feature, start to finish, including going back and refreshing.
2. **States**: empty, loading, error, validation, success.
3. **Screens**: desktop (1440px), laptop (1280px), tablet (768px) and phone (390px). No sideways scrolling.
4. **Against the design**: layout, colours, fonts and copy match the approved board.
5. **Keyboard and screen reader basics**: tab order, visible focus, labels.
6. **Links and buttons**: each goes where it should.
7. **Console**: no errors or warnings.

## Report format

```
# NN · Feature name: QA report

Tester: <who>
Build: <branch @ sha>, URL tested
Result: pass | pass with issues | fail

## Test cases
| # | Area | Steps | Expected | Actual | Result |

## Bugs
| # | Severity | Where | What happens | Expected | Screen size |
Severity: blocker, major, minor, cosmetic

## Re-test after fixes
```
