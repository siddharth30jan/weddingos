/** Copy for Tasks, the event page's Tasks tab and the overview card (PRD 6; design: "Tasks"). */
import { MAX_TASKS, PRIORITY_LABEL, STATUS_LABEL, TASK_DESCRIPTION_MAX, TASK_TITLE_MAX } from "@/lib/taskRules";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const tasksCopy = {
  title: "Tasks",
  subtitle: (total: number, done: number) => (total ? `${plural(total, "task")} · ${done} done` : "Everything that needs doing, and who's on it."),
  overdue: (n: number) => (n ? `${n} overdue` : undefined),
  newTask: "New task",
  open: (title: string) => `Open ${title}`,
  empty: {
    title: "No tasks yet",
    body: "Add what needs doing (book the DJ, confirm the caterer, order the invitations) and link each to its event. Everyone planning sees the board.",
  },
  noMatches: "No tasks match these filters.",
  columns: {
    pending: { title: STATUS_LABEL.pending, empty: "Nothing waiting." },
    in_progress: { title: STATUS_LABEL.in_progress, empty: "Nothing under way." },
    delayed: { title: STATUS_LABEL.delayed, empty: "Nothing delayed." },
    completed: { title: STATUS_LABEL.completed, empty: "Nothing done yet." },
  },
  completedShown: 5,
  showAll: (n: number) => `Show all ${n}`,
  showFewer: "Show fewer",

  fieldNames: {
    title: "the title",
    description: "the notes",
    eventId: "the event",
    assigneeId: "who it's assigned to",
    priority: "the priority",
    deadline: "the deadline",
    status: "the status",
  },

  filters: {
    label: "Filter tasks",
    event: "Filter by event",
    allEvents: "All events",
    noEvent: "Not for an event",
    assignee: "Filter by assignee",
    anyone: "Anyone",
    nobody: "Unassigned",
    mine: "Assigned to me",
    overdue: "Overdue only",
    clear: "Clear filters",
  },

  panel: {
    newTitle: "Add a task",
    close: "Close",
    title: { label: "What needs doing", placeholder: "Confirm mehendi artist" },
    description: { label: "Notes", optional: "optional", placeholder: "Phone numbers, links, what was agreed…" },
    event: { label: "Event", none: "Not for one event" },
    assignee: {
      label: "Assigned to",
      nobody: "Nobody yet",
      membersNote: (admins: string) => `Only ${admins} can assign tasks.`,
    },
    priority: { label: "Priority" },
    deadline: { label: "Deadline", optional: "optional", hint: "Shown as overdue after this day." },
    status: { label: "Status" },
    history: "History",
    add: "Add task",
    adding: "Adding…",
    save: "Save changes",
    saving: "Saving…",
    cancel: "Cancel",
    remove: "Delete task",
    removeQuestion: "Delete this task? This can't be undone.",
    removeConfirm: "Delete",
    removing: "Deleting…",
    keep: "Keep it",
  },
  statusOptions: (Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((value) => ({ value, label: STATUS_LABEL[value] })),
  priorityOptions: (Object.keys(PRIORITY_LABEL) as (keyof typeof PRIORITY_LABEL)[]).map((value) => ({ value, label: PRIORITY_LABEL[value] })),

  errors: {
    title: { missing: "Enter what needs doing", long: `Use ${TASK_TITLE_MAX} characters or fewer` },
    description: { long: `Use ${TASK_DESCRIPTION_MAX} characters or fewer` },
    deadline: { invalid: "Enter a real date" },
    offline: "You're offline. Check your connection and try again.",
    server: "Something went wrong on our side. Please try again.",
    rateLimited: "Too many changes to tasks today. Try again tomorrow.",
    tooMany: `A wedding can have up to ${MAX_TASKS} tasks. Delete finished ones to add more.`,
    editedElsewhere: "Someone else just changed this task. We've loaded their version; make your change again.",
    forbidden: "Only the bride and groom can assign tasks.",
    gone: "That task was deleted by someone else.",
    missing: "That task isn't here. It may have been deleted, or it belongs to your other wedding (switch wedding from the sidebar).",
    unsaved: "Save or cancel this task first.",
    clashed: (fields: string) => `Someone else just changed ${fields}. We've shown their version of that and kept your other changes; check it and save again.`,
    noAccess: "You can't do that in this wedding any more. Reload the page.",
  },

  notices: {
    added: (title: string) => ({ title: "Task added.", body: `"${title}" is on the board.` }),
    saved: (title: string) => ({ title: "Saved.", body: `"${title}" is up to date.` }),
    deleted: (title: string) => ({ title: "Task deleted.", body: `"${title}" is gone.` }),
    emailed: (name: string) => ` We've emailed ${name}.`,
    notEmailed: (name: string) => ` We couldn't email ${name}; let them know.`,
    dismiss: "Dismiss",
  },

  event: {
    title: "Tasks",
    summary: (open: number, done: number) => `${open} open · ${done} done`,
    toggle: (title: string, done: boolean) => (done ? `Mark "${title}" not done` : `Mark "${title}" done`),
    changed: "Someone else just changed that task, so we've shown their version.",
    empty: "No tasks for this event yet.",
    add: "Add task",
    all: "See all tasks",
  },

  overview: {
    title: "Needs attention",
    link: "All tasks",
    empty: "Nothing with a deadline is waiting.",
    emptyLink: "Add a task",
  },
};
