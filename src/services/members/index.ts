import { apiRequest } from "../api/http";
import type { Invite, MembersList, MembersService } from "./types";

export type { Invite, Member, MembersList, Role } from "./types";

const w = (weddingId: string) => `/weddings/${encodeURIComponent(weddingId)}`;

export const membersService: MembersService = {
  list: (weddingId) => apiRequest<MembersList>("GET", `${w(weddingId)}/members`),
  invite: (weddingId, input) =>
    apiRequest<{ invite: Invite; emailSent: boolean }>("POST", `${w(weddingId)}/invites`, input),
  resend: (weddingId, inviteId) =>
    apiRequest<{ invite: Invite; emailSent: boolean }>(
      "POST",
      `${w(weddingId)}/invites/${encodeURIComponent(inviteId)}/resend`,
    ),
  withdraw: (weddingId, inviteId) =>
    apiRequest<void>("DELETE", `${w(weddingId)}/invites/${encodeURIComponent(inviteId)}`),
  remove: (weddingId, memberId) =>
    apiRequest<void>("DELETE", `${w(weddingId)}/members/${encodeURIComponent(memberId)}`),
  leave: (weddingId) => apiRequest<void>("POST", `${w(weddingId)}/members/me/leave`),
  accept: (token) => apiRequest<{ weddingId: string }>("POST", `/invites/${encodeURIComponent(token)}/accept`),
};
