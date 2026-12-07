"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { can } from "@/lib/permissions";
import { routes } from "@/lib/routes";
import { MembersView } from "@/presentation/members/MembersView";
import type { InvitePanelProps, PersonRow } from "@/presentation/members/types";
import { ApiError, NetworkError } from "@/services/api/errors";
import { membersService, type Invite, type Member, type MembersList, type Role } from "@/services/members";
import { useFocusRequest } from "../auth/hooks";
import { membersCopy as c } from "./membersContent";
import { validateInvite } from "./validation";

type Field = "name" | "email";
type Busy = Record<string, string>;

const MEMBER_TINTS: PersonRow["tint"][] = ["terracotta", "gold", "sage", "blush"];
const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;
const initialOf = (name: string) => (name.trim()[0] ?? "?").toUpperCase();

/** Members section: the people, open invites, the invite panel and their actions. */
export function MembersContainer({ weddingId, role, initial }: { weddingId: string; role: Role; initial: MembersList }) {
  const router = useRouter();
  const [data, setData] = useState(initial);
  const [panelOpen, setPanelOpen] = useState(false);
  const [values, setValues] = useState<Record<Field, string>>({ name: "", email: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [panelProblem, setPanelProblem] = useState<string>();
  const [notice, setNotice] = useState<{ tone: "success" | "warning"; title: string; body: string }>();
  const [actionError, setActionError] = useState<string>();
  const [busy, setBusy] = useState<Busy>({});
  const [confirming, setConfirming] = useState<string | null>(null);
  const [justSent, setJustSent] = useState<string | null>(null);
  const [focusRequest, focus] = useFocusRequest<Field>();
  const [inviteFocusKey, setInviteFocusKey] = useState(0);
  // Coming back to this page (Next keeps it alive), the server sends fresh data: show it, and
  // start without a stale notice or half-typed panel (review 05 #7).
  const [seed, setSeed] = useState(initial);
  if (initial !== seed) {
    setSeed(initial);
    setData(initial);
    setPanelOpen(false);
    setNotice(undefined);
  }

  const canInvite = can(role, "members", "invite");
  const canRemove = can(role, "members", "remove");
  const owners = data.members.filter((m) => m.role === "owner");
  const adminNames = owners.map((m) => first(m.name)).join(" & ");

  async function refresh() {
    try {
      setData(await membersService.list(weddingId));
    } catch {
      // Keep what's on screen; the next action or a reload will try again.
    }
  }

  /** Shared handling for failures that aren't about the invite form. */
  function handleActionError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) return router.replace(routes.signIn);
    if (err instanceof ApiError && err.status === 404) {
      setActionError(c.errors.gone);
      return refresh();
    }
    if (err instanceof ApiError && err.status === 429) return setActionError(c.errors.rateLimited);
    setActionError(err instanceof NetworkError ? c.errors.offline : c.errors.server);
  }

  async function run(key: string, label: string, task: () => Promise<void>) {
    if (busy[key]) return;
    setBusy((b) => ({ ...b, [key]: label }));
    setActionError(undefined);
    try {
      await task();
    } catch (err) {
      handleActionError(err);
    } finally {
      setBusy((b) => {
        const rest = { ...b };
        delete rest[key];
        return rest;
      });
      setConfirming((cur) => (cur === key ? null : cur));
    }
  }

  function openPanel() {
    setPanelOpen(true);
    setNotice(undefined);
    focus("name");
  }

  function closePanel() {
    if (submitting) return;
    setPanelOpen(false);
    setValues({ name: "", email: "" });
    setErrors({});
    setPanelProblem(undefined);
    setInviteFocusKey((k) => k + 1);
  }

  async function submitInvite() {
    if (submitting) return;
    const found = validateInvite(values);
    setErrors(found);
    const firstBad = (["name", "email"] as Field[]).find((f) => found[f]);
    if (firstBad) return focus(firstBad);

    setSubmitting(true);
    setPanelProblem(undefined);
    try {
      const { invite, emailSent } = await membersService.invite(weddingId, {
        name: values.name.trim(),
        email: values.email.trim(),
      });
      await refresh();
      setPanelOpen(false);
      setValues({ name: "", email: "" });
      setNotice(emailSent ? c.notices.sent(first(invite.name), invite.email) : c.notices.notSent(first(invite.name)));
      setJustSent(invite.id);
      setInviteFocusKey((k) => k + 1);
    } catch (err) {
      if (err instanceof ApiError && (err.code === "already_member" || err.code === "already_invited")) {
        setErrors({ email: err.message });
        focus("email");
      } else if (err instanceof ApiError && err.status === 422 && err.details) {
        const next: Partial<Record<Field, string>> = {};
        for (const f of ["name", "email"] as Field[]) if (typeof err.details[f] === "string") next[f] = err.details[f] as string;
        setErrors(next);
        focus(next.name ? "name" : "email");
        if (!next.name && !next.email) setPanelProblem(c.errors.server);
      } else if (err instanceof ApiError && err.status === 401) {
        router.replace(routes.signIn);
      } else if (err instanceof ApiError && err.status === 429) {
        setPanelProblem(c.errors.rateLimited);
      } else {
        setPanelProblem(err instanceof NetworkError ? c.errors.offline : c.errors.server);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const resend = (invite: Invite) =>
    run(`invite:${invite.id}`, c.actions.resending, async () => {
      const { emailSent } = await membersService.resend(weddingId, invite.id);
      await refresh();
      setNotice(emailSent ? c.notices.resent(first(invite.name)) : c.notices.notSent(first(invite.name)));
      setJustSent(invite.id);
    });

  const withdraw = (invite: Invite) =>
    run(`invite:${invite.id}`, c.actions.withdrawing, async () => {
      await membersService.withdraw(weddingId, invite.id);
      await refresh();
    });

  const remove = (member: Member) =>
    run(`member:${member.id}`, c.actions.removing, async () => {
      await membersService.remove(weddingId, member.id);
      await refresh();
    });

  const leave = () =>
    run("leave", c.actions.leaving, async () => {
      await membersService.leave(weddingId);
      router.replace(routes.dashboard);
      router.refresh();
    });

  const ownerRow = (m: Member): PersonRow => ({
    id: m.id,
    initial: initialOf(m.name),
    tint: m.partnerRole === "groom" ? "olive" : "blush",
    name: m.name,
    badge: m.isYou ? c.you : undefined,
    detail: [m.partnerRole ? c.partnerLabel[m.partnerRole] : null, m.email].filter(Boolean).join(" · "),
    tag: { label: c.roleTag.owner, tone: "admin" },
    actions: [],
  });

  const memberRow = (m: Member, i: number): PersonRow => {
    const key = `member:${m.id}`;
    const removable = canRemove && !m.isYou;
    return {
      id: m.id,
      initial: initialOf(m.name),
      tint: MEMBER_TINTS[i % MEMBER_TINTS.length],
      name: m.name,
      badge: m.isYou ? c.you : undefined,
      detail: `${m.email} · ${c.joined(m.joinedOn)}`,
      tag: { label: c.roleTag.member, tone: "member" },
      confirm:
        removable && confirming === key
          ? {
              question: c.actions.removeQuestion(m.name),
              confirm: { label: busy[key] ?? c.actions.remove, tone: "danger", busy: Boolean(busy[key]), onClick: () => remove(m) },
              cancel: { label: c.actions.keep, tone: "neutral", busy: Boolean(busy[key]), onClick: () => setConfirming(null) },
            }
          : undefined,
      actions: removable
        ? [{ label: c.actions.remove, ariaLabel: c.aria.remove(m.name), tone: "danger", onClick: () => setConfirming(key) }]
        : [],
    };
  };

  const inviteRow = (inv: Invite): PersonRow => {
    const key = `invite:${inv.id}`;
    const working = busy[key];
    return {
      id: inv.id,
      initial: initialOf(inv.name),
      tint: "pending",
      name: inv.name,
      badge: inv.id === justSent ? c.justSent : undefined,
      detail: c.invited(inv.email, inv.invitedOn, inv.expiresOn),
      warning: inv.expired ? c.expired(inv.expiresOn) : undefined,
      tag: inv.expired ? undefined : { label: c.roleTag.member, tone: "member" },
      actions: inv.expired
        ? [
            {
              label: working ?? c.actions.sendNew,
              ariaLabel: c.aria.sendNew(inv.name),
              tone: "neutral",
              busy: Boolean(working),
              onClick: () => resend(inv),
            },
          ]
        : [
            {
              label: working === c.actions.resending ? working : c.actions.resend,
              ariaLabel: c.aria.resend(inv.name),
              tone: "neutral",
              busy: Boolean(working),
              onClick: () => resend(inv),
            },
            {
              label: working === c.actions.withdrawing ? working : c.actions.withdraw,
              ariaLabel: c.aria.withdraw(inv.name),
              tone: "danger",
              busy: Boolean(working),
              onClick: () => withdraw(inv),
            },
          ],
    };
  };

  const panel: InvitePanelProps | undefined = panelOpen
    ? {
        title: c.panel.title,
        subtitle: c.panel.subtitle,
        closeLabel: c.panel.close,
        fields: [
          { name: "name", type: "text", autoComplete: "off", ...c.panel.name, value: values.name, error: errors.name },
          { name: "email", type: "email", autoComplete: "off", ...c.panel.email, value: values.email, error: errors.email },
        ],
        roleNote: c.panel.roleNote,
        submit: { label: submitting ? c.panel.submitting : c.panel.submit, busy: submitting },
        cancelLabel: c.panel.cancel,
        problem: panelProblem,
        note: owners.length < 2 ? c.panel.partnerNote : undefined,
        busy: submitting,
        focusRequest,
        onChange: (name, value) => {
          setValues((v) => ({ ...v, [name]: value }));
          setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
        },
        onSubmit: submitInvite,
        onClose: closePanel,
      }
    : undefined;

  const regular = data.members.filter((m) => m.role === "member");
  const leaveKey = "leave";

  return (
    <MembersView
      title={c.title}
      subtitle={c.subtitle(data.members.length, adminNames)}
      invite={canInvite ? { label: c.inviteButton, onOpen: openPanel, disabled: false } : undefined}
      panel={panel}
      notice={notice && { ...notice, dismissLabel: c.notices.dismiss, onDismiss: () => setNotice(undefined) }}
      inviteFocusKey={inviteFocusKey}
      note={canInvite ? undefined : c.memberNote(adminNames)}
      error={actionError ? [actionError] : undefined}
      admins={{ ...c.admins, rows: owners.map(ownerRow) }}
      members={{ ...c.members, rows: regular.map(memberRow) }}
      pending={canInvite ? { title: c.pending, rows: data.invites.map(inviteRow) } : undefined}
      leave={
        can(role, "settings", "leave")
          ? confirming === leaveKey
            ? {
                question: c.actions.leaveQuestion,
                actions: [
                  { label: busy[leaveKey] ?? c.actions.leave, tone: "danger", busy: Boolean(busy[leaveKey]), onClick: leave },
                  { label: c.actions.keep, tone: "neutral", busy: Boolean(busy[leaveKey]), onClick: () => setConfirming(null) },
                ],
              }
            : { actions: [{ label: c.actions.leave, tone: "danger", onClick: () => setConfirming(leaveKey) }] }
          : undefined
      }
      rules={{
        title: canInvite ? c.rules.adminTitle : c.rules.memberTitle,
        lead: canInvite ? c.rules.adminLead : c.rules.memberLead(adminNames),
        canTitle: canInvite ? c.rules.canAdmin : c.rules.canMember,
        can: c.rules.can,
        cantTitle: c.rules.cantTitle,
        cant: c.rules.cant,
      }}
    />
  );
}
