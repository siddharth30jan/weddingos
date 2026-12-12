// End-to-end check of Events: empty state, new event panel, list and timeline, event page,
// schedule, edit, delete, the overview card, permissions and cross-wedding access.
// Run with the dev server on http://localhost:3000:  node --env-file=.env.local e2e/events.mjs
// Uses throwaway accounts (test+<timestamp>…@example.com).
import { chromium } from "playwright";
import mongoose from "mongoose";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "e2e/screenshots/events";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
const istDay = (n) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return new Date(new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
};
/** Waits up to 10 s for something to appear (isVisible() alone doesn't wait). */
const seen = (locator) => locator.filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

const stamp = Date.now();
const adminEmail = `test+${stamp}e@example.com`;
const memberEmail = `test+${stamp}em@example.com`;
const outsiderEmail = `test+${stamp}eo@example.com`;
const password = "testpass123";
const wedding = (bride, groom) => ({ brideName: bride, groomName: groom, creatorRole: "bride", story: "", startDate: istDay(70), endDate: istDay(72), city: "Jodhpur", venueName: "Umaid Bhawan Palace" });

const browser = await chromium.launch();
const adminCtx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const memberCtx = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const outsiderCtx = await browser.newContext();
const page = await adminCtx.newPage();
const mpage = await memberCtx.newPage();
const opage = await outsiderCtx.newPage();
const main = (p = page) => p.locator("main:visible");

