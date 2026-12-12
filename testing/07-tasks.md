# 07 · Tasks: testing

Run against a production build (`npm run build`, then `APP_URL=http://localhost:3001 npx next start -p 3001`) on the real Atlas database, with `BASE_URL=http://localhost:3001`:

- `node --env-file=.env.local e2e/tasks.mjs`: **73 checks, all pass**
- `e2e/events.mjs`: 87, all pass · `e2e/members.mjs`: 50, all pass · `e2e/onboarding.mjs`: 16, all pass (no regressions)

`tsc --noEmit`, `eslint` and `npm run build` are clean.

| Area | What is checked |
| --- | --- |
| Overview | "Needs attention", empty and then with overdue first |
| Board | Sidebar link; empty state; empty title error with focus; adding with event, assignee, priority and deadline; the card in Pending with event, "High", due date and the assignee's name for screen readers; focus on the new card |
| Email | The assignment email is attempted, linked to its task, and the notice says whether it went out |
| Overdue | A past deadline refused (422); an old deadline shows "2 days overdue"; "1 overdue" in the header; Overdue only; event and Assigned to me filters; Clear filters |
| Panel | Opening a card shows its history (added, assigned); unsaved changes hold opening another card; moving to In progress; the card moves column; the history records it; focus back on the card; `?task=` opens a task; a link to a missing task says so |
| API rules (422) | Empty and 201-character titles; unknown fields; unknown priority; 30 February; an assignee outside the wedding; an event of another wedding |
| Two people editing | Old version refused (409); a save over an unrelated change goes through and keeps the other change; a no-change save keeps the version |
| Members | Can add a task and change status; can't add one for someone, assign or delete (403); the assignee field is read-only with a note; no Delete button |
| Event page | The Tasks tab lists only its tasks; the tick shows at once and is saved; "+ Add task" opens a new task for that event |
| Event deleted | Its tasks stay, without the event |
| Leaving | A member who leaves is unassigned from their tasks; assignments are logged as `assigned` |
| Completed | "Show all" once more than five are done |
| Isolation | An outsider gets 404 for the list, a task, a task under their own wedding, and deleting it |
| Delete | Confirm step with focus on Delete; "Task deleted."; 404 after |
| Phone (390px) | No sideways scroll on the board, the panel and the event's Tasks tab |
| Activity log | Creates, edits and deletes are logged |

Problems the runs found and fixed:

- The panel heading and the title box shared an ID, so "What needs doing" labelled the heading, not the input. Screen readers had the same problem. The heading has its own ID now.
- The board filters were also labelled "Event" and "Assignee", the same as the panel's fields. They're now "Filter by event" and "Filter by assignee".
- On the event page the tick only appeared after the save came back. It now shows at once and is put back if the save fails.

Notes: stop a local test server by the PID that `ss -ltnp` shows; `lsof` doesn't always see it, and Next renames the process to `next-server`. Screenshots are in `e2e/screenshots/tasks/` (gitignored).
