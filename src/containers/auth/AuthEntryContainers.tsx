/**
 * Server entry for /signin and /signup. When arriving from a member invite (`?next=/join/…`),
 * checks the link is a join link, and pre-fills the invited email by looking the invite up here,
 * so the email never travels in the URL.
 */
import { safeNext } from "@/lib/routes";
import { lookupInvite } from "@/server/members/invites";
import { SignInContainer } from "./SignInContainer";
import { SignUpContainer } from "./SignUpContainer";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function fromInvite(searchParams: SearchParams) {
  const next = safeNext((await searchParams).next);
  if (!next) return { next: null, email: "" };
  const found = await lookupInvite(next.slice("/join/".length));
  return { next, email: found.state === "open" ? found.email : "" };
}

export async function SignInEntryContainer({ searchParams }: { searchParams: SearchParams }) {
  const { next, email } = await fromInvite(searchParams);
  return <SignInContainer next={next} email={email} />;
}

export async function SignUpEntryContainer({ searchParams }: { searchParams: SearchParams }) {
  const { next, email } = await fromInvite(searchParams);
  return <SignUpContainer next={next} email={email} />;
}
