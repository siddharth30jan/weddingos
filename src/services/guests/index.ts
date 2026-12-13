import { apiRequest } from "../api/http";
import type { GuestsService, HouseholdDetail } from "./types";

export type * from "./types";

const w = (weddingId: string) => `/weddings/${encodeURIComponent(weddingId)}`;
const h = (weddingId: string, householdId: string) => `${w(weddingId)}/households/${encodeURIComponent(householdId)}`;
const inv = (token: string) => `/public/invitations/${encodeURIComponent(token)}`;
type One = { household: HouseholdDetail };

export const guestsService: GuestsService = {
  list: (weddingId, f) => {
    const q = new URLSearchParams();
    if (f.rsvpStatus) q.set("rsvpStatus", f.rsvpStatus);
    if (f.eventId) q.set("eventId", f.eventId);
    if (f.search) q.set("search", f.search);
    if (f.page && f.page > 1) q.set("page", String(f.page));
    const s = q.toString();
    return apiRequest("GET", `${w(weddingId)}/households${s ? `?${s}` : ""}`);
  },
  get: (weddingId, id) => apiRequest<One>("GET", h(weddingId, id)),
  create: (weddingId, input) => apiRequest("POST", `${w(weddingId)}/households`, input),
  update: (weddingId, id, input) => apiRequest<One>("PATCH", h(weddingId, id), input),
  remove: (weddingId, id) => apiRequest<void>("DELETE", h(weddingId, id)),
  addGuest: (weddingId, id, input) => apiRequest<One>("POST", `${h(weddingId, id)}/guests`, input),
  updateGuest: (weddingId, id, guestId, input) => apiRequest<One>("PATCH", `${h(weddingId, id)}/guests/${encodeURIComponent(guestId)}`, input),
  removeGuest: (weddingId, id, guestId, version) =>
    apiRequest<One>("DELETE", `${h(weddingId, id)}/guests/${encodeURIComponent(guestId)}?${new URLSearchParams({ version }).toString()}`),
  reopen: (weddingId, id, version) => apiRequest<One>("POST", `${h(weddingId, id)}/rsvp/reopen`, { version }),
  link: (weddingId, id) => apiRequest("GET", `${h(weddingId, id)}/invite-link`),
  sendInvitation: (weddingId, id) => apiRequest("POST", `${h(weddingId, id)}/invitation/send`),
  rotateLink: (weddingId, id, version) => apiRequest("POST", `${h(weddingId, id)}/invite-link/rotate`, { version }),
  setDeadline: (weddingId, day) => apiRequest<void>("PATCH", w(weddingId), { rsvpDeadline: day }),
  exportUrl: (weddingId) => `/api/v1${w(weddingId)}/guests/export`,
  invitation: (token) => apiRequest("GET", inv(token)),
  submitRsvp: (token, input) => apiRequest("PUT", `${inv(token)}/rsvp`, input),
};
