"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { EVENT_ADDRESS_MAX, EVENT_DESCRIPTION_MAX, EVENT_NAME_MAX, EVENT_PLACE_MAX } from "@/lib/eventRules";
import type { EventField, EventFormProps } from "@/presentation/events/types";
import { ApiError, NetworkError } from "@/services/api/errors";
import type { EventInput, WeddingEvent } from "@/services/events";
import { useFocusRequest } from "../auth/hooks";
import { eventsCopy as c } from "./eventsContent";
import { EVENT_FIELD_ORDER, validateEvent, type EventValues } from "./validation";

export const EMPTY_EVENT: EventValues = { name: "", date: "", startTime: "", endTime: "", place: "", address: "", description: "" };

export function valuesOf(e: WeddingEvent): EventValues {
  return {
    name: e.name,
    date: e.date,
    startTime: e.startTime,
    endTime: e.endTime,
    place: e.venue.name,
    address: e.venue.address,
    description: e.description,
  };
}

const toInput = (v: EventValues): EventInput => ({
  name: v.name.trim(),
  description: v.description.trim(),
  date: v.date,
  startTime: v.startTime,
  endTime: v.endTime,
  venue: { name: v.place.trim(), address: v.address.trim() },
});

/** API field names → form fields. `venue` problems belong to "Where". */
const FIELD_OF: Record<string, EventField> = {
  name: "name",
  date: "date",
  startTime: "startTime",
  endTime: "endTime",
  description: "description",
  venue: "place",
};

/**
 * State and submit handling shared by "New event" and "Edit event". `send` does the request;
 * `onConflict` and `onGone` handle someone else's edit or delete.
 */
export function useEventForm({
  send,
  onGone,
}: {
  send: (input: EventInput) => Promise<void>;
  /** The event is gone (404). Without it, a 404 means the user is no longer in the wedding. */
  onGone?: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<EventValues>(EMPTY_EVENT);
  const [errors, setErrors] = useState<Partial<Record<EventField, string>>>({});
  const [problem, setProblem] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [focusRequest, focus] = useFocusRequest<EventField>();

  function reset(next: EventValues = EMPTY_EVENT) {
    setValues(next);
    setErrors({});
    setProblem(undefined);
  }

  function change(name: EventField, value: string) {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }

  async function submit(): Promise<boolean> {
    if (submitting) return false;
    const found = validateEvent(values);
    setErrors(found);
    const firstBad = EVENT_FIELD_ORDER.find((f) => found[f]);
    if (firstBad) {
      focus(firstBad);
      return false;
    }
    setSubmitting(true);
    setProblem(undefined);
    try {
      await send(toInput(values));
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 422 && err.details) {
        const next: Partial<Record<EventField, string>> = {};
        for (const [key, message] of Object.entries(err.details)) {
          const field = FIELD_OF[key];
          if (field && typeof message === "string") next[field] ??= message;
        }
        setErrors(next);
        const bad = EVENT_FIELD_ORDER.find((f) => next[f]);
        if (bad) focus(bad);
        else setProblem(c.errors.server);
      } else if (err instanceof ApiError && err.status === 401) {
        router.replace(routes.signIn);
      } else if (err instanceof ApiError && err.code === "edited_elsewhere") {
        // `send` has already loaded their version into the form.
        setProblem(c.errors.editedElsewhere);
      } else if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
        if (onGone && err.status === 404) onGone();
        else {
          setProblem(c.errors.noAccess);
          router.refresh();
        }
      } else if (err instanceof ApiError && err.code === "too_many_events") {
        setProblem(c.errors.tooMany);
      } else if (err instanceof ApiError && err.status === 429) {
        setProblem(c.errors.rateLimited);
      } else {
        setProblem(err instanceof NetworkError ? c.errors.offline : c.errors.server);
      }
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  const f = c.form.fields;
  const fields: EventFormProps["fields"] = [
    { name: "name", label: f.name.label, kind: "text", value: values.name, placeholder: f.name.placeholder, error: errors.name, max: EVENT_NAME_MAX },
    { name: "date", label: f.date.label, kind: "date", value: values.date, error: errors.date },
    { name: "startTime", label: f.startTime.label, kind: "time", value: values.startTime, error: errors.startTime },
    { name: "endTime", label: f.endTime.label, kind: "time", value: values.endTime, hint: f.endTime.hint, error: errors.endTime },
    {
      name: "place",
      label: f.place.label,
      optionalLabel: f.place.optional,
      kind: "text",
      value: values.place,
      placeholder: f.place.placeholder,
      hint: f.place.hint,
      error: errors.place,
      max: EVENT_PLACE_MAX,
    },
    {
      name: "address",
      label: f.address.label,
      optionalLabel: f.address.optional,
      kind: "text",
      value: values.address,
      placeholder: f.address.placeholder,
      error: errors.address,
      max: EVENT_ADDRESS_MAX,
    },
    {
      name: "description",
      label: f.description.label,
      optionalLabel: f.description.optional,
      kind: "textarea",
      value: values.description,
      placeholder: f.description.placeholder,
      error: errors.description,
      max: EVENT_DESCRIPTION_MAX,
    },
  ];

  return { values, setValues, reset, change, submit, submitting, problem, setProblem, focus, focusRequest, fields };
}
