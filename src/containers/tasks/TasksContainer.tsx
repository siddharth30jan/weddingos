"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TASK_DESCRIPTION_MAX, TASK_TITLE_MAX, type TaskStatus } from "@/lib/taskRules";
import { routes } from "@/lib/routes";
import { TasksView } from "@/presentation/tasks/TasksView";
import type { TaskCardData, TaskColumn, TaskPanelProps, TasksViewProps, Tint } from "@/presentation/tasks/types";
import { ApiError, NetworkError } from "@/services/api/errors";
import { tasksService, type Task, type TaskInput, type TasksList } from "@/services/tasks";
import { useFocusRequest } from "../auth/hooks";
import { tasksCopy as c } from "./tasksContent";
import { validateTask, type TaskErrors, type TaskValues } from "./validation";

type Panel = { mode: "new" } | { mode: "edit"; task: Task; start: { version: string; values: TaskValues } };
type Field = keyof TaskValues;

const COLUMNS: { key: TaskStatus; tone: TaskColumn["tone"] }[] = [
  { key: "pending", tone: "sand" },
  { key: "in_progress", tone: "sage" },
  { key: "delayed", tone: "blush" },
  { key: "completed", tone: "gold" },
];
const TINTS: Tint[] = ["blush", "olive", "gold", "sage", "terracotta"];
const FIELD_ORDER: Field[] = ["title", "status", "eventId", "assigneeId", "priority", "deadline", "description"];

