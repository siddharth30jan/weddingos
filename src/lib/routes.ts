/** Every app route in one place. */
export const routes = {
  home: "/",
  signIn: "/signin",
  signUp: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  onboarding: "/onboarding",
  dashboard: "/dashboard",
  members: "/dashboard/members",
  events: "/dashboard/events",
  timeline: "/dashboard/events?view=timeline",
  tasks: "/dashboard/tasks",
  guests: "/dashboard/guests",
  budget: "/dashboard/budget",
} as const;

/** The Tasks page with a task open, or a new task for an event. */
export const taskRoute = (taskId: string) => `/dashboard/tasks?${new URLSearchParams({ task: taskId }).toString()}`;
export const newTaskRoute = (eventId?: string) =>
  `/dashboard/tasks?${new URLSearchParams(eventId ? { new: "1", event: eventId } : { new: "1" }).toString()}`;

/** The events list with a one-off message: "Sangeet was deleted", or someone else deleted it. */
export const eventsWithNotice = (kind: "deleted" | "gone", name: string) =>
  `/dashboard/events?${new URLSearchParams({ notice: kind, name }).toString()}`;

/** One event's page; `tab` opens a section other than Overview. */
export const eventRoute = (eventId: string, tab?: "schedule" | "tasks") =>
  `/dashboard/events/${encodeURIComponent(eventId)}${tab ? `?tab=${tab}` : ""}`;

/** The Guests page with a household open. */
export const householdRoute = (householdId: string) => `/dashboard/guests?${new URLSearchParams({ household: householdId }).toString()}`;

/** A household's private invitation page (no sign-in). `step` opens the RSVP form. */
export const invitationRoute = (token: string, step?: "rsvp") => `/i/${encodeURIComponent(token)}${step ? `?step=${step}` : ""}`;

/** The page a member-invite email links to. */
export const joinRoute = (token: string) => `/join/${encodeURIComponent(token)}`;

/**
 * Where sign-in and sign-up may send someone afterwards (`?next=`). Only join links are allowed,
 * so the parameter can't be used to bounce people to another site or an arbitrary page.
 */
export function safeNext(raw: string | string[] | undefined): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && /^\/join\/[A-Za-z0-9_-]{20,200}$/.test(value) ? value : null;
}

/**
 * `/signin?next=/join/…`, or the bare route when there is nowhere to come back to. The invited
 * email is not put in the URL; the page looks it up from the join link on the server.
 */
export function withNext(path: string, next: string | null): string {
  return next ? `${path}?${new URLSearchParams({ next }).toString()}` : path;
}
