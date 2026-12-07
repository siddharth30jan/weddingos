/** Shapes returned by the members and invites endpoints (API Reference 3.2, 3.3). */
export type Role = "owner" | "member";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  partnerRole: "bride" | "groom" | null;
  /** "28 Nov", formatted by the server in the wedding's time zone. */
  joinedOn: string;
  isYou: boolean;
}

export interface Invite {
  id: string;
  name: string;
  email: string;
  role: "member";
  invitedOn: string;
  expiresOn: string;
  expired: boolean;
}

export interface MembersList {
  members: Member[];
  /** Empty for members: only admins see open invites. */
  invites: Invite[];
  you: { role: Role };
}

export interface MembersService {
  list(weddingId: string): Promise<MembersList>;
  /** `emailSent` is false when the invite was saved but its email could not be sent. */
  invite(weddingId: string, input: { name: string; email: string }): Promise<{ invite: Invite; emailSent: boolean }>;
  resend(weddingId: string, inviteId: string): Promise<{ invite: Invite; emailSent: boolean }>;
  withdraw(weddingId: string, inviteId: string): Promise<void>;
  remove(weddingId: string, memberId: string): Promise<void>;
  leave(weddingId: string): Promise<void>;
  accept(token: string): Promise<{ weddingId: string }>;
}
