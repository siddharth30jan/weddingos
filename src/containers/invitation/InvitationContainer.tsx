"use client";

/**
 * A family's invitation page (PRD 8.5 and 9), opened from their private link with no sign-in:
 * the invitation, the RSVP form (who is coming to which of their events), and the result.
 */
import { useState } from "react";
import { MAX_GUESTS_PER_HOUSEHOLD, GUEST_NAME_MAX, GUEST_NOTES_MAX, RSVP_NOTE_MAX } from "@/lib/guestRules";
import { invitationRoute } from "@/lib/routes";
import { ApiError, NetworkError } from "@/services/api/errors";
import { guestsService, type Invitation } from "@/services/guests";
import { AddPersonSheet, DoneScreen, GoneScreen, InvitationScreen, RsvpScreen } from "@/presentation/invitation/InvitationScreens";
import { formatDateRange } from "../shared/dates";
import { invitationContent as c } from "./invitationContent";

type View = "invite" | "rsvp" | "done";

interface Draft {
  key: string;
  id: string | null;
  name: string;
  notes: string;
  primary: boolean;
  addedBy: "host" | "guest" | "new";
  attending: string[];
  cantCome: boolean;
}

const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;

function draftsFrom(inv: Invitation): Draft[] {
  return inv.guests.map((g) => {
    const attending = g.attendance.filter((a) => a.status === "attending").map((a) => a.eventId);
    return {
      key: g.id,
      id: g.id,
      name: g.name,
      notes: g.notes,
      primary: g.isPrimary,
      addedBy: g.addedBy,
      attending,
      // Someone the family already answered "no" for, for every event.
      cantCome: inv.rsvp.answered && !attending.length && g.attendance.every((a) => a.status !== "pending"),
    };
  });
}

/**
 * After a clash, keep what the person typed: their drafts for people who still exist and anyone
 * they added, plus people added elsewhere in the meantime. People removed elsewhere drop out.
 */
function mergeDrafts(mine: Draft[], fresh: Invitation): Draft[] {
  const ids = new Set(fresh.guests.map((g) => g.id));
  const invited = new Set(fresh.events.map((e) => e.id));
  const kept = mine
    .filter((d) => !d.id || ids.has(d.id))
    .map((d) => ({ ...d, attending: d.attending.filter((id) => invited.has(id)) }));
  const known = new Set(kept.map((d) => d.id));
  return [...kept, ...draftsFrom(fresh).filter((d) => !known.has(d.id))];
}

function startView(inv: Invitation, step: string | undefined): View {
  if (step === "rsvp" && inv.open) return "rsvp";
  return inv.rsvp.answered ? "done" : "invite";
}