const blank = (eventId = ""): TaskValues => ({
  title: "",
  description: "",
  eventId,
  assigneeId: "",
  priority: "medium",
  deadline: "",
  status: "pending",
});
const valuesOf = (t: Task): TaskValues => ({
  title: t.title,
  description: t.description,
  eventId: t.event?.id ?? "",
  assigneeId: t.assignee?.id ?? "",
  priority: t.priority,
  deadline: t.deadline ?? "",
  status: t.status,
});
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/** The Tasks board: filters, columns, and the panel for adding and editing a task. */
export function TasksContainer({
  weddingId,
  viewerId,
  canAssign,
  canDelete,
  admins,
  initial,
  openTask,
  missingTask,
  newTask,
}: {
  weddingId: string;
  viewerId: string;
  canAssign: boolean;
  canDelete: boolean;
  /** "Sunaina and Siddharth", for the note members see by the assignee field. */
  admins: string;
  initial: TasksList;
  /** From `?task=`: open this task's panel on arrival. */
  openTask: Task | null;
  /** `?task=` named a task that isn't in this wedding (deleted, or in another of their weddings). */
  missingTask: boolean;
  /** From `?new=1&event=`: open a new task, for this event when it's set. */
  newTask: { eventId: string } | null;
}) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [filters, setFilters] = useState({ event: "all", assignee: "all", mine: false, overdue: false });
  const [showAllDone, setShowAllDone] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(() =>
    openTask ? { mode: "edit", task: openTask, start: { version: openTask.version, values: valuesOf(openTask) } } : newTask ? { mode: "new" } : null,
  );
  const [values, setValues] = useState<TaskValues>(() => (openTask ? valuesOf(openTask) : blank(newTask?.eventId)));
  const [errors, setErrors] = useState<TaskErrors>({});
  const [problem, setProblem] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFocusKey, setDeleteFocusKey] = useState(0);
  const [notice, setNotice] = useState<{ tone: "success" | "warning"; title: string; body: string }>();
  const [error, setError] = useState<string | undefined>(() => (missingTask ? c.errors.missing : undefined));
  // The card a closed panel came from, so focus goes back to it (not to "+ New task").
  const [returnFocus, setReturnFocus] = useState<{ key: number; cardId: string | null }>({ key: 0, cardId: null });
  const [highlight, setHighlight] = useState<string | null>(null);
  const [createFocusKey, setCreateFocusKey] = useState(0);
  const [focusRequest, focus] = useFocusRequest<Field>();
  const [opening, setOpening] = useState<string | null>(null);
  // Coming back to this page, the server sends the latest board.
  const [seed, setSeed] = useState(initial);
  if (initial !== seed) {
    setSeed(initial);
    setData(initial);
  }

  const people = data.options.people;
  const tintOf = (id: string) => TINTS[Math.max(0, people.findIndex((p) => p.id === id)) % TINTS.length];

  // Unsaved typing in the open panel (a new task counts once it has a title or notes).
  const dirty =
    panel?.mode === "edit"
      ? JSON.stringify(values) !== JSON.stringify(panel.start.values)
      : panel?.mode === "new" && Boolean(values.title.trim() || values.description.trim());
  const focusBack = (cardId: string | null) => setReturnFocus((r) => ({ key: r.key + 1, cardId }));

  /** Drops `?task=` / `?new=` from the address once the panel they opened is closed. */
  const cleanAddress = () => {
    if (window.location.search) window.history.replaceState(null, "", routes.tasks);
  };

  async function refresh() {
    try {
      setData(await tasksService.list(weddingId));
    } catch {
      router.refresh();
    }
  }

  function apiProblem(err: unknown): string {
    if (err instanceof ApiError && err.status === 429) return c.errors.rateLimited;
    if (err instanceof ApiError && err.code === "too_many_tasks") return c.errors.tooMany;
    if (err instanceof ApiError && err.code === "assign_forbidden") return c.errors.forbidden;
    if (err instanceof ApiError && err.code === "edited_elsewhere") return c.errors.editedElsewhere;
    if (err instanceof ApiError && err.status === 403) return c.errors.noAccess;
    return err instanceof NetworkError ? c.errors.offline : c.errors.server;
  }

  function openNew() {
    if (dirty) return setProblem(c.errors.unsaved);
    setHighlight(null);
    setPanel({ mode: "new" });
    setValues(blank(filters.event !== "all" && filters.event !== "none" ? filters.event : ""));
    setErrors({});
    setProblem(undefined);
    setNotice(undefined);
    setConfirming(false);
    focus("title");
  }

  async function openCard(id: string) {
    if (opening) return;
    // Don't throw away what someone is typing in the open panel.
    if (dirty) return setProblem(c.errors.unsaved);
    setHighlight(null);
    setOpening(id);
    setError(undefined);
    try {
      const { task } = await tasksService.get(weddingId, id);
      setPanel({ mode: "edit", task, start: { version: task.version, values: valuesOf(task) } });
      setValues(valuesOf(task));
      setErrors({});
      setProblem(undefined);
      setNotice(undefined);
      setConfirming(false);
      focus("title");
      window.history.replaceState(null, "", `${routes.tasks}?task=${encodeURIComponent(id)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError(c.errors.gone);
        await refresh();
      } else if (err instanceof ApiError && err.status === 401) router.replace(routes.signIn);
      else setError(apiProblem(err));
    } finally {
      setOpening(null);
    }
  }

  function close() {
    if (submitting || deleting) return;
    const from = panel?.mode === "edit" ? panel.task.id : null;
    setPanel(null);
    setErrors({});
    setProblem(undefined);
    setConfirming(false);
    cleanAddress();
    if (from) focusBack(from);
    else setCreateFocusKey((k) => k + 1);
  }

  function change(field: Field, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));
  }

  /** Only what changed, so a save doesn't overwrite fields someone else just edited. */
  function diff(from: TaskValues, to: TaskValues): Partial<TaskInput> {
    const out: Partial<TaskInput> = {};
    if (to.title.trim() !== from.title) out.title = to.title.trim();
    if (to.description.trim() !== from.description) out.description = to.description.trim();
    if (to.eventId !== from.eventId) out.eventId = to.eventId || null;
    if (to.assigneeId !== from.assigneeId) out.assigneeId = to.assigneeId || null;
    if (to.priority !== from.priority) out.priority = to.priority as TaskInput["priority"];
    if (to.deadline !== from.deadline) out.deadline = to.deadline || null;
    if (to.status !== from.status) out.status = to.status as TaskInput["status"];
    return out;
  }

  function emailNote(task: Task, emailSent: boolean | undefined) {
    if (emailSent === undefined || !task.assignee) return "";
    return emailSent ? c.notices.emailed(firstName(task.assignee.name)) : c.notices.notEmailed(firstName(task.assignee.name));
  }

  async function submit() {
    if (submitting || !panel) return;
    const found = validateTask(values);
    setErrors(found);
    const bad = FIELD_ORDER.find((f) => found[f]);
    if (bad) return focus(bad);

    setSubmitting(true);
    setProblem(undefined);
    try {
      let saved: { task: Task; emailSent?: boolean };
      if (panel.mode === "new") {
        saved = await tasksService.create(weddingId, {
          title: values.title.trim(),
          description: values.description.trim(),
          eventId: values.eventId || null,
          ...(canAssign && values.assigneeId ? { assigneeId: values.assigneeId } : {}),
          priority: values.priority as TaskInput["priority"],
          status: values.status as TaskInput["status"],
          deadline: values.deadline || null,
        });
      } else {
        const changes = diff(panel.start.values, values);
        try {
          saved = await tasksService.update(weddingId, panel.task.id, { ...changes, version: panel.start.version });
        } catch (err) {
          if (!(err instanceof ApiError && err.code === "edited_elsewhere")) throw err;
          const { task: fresh } = await tasksService.get(weddingId, panel.task.id);
          const theirs = valuesOf(fresh);
          // Fields both people changed: theirs wins and is shown; everything else of yours is kept.
          const clashes = (Object.keys(changes) as Field[]).filter((k) => theirs[k] !== panel.start.values[k]);
          if (clashes.length) {
            const kept = { ...theirs };
            for (const k of Object.keys(changes) as Field[]) if (!clashes.includes(k)) kept[k] = values[k];
            setPanel({ mode: "edit", task: fresh, start: { version: fresh.version, values: theirs } });
            setValues(kept);
            setProblem(c.errors.clashed(clashes.map((k) => c.fieldNames[k]).join(", ")));
            return;
          }
          saved = await tasksService.update(weddingId, panel.task.id, { ...changes, version: fresh.version });
        }
      }
      await refresh();
      const base = panel.mode === "new" ? c.notices.added(saved.task.title) : c.notices.saved(saved.task.title);
      const note = emailNote(saved.task, saved.emailSent);
      setNotice({ tone: saved.emailSent === false ? "warning" : "success", title: base.title, body: base.body + note });
      setHighlight(saved.task.id);
      setPanel(null);
      cleanAddress();
      focusBack(saved.task.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422 && err.details) {
        const next: TaskErrors = {};
        for (const [k, v] of Object.entries(err.details)) if (k in values && typeof v === "string") next[k as Field] = v;
        setErrors(next);
        const first = FIELD_ORDER.find((f) => next[f]);
        if (first) focus(first);
        else setProblem(c.errors.server);
      } else if (err instanceof ApiError && err.status === 401) {
        router.replace(routes.signIn);
      } else if (err instanceof ApiError && err.status === 404) {
        setPanel(null);
        cleanAddress();
        setError(c.errors.gone);
        await refresh();
      } else {
        setProblem(apiProblem(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (deleting || panel?.mode !== "edit") return;
    setDeleting(true);
    try {
      await tasksService.remove(weddingId, panel.task.id);
      await refresh();
      setNotice({ tone: "success", ...c.notices.deleted(panel.task.title) });
      setPanel(null);
      cleanAddress();
      setCreateFocusKey((k) => k + 1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setPanel(null);
        cleanAddress();
        setError(c.errors.gone);
        await refresh();
      } else {
        setProblem(apiProblem(err));
        setDeleteFocusKey((k) => k + 1);
      }
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  }

  // Filters.
  const visible = data.tasks.filter(
    (t) =>
      (filters.event === "all" || (filters.event === "none" ? !t.event : t.event?.id === filters.event)) &&
      (filters.assignee === "all" || (filters.assignee === "none" ? !t.assignee : t.assignee?.id === filters.assignee)) &&
      (!filters.mine || t.assignee?.id === viewerId) &&
      (!filters.overdue || t.display.overdue),
  );
  const filtered = filters.event !== "all" || filters.assignee !== "all" || filters.mine || filters.overdue;

  const card = (t: Task): TaskCardData => ({
    id: t.id,
    title: t.title,
    openLabel: c.open(t.title),
    loading: opening === t.id,
    event: t.event?.name,
    priority: t.priority === "high" || t.priority === "urgent" ? { label: c.priorityOptions.find((p) => p.value === t.priority)!.label, strong: t.priority === "urgent" || t.display.overdue } : undefined,
    due: { label: t.display.due, tone: t.display.dueTone },
    assignee: t.assignee ? { initial: (t.assignee.name.trim()[0] ?? "?").toUpperCase(), name: t.assignee.name, tint: tintOf(t.assignee.id) } : undefined,
    done: t.status === "completed",
    highlight: t.id === highlight,
  });

  const columns: TaskColumn[] = COLUMNS.map(({ key, tone }) => {
    const all = visible.filter((t) => t.status === key);
    const limit = key === "completed" && !showAllDone ? c.completedShown : Infinity;
    return {
      key,
      title: c.columns[key].title,
      count: all.length,
      tone,
      cards: all.slice(0, limit).map(card),
      empty: c.columns[key].empty,
      more:
        key === "completed" && all.length > c.completedShown
          ? { label: showAllDone ? c.showFewer : c.showAll(all.length), onClick: () => setShowAllDone((v) => !v) }
          : undefined,
    };
  });

  const p = c.panel;
  const panelProps: TaskPanelProps | undefined = panel
    ? {
        title: panel.mode === "new" ? p.newTitle : panel.task.title,
        closeLabel: p.close,
        problem,
        fields: {
          title: { label: p.title.label, value: values.title, placeholder: p.title.placeholder, max: TASK_TITLE_MAX, error: errors.title },
          description: {
            label: p.description.label,
            optional: p.description.optional,
            value: values.description,
            placeholder: p.description.placeholder,
            max: TASK_DESCRIPTION_MAX,
            error: errors.description,
          },
          eventId: {
            label: p.event.label,
            value: values.eventId,
            options: [{ value: "", label: p.event.none }, ...data.options.events.map((e) => ({ value: e.id, label: e.name }))],
            error: errors.eventId,
          },
          assigneeId: {
            label: p.assignee.label,
            value: values.assigneeId,
            options: [
              { value: "", label: p.assignee.nobody },
              ...people.map((u) => ({ value: u.id, label: u.id === viewerId ? `${u.name} (you)` : u.name })),
            ],
            error: errors.assigneeId,
            readOnlyNote: canAssign ? undefined : p.assignee.membersNote(admins),
          },
          priority: { label: p.priority.label, value: values.priority, options: c.priorityOptions },
          deadline: { label: p.deadline.label, optional: p.deadline.optional, value: values.deadline, hint: p.deadline.hint, error: errors.deadline },
          status: { label: p.status.label, value: values.status, options: c.statusOptions },
        },
        history: panel.mode === "edit" && panel.task.history ? { title: p.history, items: panel.task.history } : undefined,
        submit: {
          label: submitting ? (panel.mode === "new" ? p.adding : p.saving) : panel.mode === "new" ? p.add : p.save,
          busy: submitting,
        },
        cancelLabel: p.cancel,
        remove:
          panel.mode === "edit" && canDelete
            ? {
                label: p.remove,
                question: p.removeQuestion,
                confirmLabel: deleting ? p.removing : p.removeConfirm,
                keepLabel: p.keep,
                confirming,
                busy: deleting,
                focusKey: deleteFocusKey,
                onAsk: () => setConfirming(true),
                onConfirm: confirmDelete,
                onKeep: () => {
                  setConfirming(false);
                  setDeleteFocusKey((k) => k + 1);
                },
              }
            : undefined,
        busy: submitting || deleting,
        focusRequest,
        onChange: change,
        onSubmit: submit,
        onClose: close,
      }
    : undefined;

  const f = c.filters;
  const props: TasksViewProps = {
    title: c.title,
    subtitle: { text: c.subtitle(data.summary.total, data.summary.done), overdue: c.overdue(data.summary.overdue) },
    create: { label: c.newTask, onOpen: openNew },
    createFocusKey,
    cardFocus: returnFocus.cardId ? { key: returnFocus.key, id: returnFocus.cardId } : undefined,
    filters: {
      label: f.label,
      event: {
        label: f.event,
        value: filters.event,
        options: [{ value: "all", label: f.allEvents }, ...data.options.events.map((e) => ({ value: e.id, label: e.name })), { value: "none", label: f.noEvent }],
        onChange: (v) => setFilters((x) => ({ ...x, event: v })),
      },
      assignee: {
        label: f.assignee,
        value: filters.assignee,
        options: [{ value: "all", label: f.anyone }, ...people.map((u) => ({ value: u.id, label: u.name })), { value: "none", label: f.nobody }],
        onChange: (v) => setFilters((x) => ({ ...x, assignee: v })),
      },
      mine: { label: f.mine, pressed: filters.mine, onToggle: () => setFilters((x) => ({ ...x, mine: !x.mine })) },
      overdue: { label: f.overdue, pressed: filters.overdue, onToggle: () => setFilters((x) => ({ ...x, overdue: !x.overdue })) },
      clear: filtered ? { label: f.clear, onClick: () => setFilters({ event: "all", assignee: "all", mine: false, overdue: false }) } : undefined,
    },
    panel: panelProps,
    notice: notice ? { ...notice, dismissLabel: c.notices.dismiss, onDismiss: () => setNotice(undefined) } : undefined,
    error,
    columns,
    onOpenCard: openCard,
    empty: data.summary.total === 0 && !panel ? c.empty : undefined,
    noMatches: filtered && visible.length === 0 ? c.noMatches : undefined,
  };

  return <TasksView {...props} />;
}