try {
  // Admin with a wedding; a member added directly (invites are covered by e2e/members.mjs).
  check("admin signs up", (await page.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Sunaina Kashyap", email: adminEmail, password } })).status() === 201);
  const created = await page.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Sunaina Kashyap", "Siddharth Singh") });
  const weddingId = (await created.json()).data.wedding.id;
  const W = `${BASE}/api/v1/weddings/${weddingId}`;
  check("admin creates a wedding", created.status() === 201);

  const msignup = await mpage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Priya Sharma", email: memberEmail, password } });
  const memberId = (await msignup.json()).data.user.id;
  await db.collection("workspacemembers").insertOne({
    weddingId: new mongoose.Types.ObjectId(weddingId),
    userId: new mongoose.Types.ObjectId(memberId),
    role: "member",
    joinedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Overview before any event.
  await page.goto(`${BASE}/dashboard`);
  await page.waitForSelector("h1");
  check("overview shows the Upcoming events card", await seen(main().getByRole("heading", { name: "Upcoming events" })));
  check("overview card says there are no events yet", await seen(main().getByText("No events yet.")));
  const nav = await page.locator("nav:visible").first().innerText();
  check("sidebar Events is a link, not Soon", (await page.locator("nav:visible a", { hasText: "Events" }).count()) > 0);
  check("sidebar still marks unbuilt sections Soon", nav.includes("Soon"));

  // Guests & invitations' Soon tag stays inside the sidebar.
  const overflowTag = await page.evaluate(() => {
    const aside = document.querySelector("aside");
    if (!aside) return 999;
    const edge = aside.getBoundingClientRect().right;
    return Math.max(0, ...[...aside.querySelectorAll("span")].filter((s) => s.textContent === "Soon").map((s) => s.getBoundingClientRect().right - edge));
  });
  check("Soon tags stay inside the sidebar", overflowTag <= 0, `${overflowTag}px`);

  // Empty Events page and the New event panel.
  await page.locator("nav:visible a", { hasText: "Events" }).first().click();
  await page.waitForURL("**/dashboard/events");
  check("events page starts empty", await seen(main().getByText("No events yet")));
  check("sidebar marks Events as current", (await page.locator("nav:visible a[aria-current=page]").first().innerText()) === "Events");
  await main().getByRole("button", { name: "+ Add your first event" }).click();
  check("panel offers popular names", await seen(main().getByRole("button", { name: "Sangeet", exact: true })));
  check("panel says which time zone times are in", await seen(main().getByText(/Times are in India Standard Time/)));
  await main().getByRole("button", { name: "Sangeet", exact: true }).click();
  check("picking a suggestion fills the name", (await main().getByLabel("Event name").inputValue()) === "Sangeet");
  await main().getByRole("button", { name: "Add event" }).click();
  check("missing date shows an error", await seen(main().getByText("Enter the date")));
  check("missing start time shows an error", await seen(main().getByText("Enter the start time")));
  check("focus moves to the date", (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "date");

  await main().getByLabel("Date").fill(istDay(-2));
  await main().getByLabel("Starts").fill("19:00");
  await main().getByLabel("Ends").fill("00:00");
  await main().getByRole("button", { name: "Add event" }).click();
  check("a past date is refused by the server", await seen(main().getByText("Pick today or a later date")));

  await main().getByLabel("Date").fill(istDay(71));
  await main().getByLabel("Where").fill("Main lawn");
  await main().getByLabel("Description").fill("Family performances, DJ and dinner.");
  await main().getByRole("button", { name: "Add event" }).click();
  check("adding shows a confirmation", await seen(main().getByText("Sangeet added")));
  check("the card shows place and time range", await seen(main().getByText("Main lawn · 7:00 PM – midnight")));
  check("focus returns to + New event", (await page.evaluate(() => document.activeElement?.textContent)) === "+ New event");

  // Two more through the API; the list sorts and groups them.
  const mk = (data) => page.request.post(`${W}/events`, { data });
  const mehendi = await mk({ name: "Mehendi", date: istDay(70), startTime: "16:00", endTime: "21:00", venue: { name: "Garden courtyard", address: "" } });
  check("API creates an event (201)", mehendi.status() === 201);
  const reception = await mk({ name: "Reception", date: istDay(72), startTime: "21:30", endTime: "01:00", venue: { name: "Durbar hall", address: "" }, description: "" });
  const receptionEvent = (await reception.json()).data.event;
  check("an end before the start ends the next day", receptionEvent.endsNextDay === true && receptionEvent.display.timeRange === "9:30 PM – 1:00 AM");

  await page.reload();
  const listText = await main().innerText();
  check("subtitle counts events and days", /3 events over 3 days/.test(listText), listText.split("\n").slice(0, 3).join(" | "));
  check("events are in time order", listText.indexOf("Mehendi") < listText.indexOf("Sangeet") && listText.indexOf("Sangeet") < listText.indexOf("Reception"));
  check("same-period range says the period once", listText.includes("4:00 – 9:00 PM"));

  // Validation the form can't reach.
  const bad = async (data) => (await mk(data)).status();
  check("end equal to start is refused (422)", (await bad({ name: "X", date: istDay(70), startTime: "10:00", endTime: "10:00" })) === 422);
  check("a 25:00 start is refused (422)", (await bad({ name: "X", date: istDay(70), startTime: "25:00", endTime: "10:00" })) === 422);
  check("30 February is refused (422)", (await bad({ name: "X", date: "2027-02-30", startTime: "09:00", endTime: "10:00" })) === 422);
  check("unknown fields are refused (422)", (await bad({ name: "X", date: istDay(70), startTime: "09:00", endTime: "10:00", weddingId: "x" })) === 422);
  check("an 81-character name is refused (422)", (await bad({ name: "x".repeat(81), date: istDay(70), startTime: "09:00", endTime: "10:00" })) === 422);
  check("a date 6 years ahead is refused (422)", (await bad({ name: "X", date: istDay(6 * 366), startTime: "09:00", endTime: "10:00" })) === 422);

  // Timeline view.
  await main().getByRole("link", { name: "Timeline" }).click();
  await page.waitForURL("**/dashboard/events?view=timeline");
  check("timeline shows every event with its range", await seen(main().getByText("9:30 PM – 1:00 AM")));
  check("timeline marks its view as current", (await main().locator("a[aria-current=page]").first().innerText()) === "Timeline");
  await main().getByRole("link", { name: "List" }).click();
  await page.waitForURL(/\/dashboard\/events$/);

  // Event page and its schedule.
  await main().getByRole("link", { name: "Open Sangeet" }).click();
  await page.waitForURL("**/dashboard/events/*");
  check("event page shows the name", await seen(main().getByRole("heading", { level: 1, name: "Sangeet" })));
  check("event header shows day, time and place", await seen(main().getByText(/· 7:00 PM – midnight · Main lawn/)));
  check("unbuilt tabs say Soon", (await main().getByRole("navigation", { name: "Event sections" }).innerText()).includes("Soon"));
  check("empty schedule invites planning", await seen(main().getByRole("link", { name: "Plan the evening" })));
  const eventUrl = page.url();
  const eventId = eventUrl.split("/").pop().split("?")[0];
  await page.waitForFunction(() => document.title.startsWith("Sangeet"));
  check("tab title is the event name", (await page.title()).startsWith("Sangeet"));

  const urlHas = (part) => page.waitForFunction((p) => location.href.includes(p), part);
  await main().getByRole("link", { name: "Plan the evening" }).click();
  await urlHas("tab=schedule");
  const addRow = () => main().getByRole("button", { name: "+ Add a row" }).click();
  await addRow();
  await main().getByLabel("Time of row 1").fill("21:00");
  await main().getByLabel("What happens, row 1").fill("First dance");
  await addRow();
  await main().getByLabel("Time of row 2").fill("19:00");
  await main().getByLabel("What happens, row 2").fill("Welcome drinks on the lawn");
  await addRow();
  await main().getByLabel("Time of row 3").fill("23:30");

  // Switching tabs keeps unsaved rows (tabs change in place, no server round trip).
  await main().getByRole("link", { name: "Overview" }).click();
  await urlHas("/dashboard/events/" + eventId);
  await main().getByRole("link", { name: "Schedule", exact: true }).click();
  check("unsaved rows survive switching tabs", (await main().getByLabel("What happens, row 2").inputValue()) === "Welcome drinks on the lawn");
  await main().getByRole("button", { name: "Save schedule" }).click();
  check("a row without a title shows an error", await seen(main().getByText("Describe what happens")));
  await main().getByLabel("What happens, row 3").fill("DJ set until midnight");
  await main().getByRole("button", { name: "Save schedule" }).click();
  check("saving shows Schedule saved", await seen(main().getByText("Schedule saved")));
  const order = await main().locator("input[type=text]").evaluateAll((els) => els.map((e) => e.value));
  check("rows are put in time order", JSON.stringify(order) === JSON.stringify(["Welcome drinks on the lawn", "First dance", "DJ set until midnight"]), order.join(" / "));

  await main().getByRole("link", { name: "Overview" }).click();
  await page.waitForFunction(() => !location.search.includes("tab="));
  const overview = await main().innerText();
  check("overview lists the schedule with short times", /7:00\s+Welcome drinks on the lawn/.test(overview));
  check("overview explains what comes later", overview.includes("Coming to this page"));

  // Edit the event.
  await main().getByRole("button", { name: "Edit event" }).click();
  check("the page keeps one h1 while editing", (await main().locator("h1").count()) === 1);
  check("edit form is filled in", (await main().getByLabel("Where").inputValue()) === "Main lawn");
  check("admins can delete from the form", await seen(main().getByRole("button", { name: "Delete event" })));
  await main().getByLabel("Where").fill("Palace lawn");
  await main().getByRole("button", { name: "Save changes" }).click();
  check("saving shows a confirmation", await seen(main().getByText("Sangeet is up to date.")));
  check("the header shows the change", await seen(main().getByText(/· Palace lawn$/)));
  check("focus returns to Edit event", (await page.evaluate(() => document.activeElement?.textContent)) === "Edit event");

  // Someone else's save in between is refused, not overwritten.
  const current = (await (await page.request.get(`${W}/events/${eventId}`)).json()).data.event;
  const first = await page.request.patch(`${W}/events/${eventId}`, { data: { version: current.version, description: "Updated once" } });
  const stale = await page.request.patch(`${W}/events/${eventId}`, { data: { version: current.version, description: "Stale write" } });
  check("a save with the latest version works", first.status() === 200);
  check("a save with an old version is refused (409)", stale.status() === 409 && (await stale.json()).error.code === "edited_elsewhere");

  // An edit that changes nothing keeps the version; a partial venue keeps the address.
  const v1 = (await (await page.request.get(`${W}/events/${eventId}`)).json()).data.event;
  const same = (await (await page.request.patch(`${W}/events/${eventId}`, { data: { version: v1.version, name: v1.name } })).json()).data.event;
  check("a save that changes nothing keeps the version", same.version === v1.version);
  const withAddress = (await (await page.request.patch(`${W}/events/${eventId}`, { data: { version: v1.version, venue: { address: "Umaid Bhawan Palace, Jodhpur" } } })).json()).data.event;
  const renamed = (await (await page.request.patch(`${W}/events/${eventId}`, { data: { version: withAddress.version, venue: { name: "Palace lawn" } } })).json()).data.event;
  check("changing only the place keeps the address", renamed?.venue.address === "Umaid Bhawan Palace, Jodhpur");

  // Schedule order: rows before a same-day start stay first; after-midnight rows go last.
  const ord = async (data, rows) => {
    const ev = (await (await mk(data)).json()).data.event;
    const done = (await (await page.request.patch(`${W}/events/${ev.id}`, { data: { version: ev.version, schedule: rows.map((time) => ({ time, title: `At ${time}` })) } })).json()).data.event;
    await page.request.delete(`${W}/events/${ev.id}?confirm=true`);
    return done.schedule.map((r) => r.time).join(",");
  };
  check("a row before a 6 PM start sorts first", (await ord({ name: "Ceremony", date: istDay(72), startTime: "18:00", endTime: "21:00" }, ["20:00", "17:00", "18:30"])) === "17:00,18:30,20:00");
  check("after-midnight rows sort after the evening", (await ord({ name: "Late", date: istDay(72), startTime: "21:30", endTime: "01:00" }, ["00:30", "21:45", "23:30"])) === "21:45,23:30,00:30");

  // The page notices the conflict, loads the latest and keeps working.
  await main().getByRole("button", { name: "Edit event" }).click();
  await page.request.patch(`${W}/events/${eventId}`, {
    data: { version: (await (await page.request.get(`${W}/events/${eventId}`)).json()).data.event.version, name: "Sangeet night" },
  });
  await main().getByLabel("Description").fill("My version");
  await main().getByRole("button", { name: "Save changes" }).click();
  check("a stale form says someone else changed it", await seen(main().getByText("Someone else just changed this event")));
  check("the form now holds their version", (await main().getByLabel("Event name").inputValue()) === "Sangeet night");
  await main().getByRole("button", { name: "Cancel" }).click();

  // A schedule draft survives someone else changing another part of the event.
  await page.goto(`${BASE}/dashboard/events/${eventId}?tab=schedule`);
  await main().getByLabel("What happens, row 1").fill("Welcome drinks and mocktails");
  const now = (await (await page.request.get(`${W}/events/${eventId}`)).json()).data.event;
  await page.request.patch(`${W}/events/${eventId}`, { data: { version: now.version, description: "Changed elsewhere" } });
  await main().getByRole("button", { name: "Save schedule" }).click();
  check("the schedule saves over an unrelated change", await seen(main().getByText("Schedule saved")));
  const after = (await (await page.request.get(`${W}/events/${eventId}`)).json()).data.event;
  check("…and keeps the other person's change", after.description === "Changed elsewhere" && after.schedule[0].title === "Welcome drinks and mocktails");

  // Member: can view, create and edit; can't delete.
  const MW = W;
  check("member can list events", (await mpage.request.get(`${MW}/events`)).status() === 200);
  const mcreate = await mpage.request.post(`${MW}/events`, { data: { name: "Haldi", date: istDay(71), startTime: "10:00", endTime: "13:00" } });
  check("member can add an event", mcreate.status() === 201);
  const haldi = (await mcreate.json()).data.event;
  check("member can edit an event", (await mpage.request.patch(`${MW}/events/${haldi.id}`, { data: { version: haldi.version, name: "Haldi ceremony" } })).status() === 200);
  check("member can't delete an event (403)", (await mpage.request.delete(`${MW}/events/${haldi.id}?confirm=true`)).status() === 403);
  await mpage.goto(`${BASE}/dashboard/events/${haldi.id}`);
  await mpage.getByRole("button", { name: "Edit event" }).filter({ visible: true }).click();
  check("member's edit form has no Delete", (await mpage.getByRole("button", { name: "Delete event" }).filter({ visible: true }).count()) === 0);

  // Outsider with their own wedding: another wedding's events don't exist for them.
  await opage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Kavya Rao", email: outsiderEmail, password } });
  const theirs = (await (await opage.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Kavya Rao", "Arjun Rao") })).json()).data.wedding.id;
  check("outsider can't list another wedding's events (404)", (await opage.request.get(`${W}/events`)).status() === 404);
  check("outsider can't read another wedding's event (404)", (await opage.request.get(`${W}/events/${eventId}`)).status() === 404);
  check("an event id under the wrong wedding is 404", (await opage.request.get(`${BASE}/api/v1/weddings/${theirs}/events/${eventId}`)).status() === 404);
  check("…and can't be edited there (404)", (await opage.request.patch(`${BASE}/api/v1/weddings/${theirs}/events/${eventId}`, { data: { version: "x", name: "Hacked" } })).status() === 404);
  check("…or deleted there (404)", (await opage.request.delete(`${BASE}/api/v1/weddings/${theirs}/events/${eventId}?confirm=true`)).status() === 404);
  await opage.goto(`${BASE}/dashboard/events/${eventId}`);
  check("outsider's page says the event isn't here", await seen(opage.getByText("This event isn't here")));
  check("signed out gets 401", (await browser.newContext().then((c) => c.request.get(`${W}/events`))).status() === 401);

  // Overview card.
  await page.goto(`${BASE}/dashboard`);
  const card = main().locator("section", { has: page.getByRole("heading", { name: "Upcoming events" }) });
  const cardText = await card.innerText();
  check("overview card lists upcoming events", cardText.includes("Mehendi") && cardText.includes("Sangeet night") && cardText.includes("Reception"), cardText.replace(/\n/g, " | "));
  check("overview card gives screen readers the date", /\w+day, \d+ \w+/.test((await card.locator(".sr-only").first().textContent()) ?? ""));
  check("overview card links to the timeline", (await card.getByRole("link", { name: "Open timeline" }).getAttribute("href")) === "/dashboard/events?view=timeline");

  // Phone width.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [label, url] of [["events list", "/dashboard/events"], ["event page", `/dashboard/events/${eventId}`], ["schedule", `/dashboard/events/${eventId}?tab=schedule`], ["overview", "/dashboard"]]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForSelector("main h1");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`${label}: no horizontal scroll at 390px`, overflow <= 0, `${overflow}px`);
    await page.screenshot({ path: `${OUT}/phone-${label.replace(/ /g, "-")}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 1000 });
  for (const [name, url] of [["list", "/dashboard/events"], ["timeline", "/dashboard/events?view=timeline"], ["event", `/dashboard/events/${eventId}`], ["overview", "/dashboard"]]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForSelector("main h1");
    await page.screenshot({ path: `${OUT}/desktop-${name}.png`, fullPage: true });
  }

  // Delete: needs confirm=true; the admin deletes from the edit form.
  check("delete without confirm is refused (409)", (await page.request.delete(`${W}/events/${eventId}`)).status() === 409);
  await page.goto(`${BASE}/dashboard/events/${eventId}`);
  await main().getByRole("button", { name: "Edit event" }).click();
  await main().getByRole("button", { name: "Delete event" }).click();
  check("delete asks to confirm", await seen(main().getByText("This can't be undone.")));
  check("focus moves to the confirm button", (await page.evaluate(() => document.activeElement?.textContent)) === "Delete");
  await main().getByRole("button", { name: "Delete", exact: true }).click();
  await page.waitForURL(/\/dashboard\/events\?notice=deleted/, { timeout: 20000 });
  check("after deleting, the list says so", await seen(main().getByText("Sangeet night deleted.")));
  check("after deleting, the list no longer has the card", (await main().getByRole("link", { name: "Open Sangeet night" }).count()) === 0);
  check("the deleted event's API is 404", (await page.request.get(`${W}/events/${eventId}`)).status() === 404);

  // The limit of 30 events.
  const have = (await (await page.request.get(`${W}/events`)).json()).data.summary.count;
  for (let i = have; i < 30; i++) await mk({ name: `Event ${i}`, date: istDay(70), startTime: "08:00", endTime: "09:00" });
  const over = await mk({ name: "One too many", date: istDay(70), startTime: "08:00", endTime: "09:00" });
  check("the 31st event is refused (409 too_many_events)", over.status() === 409 && (await over.json()).error.code === "too_many_events");
  await page.goto(`${BASE}/dashboard/events`);
  check("at the limit, + New event is disabled with a note", await seen(main().getByText("You've reached 30 events")));

  // Activity log.
  const log = await db.collection("activitylogs").find({ weddingId: new mongoose.Types.ObjectId(weddingId), module: "events" }).toArray();
  const actions = new Set(log.map((l) => l.action));
  check("creates, edits and deletes are logged", actions.has("created") && actions.has("updated") && actions.has("deleted"), [...actions].join(","));
} catch (err) {
  check("run completed", false, err instanceof Error ? err.message.split("\n")[0] : String(err));
  await page.screenshot({ path: `${OUT}/failure-admin.png`, fullPage: true }).catch(() => {});
  await mpage.screenshot({ path: `${OUT}/failure-member.png`, fullPage: true }).catch(() => {});
} finally {
  await browser.close();
  await mongoose.disconnect();
  console.log(results.join("\n"));
  const failed = results.some((r) => r.startsWith("FAIL"));
  console.log(failed ? "E2E: FAILED" : "E2E: ALL PASSED");
  process.exitCode = failed ? 1 : 0;
}