export function InvitationContainer({ token, initial, step }: { token: string; initial: Invitation; step?: string }) {
  const [inv, setInv] = useState(initial);
  const [view, setView] = useState<View>(() => startView(initial, step));
  const [drafts, setDrafts] = useState<Draft[]>(() => draftsFrom(initial));
  const [note, setNote] = useState(initial.rsvp.note);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string>();
  const [focus, setFocus] = useState<{ key: string; target: string }>();
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  const [emailNote, setEmailNote] = useState<string>();
  const [sheet, setSheet] = useState<{ name: string; notes: string; attending: string[]; nameError?: string; eventsError?: string } | null>(null);
  const [counter, setCounter] = useState(0);

  if (gone) return <GoneScreen {...c.gone} />;

  const header = {
    monogram: [inv.wedding.bride, inv.wedding.groom].map((n) => n.trim().charAt(0).toUpperCase()).filter(Boolean).join(" & "),
    household: inv.household.displayName,
  };
  const events = inv.events;
  const go = (next: View) => {
    setView(next);
    window.history.replaceState(null, "", invitationRoute(token, next === "rsvp" ? "rsvp" : undefined));
    window.scrollTo(0, 0);
  };
  const reset = (fresh: Invitation) => {
    setInv(fresh);
    setDrafts(draftsFrom(fresh));
    setNote(fresh.rsvp.note);
    setErrors({});
  };
  const startRsvp = () => {
    reset(inv);
    setProblem(undefined);
    setEmailNote(undefined);
    go("rsvp");
  };

  const update = (key: string, change: (d: Draft) => Draft) => {
    setDrafts((list) => list.map((d) => (d.key === key ? change(d) : d)));
    setErrors((e) => {
      const rest = { ...e };
      delete rest[key];
      return rest;
    });
  };

  async function reload(message?: string, keepTyping = false) {
    try {
      const { invitation } = await guestsService.invitation(token);
      if (keepTyping && invitation.open) {
        setInv(invitation);
        setDrafts((mine) => mergeDrafts(mine, invitation));
        setErrors({});
      } else reset(invitation);
      if (!invitation.open) {
        setView(invitation.rsvp.answered ? "done" : "invite");
        setProblem(undefined);
        return;
      }
      setProblem(message);
      setFocus({ key: `reload-${Date.now()}`, target: "alert" });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setGone(true);
      else setProblem(c.rsvp.offline);
    }
  }

  async function submit() {
    const found: Record<string, string> = {};
    for (const d of drafts) if (!d.cantCome && !d.attending.length) found[d.key] = c.rsvp.needsAnswer(d.name);
    setErrors(found);
    const firstBad = drafts.find((d) => found[d.key]);
    if (firstBad) {
      setProblem(c.rsvp.fixBelow);
      setFocus({ key: `bad-${Date.now()}`, target: firstBad.key });
      return;
    }
    setProblem(undefined);
    setBusy(true);
    try {
      const result = await guestsService.submitRsvp(token, {
        version: inv.version,
        declined: false,
        note,
        guests: drafts.map((d) => ({ id: d.id, name: d.name, notes: d.notes, attending: d.cantCome ? [] : d.attending })),
      });
      reset(result.invitation);
      setEmailNote(
        result.emailSent === null ? undefined : result.emailSent ? c.done.emailSent(result.invitation.household.email) : c.done.emailFailed,
      );
      go("done");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) setGone(true);
        else if (err.code === "edited_elsewhere") await reload(c.rsvp.changedElsewhere, true);
        else if (err.code === "rsvp_closed") await reload(c.rsvp.closedNow);
        else if (err.status === 422) {
          setProblem(err.message);
          setFocus({ key: `422-${Date.now()}`, target: "alert" });
        } else setProblem(err.status === 429 ? c.rsvp.tooMany : c.rsvp.generic);
      } else setProblem(err instanceof NetworkError ? c.rsvp.offline : c.rsvp.generic);
      setFocus({ key: `err-${Date.now()}`, target: "alert" });
    } finally {
      setBusy(false);
    }
  }

  const datesLine = `${formatDateRange(inv.wedding.startDate, inv.wedding.endDate).toUpperCase()}${inv.wedding.city ? ` · ${inv.wedding.city.toUpperCase()}` : ""}`;

  if (view === "rsvp") {
    const tally = events.map((e) => ({
      label: e.name,
      value: String(drafts.filter((d) => !d.cantCome && d.attending.includes(e.id)).length),
    }));
    const full = drafts.length >= MAX_GUESTS_PER_HOUSEHOLD;
    return (
      <>
        <RsvpScreen
          header={header}
          back={{ label: c.rsvp.back, onClick: () => go(inv.rsvp.answered ? "done" : "invite") }}
          title={c.rsvp.title}
          intro={c.rsvp.intro}
          problem={problem}
          focus={focus}
          people={drafts.map((d) => ({
            key: d.key,
            name: d.name,
            sub: d.primary ? c.rsvp.mainContact : d.addedBy === "new" ? c.rsvp.newPerson : d.addedBy === "host" ? c.rsvp.addedByCouple : c.rsvp.addedByFamily,
            options: events.map((e) => ({ id: e.id, label: e.name, checked: !d.cantCome && d.attending.includes(e.id) })),
            cantCome: { label: c.rsvp.cantCome, checked: d.cantCome },
            error: errors[d.key],
            remove: d.primary
              ? undefined
              : { label: c.rsvp.remove, ariaLabel: c.rsvp.removeLabel(d.name), onClick: () => setDrafts((list) => list.filter((x) => x.key !== d.key)) },
            onToggle: (eventId) =>
              update(d.key, (x) => ({ ...x, attending: x.attending.includes(eventId) ? x.attending.filter((i) => i !== eventId) : [...x.attending, eventId] })),
            onCantCome: () => update(d.key, (x) => ({ ...x, cantCome: !x.cantCome })),
          }))}
          add={{ label: c.rsvp.add, onClick: () => setSheet({ name: "", notes: "", attending: events.map((e) => e.id) }), disabled: full ? c.rsvp.addFull(MAX_GUESTS_PER_HOUSEHOLD) : undefined }}
          tally={{ title: c.rsvp.tallyTitle, rows: tally }}
          note={{ label: c.rsvp.noteLabel, optional: c.rsvp.optional, value: note, max: RSVP_NOTE_MAX, onChange: setNote }}
          submit={{
            label: inv.rsvp.answered ? c.rsvp.submitChange : c.rsvp.submit,
            busy,
            busyLabel: c.rsvp.sending,
            onClick: submit,
            footnote: c.rsvp.emailCopy(inv.household.email),
          }}
        />
        {sheet && (
          <AddPersonSheet
            title={c.sheet.title}
            intro={c.sheet.intro}
            closeLabel={c.sheet.close}
            name={{ label: c.sheet.name, value: sheet.name, error: sheet.nameError, max: GUEST_NAME_MAX, onChange: (v) => setSheet({ ...sheet, name: v, nameError: undefined }) }}
            notes={{ label: c.sheet.notes, optional: c.sheet.optional, value: sheet.notes, max: GUEST_NOTES_MAX, onChange: (v) => setSheet({ ...sheet, notes: v }) }}
            events={{
              legend: c.sheet.events,
              note: c.sheet.eventsNote,
              error: sheet.eventsError,
              options: events.map((e) => ({ id: e.id, label: e.name, checked: sheet.attending.includes(e.id) })),
              onToggle: (id) =>
                setSheet({ ...sheet, eventsError: undefined, attending: sheet.attending.includes(id) ? sheet.attending.filter((i) => i !== id) : [...sheet.attending, id] }),
            }}
            submitLabel={c.sheet.submit(sheet.name)}
            onClose={() => setSheet(null)}
            onSubmit={() => {
              const nameError = sheet.name.trim() ? undefined : c.sheet.nameMissing;
              const eventsError = sheet.attending.length ? undefined : c.sheet.eventsMissing;
              if (nameError || eventsError) return setSheet({ ...sheet, nameError, eventsError });
              setDrafts((list) => [
                ...list,
                { key: `new-${counter}`, id: null, name: sheet.name.trim(), notes: sheet.notes.trim(), primary: false, addedBy: "new", attending: sheet.attending, cantCome: false },
              ]);
              setCounter((n) => n + 1);
              setSheet(null);
            }}
          />
        )}
      </>
    );
  }

  if (view === "done") {
    const attendingIn = (eventId: string) =>
      inv.guests.filter((g) => g.attendance.some((a) => a.eventId === eventId && a.status === "attending")).map((g) => first(g.name));
    const notComing = inv.guests.filter((g) => !g.attendance.some((a) => a.status === "attending")).map((g) => g.name);
    const declined = inv.rsvp.status === "declined";
    const primary = inv.guests.find((g) => g.isPrimary)?.name ?? inv.household.displayName;
    const rows = events.map((e) => {
      const who = attendingIn(e.id);
      return { name: e.name, who: who.length ? who.join(", ") : c.done.nobody, badge: c.done.going(who.length) };
    });
    const closed = !inv.open;
    return (
      <DoneScreen
        header={header}
        closedBadge={closed ? c.closed.badge(inv.deadline) : undefined}
        title={closed ? c.closed.title(inv.wedding.city) : declined ? c.done.declinedTitle : c.done.title(first(primary))}
        body={closed ? (inv.rsvp.answered ? c.closed.body : c.closed.noReplyBody) : declined ? c.done.declinedBody(inv.wedding.couple) : c.done.body(inv.wedding.couple)}
        emailNote={closed ? undefined : emailNote}
        summary={{
          title: c.done.summaryTitle,
          rows,
          declinedNote: notComing.length && !declined ? c.done.cantMakeIt(notComing) : undefined,
          note: inv.rsvp.note || undefined,
        }}
        help={closed ? { title: c.closed.help.title, body: c.closed.help.body(inv.wedding.couple) } : undefined}
        actions={[
          ...(closed ? [] : [{ label: c.done.change, onClick: startRsvp }]),
          { label: c.done.viewInvitation, onClick: () => go("invite") },
        ]}
        footnote={closed ? undefined : c.done.changeUntil(inv.deadline)}
        photos={closed ? undefined : c.done.photos}
      />
    );
  }

  return (
    <InvitationScreen
      header={header}
      card={{ eyebrow: c.card.eyebrow, bride: first(inv.wedding.bride), groom: first(inv.wedding.groom), invite: c.card.invite, datesLine }}
      greeting={{ eyebrow: c.greeting.eyebrow, name: inv.household.displayName, body: c.greeting.body(events.length) }}
      events={events}
      action={
        inv.rsvp.answered
          ? { label: c.changeButton, onClick: () => go("done") }
          : inv.open && events.length
            ? { label: c.rsvpButton, onClick: startRsvp }
            : null
      }
      footnote={inv.open ? c.replyBy(inv.deadline) : c.closed.footnote(inv.deadline, inv.wedding.couple)}
      photos={c.photos}
      privacy={c.privacy}
    />
  );
}
