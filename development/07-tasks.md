# 07 · Tasks

Branch: `feature/tasks`
Spec: PRD 6 (Task and collaboration management), 3.7 (who can do what); Database design 5.2; API 5; design board "Tasks" and the "Needs attention" card on "Dashboard"
Status: in review (fixes from code review done, tests passing)

## Scope

- **Tasks page (`/dashboard/tasks`).** The designed board: Pending, In progress, Delayed and Completed columns, each with a count. Cards show the title, the event, the priority when it is High or Urgent, the due label ("2 days overdue", "Due today", "Due 20 Dec", "Done 4 Dec") and the assignee's initial. Completed shows the latest five and "Show all". The header says "46 tasks · 31 done · 5 overdue".
- **Filters.** Event, assignee, "Assigned to me" and "Overdue only", as designed.
- **Task panel.** "+ New task" and clicking a card open one panel: title, description, event, assignee, priority, deadline and status, plus the task's history ("Rohan moved it to In progress · 3 Dec"). Admins also see Delete with a confirm step.
- **Event page.** The Tasks tab works: the event's tasks with a tick box to mark them done, and "+ Add task", which opens a new task for that event.
- **Overview.** The "Needs attention" card: overdue tasks first, then the soonest deadlines, with "All tasks".
- **Assignment email.** Assigning someone emails them (`task_assigned`), except when you assign yourself.

## Who can do what (PRD 3.7)

| | Admins | Members |
| --- | --- | --- |
| See, add and edit tasks, change status | Yes | Yes |
| Assign or reassign | Yes | No: their new tasks start unassigned, and the assignee field is read-only for them |
| Delete | Yes | No |

PRD 3.7 now reads "View, create and edit any task, including its status" for members, matching what was built.

## Rules

| Rule | Value |
| --- | --- |
| Title | 1–200 characters |
| Description | up to 2,000 characters |
| Priority | Low, Medium (default), High, Urgent |
| Status | Pending (default), In progress, Delayed, Completed; `completedAt` is set when it becomes Completed and cleared when it leaves |
| Deadline | optional calendar day; a new or changed deadline can't be in the past (wedding time zone) or more than 5 years ahead |
| Overdue | deadline before today in the wedding's time zone, and not Completed; worked out on the server when read |
| Assignee | must be someone in the wedding |
| Event | optional; must be an event of this wedding. Deleting an event unlinks its tasks in the same transaction |
| Tasks per wedding | 500 (the board loads them all; no paging in V1) |
| History | creation, status and assignee changes, latest 100 kept |
| Writes | 500 task writes a day per wedding; 50 assignment emails a day per wedding (past that, the task is still assigned and the panel says the email didn't go out) |

## API

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| GET | `W/tasks` | tasks.view | `{ tasks, summary, options: { events, people } }`; tasks without history |
| POST | `W/tasks` | tasks.create (+ tasks.assign to set `assigneeId`) | `{ title, description?, eventId?, assigneeId?, priority?, deadline?, status? }` → 201 `{ task, emailSent? }` |
| GET | `W/tasks/{taskId}` | tasks.view | `{ task }` with `history` |
| PATCH | `W/tasks/{taskId}` | tasks.edit (+ tasks.assign to change `assigneeId`) | Any field plus `version`; 409 `edited_elsewhere` |
| DELETE | `W/tasks/{taskId}` | tasks.delete (admins) | 204 |

As with events: every call goes through `requireWeddingAccess`, every query is scoped to the wedding, each write and its activity entry are one transaction, and saves carry the version they started from.

## Decisions

- **Two people editing.** A save carries the version it started from. If someone else saved in between, fields only you changed are saved on top; fields you both changed show their version, with the rest of your edits kept, and a note saying which.
- **People who leave** are unassigned from their tasks in that wedding (history keeps who had it).
- **Assignments** are logged as their own activity (`assigned`), and the email record links to the task.
- **The board loads every task** (up to 500) and filters in the browser; the counts come from the server.

## Files

| Layer | Files |
| --- | --- |
| Shared | `src/lib/taskRules.ts`; `src/lib/routes.ts` (`tasks`, `taskRoute`, `newTaskRoute`, event tab `tasks`) |
| Routes | `src/app/dashboard/tasks/page.tsx`; `src/app/api/v1/weddings/[weddingId]/tasks/route.ts`, `…/tasks/[taskId]/route.ts`; members remove and leave unassign tasks |
| Containers | `src/containers/tasks/`; event page Tasks tab and "+ Add task" in `src/containers/events/EventContainer.tsx`; overview card in `src/containers/dashboard/` |
| Presentation | `src/presentation/tasks/` (board, panel, event tab, Needs attention card); `src/presentation/events/EventView.tsx` |
| Server | `src/server/models/Task.ts`; `src/server/tasks/`; `src/server/db/transaction.ts` (shared with events); `taskAssignedEmail`; `emailMessages.taskId`; deleting an event unlinks its tasks |
| Services, tests | `src/services/tasks/`; `e2e/tasks.mjs` |
| Docs | PRD 3.7, API 5, DATABASE 5.2, Postman |

## Fixes after code review

| Review | Fix |
| --- | --- |
| 1 | A conflicting save keeps your non-clashing changes and names the fields that clashed |
| 2 | The event-page tick doesn't overwrite a status someone else just changed |
| 3 | Leaving or being removed unassigns that person's tasks; the impossible "former member" option is gone |
| 4 | Focus returns to the card; opening another card with unsaved edits is held; a loading card shows a spinner |
| 5 | The tick box stays focusable while saving and its label says "not done" once ticked |
| 6 | A `?task=` link to a missing task says so |
| 7 | Assignments are logged as `assigned`; emails record `taskId` |
| 8 | Nothing after the commit can fail a create, so a saved task is never answered with an error |
| 10 | PRD 3.7, API 1 and 5, DATABASE 5.2 and the Postman collection updated |
| 12 | The "only admins can assign" error has its own code (`assign_forbidden`) |
| 13 | Line breaks are removed from the email subject; the link uses `taskRoute` |
| 14 | One transaction helper; unused fields removed; filter group label from copy; one "+ Add task" on the event overview; the highlight clears on the next action |

Not changed: 9 (a reason on Delayed cards needs a new field, and the design's "All events" chip is unclear; both left for a later pass), 11 (a link checked just before a simultaneous event delete can keep a stale event id; reads show it as no event), and an `Idempotency-Key` for creates (part of 8).

## Known gaps

- No paging past 500 tasks.
- Delayed tasks have no reason field yet.
