"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { joinRoute, routes, withNext } from "@/lib/routes";
import { JoinInviteView, type JoinActions } from "@/presentation/members/JoinInviteView";
import { ApiError, NetworkError } from "@/services/api/errors";
import { membersService } from "@/services/members";
import { SignOutContainer } from "../auth/SignOutContainer";
import { shells } from "../auth/authContent";
import { formatDateRange } from "../onboarding/format";
import { membersCopy } from "./membersContent";

export interface JoinInvite {
  couple: string;
  inviter: string;
  email: string;
  startDate: string;
  endDate: string;
  city: string;
  expiresOn: string;
}

/**
 * /join/[token]. Signed out: sign up or sign in with the invited email, then come back here.
 * Signed in with that email: one button joins as a member. Signed in as someone else: switch.
 */
export function JoinContainer({ token, invite, viewerEmail }: { token: string; invite: JoinInvite; viewerEmail: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const j = membersCopy.join;
  const here = joinRoute(token);

  async function join() {
    if (busy) return;
    setBusy(true);
    setProblem(undefined);
    try {
      await membersService.accept(token);
      router.replace(routes.members);
      router.refresh();
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && (err.status === 410 || err.status === 403 || err.status === 401)) {
        router.refresh(); // the server re-renders this page in its new state (gone, or signed out)
      } else {
        setProblem(err instanceof NetworkError ? membersCopy.errors.offline : j.failed);
      }
    }
  }

  let actions: JoinActions;
  if (!viewerEmail) {
    actions = {
      kind: "signedOut",
      signUp: { href: withNext(routes.signUp, here), label: j.signUp },
      signIn: { href: withNext(routes.signIn, here), label: j.signIn },
    };
  } else if (viewerEmail.toLowerCase() === invite.email.toLowerCase()) {
    actions = {
      kind: "signedIn",
      who: j.joinAs(viewerEmail),
      join: { label: busy ? j.joining : j.join, busy },
      onJoin: join,
      problem,
    };
  } else {
    actions = {
      kind: "wrongAccount",
      message: j.wrongAccount(viewerEmail, invite.email),
      switchControl: (
        <SignOutContainer label={j.signOutAndSwitch} redirectTo={withNext(routes.signIn, here)} />
      ),
    };
  }

  const dates = formatDateRange(invite.startDate, invite.endDate);
  return (
    <JoinInviteView
      shell={shells.signUp}
      aside={{ eyebrow: [dates, invite.city].filter(Boolean).join(" · ").toUpperCase(), names: invite.couple }}
      eyebrow={j.eyebrow.toUpperCase()}
      title={j.title(invite.couple)}
      body={j.body(invite.inviter, invite.email)}
      canTitle={j.canTitle}
      chips={j.chips}
      note={j.budgetNote(invite.couple)}
      actions={actions}
      footnote={j.expires(invite.expiresOn)}
    />
  );
}
