"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MAX_EVENTS, SUGGESTED_EVENTS } from "@/lib/eventRules";
import { can, type Role } from "@/lib/permissions";
import { eventRoute, routes } from "@/lib/routes";
import { EventsView } from "@/presentation/events/EventsView";
import type { EventsViewProps, Notice } from "@/presentation/events/types";
import { eventsService, type EventsList } from "@/services/events";
import { formatDateRange } from "../shared/dates";
import { groupByDay } from "./cards";
import { eventsCopy as c } from "./eventsContent";
import { useEventForm } from "./useEventForm";

/** Events section: the list or timeline, and the "New event" panel. */
export function EventsContainer({
  weddingId,
  role,
  view,
  initial,
  arrived,
}: {
  weddingId: string;
  role: Role;
  view: "list" | "timeline";
  initial: EventsList;
  /** Set when an event page sent us here after a delete. */
  arrived?: { kind: "deleted" | "gone"; name: string };
}) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [panelOpen, setPanelOpen] = useState(false);
  const [notice, setNotice] = useState<Omit<Notice, "dismissLabel" | "onDismiss"> | undefined>(() =>
    arrived ? c.notices[arrived.kind](arrived.name) : undefined,
  );
  const [createFocusKey, setCreateFocusKey] = useState(0);
  // Coming back to this page (Next keeps it alive), the server sends fresh data: show it.
  const [seed, setSeed] = useState(initial);
  if (initial !== seed) {
    setSeed(initial);
    setData(initial);
    if (arrived) setNotice(c.notices[arrived.kind](arrived.name));
  }

  const form = useEventForm({
    send: async (input) => {
      const { event } = await eventsService.create(weddingId, input);
      try {
        setData(await eventsService.list(weddingId));
      } catch {
        // The event was saved; ask the server for the page again so it shows.
        router.refresh();
      }
      const added = c.notices.added(event.name, event.display.day);
      setNotice({ ...added, link: { href: eventRoute(event.id, "schedule"), label: c.notices.addSchedule } });
    },
  });

  const canCreate = can(role, "events", "create");
  const atLimit = data.summary.count >= MAX_EVENTS;

  function openPanel() {
    form.reset();
    setNotice(undefined);
    setPanelOpen(true);
    form.focus("name");
  }

  function closePanel() {
    if (form.submitting) return;
    setPanelOpen(false);
    form.reset();
    setCreateFocusKey((k) => k + 1);
  }

  async function submit() {
    if (await form.submit()) {
      setPanelOpen(false);
      form.reset();
      setCreateFocusKey((k) => k + 1);
    }
  }

  const { summary } = data;
  const range = summary.firstDate && summary.lastDate ? formatDateRange(summary.firstDate, summary.lastDate) : "";
  const viewHref = (v: "list" | "timeline") => (v === "timeline" ? routes.timeline : routes.events);

  const props: EventsViewProps = {
    title: c.title,
    subtitle: c.subtitle(summary.count, summary.days, range),
    views: {
      label: c.views.label,
      options: (["list", "timeline"] as const).map((key) => ({
        key,
        label: c.views[key],
        href: viewHref(key),
        current: view === key,
      })),
    },
    create:
      canCreate && summary.count > 0
        ? { label: c.newEvent, onOpen: openPanel, disabled: atLimit, disabledNote: atLimit ? c.limitNote : undefined }
        : undefined,
    form: panelOpen
      ? {
          title: c.form.newTitle,
          subtitle: c.form.newSubtitle(summary.zone),
          closeLabel: c.form.close,
          fields: form.fields,
          suggestions:
            summary.count === 0
              ? { label: c.form.suggestions, items: [...SUGGESTED_EVENTS], onPick: (name) => form.change("name", name) }
              : undefined,
          submit: { label: form.submitting ? c.form.adding : c.form.add, busy: form.submitting },
          cancelLabel: c.form.cancel,
          problem: form.problem,
          busy: form.submitting,
          focusRequest: form.focusRequest,
          onChange: form.change,
          onSubmit: submit,
          onClose: closePanel,
        }
      : undefined,
    notice: notice ? { ...notice, dismissLabel: c.notices.dismiss, onDismiss: () => setNotice(undefined) } : undefined,
    createFocusKey,
    view,
    groups: groupByDay(data.events),
    empty:
      summary.count === 0
        ? { title: c.empty.title, body: c.empty.body, cta: canCreate ? { label: c.empty.cta, onClick: openPanel } : undefined }
        : undefined,
    timelineNote: c.timelineLabel,
  };

  return <EventsView {...props} />;
}
