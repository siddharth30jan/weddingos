import { apiRequest } from "../api/http";
import type { EventsList, EventsService, WeddingEvent } from "./types";

export type { EventInput, EventsList, ScheduleRow, WeddingEvent } from "./types";

const events = (weddingId: string) => `/weddings/${encodeURIComponent(weddingId)}/events`;
const one = (weddingId: string, eventId: string) => `${events(weddingId)}/${encodeURIComponent(eventId)}`;

export const eventsService: EventsService = {
  list: (weddingId) => apiRequest<EventsList>("GET", events(weddingId)),
  get: (weddingId, eventId) => apiRequest<{ event: WeddingEvent }>("GET", one(weddingId, eventId)),
  create: (weddingId, input) => apiRequest<{ event: WeddingEvent }>("POST", events(weddingId), input),
  update: (weddingId, eventId, input) => apiRequest<{ event: WeddingEvent }>("PATCH", one(weddingId, eventId), input),
  remove: (weddingId, eventId) => apiRequest<void>("DELETE", `${one(weddingId, eventId)}?confirm=true`),
};
