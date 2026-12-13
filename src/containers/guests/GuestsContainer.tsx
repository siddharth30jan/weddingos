"use client";

/**
 * Guests & invitations (PRD 7 and 9.4): the guest list with per-event headcounts, filters and
 * search, the RSVP deadline, and a panel to add a household or open one (its people, their answers
 * and the family's private link). Every count comes from the server.
 */
import { useEffect, useState } from "react";
import { GUEST_NAME_MAX, HOUSEHOLD_NAME_MAX, HOUSEHOLD_NOTES_MAX, MAX_GUESTS_PER_HOUSEHOLD } from "@/lib/guestRules";
import { routes } from "@/lib/routes";
import { ApiError, NetworkError } from "@/services/api/errors";
import { guestsService, type GuestsList, type HouseholdDetail, type InvitationSend, type ListFilters, type RsvpStatus } from "@/services/guests";
import { GuestsView } from "@/presentation/guests/GuestsView";
import type { HouseholdPanelProps, Tone } from "@/presentation/guests/types";
import type { Notice } from "@/presentation/events/types";
import { guestsContent as c } from "./guestsContent";
import { FIELD_ORDER, validateHousehold, type HouseholdFormValues } from "./validation";

const TONE: Record<RsvpStatus, Tone> = { not_responded: "blush", responded: "sage", declined: "sand" };
const EMPTY: HouseholdFormValues = { displayName: "", primaryGuestName: "", email: "", phone: "", notes: "", invitedEventIds: [] };

/** Newest list request; older answers that arrive late are ignored. */
let latestRequest = 0;
/** The filters in use right now, for the search timer (which would otherwise see old ones). */
let latestFilters: ListFilters = {};

type Errors = Partial<Record<keyof HouseholdFormValues, string>>;
type Panel =
  | { mode: "new"; values: HouseholdFormValues; errors: Errors }
  | {
      mode: "open";
      household: HouseholdDetail;
      values: HouseholdFormValues;
      errors: Errors;
      link?: string | null;
      copied?: "ok" | "failed";
      confirm?: "rotate" | "remove";
      addName: string;
      addError?: string;
    };

/** Whether the open panel has edits that haven't been saved. */
function unsaved(panel: Panel): boolean {
  const v = panel.values;
  if (panel.mode === "new") return Boolean(v.displayName.trim() || v.primaryGuestName.trim() || v.email.trim() || v.phone.trim() || v.notes.trim());
  const h = panel.household;
  return (
    v.displayName.trim() !== h.displayName ||
    v.email.trim().toLowerCase() !== h.email ||
    v.phone.trim() !== h.phone ||
    v.notes.trim() !== h.notes ||
    v.invitedEventIds.slice().sort().join() !== h.invitedEventIds.slice().sort().join() ||
    Boolean(panel.addName.trim())
  );
}

/** Why an invitation email didn't go out, in words for the notice. */
function notSentReason(result: InvitationSend): string {
  if (result.sent) return "";
  if (result.reason === "daily_limit") return c.errors.dailyLimit;
  if (result.reason === "link_unreadable") return c.errors.linkUnreadable;
  if (result.reason === "no_email") return c.errors.noEmail;
  return c.errors.sendFailed;
}

const valuesOf = (h: HouseholdDetail): HouseholdFormValues => ({
  displayName: h.displayName,
  primaryGuestName: "",
  email: h.email,
  phone: h.phone,
  notes: h.notes,
  invitedEventIds: h.invitedEventIds,
});

function messageFor(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 429) return c.errors.rateLimited;
    if (err.code === "too_many_households") return c.errors.tooMany;
    if (err.status === 409 || err.status === 422 || err.code === "reminder_owner_only") return err.message;
    return c.errors.generic;
  }
  return err instanceof NetworkError ? c.errors.offline : c.errors.generic;
}

