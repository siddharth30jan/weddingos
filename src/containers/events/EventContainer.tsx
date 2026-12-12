"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SCHEDULE_MAX, SCHEDULE_TITLE_MAX } from "@/lib/eventRules";
import { can, type Role } from "@/lib/permissions";
import { eventRoute, eventsWithNotice, newTaskRoute, routes, taskRoute } from "@/lib/routes";
import type { EventTasksProps } from "@/presentation/tasks/types";
import { tasksCopy } from "../tasks/tasksContent";
import { EventView } from "@/presentation/events/EventView";
import type { EventViewProps, Notice } from "@/presentation/events/types";
import { ApiError, NetworkError } from "@/services/api/errors";
import { eventsService, type WeddingEvent } from "@/services/events";
import { tasksService, type Task } from "@/services/tasks";
import { useFocusRequest } from "../auth/hooks";
import { usePageTitle } from "../auth/usePageTitle";
import { eventsCopy as c } from "./eventsContent";
import { useEventForm, valuesOf } from "./useEventForm";
import { validateSchedule, type EventValues, type ScheduleDraftRow } from "./validation";

type Tab = "overview" | "schedule" | "tasks";
const LATER_TABS = ["vendors", "guests", "budget", "live"] as const;

// Schedule rows get stable keys, so React keeps focus in the right input while rows are added or
// removed. Saved rows use their id (the same on the server and in the browser); new rows a counter.
let keySeq = 0;
const newKey = () => `new${++keySeq}`;
const draftOf = (e: WeddingEvent): ScheduleDraftRow[] =>
  e.schedule.map((s) => ({ key: s.id || newKey(), time: s.time, title: s.title }));
const rowsKey = (rows: { time: string; title: string }[]) => JSON.stringify(rows.map((r) => [r.time, r.title.trim()]));
const sameValues = (a: EventValues, b: EventValues) => JSON.stringify(a) === JSON.stringify(b);
const isConflict = (err: unknown) => err instanceof ApiError && err.code === "edited_elsewhere";

/**
 * One event: header with Edit (and Delete for admins), Overview and Schedule tabs.
 * Each draft (the edit form, the schedule) remembers the version it started from. A save refused
 * because someone else changed *another* part of the event is retried on the new version; one
 * refused because they changed the same part loads their version and says so.
 */
