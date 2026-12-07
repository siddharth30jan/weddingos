/**
 * Roles and what each may do (PRD 3.7, ERD 5.2). V1 has two roles and no per-person permissions:
 * owners (the bride and groom, shown as "Admin") can do everything; every invited person is a
 * member with the fixed set below. Shared by the server (enforcement) and the UI (hiding).
 */
export type Role = "owner" | "member";

export const MODULE_ACTIONS = {
  overview: ["view"],
  events: ["view", "create", "edit", "delete"],
  tasks: ["view", "create", "edit", "delete", "assign"],
  guests: ["view", "create", "edit", "delete", "send", "remind", "publish", "export"],
  budget: ["view", "edit"],
  vendors: ["view", "create", "edit", "delete", "payments"],
  gallery: ["view", "upload", "delete", "links"],
  live: ["view", "edit", "send"],
  members: ["view", "invite", "remove"],
  settings: ["edit", "leave", "deleteWedding"],
} as const;

export type Module = keyof typeof MODULE_ACTIONS;
export type Action<M extends Module = Module> = (typeof MODULE_ACTIONS)[M][number];

/** Everything a member may do. Anything not listed is owner-only. */
export const MEMBER_PERMISSIONS: { [M in Module]: readonly Action<M>[] } = {
  overview: ["view"],
  events: ["view", "create", "edit"],
  tasks: ["view", "create", "edit"],
  guests: ["view", "create", "edit", "send"],
  budget: [],
  vendors: ["view", "create", "edit"],
  gallery: ["view", "upload"],
  live: ["view"],
  members: ["view"],
  settings: ["leave"],
};

export function can<M extends Module>(role: Role, module: M, action: Action<M>): boolean {
  if (role === "owner") return action !== "leave"; // owners cannot leave their own wedding
  return (MEMBER_PERMISSIONS[module] as readonly string[]).includes(action);
}

/** Labels shown to people. The data stays `owner`. */
export const ROLE_LABEL: Record<Role, string> = { owner: "Admin", member: "Member" };

/** How long a member invite link works. */
export const INVITE_DAYS = 7;
export const INVITE_NAME_MAX = 80;