export function GuestsContainer({
  weddingId,
  initial,
  openHousehold,
  missingHousehold,
  canDelete,
  canExport,
  canSetDeadline,
  today,
  weddingStart,
}: {
  weddingId: string;
  initial: GuestsList;
  openHousehold: HouseholdDetail | null;
  missingHousehold: boolean;
  canDelete: boolean;
  canExport: boolean;
  canSetDeadline: boolean;
  /** "2026-12-12" in the wedding's time zone, the earliest deadline allowed. */
  today: string;
  weddingStart: string;
}) {
  const [list, setList] = useState(initial);
  // A fresh page starts with no filters (the module copy below is reset with it).
  const [filters, setFilters] = useState<ListFilters>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [moreBusy, setMoreBusy] = useState(false);
  const [listProblem, setListProblem] = useState<string>();
  const [panel, setPanel] = useState<Panel | null>(() =>
    openHousehold ? { mode: "open", household: openHousehold, values: valuesOf(openHousehold), errors: {}, addName: "" } : null,
  );
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | undefined>(missingHousehold ? c.errors.missingHousehold : undefined);
  const [notice, setNotice] = useState<{ title: string; body: string }>();
  const [focus, setFocus] = useState<{ key: string; name: string }>();
  const [createFocusKey, setCreateFocusKey] = useState<string>();
  const [rowFocus, setRowFocus] = useState<{ key: string; id: string }>();
  const [loadingRow, setLoadingRow] = useState<string>();
  const [deadline, setDeadline] = useState(initial.rsvpDeadline ?? "");
  const [deadlineError, setDeadlineError] = useState<string>();
  const [deadlineBusy, setDeadlineBusy] = useState(false);
  const [seed, setSeed] = useState(initial);

  // A fresh server render (router.refresh, navigating back) brings new data.
  if (initial !== seed) {
    setSeed(initial);
    setList(initial);
    setDeadline(initial.rsvpDeadline ?? "");
  }

  async function load(next: ListFilters) {
    const mine = ++latestRequest;
    setLoading(true);
    try {
      const data = await guestsService.list(weddingId, { ...next, page: 1 });
      if (mine !== latestRequest) return;
      setList(data);
      setListProblem(undefined);
    } catch {
      if (mine === latestRequest) setListProblem(c.errors.list);
    } finally {
      if (mine === latestRequest) setLoading(false);
    }
  }

  const applyFilters = (next: ListFilters) => {
    latestFilters = next;
    setFilters(next);
    void load(next);
  };

  // The module copies belong to this page only: start clean next time it opens.
  useEffect(
    () => () => {
      latestFilters = {};
    },
    [],
  );

  // Search waits until typing pauses, then applies to whatever other filters are set by then.
  useEffect(() => {
    const t = setTimeout(() => {
      const wanted = search.trim() || undefined;
      if (latestFilters.search !== wanted) applyFilters({ ...latestFilters, search: wanted });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const setUrl = (householdId?: string) =>
    window.history.replaceState(null, "", householdId ? `${routes.guests}?${new URLSearchParams({ household: householdId })}` : routes.guests);

  const close = (focusRow?: string) => {
    setPanel(null);
    setProblem(undefined);
    setUrl();
    if (focusRow) setRowFocus({ key: `row-${Date.now()}`, id: focusRow });
    else setCreateFocusKey(`create-${Date.now()}`);
  };

  const openNew = () => {
    setPanel({ mode: "new", values: { ...EMPTY, invitedEventIds: list.events.map((e) => e.id) }, errors: {} });
    setProblem(undefined);
    setNotice(undefined);
    setFocus({ key: `new-${Date.now()}`, name: "displayName" });
  };

  async function open(id: string) {
    if (panel && unsaved(panel)) {
      setProblem(c.errors.unsaved);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setFocus({ key: `unsaved-${Date.now()}`, name: "displayName" });
      return;
    }
    setLoadingRow(id);
    setNotice(undefined);
    try {
      const { household } = await guestsService.get(weddingId, id);
      setPanel({ mode: "open", household, values: valuesOf(household), errors: {}, addName: "" });
      setProblem(undefined);
      setUrl(id);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setFocus({ key: `open-${Date.now()}`, name: "displayName" });
    } catch (err) {
      setListProblem(err instanceof ApiError && err.status === 404 ? c.errors.missingHousehold : c.errors.open);
      if (err instanceof ApiError && err.status === 404) void load(filters);
    } finally {
      setLoadingRow(undefined);
    }
  }

  /** Runs a change to the open household, then shows the household and list as they now are. */
  async function change(work: (h: HouseholdDetail) => Promise<{ household: HouseholdDetail; link?: string }>, after?: (h: HouseholdDetail) => Partial<Panel & { mode: "open" }>) {
    if (!panel || panel.mode !== "open" || busy) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const { household, link } = await work(panel.household);
      const extra = after?.(household) ?? {};
      setPanel((p) =>
        p && p.mode === "open"
          ? { ...p, household, values: unsaved(p) ? p.values : valuesOf(household), errors: {}, confirm: undefined, ...(link !== undefined ? { link, copied: undefined } : {}), ...extra }
          : p,
      );
      void load(filters);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404 && err.code === "not_found") {
        setPanel(null);
        setUrl();
        setListProblem(c.errors.gone);
        void load(filters);
      } else if (err instanceof ApiError && err.code === "edited_elsewhere") {
        try {
          const { household } = await guestsService.get(weddingId, panel.household.id);
          // Show the latest household, but keep what was typed in the details form.
          setPanel((p) => (p && p.mode === "open" ? { ...p, household, confirm: undefined } : p));
        } catch {
          /* keep what is shown */
        }
        setProblem(c.errors.editedElsewhere);
      } else {
        setProblem(messageFor(err));
        if (err instanceof ApiError && err.status === 422 && err.details) {
          const errors: Errors = {};
          for (const [k, v] of Object.entries(err.details)) if (typeof v === "string") errors[k as keyof HouseholdFormValues] = v;
          setPanel((p) => (p ? { ...p, errors } : p));
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitForm() {
    if (!panel || busy) return;
    const errors = validateHousehold(panel.values, panel.mode === "new");
    if (Object.keys(errors).length) {
      setPanel({ ...panel, errors });
      setProblem(c.errors.fix);
      setFocus({ key: `fix-${Date.now()}`, name: FIELD_ORDER.find((f) => errors[f])! });
      return;
    }
    const v = panel.values;
    if (panel.mode === "open") {
      const h = panel.household;
      const input: Parameters<typeof guestsService.update>[2] = { version: h.version };
      if (v.displayName.trim() !== h.displayName) input.displayName = v.displayName.trim();
      if (v.email.trim().toLowerCase() !== h.email) input.email = v.email.trim();
      if (v.phone.trim() !== h.phone) input.phone = v.phone.trim();
      if (v.notes.trim() !== h.notes) input.notes = v.notes.trim();
      if (v.invitedEventIds.slice().sort().join() !== h.invitedEventIds.slice().sort().join()) input.invitedEventIds = v.invitedEventIds;
      if (Object.keys(input).length === 1) {
        setNotice(c.notice.saved(h.displayName));
        return;
      }
      await change((cur) => guestsService.update(weddingId, cur.id, { ...input, version: cur.version }), (fresh) => {
        setNotice(c.notice.saved(fresh.displayName));
        return {};
      });
      return;
    }
    setBusy(true);
    setProblem(undefined);
    try {
      const { household, link, invitation } = await guestsService.create(weddingId, {
        displayName: v.displayName.trim(),
        primaryGuestName: v.primaryGuestName.trim(),
        email: v.email.trim(),
        phone: v.phone.trim(),
        notes: v.notes.trim(),
        invitedEventIds: v.invitedEventIds,
      });
      setPanel({ mode: "open", household, values: valuesOf(household), errors: {}, addName: "", link });
      setUrl(household.id);
      setNotice(invitation.sent ? c.notice.added(household.displayName, household.email) : c.notice.addedNotSent(household.displayName, notSentReason(invitation)));
      setFocus({ key: `created-${Date.now()}`, name: "addGuest" });
      void load(filters);
    } catch (err) {
      setProblem(messageFor(err));
      if (err instanceof ApiError && err.status === 422 && err.details) {
        const errors: Errors = {};
        for (const [k, val] of Object.entries(err.details)) if (typeof val === "string") errors[k as keyof HouseholdFormValues] = val;
        setPanel((p) => (p ? { ...p, errors } : p));
      }
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!panel || panel.mode !== "open") return;
    let link = panel.link;
    try {
      if (link === undefined) {
        link = (await guestsService.link(weddingId, panel.household.id)).link;
        setPanel((p) => (p && p.mode === "open" ? { ...p, link } : p));
      }
      if (!link) return setProblem(c.panel.link.unreadable);
      await navigator.clipboard.writeText(link);
      setPanel((p) => (p && p.mode === "open" ? { ...p, copied: "ok" } : p));
    } catch (err) {
      if (err instanceof ApiError || err instanceof NetworkError) setProblem(messageFor(err));
      else setPanel((p) => (p && p.mode === "open" ? { ...p, copied: "failed" } : p));
    }
  }

  async function saveDeadline(day: string | null) {
    if (day !== null && !day) return setDeadlineError(c.errors.deadline);
    setDeadlineBusy(true);
    setDeadlineError(undefined);
    try {
      await guestsService.setDeadline(weddingId, day);
      await load(filters);
      if (!day) setDeadline("");
    } catch (err) {
      setDeadlineError(err instanceof ApiError && err.details?.rsvpDeadline ? String(err.details.rsvpDeadline) : messageFor(err));
    } finally {
      setDeadlineBusy(false);
    }
  }

  // ----- view props -----

  const s = list.summary;
  const notice_: Notice | undefined = notice && { ...notice, dismissLabel: c.notice.dismiss, onDismiss: () => setNotice(undefined) };
  const eventName = new Map(list.events.map((e) => [e.id, e.name]));

  let panelProps: HouseholdPanelProps | null = null;
  if (panel) {
    const v = panel.values;
    const e = panel.errors;
    const setValue = (field: Exclude<keyof HouseholdFormValues, "invitedEventIds">, value: string) =>
      setPanel((p) => (p ? { ...p, values: { ...p.values, [field]: value }, errors: { ...p.errors, [field]: undefined } } : p));
    const form: HouseholdPanelProps["form"] = {
      fields: {
        displayName: { label: c.panel.displayName, value: v.displayName, error: e.displayName, max: HOUSEHOLD_NAME_MAX, hint: c.panel.displayNameHint },
        ...(panel.mode === "new"
          ? { primaryGuestName: { label: c.panel.primaryGuestName, value: v.primaryGuestName, error: e.primaryGuestName, max: GUEST_NAME_MAX, hint: c.panel.primaryGuestHint } }
          : {}),
        email: { label: c.panel.email, value: v.email, error: e.email, max: 254, hint: c.panel.emailHint, type: "email", autoComplete: "email" },
        phone: { label: c.panel.phone, value: v.phone, error: e.phone, max: 30, optional: c.panel.optional, hint: c.panel.phoneHint, type: "tel" },
        notes: { label: c.panel.notes, value: v.notes, error: e.notes, max: HOUSEHOLD_NOTES_MAX, optional: c.panel.optional, hint: c.panel.notesHint },
      },
      events: {
        legend: c.panel.events,
        error: e.invitedEventIds,
        options: list.events.map((ev) => ({ id: ev.id, label: ev.name, checked: v.invitedEventIds.includes(ev.id) })),
      },
      onChange: setValue,
      onToggleEvent: (id) =>
        setPanel((p) =>
          p
            ? {
                ...p,
                values: { ...p.values, invitedEventIds: p.values.invitedEventIds.includes(id) ? p.values.invitedEventIds.filter((x) => x !== id) : [...p.values.invitedEventIds, id] },
                errors: { ...p.errors, invitedEventIds: undefined },
              }
            : p,
        ),
      submit:
        panel.mode === "new"
          ? { label: c.panel.create, busy, busyLabel: c.panel.creating }
          : { label: c.panel.save, busy, busyLabel: c.panel.saving },
      onSubmit: submitForm,
    };

    if (panel.mode === "new") {
      panelProps = { title: c.panel.newTitle, closeLabel: c.panel.close, onClose: () => close(), busy, problem, form, focusRequest: focus };
    } else {
      const h = panel.household;
      const full = h.guests.length >= MAX_GUESTS_PER_HOUSEHOLD;
      panelProps = {
        title: h.displayName,
        closeLabel: c.panel.close,
        onClose: () => close(h.id),
        busy,
        problem,
        status: { label: h.rsvp.label, tone: TONE[h.rsvp.status], detail: [h.display.responded, h.display.linkIssued].filter(Boolean).join(" · ") },
        form,
        formTitle: c.panel.detailsTitle,
        focusRequest: focus,
        people: {
          title: c.panel.people,
          attendanceLabels: c.panel.attendance,
          rows: h.guests.map((g) => ({
            id: g.id,
            name: g.name,
            sub: [g.isPrimary ? c.panel.mainContact : g.addedBy === "host" ? c.panel.addedByCouple : c.panel.addedByFamily, g.notes].filter(Boolean).join(" · "),
            attendance: g.attendance.map((a) => ({
              eventId: a.eventId,
              event: eventName.get(a.eventId) ?? "",
              value: a.status,
              label: c.panel.attendance[a.status],
              onChange: (status) => change((cur) => guestsService.updateGuest(weddingId, cur.id, g.id, { version: cur.version, attendance: [{ eventId: a.eventId, status }] })),
            })),
            remove: g.isPrimary ? undefined : { label: c.panel.remove, ariaLabel: c.panel.removeLabel(g.name), onClick: () => change((cur) => guestsService.removeGuest(weddingId, cur.id, g.id, cur.version)) },
          })),
          add: {
            label: c.panel.addButton,
            name: { label: c.panel.addName, value: panel.addName, error: panel.addError, max: GUEST_NAME_MAX },
            onChange: (value) => setPanel((p) => (p && p.mode === "open" ? { ...p, addName: value, addError: undefined } : p)),
            onAdd: () => {
              if (!panel.addName.trim()) {
                setPanel({ ...panel, addError: c.panel.addMissing });
                setFocus({ key: `add-${Date.now()}`, name: "addGuest" });
                return;
              }
              void change(
                (cur) => guestsService.addGuest(weddingId, cur.id, { version: cur.version, name: panel.addName.trim(), notes: "" }),
                () => ({ addName: "" }),
              );
            },
            disabled: full ? c.panel.addFull(MAX_GUESTS_PER_HOUSEHOLD) : undefined,
          },
          rsvpNote: h.rsvpNote ? { label: c.panel.familyNote, text: h.rsvpNote } : undefined,
        },
        link: {
          title: c.panel.link.title,
          body: c.panel.link.body,
          url: panel.link ?? undefined,
          copy: {
            label: c.panel.link.copy,
            onClick: copyLink,
            done: panel.copied === "ok" ? c.panel.link.copied : panel.copied === "failed" ? c.panel.link.copyFailed : undefined,
          },
          rotate: {
            label: c.panel.link.rotate,
            confirming: panel.confirm === "rotate",
            confirmText: c.panel.link.rotateConfirm,
            confirmLabel: c.panel.link.rotateYes,
            cancelLabel: c.panel.link.cancel,
            onClick: () => setPanel({ ...panel, confirm: "rotate" }),
            onCancel: () => setPanel({ ...panel, confirm: undefined }),
            onConfirm: () => {
              let sent: InvitationSend | undefined;
              return change(
                async (cur) => {
                  const result = await guestsService.rotateLink(weddingId, cur.id, cur.version);
                  sent = result.invitation;
                  return result;
                },
                (fresh) => {
                  setNotice(sent?.sent ? { title: c.panel.link.rotatedSent(fresh.email), body: "" } : { title: c.panel.link.rotated, body: sent ? notSentReason(sent) : "" });
                  return {};
                },
              );
            },
          },
          invitation: {
            title: c.panel.link.invitationTitle,
            text: c.panel.link.invitationStatus(h.invitation.label, h.email),
            failed: h.invitation.status === "failed",
            resend: {
              label: c.panel.link.resend,
              onClick: () => {
                // Send to the address that is saved, not one still being typed.
                if (unsaved(panel)) return setProblem(c.errors.saveEmailFirst);
                let sent: InvitationSend | undefined;
                return change(
                  async (cur) => {
                    const result = await guestsService.sendInvitation(weddingId, cur.id);
                    sent = result.invitation;
                    return result;
                  },
                  (fresh) => {
                    if (sent?.sent) setNotice({ title: c.panel.link.resent(fresh.email), body: "" });
                    else if (sent) setProblem(notSentReason(sent));
                    return {};
                  },
                );
              },
            },
          },
          closedNote: !h.editingOpen && list.display.rsvpDeadline ? c.panel.link.closed(list.display.rsvpDeadline) : undefined,
          reopen: !h.editingOpen
            ? {
                text: c.panel.link.reopenText,
                label: c.panel.link.reopen,
                onClick: () =>
                  change((cur) => guestsService.reopen(weddingId, cur.id, cur.version), () => {
                    setNotice({ title: c.panel.link.reopened, body: "" });
                    return {};
                  }),
              }
            : undefined,
        },
        remove: canDelete
          ? {
              label: c.panel.delete,
              confirming: panel.confirm === "remove",
              confirmText: c.panel.deleteConfirm(h.displayName),
              confirmLabel: c.panel.deleteYes,
              cancelLabel: c.panel.link.cancel,
              onClick: () => setPanel({ ...panel, confirm: "remove" }),
              onCancel: () => setPanel({ ...panel, confirm: undefined }),
              onConfirm: async () => {
                setBusy(true);
                try {
                  await guestsService.remove(weddingId, h.id);
                  setNotice(c.notice.removed(h.displayName));
                  close();
                  void load(filters);
                } catch (err) {
                  setProblem(messageFor(err));
                } finally {
                  setBusy(false);
                }
              },
            }
          : undefined,
      };
    }
  }

  const filtered = Boolean(filters.rsvpStatus || filters.eventId || filters.search);
  const answered = (status: RsvpStatus) => status !== "not_responded";
  const tabs: { key?: RsvpStatus; label: string; count: number }[] = [
    { label: c.tabs.all, count: s.households },
    { key: "not_responded", label: c.tabs.not_responded, count: s.byStatus.not_responded },
    { key: "responded", label: c.tabs.responded, count: s.byStatus.responded },
    { key: "declined", label: c.tabs.declined, count: s.byStatus.declined },
  ];

  return (
    <GuestsView
      title={c.title}
      subtitle={c.subtitle(s.households, s.guests, list.display.rsvpDeadline)}
      notice={notice_}
      exportLink={canExport && s.households ? { label: c.exportCsv, href: guestsService.exportUrl(weddingId) } : undefined}
      create={{ label: c.add, onOpen: openNew }}
      noEvents={list.events.length ? undefined : { text: c.noEvents.text, link: { label: c.noEvents.link, href: routes.events } }}
      stats={[
        { label: c.stats.attending, value: String(s.attending), tone: "sage" },
        { label: c.stats.pending, value: String(s.byStatus.not_responded), tone: "blush" },
        { label: c.stats.responded, value: String(s.byStatus.responded), tone: "sand" },
        { label: c.stats.declined, value: String(s.byStatus.declined), tone: "terracotta" },
      ]}
      perEvent={{
        title: c.perEvent.title,
        empty: c.perEvent.empty,
        items: s.events.map((ev) => ({ name: ev.name, value: c.perEvent.value(ev.attending), detail: c.perEvent.detail(ev.notAttending, ev.pending) })),
      }}
      deadline={{
        label: c.deadline.label,
        text: list.display.rsvpDeadline ? c.deadline.set(list.display.rsvpDeadline) : c.deadline.none,
        edit: canSetDeadline
          ? {
              inputLabel: c.deadline.input,
              value: deadline,
              min: today,
              max: weddingStart,
              error: deadlineError,
              onChange: (val) => {
                setDeadline(val);
                setDeadlineError(undefined);
              },
              save: c.deadline.save,
              clear: list.rsvpDeadline ? c.deadline.clear : undefined,
              onSave: () => saveDeadline(deadline),
              onClear: () => saveDeadline(null),
              busy: deadlineBusy,
            }
          : undefined,
      }}
      tabs={tabs.map((t) => ({
        label: t.label,
        count: t.count,
        current: filters.rsvpStatus === t.key,
        onClick: () => applyFilters({ ...filters, rsvpStatus: t.key }),
      }))}
      eventFilter={{
        label: c.eventFilter.label,
        value: filters.eventId ?? "",
        options: [{ value: "", label: c.eventFilter.all }, ...list.events.map((ev) => ({ value: ev.id, label: ev.name }))],
        onChange: (val) => applyFilters({ ...filters, eventId: val || undefined }),
      }}
      search={{ label: c.search, value: search, onChange: setSearch }}
      panel={panelProps}
      table={{
        caption: c.table.caption,
        headers: c.table.headers,
        loading,
        problem: listProblem,
        empty: filtered ? c.table.empty.filtered : c.table.empty.none,
        onOpen: open,
        rows: list.households.map((h) => ({
          id: h.id,
          name: h.displayName,
          email: h.email,
          guests: c.table.guests(h.guestCount, h.attendingCount, answered(h.rsvp.status)),
          invited: h.display.invited,
          rsvp: { label: h.rsvp.label, tone: TONE[h.rsvp.status] },
          invitation: { label: h.invitation.label, tone: h.invitation.status === "sent" ? "sage" : h.invitation.status === "failed" ? "terracotta" : "sand" },
          openLabel: c.table.open(h.displayName),
          highlight: panel?.mode === "open" && panel.household.id === h.id,
          loading: loadingRow === h.id,
        })),
      }}
      more={
        list.households.length < list.total
          ? {
              label: c.more,
              busy: moreBusy,
              onClick: async () => {
                setMoreBusy(true);
                const asked = latestRequest;
                try {
                  const next = await guestsService.list(weddingId, { ...filters, page: list.page + 1 });
                  // The filters changed while this page was loading: it belongs to the old list.
                  if (asked !== latestRequest) return;
                  setList((cur) => ({ ...next, households: [...cur.households, ...next.households.filter((n) => !cur.households.some((x) => x.id === n.id))] }));
                } catch {
                  setListProblem(c.errors.list);
                } finally {
                  setMoreBusy(false);
                }
              },
            }
          : undefined
      }
      showing={c.showing(list.households.length, list.total)}
      createFocusKey={createFocusKey}
      rowFocus={rowFocus}
    />
  );
}
