// End-to-end check of Guests & invitations: the guest list, households, the private family link,
// the RSVP form (people added and removed, events per person), per-event headcounts, the deadline,
// reopening, new links, permissions, cross-wedding access, event deletion and the CSV export.
// Run with the app on http://localhost:3000 (or BASE_URL):  node --env-file=.env.local e2e/guests.mjs
// Uses throwaway accounts (test+<timestamp>…@example.com).
import { chromium } from "playwright";
import mongoose from "mongoose";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "e2e/screenshots/guests";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
const istDay = (n) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return new Date(new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
};
const seen = (locator) => locator.filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
const tokenOf = (link) => link.split("/i/")[1];

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const oid = (id) => new mongoose.Types.ObjectId(id);

const stamp = Date.now();
const password = "testpass123";
const wedding = (bride, groom) => ({ brideName: bride, groomName: groom, creatorRole: "bride", story: "", startDate: istDay(70), endDate: istDay(72), city: "Jodhpur", venueName: "" });

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
const mpage = await (await browser.newContext()).newPage();
const opage = await (await browser.newContext()).newPage();
const guest = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
const main = (p = page) => p.locator("main:visible");

try {
  // First request to a freshly started server: a family link must work before anything else has
  // opened the database (this failed on Vercel when the rate-limit check ran first).
  check("a fresh server answers a family link (404 for a made-up one)", (await guest.request.get(`${BASE}/api/v1/public/invitations/${"b".repeat(43)}`)).status() === 404);

  // Admin, wedding, three events, a member, and a second wedding.
  await page.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Sunaina Kashyap", email: `test+${stamp}g@example.com`, password } });
  const weddingId = (await (await page.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Sunaina Kashyap", "Siddharth Singh") })).json()).data.wedding.id;
  const W = `${BASE}/api/v1/weddings/${weddingId}`;
  const ev = async (name, day, start = "19:00") =>
    (await (await page.request.post(`${W}/events`, { data: { name, date: istDay(day), startTime: start, endTime: "23:00", venue: { name: "Ratanada Haveli", address: "" } } })).json()).data.event;
  const haldi = await ev("Haldi", 69, "10:00");
  const sangeet = await ev("Sangeet", 70);
  const reception = await ev("Reception", 72);
  const msign = await mpage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Priya Sharma", email: `test+${stamp}gm@example.com`, password } });
  const memberId = (await msign.json()).data.user.id;
  await db.collection("workspacemembers").insertOne({ weddingId: oid(weddingId), userId: oid(memberId), role: "member", joinedAt: new Date(), createdAt: new Date(), updatedAt: new Date() });
  await opage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Other Admin", email: `test+${stamp}go@example.com`, password } });
  await opage.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Asha Rao", "Vikram Rao") });
  check("setup: wedding, events, member and another wedding", Boolean(haldi?.id && sangeet?.id && reception?.id && memberId));

  // The page and its empty state.
  await page.goto(`${BASE}/dashboard`);
  await page.locator("nav:visible a", { hasText: "Guests & invitations" }).first().click();
  await page.waitForURL("**/dashboard/guests");
  check("sidebar opens Guests & invitations", await seen(main().getByRole("heading", { level: 1, name: "Guests & invitations" })));
  check("empty list explains what to do", await seen(main().getByText("No households yet.")));

  // Add a household through the panel, invited to two of the three events.
  await main().getByRole("button", { name: "+ Add household" }).click();
  check("panel opens with focus on the household name", (await page.evaluate(() => document.activeElement?.id ?? "")).endsWith("-displayName"));
  await main().getByLabel("Household name").fill("");
  await main().getByLabel(/^Email/).fill("not-an-email");
  await main().getByRole("button", { name: "Add and send invitation" }).click();
  check("missing name is flagged", await seen(main().getByText("Enter the household's name")));
  check("missing main contact is flagged", await seen(main().getByText("Enter the main contact's name")));
  check("a bad email is flagged", await seen(main().getByText("Enter an email like name@example.com")));
  await main().getByLabel("Household name").fill("Mr. Sharma & Family");
  await main().getByLabel("Main contact's name").fill("Rajesh Sharma");
  await main().getByLabel(/^Email/).fill(`test+${stamp}rajesh@example.com`);
  await main().getByLabel(/^Mobile number/).fill("+91 98765 43210");
  await main().getByLabel("Haldi", { exact: true }).uncheck();
  await main().getByRole("button", { name: "Add and send invitation" }).click();
  check("adding shows a confirmation", await seen(main().getByText(/Mr\. Sharma & Family added/)));
  // The invitation is emailed straight away. Test addresses are refused by Resend's test mode, so
  // the attempt is recorded and shown as "Couldn't send" (or "Sent" where email goes through).
  const invites = await db.collection("emailmessages").countDocuments({ type: "invitation", weddingId: oid(weddingId) });
  check("adding emails the invitation straight away", invites === 1, String(invites));
  check("the new household's link is shown", await seen(main().getByText(/\/i\/[A-Za-z0-9_-]{40,}/)));
  const link = (await main().getByText(/\/i\/[A-Za-z0-9_-]{40,}/).first().innerText()).trim();
  const token = tokenOf(link);
  const list1 = (await (await page.request.get(`${W}/households`)).json()).data;
  const sharma = list1.households[0];
  check("the list has the household, invited to Sangeet and Reception", list1.total === 1 && sharma.display.invited === "Sangeet, Reception", sharma?.display.invited);
  const stored = await db.collection("households").findOne({ _id: oid(sharma.id) });
  check("the link itself is not stored, only its hash and an encrypted copy", stored.invite.tokenHash.length === 64 && !JSON.stringify(stored).includes(token));
  check("phone is kept as digits", stored.phone === "+919876543210", stored.phone);
  const H = `${W}/households/${sharma.id}`;
  const copied = (await (await page.request.get(`${H}/invite-link`)).json()).data.link;
  check("the couple can fetch the same link again", copied === link);

  const listed = (await (await page.request.get(`${W}/households`)).json()).data.households[0];
  check("the list shows the invitation's state", ["sent", "failed"].includes(listed.invitation.status) && /^(Sent|Couldn't send)/.test(listed.invitation.label), listed.invitation.label);
  check("email is required (422)", (await page.request.post(`${W}/households`, { data: { displayName: "No Email", primaryGuestName: "X", invitedEventIds: [sangeet.id] } })).status() === 422);
  check("email can't be cleared (422)", (await page.request.patch(`${W}/households/${sharma.id}`, { data: { version: sharma.version, email: "" } })).status() === 422);

  // A second household for the cross-household checks.
  const iyers = (await (await page.request.post(`${W}/households`, { data: { displayName: "The Iyers", primaryGuestName: "Priya Iyer", email: `test+${stamp}iyer@example.com`, invitedEventIds: [haldi.id] } })).json()).data;
  const iyerToken = tokenOf(iyers.link);

  // A family the couple answered for only in part is still waiting for a reply.
  const iyerHH = (await (await page.request.get(`${W}/households/${iyers.household.id}`)).json()).data.household;
  await page.request.post(`${W}/households/${iyerHH.id}/guests`, { data: { version: iyerHH.version, name: "Arjun Iyer" } });
  const iyerTwo = (await (await page.request.get(`${W}/households/${iyerHH.id}`)).json()).data.household;
  const partly = (await (await page.request.patch(`${W}/households/${iyerHH.id}/guests/${iyerTwo.guests[0].id}`, { data: { version: iyerTwo.version, attendance: [{ eventId: haldi.id, status: "not_attending" }] } })).json()).data.household;
  check("one 'not coming' doesn't mark the family declined", partly.rsvp.status === "not_responded", partly.rsvp.status);
  const noop = await page.request.patch(`${W}/households/${iyerHH.id}`, { data: { version: partly.version } });
  check("an edit that changes nothing keeps the version", noop.status() === 200 && (await noop.json()).data.household.version === partly.version);
  check("reopening before the deadline is refused (409)", (await page.request.post(`${W}/households/${iyerHH.id}/rsvp/reopen`, { data: { version: partly.version } })).status() === 409);

  // The family's page: only their events, no sign-in.
  const pub = await guest.request.get(`${BASE}/api/v1/public/invitations/${token}`);
  const inv = (await pub.json()).data.invitation;
  check("the public link works without signing in", pub.status() === 200);
  check("it shows only the household's two events", inv.events.length === 2 && inv.events.every((e) => e.id !== haldi.id), inv.events.map((e) => e.name).join(","));
  check("it does not leak other households", !JSON.stringify(inv).includes("Iyer"));
  await guest.goto(link);
  check("invitation greets the household", await seen(guest.getByRole("heading", { name: "Mr. Sharma & Family" })));
  check("invitation names the couple", await seen(guest.getByRole("heading", { level: 1, name: /Sunaina/ })));
  const invText = await guest.locator("main").innerText();
  check("Haldi is not on their invitation", !invText.includes("Haldi") && invText.includes("Sangeet") && invText.includes("Reception"));
  check("the page is not indexed", (await guest.locator('meta[name="robots"]').getAttribute("content"))?.includes("noindex"));
  await guest.getByRole("button", { name: "RSVP for your family" }).click();
  check("RSVP form opens", await seen(guest.getByRole("heading", { name: "Who's coming?" })));
  check("the address remembers the step", guest.url().includes("step=rsvp"));
  await guest.getByRole("button", { name: "Send RSVP" }).click();
  check("sending with no answers asks for one", await seen(guest.getByText(/Pick at least one celebration for Rajesh Sharma/)));
  const rajesh = guest.getByRole("group", { name: "Rajesh Sharma" });
  await rajesh.getByLabel("Sangeet").check();
  await rajesh.getByLabel("Reception").check();

  // Add two people: one coming to the Sangeet only, one who will be removed later.
  await guest.getByRole("button", { name: "+ Add a family member or friend" }).click();
  const sheet = guest.getByRole("dialog", { name: "Add someone" });
  check("the add sheet is a dialog with focus on the name", await seen(sheet) && (await guest.evaluate(() => document.activeElement?.getAttribute("autocomplete"))) === "name");
  await sheet.getByRole("button", { name: /^Add/ }).click();
  check("the sheet asks for a name", await seen(sheet.getByText("Enter their name")));
  await sheet.getByLabel("Full name").fill("Kabir Sharma");
  await sheet.getByLabel("Reception").uncheck();
  await sheet.getByRole("button", { name: "Add Kabir" }).click();
  await guest.getByRole("button", { name: "+ Add a family member or friend" }).click();
  await guest.getByRole("dialog").getByLabel("Full name").fill("Meher Sharma");
  await guest.getByRole("dialog").getByRole("button", { name: "Add Meher" }).click();
  check("added people appear on the form", await seen(guest.getByRole("group", { name: "Kabir Sharma" })) && await seen(guest.getByRole("group", { name: "Meher Sharma" })));
  const tally = await guest.getByText("YOUR FAMILY'S HEADCOUNT").locator("..").innerText();
  check("the headcount adds up while filling in", /Sangeet\s*3/.test(tally) && /Reception\s*2/.test(tally), tally.replace(/\n/g, " | "));
  await guest.getByLabel(/A note for the couple/).fill("Kabir has exams on the 14th.");
  await guest.getByRole("button", { name: "Send RSVP" }).click();
  check("sending shows the thank-you", await seen(guest.getByRole("heading", { name: "Thank you, Rajesh" })));
  const doneText = await guest.locator("main").innerText();
  check("the summary lists who is coming", /Sangeet[\s\S]*Rajesh, Kabir, Meher[\s\S]*3 going/.test(doneText) && /Reception[\s\S]*Rajesh, Meher[\s\S]*2 going/.test(doneText), doneText.slice(0, 300).replace(/\n/g, " | "));
  check("the thank-you mentions the photo emails", doneText.includes("After each celebration, we'll email you a link to share your photos."));
  const confirmations = await db.collection("emailmessages").countDocuments({ type: "rsvp_confirmation", householdId: oid(sharma.id) });
  check("a confirmation email was attempted", confirmations === 1, String(confirmations));

  // The couple's numbers come from the server and count only people who said yes.
  let summary = (await (await page.request.get(`${W}/rsvp-summary`)).json()).data;
  const count = (id) => summary.events.find((e) => e.id === id);
  check("Sangeet counts 3 attending", count(sangeet.id).attending === 3, JSON.stringify(count(sangeet.id)));
  check("Reception counts 2 attending, 1 not", count(reception.id).attending === 2 && count(reception.id).notAttending === 1, JSON.stringify(count(reception.id)));
  check("Haldi counts only the Iyers, nobody attending yet", count(haldi.id).attending === 0 && count(haldi.id).pending === 1 && count(haldi.id).notAttending === 1, JSON.stringify(count(haldi.id)));
  check("households by state are right", summary.byStatus.responded === 1 && summary.byStatus.not_responded === 1, JSON.stringify(summary.byStatus));

  // Changing the RSVP: remove Meher, Kabir can't come after all.
  await guest.getByRole("button", { name: "Change our RSVP" }).click();
  await guest.getByRole("group", { name: "Meher Sharma" }).getByRole("button", { name: "Remove" }).click();
  await guest.getByRole("group", { name: "Kabir Sharma" }).getByLabel("Can't make it to any").check();
  await guest.getByRole("button", { name: "Save changes" }).click();
  check("changes save", await seen(guest.getByRole("heading", { name: "Thank you, Rajesh" })));
  summary = (await (await page.request.get(`${W}/rsvp-summary`)).json()).data;
  check("after the change Sangeet counts 1", count(sangeet.id).attending === 1 && count(sangeet.id).notAttending === 1, JSON.stringify(count(sangeet.id)));
  check("Meher is gone from the household", (await db.collection("guests").countDocuments({ householdId: oid(sharma.id) })) === 2);
  check("a second confirmation was attempted", (await db.collection("emailmessages").countDocuments({ type: "rsvp_confirmation", householdId: oid(sharma.id) })) === 2);

  // The API refuses what the form can't send.
  const fresh = (await (await guest.request.get(`${BASE}/api/v1/public/invitations/${token}`)).json()).data.invitation;
  const primaryId = fresh.guests.find((g) => g.isPrimary).id;
  const put = (t, data) => guest.request.put(`${BASE}/api/v1/public/invitations/${t}/rsvp`, { data });
  const base = { version: fresh.version, declined: false, note: "", guests: [{ id: primaryId, name: "Rajesh Sharma", notes: "", attending: [sangeet.id] }] };
  check("a stale version is refused (409)", (await put(token, { ...base, version: new Date(0).toISOString() })).status() === 409);
  check("an event they aren't invited to is refused (422)", (await put(token, { ...base, guests: [{ ...base.guests[0], attending: [haldi.id] }] })).status() === 422);
  const iyerPrimary = (await (await guest.request.get(`${BASE}/api/v1/public/invitations/${iyerToken}`)).json()).data.invitation.guests[0].id;
  check("another family's person can't be edited (422)", (await put(token, { ...base, guests: [base.guests[0], { id: iyerPrimary, name: "X", notes: "", attending: [] }] })).status() === 422);
  check("the main contact can't be removed (422)", (await put(token, { ...base, guests: [{ id: null, name: "Someone", notes: "", attending: [sangeet.id] }] })).status() === 422);
  check("more than 50 people is refused (422)", (await put(token, { ...base, guests: Array.from({ length: 51 }, (_, i) => ({ id: i ? null : primaryId, name: `P${i}`, notes: "", attending: [] })) })).status() === 422);
  check("nothing changed after the refusals", (await db.collection("guests").countDocuments({ householdId: oid(sharma.id) })) === 2);
  check("a made-up link is 404", (await guest.request.get(`${BASE}/api/v1/public/invitations/${"x".repeat(43)}`)).status() === 404);

  // The couple's side: the household panel.
  await page.goto(`${BASE}/dashboard/guests?household=${sharma.id}`);
  check("a link to a household opens its panel", await seen(main().getByRole("heading", { level: 2, name: "Mr. Sharma & Family" })));
  check("the panel shows the family's note", await seen(main().getByText("Kabir has exams on the 14th.")));
  const kabirReception = main().getByLabel("Kabir Sharma, Reception");
  await kabirReception.selectOption("attending");
  const answered = await page
    .waitForFunction(async (url) => {
      const s = (await (await fetch(url)).json()).data;
      return s.events.some((e) => e.name === "Reception" && e.attending === 2);
    }, `/api/v1/weddings/${weddingId}/rsvp-summary`, { timeout: 10000 })
    .then(() => true, () => false);
  check("the couple can answer for someone", answered);
  await main().getByLabel("Add someone to this family").fill("Anita Sharma");
  await main().getByRole("button", { name: "Add person" }).click();
  check("the couple can add a person", await seen(main().getByText("Anita Sharma")));
  const rowText = await main().getByRole("table").innerText();
  check("the list shows how many are coming", await seen(main().getByRole("table").getByText("2 of 3 coming")), rowText.replace(/\n/g, " | "));

  // Deadline: closes the family's page; reopening lets them in again.
  check("a past deadline is refused (422)", (await page.request.patch(W, { data: { rsvpDeadline: istDay(-1) } })).status() === 422);
  check("a deadline after the wedding starts is refused (422)", (await page.request.patch(W, { data: { rsvpDeadline: istDay(80) } })).status() === 422);
  check("the deadline can be set", (await page.request.patch(W, { data: { rsvpDeadline: istDay(5) } })).status() === 204);
  await db.collection("weddings").updateOne({ _id: oid(weddingId) }, { $set: { "rsvp.deadline": new Date(`${istDay(-1)}T00:00:00Z`) } });
  const closed = (await (await guest.request.get(`${BASE}/api/v1/public/invitations/${token}`)).json()).data.invitation;
  check("after the deadline the page is closed", closed.open === false);
  check("after the deadline a change is refused (409 rsvp_closed)", (await (await put(token, { ...base, version: closed.version })).json()).error?.code === "rsvp_closed");
  await guest.goto(link);
  check("the family sees the closed view", await seen(guest.getByText(/RSVPS CLOSED ON/)));
  check("…with no way to change it", !(await guest.getByRole("button", { name: "Change our RSVP" }).count()));
  await page.reload();
  await main().getByRole("button", { name: "Reopen their RSVP" }).click();
  check("the couple can reopen one family", await seen(main().getByText("They can change their RSVP again.")));
  const reopened = (await (await guest.request.get(`${BASE}/api/v1/public/invitations/${token}`)).json()).data.invitation;
  check("the reopened family can change it again", reopened.open === true && (await put(token, { ...base, version: reopened.version })).status() === 200);
  const late = (await (await page.request.post(`${W}/households`, { data: { displayName: "Late Addition", primaryGuestName: "Ravi Late", email: `test+${stamp}late@example.com`, invitedEventIds: [reception.id] } })).json()).data;
  const lateInv = (await (await guest.request.get(`${BASE}/api/v1/public/invitations/${tokenOf(late.link)}`)).json()).data.invitation;
  check("a family added after the deadline can still reply", lateInv.open === true);
  await page.request.delete(`${W}/households/${late.household.id}`);
  await page.request.patch(W, { data: { rsvpDeadline: null } });

  // A new link: the old one stops working.
  await page.reload();
  await main().getByRole("button", { name: "Make a new link" }).click();
  await main().getByRole("group", { name: "Make a new link" }).getByRole("button", { name: "Make a new link" }).click();
  check("making a new link confirms", await seen(main().getByText(/New link made/)));
  check("the new link is emailed to the family", (await db.collection("emailmessages").countDocuments({ type: "invitation", householdId: oid(sharma.id) })) === 2);
  await main().getByRole("button", { name: "Send invitation again" }).click();
  const resent = await (async () => {
    for (let i = 0; i < 40; i++) {
      if ((await db.collection("emailmessages").countDocuments({ type: "invitation", householdId: oid(sharma.id) })) === 3) return true;
      await new Promise((r) => setTimeout(r, 250));
    }
    return false;
  })();
  check("'Send invitation again' sends it", resent);
  await guest.goto(link);
  check("the old link shows 'doesn't work'", await seen(guest.getByRole("heading", { name: "This invitation link doesn't work" })));
  check("…without any wedding details", !(await guest.locator("main").innerText()).includes("Sunaina"));
  const newLink = (await (await page.request.get(`${H}/invite-link`)).json()).data.link;
  check("the new link works", newLink !== link && (await guest.request.get(`${BASE}/api/v1/public/invitations/${tokenOf(newLink)}`)).status() === 200);

  // Filters and search.
  await page.goto(`${BASE}/dashboard/guests`);
  await main().getByRole("button", { name: /^No response/ }).click();
  await page.waitForTimeout(500);
  let tableText = await main().getByRole("table").innerText();
  check("No response shows only families without an answer", tableText.includes("The Iyers") && !tableText.includes("Sharma"));
  await main().getByRole("button", { name: /^All/ }).click();
  await main().getByLabel("Search households").fill("shar");
  await page.waitForTimeout(800);
  tableText = await main().getByRole("table").innerText();
  check("search finds by name", tableText.includes("Sharma") && !tableText.includes("Iyers"));
  await main().getByLabel("Search households").fill("");
  await main().getByLabel("Filter by event").selectOption({ label: "Haldi" });
  await page.waitForTimeout(600);
  tableText = await main().getByRole("table").innerText();
  check("the event filter shows who is invited to it", tableText.includes("Iyers") && !tableText.includes("Sharma"));

  // Permissions and isolation.
  const mW = (path = "") => `${W}${path}`;
  // Sending again: a member may retry a failed send or a changed address, not remind (PRD 9.5).
  const iyerNow = (await (await page.request.get(`${W}/households/${iyers.household.id}`)).json()).data.household;
  await db.collection("households").updateOne({ _id: oid(iyerNow.id) }, { $set: { "invitation.status": "sent", "invitation.sentTo": iyerNow.email } });
  check("a member can't re-send to someone who has it (403)", (await mpage.request.post(mW(`/households/${iyerNow.id}/invitation/send`))).status() === 403);
  check("the bride or groom can send it again", (await page.request.post(mW(`/households/${iyerNow.id}/invitation/send`))).status() === 200);
  await db.collection("households").updateOne({ _id: oid(iyerNow.id) }, { $set: { "invitation.status": "sent", "invitation.sentTo": iyerNow.email } });
  const moved = (await (await page.request.patch(`${W}/households/${iyerNow.id}`, { data: { version: (await (await page.request.get(`${W}/households/${iyerNow.id}`)).json()).data.household.version, email: `test+${stamp}iyer2@example.com` } })).json()).data.household;
  check("a changed email shows as not sent yet", moved.invitation.status === "not_sent", moved.invitation.label);
  check("…and a member can send to the new address", (await mpage.request.post(mW(`/households/${iyerNow.id}/invitation/send`))).status() === 200);
  check("a member can add a household (201)", (await mpage.request.post(mW("/households"), { data: { displayName: "The Fernandes family", primaryGuestName: "Joe Fernandes", email: `test+${stamp}joe@example.com`, invitedEventIds: [sangeet.id] } })).status() === 201);
  check("a member can't delete a household (403)", (await mpage.request.delete(mW(`/households/${sharma.id}`))).status() === 403);
  check("a member can't export (403)", (await mpage.request.get(mW("/guests/export"))).status() === 403);
  check("a member can't set the deadline (403)", (await mpage.request.patch(W, { data: { rsvpDeadline: null } })).status() === 403);
  check("another wedding's admin can't see the list (404)", (await opage.request.get(mW("/households"))).status() === 404);
  check("another wedding's admin can't open a household (404)", (await opage.request.get(mW(`/households/${sharma.id}`))).status() === 404);
  check("signed out is 401", (await guest.request.get(mW("/households"))).status() === 401);
  check("a household from another wedding id is 404", (await page.request.get(`${W}/households/${new mongoose.Types.ObjectId()}`)).status() === 404);

  // Version check on the couple's side.
  const current = (await (await page.request.get(H)).json()).data.household;
  check("an edit from an old version is refused (409)", (await page.request.patch(H, { data: { version: new Date(0).toISOString(), notes: "x" } })).status() === 409);
  check("an edit from the current version saves", (await page.request.patch(H, { data: { version: current.version, notes: "Close family" } })).status() === 200);
  check("an unknown event is refused (422)", (await page.request.patch(H, { data: { version: (await (await page.request.get(H)).json()).data.household.version, invitedEventIds: [new mongoose.Types.ObjectId().toString()] } })).status() === 422);

  // CSV export.
  await page.request.post(`${W}/households`, { data: { displayName: "=HYPERLINK(\"x\")", primaryGuestName: "+Danger", email: `test+${stamp}x@example.com`, invitedEventIds: [haldi.id] } });
  const csvRes = await page.request.get(`${W}/guests/export`);
  const csv = await csvRes.text();
  check("export is a CSV download", csvRes.headers()["content-type"]?.startsWith("text/csv") && csvRes.headers()["content-disposition"]?.includes("attachment"));
  check("export has a column per event", csv.split("\r\n")[0].includes("Haldi") && csv.split("\r\n")[0].includes("Reception"));
  check("phones are exported as they are", csv.includes(",+919876543210,"));
  check("export lists each person with their answers", /Rajesh Sharma,Yes,Couple,[^\r]*,Not invited,Yes,(Yes|No)\r?$/m.test(csv), csv.split("\r\n").find((l) => l.includes("Rajesh")));
  check("formula-looking cells are made safe", csv.includes(`"'=HYPERLINK(""x"")"`) && csv.includes("'+Danger"));

  // Deleting an event takes it off every invitation and every count.
  check("deleting the event succeeds", (await page.request.delete(`${W}/events/${sangeet.id}?confirm=true`)).status() === 204);
  const after = (await (await page.request.get(H)).json()).data.household;
  check("deleting an event uninvites households", after.invitedEventIds.length === 1 && after.invitedEventIds[0] === reception.id);
  summary = (await (await page.request.get(`${W}/rsvp-summary`)).json()).data;
  check("…and drops it from the counts", !summary.events.some((e) => e.id === sangeet.id));
  const leftover = await db.collection("guests").countDocuments({ weddingId: oid(weddingId), "attendance.eventId": oid(sangeet.id) });
  check("…and from everyone's answers", leftover === 0, String(leftover));
  const fern = await db.collection("households").findOne({ weddingId: oid(weddingId), displayName: "The Fernandes family" });
  check("a family invited only to it has no events left", fern.invitedEventIds.length === 0);

  // Delete a household.
  await page.goto(`${BASE}/dashboard/guests?household=${iyers.household.id}`);
  await main().getByRole("button", { name: "Remove this household" }).click();
  await main().getByRole("button", { name: "Remove household" }).click();
  check("removing a household confirms", await seen(main().getByText("The Iyers removed")));
  check("its people are gone too", (await db.collection("guests").countDocuments({ householdId: oid(iyers.household.id) })) === 0);
  check("its link stops working", (await guest.request.get(`${BASE}/api/v1/public/invitations/${iyerToken}`)).status() === 404);

  // Phones and screenshots.
  const liveLink = newLink;
  await guest.goto(liveLink);
  for (const [label, action] of [
    ["invitation", async () => {}],
    ["rsvp", async () => guest.goto(`${liveLink}?step=rsvp`)],
    ["thanks", async () => guest.goto(liveLink)],
  ]) {
    await action();
    await guest.waitForSelector("main");
    const overflow = await guest.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`guest ${label}: no horizontal scroll at 390px`, overflow <= 0, `${overflow}px`);
    await guest.screenshot({ path: `${OUT}/guest-${label}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [label, url] of [["list", "/dashboard/guests"], ["panel", `/dashboard/guests?household=${sharma.id}`]]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForSelector("main h1");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`${label}: no horizontal scroll at 390px`, overflow <= 0, `${overflow}px`);
    await page.screenshot({ path: `${OUT}/phone-${label}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [name, url] of [["list", "/dashboard/guests"], ["panel", `/dashboard/guests?household=${sharma.id}`]]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForSelector("main h1");
    await page.screenshot({ path: `${OUT}/desktop-${name}.png`, fullPage: true });
  }

  const log = await db.collection("activitylogs").find({ weddingId: oid(weddingId), module: "guests" }).toArray();
  const actions = new Set(log.map((l) => l.action));
  check(
    "changes are logged, including the family's own",
    ["created", "rsvp_submitted", "rsvp_changed", "link_replaced", "rsvp_reopened", "deleted"].every((a) => actions.has(a)) && log.some((l) => l.actor.kind === "guest"),
    [...actions].join(","),
  );
} catch (err) {
  check("run completed", false, err instanceof Error ? err.message.split("\n")[0] : String(err));
  await page.screenshot({ path: `${OUT}/failure-admin.png`, fullPage: true }).catch(() => {});
  await guest.screenshot({ path: `${OUT}/failure-guest.png`, fullPage: true }).catch(() => {});
} finally {
  await browser.close();
  await mongoose.disconnect();
  console.log(results.join("\n"));
  const failed = results.some((r) => r.startsWith("FAIL"));
  console.log(failed ? "E2E: FAILED" : "E2E: ALL PASSED");
  process.exitCode = failed ? 1 : 0;
}