export function EventContainer({
  weddingId,
  role,
  tab: initialTab,
  initial,
  initialTasks,
}: {
  weddingId: string;
  role: Role;
  tab: Tab;
  initial: WeddingEvent;
  initialTasks: { tasks: Task[] };
}) {
  const router = useRouter();
  const [event, setEvent] = useState(initial);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [editing, setEditing] = useState(false);
  const [editStart, setEditStart] = useState<{ version: string; values: EventValues } | null>(null);
  const [notice, setNotice] = useState<Omit<Notice, "dismissLabel" | "onDismiss">>();
  const [editFocusKey, setEditFocusKey] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFocusKey, setDeleteFocusKey] = useState(0);

  const [rows, setRows] = useState<ScheduleDraftRow[]>(() => draftOf(initial));
  const [scheduleBase, setScheduleBase] = useState(() => ({ version: initial.version, rows: rowsKey(initial.schedule) }));
  const [rowErrors, setRowErrors] = useState<Record<string, { time?: string; title?: string }>>({});
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleSaved, setScheduleSaved] = useState(false);
  const [scheduleProblem, setScheduleProblem] = useState<string>();
  const [scheduleFocus, focusSchedule] = useFocusRequest<string>();

  const dirty = rowsKey(rows) !== scheduleBase.rows;

  // Coming back to this page, the server sends the latest event. Take it only when it is newer
  // than what's on screen, and never over unsaved schedule rows.
  const [seed, setSeed] = useState(initial);
  if (initial !== seed) {
    setSeed(initial);
    if (initial.id !== event.id || initial.version !== event.version) {
      setEvent(initial);
      if (!dirty) {
        setRows(draftOf(initial));
        setScheduleBase({ version: initial.version, rows: rowsKey(initial.schedule) });
      }
    }
  }

  usePageTitle(event.name);

  const canEdit = can(role, "events", "edit");
  const canDelete = can(role, "events", "delete");
  const canEditTasks = can(role, "tasks", "edit");
  const canAddTasks = can(role, "tasks", "create");

  // The event's tasks (Tasks tab and the overview card). Ticking one marks it done.
  const [tasks, setTasks] = useState(initialTasks.tasks);
  const [taskSeed, setTaskSeed] = useState(initialTasks);
  const [togglingTask, setTogglingTask] = useState<string | null>(null);
  const [taskProblem, setTaskProblem] = useState<string>();
  if (initialTasks !== taskSeed) {
    setTaskSeed(initialTasks);
    setTasks(initialTasks.tasks);
  }

  async function toggleTask(id: string, done: boolean) {
    const task = tasks.find((x) => x.id === id);
    if (!task || togglingTask) return;
    setTogglingTask(id);
    setTaskProblem(undefined);
    const status = done ? "completed" : "pending";
    // Show the tick at once; put it back if the save fails.
    setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, status } : x)));
    const undo = () => setTasks((ts) => ts.map((x) => (x.id === id ? task : x)));
    try {
      let saved: Task;
      try {
        saved = (await tasksService.update(weddingId, id, { status, version: task.version })).task;
      } catch (err) {
        if (!(err instanceof ApiError && err.code === "edited_elsewhere")) throw err;
        const { task: fresh } = await tasksService.get(weddingId, id);
        if (fresh.status !== task.status) {
          // They changed the status itself (to Delayed, say): show theirs, don't overwrite it.
          setTasks((ts) => ts.map((x) => (x.id === id ? fresh : x)));
          setTaskProblem(tasksCopy.event.changed);
          return;
        }
        // Only another part changed; ticking it is still what was meant.
        saved = (await tasksService.update(weddingId, id, { status, version: fresh.version })).task;
      }
      setTasks((ts) => ts.map((x) => (x.id === id ? saved : x)));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setTasks((ts) => ts.filter((x) => x.id !== id));
        setTaskProblem(tasksCopy.errors.gone);
      } else if (err instanceof ApiError && err.status === 401) {
        router.replace(routes.signIn);
      } else {
        undo();
        setTaskProblem(err instanceof NetworkError ? tasksCopy.errors.offline : tasksCopy.errors.server);
      }
    } finally {
      setTogglingTask(null);
    }
  }

  const doneCount = tasks.filter((x) => x.status === "completed").length;
  const tc = tasksCopy.event;
  const eventTasks: EventTasksProps = {
    title: tc.title,
    summary: tc.summary(tasks.length - doneCount, doneCount),
    rows: tasks.map((x) => ({
      id: x.id,
      title: x.title,
      href: taskRoute(x.id),
      meta: [x.assignee?.name.split(/\s+/)[0], x.display.due].filter(Boolean).join(" · "),
      dueTone: x.display.dueTone,
      done: x.status === "completed",
    })),
    toggleLabel: tc.toggle,
    canToggle: canEditTasks,
    busy: togglingTask,
    problem: taskProblem,
    empty: tc.empty,
    add: canAddTasks ? { href: newTaskRoute(event.id), label: tc.add } : undefined,
    all: { href: routes.tasks, label: tc.all },
    onToggle: toggleTask,
  };

  /** Shows a newer copy of the event; a clean schedule draft follows it. */
  function adopt(fresh: WeddingEvent, scheduleIsClean = !dirty) {
    setEvent(fresh);
    if (scheduleIsClean) {
      setRows(draftOf(fresh));
      setScheduleBase({ version: fresh.version, rows: rowsKey(fresh.schedule) });
    }
  }

  function leave(kind: "deleted" | "gone", name: string) {
    router.replace(eventsWithNotice(kind, name));
    router.refresh();
  }

  /** The latest copy from the server; on 404 the event was deleted and we go back to the list. */
  async function latest(): Promise<WeddingEvent> {
    try {
      return (await eventsService.get(weddingId, event.id)).event;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) leave("gone", event.name);
      throw err;
    }
  }

  function selectTab(next: Tab) {
    setTab(next);
    // Change the address without a server round trip, so drafts survive switching tabs.
    window.history.replaceState(null, "", eventRoute(event.id, next === "overview" ? undefined : next));
  }

  const form = useEventForm({
    send: async (input) => {
      const start = editStart ?? { version: event.version, values: valuesOf(event) };
      let saved: WeddingEvent;
      try {
        saved = (await eventsService.update(weddingId, event.id, { ...input, version: start.version })).event;
      } catch (err) {
        if (!isConflict(err)) throw err;
        const fresh = await latest();
        if (!sameValues(valuesOf(fresh), start.values)) {
          // They changed what this form edits: show their version instead of overwriting it.
          adopt(fresh);
          setEditStart({ version: fresh.version, values: valuesOf(fresh) });
          form.setValues(valuesOf(fresh));
          throw err;
        }
        // Only another part changed (the schedule, say): save on top of it.
        saved = (await eventsService.update(weddingId, event.id, { ...input, version: fresh.version })).event;
      }
      adopt(saved);
      setNotice(c.notices.saved(saved.name));
    },
    onGone: () => leave("gone", event.name),
  });

  function openEdit() {
    form.reset(valuesOf(event));
    setEditStart({ version: event.version, values: valuesOf(event) });
    setNotice(undefined);
    setConfirmingDelete(false);
    setEditing(true);
    form.focus("name");
  }

  function closeEdit() {
    if (form.submitting || deleting) return;
    setEditing(false);
    setEditStart(null);
    setConfirmingDelete(false);
    form.reset();
    setEditFocusKey((k) => k + 1);
  }

  async function submitEdit() {
    if (await form.submit()) {
      setEditing(false);
      setEditStart(null);
      form.reset();
      setEditFocusKey((k) => k + 1);
    }
  }

  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    form.setProblem(undefined);
    try {
      await eventsService.remove(weddingId, event.id);
      leave("deleted", event.name);
    } catch (err) {
      setDeleting(false);
      if (err instanceof ApiError && err.status === 404) return leave("gone", event.name);
      if (err instanceof ApiError && err.status === 401) return router.replace(routes.signIn);
      form.setProblem(
        err instanceof ApiError && err.status === 429 ? c.errors.rateLimited : err instanceof NetworkError ? c.errors.offline : c.errors.server,
      );
      setConfirmingDelete(false);
      setDeleteFocusKey((k) => k + 1);
    }
  }

  function keepEvent() {
    setConfirmingDelete(false);
    setDeleteFocusKey((k) => k + 1);
  }

  // Schedule editing.
  function changeRow(key: string, field: "time" | "title", value: string) {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
    setRowErrors((e) => (e[key]?.[field] ? { ...e, [key]: { ...e[key], [field]: undefined } } : e));
    setScheduleSaved(false);
  }

  function addRow() {
    if (rows.length >= SCHEDULE_MAX) return;
    const key = newKey();
    setRows((rs) => [...rs, { key, time: "", title: "" }]);
    setScheduleSaved(false);
    focusSchedule(`sched-${key}-time`);
  }

  function removeRow(key: string) {
    const i = rows.findIndex((r) => r.key === key);
    const remaining = rows.filter((r) => r.key !== key);
    setRows(remaining);
    setScheduleSaved(false);
    const neighbour = remaining[Math.min(i, remaining.length - 1)];
    focusSchedule(neighbour ? `sched-${neighbour.key}-title` : "add");
  }

  function discardSchedule() {
    setRows(draftOf(event));
    setScheduleBase({ version: event.version, rows: rowsKey(event.schedule) });
    setRowErrors({});
    setScheduleProblem(undefined);
    focusSchedule("add");
  }

  async function saveSchedule() {
    if (savingSchedule || !dirty) return;
    const found = validateSchedule(rows);
    setRowErrors(found);
    const firstBad = rows.find((r) => found[r.key]);
    if (firstBad) return focusSchedule(`sched-${firstBad.key}-${found[firstBad.key].time ? "time" : "title"}`);

    setSavingSchedule(true);
    setScheduleProblem(undefined);
    const schedule = rows.map((r) => ({ time: r.time, title: r.title.trim() }));
    try {
      let saved: WeddingEvent;
      try {
        saved = (await eventsService.update(weddingId, event.id, { version: scheduleBase.version, schedule })).event;
      } catch (err) {
        if (!isConflict(err)) throw err;
        const fresh = await latest();
        if (rowsKey(fresh.schedule) !== scheduleBase.rows) {
          // Someone else changed the schedule: show theirs rather than overwrite it.
          adopt(fresh, true);
          setScheduleProblem(c.errors.scheduleChanged);
          return;
        }
        // Another part of the event changed; the schedule is as this draft started, so save on top.
        saved = (await eventsService.update(weddingId, event.id, { version: fresh.version, schedule })).event;
      }
      adopt(saved, true);
      setScheduleSaved(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        leave("gone", event.name);
      } else if (err instanceof ApiError && err.status === 401) {
        router.replace(routes.signIn);
      } else if (err instanceof ApiError && err.status === 422) {
        setScheduleProblem(typeof err.details?.schedule === "string" ? err.details.schedule : c.errors.server);
      } else if (err instanceof ApiError && err.status === 429) {
        setScheduleProblem(c.errors.rateLimited);
      } else {
        setScheduleProblem(err instanceof NetworkError ? c.errors.offline : c.errors.server);
      }
    } finally {
      setSavingSchedule(false);
    }
  }

  const t = c.event.tabs;
  const d = c.event.details;
  const s = c.schedule;
  const openSchedule = { label: "", onSelect: () => selectTab("schedule"), href: eventRoute(event.id, "schedule") };

  const props: EventViewProps = {
    breadcrumb: { parent: { href: routes.events, label: c.event.breadcrumb }, current: event.name },
    name: event.name,
    meta: [event.display.day, event.display.timeRange, event.venue.name].filter(Boolean).join(" · "),
    edit: canEdit ? { label: c.event.edit, onOpen: openEdit } : undefined,
    addTask: canAddTasks ? { href: newTaskRoute(event.id), label: `+ ${tc.add}` } : undefined,
    tasks: eventTasks,
    form: editing
      ? {
          title: c.form.editTitle(event.name),
          subtitle: c.form.zoneNote(event.display.zone),
          closeLabel: c.form.close,
          fields: form.fields,
          submit: { label: form.submitting ? c.form.saving : c.form.save, busy: form.submitting },
          cancelLabel: c.form.cancel,
          problem: form.problem,
          remove: canDelete
            ? {
                label: c.form.remove,
                question: c.form.removeQuestion(event.name),
                confirmLabel: deleting ? c.form.removing : c.form.removeConfirm,
                keepLabel: c.form.keep,
                confirming: confirmingDelete,
                busy: deleting,
                focusKey: deleteFocusKey,
                onAsk: () => setConfirmingDelete(true),
                onConfirm: confirmDelete,
                onKeep: keepEvent,
              }
            : undefined,
          busy: form.submitting || deleting,
          focusRequest: form.focusRequest,
          onChange: form.change,
          onSubmit: submitEdit,
          onClose: closeEdit,
        }
      : undefined,
    notice: notice ? { ...notice, dismissLabel: c.notices.dismiss, onDismiss: () => setNotice(undefined) } : undefined,
    editFocusKey,
    tabs: {
      label: t.label,
      soonLabel: t.soon,
      items: [
        { key: "overview", label: t.overview, href: eventRoute(event.id), current: tab === "overview", onSelect: () => selectTab("overview") },
        { key: "schedule", label: t.schedule, href: eventRoute(event.id, "schedule"), current: tab === "schedule", onSelect: () => selectTab("schedule") },
        { key: "tasks", label: t.tasks, href: eventRoute(event.id, "tasks"), current: tab === "tasks", onSelect: () => selectTab("tasks") },
        ...LATER_TABS.map((key) => ({ key, label: t[key], current: false })),
      ],
    },
    tab,
    overview: {
      schedule: {
        title: c.event.scheduleCard.title,
        editLink: canEdit && event.schedule.length ? { ...openSchedule, label: c.event.scheduleCard.edit } : undefined,
        rows: event.schedule.map((r) => ({ id: r.id, time: r.label, title: r.title })),
        empty: c.event.scheduleCard.empty,
        emptyLink: canEdit ? { ...openSchedule, label: c.event.scheduleCard.emptyLink } : undefined,
      },
      details: {
        title: d.title,
        rows: [
          { label: d.when, value: `${event.display.day} · ${event.display.timeRange} (${event.display.zone})` },
          { label: d.where, value: event.venue.name || d.notSet },
          ...(event.venue.address ? [{ label: d.address, value: event.venue.address }] : []),
          ...(event.description ? [{ label: d.about, value: event.description }] : []),
        ],
      },
      later: c.event.later,
    },
    schedule: {
      title: s.title,
      lead: canEdit ? s.lead(event.display.zone) : s.readOnlyLead(event.display.zone),
      rows: rows.map((r) => ({ key: r.key, time: r.time, title: r.title, timeError: rowErrors[r.key]?.time, titleError: rowErrors[r.key]?.title })),
      titleMax: SCHEDULE_TITLE_MAX,
      labels: {
        time: s.time,
        title: s.titleLabel,
        titlePlaceholder: s.titlePlaceholder,
        remove: s.remove,
        add: s.add,
        save: s.save,
        saving: s.saving,
        discard: s.discard,
        empty: s.empty,
        saved: s.saved,
      },
      canEdit,
      dirty,
      busy: savingSchedule,
      saved: scheduleSaved,
      limitReached: rows.length >= SCHEDULE_MAX,
      problem: scheduleProblem ?? (rows.length >= SCHEDULE_MAX ? s.limit : undefined),
      focusRequest: scheduleFocus,
      onChange: changeRow,
      onAdd: addRow,
      onRemove: removeRow,
      onSave: saveSchedule,
      onDiscard: discardSchedule,
    },
  };

  return <EventView {...props} />;
}
