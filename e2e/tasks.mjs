// End-to-end check of Tasks: the board, the task panel, filters, permissions, history, overdue,
// conflicts, the event page's Tasks tab, the overview card and cross-wedding access.
// Run with the app on http://localhost:3000 (or BASE_URL):  node --env-file=.env.local e2e/tasks.mjs
// Uses throwaway accounts (test+<timestamp>…@example.com).
import { chromium } from "playwright";
import mongoose from "mongoose";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "e2e/screenshots/tasks";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
const istDay = (n) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return new Date(new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
};
const seen = (locator) => locator.filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;
const oid = (id) => new mongoose.Types.ObjectId(id);

const stamp = Date.now();
const password = "testpass123";
const wedding = (bride, groom) => ({ brideName: bride, groomName: groom, creatorRole: "bride", story: "", startDate: istDay(70), endDate: istDay(72), city: "Jodhpur", venueName: "" });

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
const mpage = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
const opage = await (await browser.newContext()).newPage();
const main = (p = page) => p.locator("main:visible");

try {
  // Admin, wedding, two events, and a member added directly.
  await page.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Sunaina Kashyap", email: `test+${stamp}t@example.com`, password } });
  const weddingId = (await (await page.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Sunaina Kashyap", "Siddharth Singh") })).json()).data.wedding.id;
  const W = `${BASE}/api/v1/weddings/${weddingId}`;
  const ev = async (name, day) =>
    (await (await page.request.post(`${W}/events`, { data: { name, date: istDay(day), startTime: "16:00", endTime: "21:00" } })).json()).data.event;
  const mehendi = await ev("Mehendi", 70);
  const sangeet = await ev("Sangeet", 71);
  const msign = await mpage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Priya Sharma", email: `test+${stamp}tm@example.com`, password } });
  const memberId = (await msign.json()).data.user.id;
  await db.collection("workspacemembers").insertOne({ weddingId: oid(weddingId), userId: oid(memberId), role: "member", joinedAt: new Date(), createdAt: new Date(), updatedAt: new Date() });
  check("setup: wedding, events and member", Boolean(mehendi?.id && sangeet?.id && memberId));

  // Overview and empty board.
  await page.goto(`${BASE}/dashboard`);
  check("overview shows Needs attention", await seen(main().getByRole("heading", { name: "Needs attention" })));
  check("…empty to start", await seen(main().getByText("Nothing with a deadline is waiting.")));
  await page.locator("nav:visible a", { hasText: "Tasks" }).first().click();
  await page.waitForURL("**/dashboard/tasks");
  check("sidebar Tasks opens the board", await seen(main().getByRole("heading", { level: 1, name: "Tasks" })));
  check("empty board explains tasks", await seen(main().getByText("No tasks yet")));

  // New task panel.
  await main().getByRole("button", { name: "+ New task" }).click();
  await main().getByRole("button", { name: "Add task" }).click();
  check("empty title shows an error", await seen(main().getByText("Enter what needs doing")));
  check("focus moves to the title", (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "title");
  await main().getByLabel("What needs doing").fill("Confirm mehendi artist");
  await main().getByLabel("Event", { exact: true }).selectOption({ label: "Mehendi" });
  await main().getByLabel("Assigned to").selectOption({ label: "Priya Sharma" });
  await main().getByLabel("Priority").selectOption("high");
  await main().getByLabel("Deadline").fill(istDay(3));
  await main().getByRole("button", { name: "Add task" }).click();
  check("adding shows a confirmation", await seen(main().getByText("Task added.")));
  check("the notice says whether Priya was emailed", await seen(main().getByText(/(emailed|couldn't email) Priya/)));
  const pending = main().locator("section", { has: page.getByRole("heading", { name: "Pending", exact: true }) });
  const pendingText = await pending.innerText();
  check("the card is in Pending with event, priority and due date", /Confirm mehendi artist/.test(pendingText) && /Mehendi/.test(pendingText) && /High/.test(pendingText) && /Due /.test(pendingText), pendingText.replace(/\n/g, " | "));
  check("the card names the assignee for screen readers", /Priya Sharma/.test(pendingText));
  check("focus moves to the new card", (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Open Confirm mehendi artist");
  const emails = await db.collection("emailmessages").countDocuments({ type: "task_assigned", weddingId: oid(weddingId) });
  check("an assignment email was attempted", emails === 1, String(emails));

  const T = async (data, p = page) => p.request.post(`${W}/tasks`, { data });
  const list = async () => (await (await page.request.get(`${W}/tasks`)).json()).data;
  const first = (await list()).tasks[0];

  // Overdue: a deadline can't be set in the past through the API, so age one in the database.
  const old = (await (await T({ title: "Final headcount to caterer", priority: "urgent", deadline: istDay(1), eventId: sangeet.id })).json()).data.task;
  await db.collection("tasks").updateOne({ _id: oid(old.id) }, { $set: { deadline: new Date(`${istDay(-2)}T00:00:00Z`) } });
  check("a past deadline is refused (422)", (await T({ title: "X", deadline: istDay(-1) })).status() === 422);
  await page.reload();
  check("an old deadline shows as overdue", await seen(main().getByText("2 days overdue")));
  check("the header counts overdue tasks", await seen(main().getByText("1 overdue")));
  await main().getByRole("button", { name: "Overdue only" }).click();
  const overdueOnly = await main().innerText();
  check("Overdue only hides the others", overdueOnly.includes("Final headcount") && !overdueOnly.includes("Confirm mehendi artist"));
  check("Overdue only is pressed", (await main().getByRole("button", { name: "Overdue only" }).getAttribute("aria-pressed")) === "true");
  await main().getByRole("button", { name: "Clear filters" }).click();
  await main().getByLabel("Filter by event").selectOption({ label: "Sangeet" });
  check("the event filter shows that event's tasks", !(await main().innerText()).includes("Confirm mehendi artist"));
  await main().getByLabel("Filter by event").selectOption("all");
  await main().getByRole("button", { name: "Assigned to me" }).click();
  check("Assigned to me hides Priya's task", !(await main().innerText()).includes("Confirm mehendi artist"));
  await main().getByRole("button", { name: "Clear filters" }).click();

  // Open a card, change status, see history.
  await main().getByRole("button", { name: "Open Confirm mehendi artist" }).click();
  await page.waitForFunction(() => location.search.includes("task="));
  check("opening a card shows its history", await seen(main().getByText("Sunaina Kashyap added it")));
  check("history records the assignment", await seen(main().getByText("Sunaina Kashyap assigned it to Priya Sharma")));
  await main().getByText("In progress", { exact: true }).first().click();
  await main().getByRole("button", { name: "Open Final headcount to caterer" }).click();
  check("opening another card with unsaved changes is held", await seen(main().getByText("Save or cancel this task first.")));
  await main().getByRole("button", { name: "Save changes" }).click();
  check("saving shows a confirmation", await seen(main().getByText("Saved.")));
  const inProgress = main().locator("section", { has: page.getByRole("heading", { name: "In progress", exact: true }) });
  check("the card moved to In progress", (await inProgress.innerText()).includes("Confirm mehendi artist"));
  check("the address is clean after closing", !page.url().includes("task="));
  const fresh = (await (await page.request.get(`${W}/tasks/${first.id}`)).json()).data.task;
  check("history records the status change", fresh.history.some((h) => h.text === "Sunaina Kashyap moved it to In progress"));

  check("closing returns focus to the card", (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Open Confirm mehendi artist");

  // A link to a task opens its panel; a link to a missing one says so.
  await page.goto(`${BASE}/dashboard/tasks?task=${new mongoose.Types.ObjectId().toString()}`);
  check("a link to a missing task says so", await seen(main().getByText("That task isn't here.")));
  await page.goto(`${BASE}/dashboard/tasks?task=${first.id}`);
  check("?task= opens that task", await seen(main().getByRole("heading", { level: 2, name: "Confirm mehendi artist" })));
  await main().getByRole("button", { name: "Cancel" }).click();

  // API rules.
  const bad = async (data) => (await T(data)).status();
  check("empty title is refused (422)", (await bad({ title: "" })) === 422);
  check("a 201-character title is refused (422)", (await bad({ title: "x".repeat(201) })) === 422);
  check("unknown fields are refused (422)", (await bad({ title: "X", weddingId })) === 422);
  check("an unknown priority is refused (422)", (await bad({ title: "X", priority: "huge" })) === 422);
  check("30 February is refused (422)", (await bad({ title: "X", deadline: "2027-02-30" })) === 422);
  check("someone outside the wedding can't be assigned (422)", (await bad({ title: "X", assigneeId: new mongoose.Types.ObjectId().toString() })) === 422);

  // Conflicts: an old version is refused; the panel saves on top of an unrelated change.
  const v = (await (await page.request.get(`${W}/tasks/${first.id}`)).json()).data.task;
  check("a save with the latest version works", (await page.request.patch(`${W}/tasks/${first.id}`, { data: { version: v.version, description: "Call before noon" } })).status() === 200);
  const stale = await page.request.patch(`${W}/tasks/${first.id}`, { data: { version: v.version, priority: "low" } });
  check("a save with an old version is refused (409)", stale.status() === 409 && (await stale.json()).error.code === "edited_elsewhere");
  await page.goto(`${BASE}/dashboard/tasks?task=${first.id}`);
  await main().getByLabel("What needs doing").fill("Confirm mehendi artist and timing");
  const now = (await (await page.request.get(`${W}/tasks/${first.id}`)).json()).data.task;
  await page.request.patch(`${W}/tasks/${first.id}`, { data: { version: now.version, priority: "urgent" } });
  await main().getByRole("button", { name: "Save changes" }).click();
  check("a save over an unrelated change goes through", await seen(main().getByText("Saved.")));
  const merged = (await (await page.request.get(`${W}/tasks/${first.id}`)).json()).data.task;
  check("…and keeps the other change", merged.title === "Confirm mehendi artist and timing" && merged.priority === "urgent");
  const same = (await (await page.request.patch(`${W}/tasks/${first.id}`, { data: { version: merged.version, title: merged.title } })).json()).data.task;
  check("a save that changes nothing keeps the version", same.version === merged.version);

  // Member: create, edit, change status; not assign or delete.
  const MW = W;
  const mine = await T({ title: "Book mehendi cones", eventId: mehendi.id }, mpage);
  check("member can add a task", mine.status() === 201);
  const mt = (await mine.json()).data.task;
  check("member can't add a task for someone (403)", (await T({ title: "X", assigneeId: memberId }, mpage)).status() === 403);
  check("member can change a task's status", (await mpage.request.patch(`${MW}/tasks/${mt.id}`, { data: { version: mt.version, status: "in_progress" } })).status() === 200);
  const mt2 = (await (await mpage.request.get(`${MW}/tasks/${mt.id}`)).json()).data.task;
  check("member can't assign (403)", (await mpage.request.patch(`${MW}/tasks/${mt.id}`, { data: { version: mt2.version, assigneeId: memberId } })).status() === 403);
  check("member can't delete (403)", (await mpage.request.delete(`${MW}/tasks/${mt.id}`)).status() === 403);
  await mpage.goto(`${BASE}/dashboard/tasks?task=${mt.id}`);
  check("member's assignee field is read-only with a note", await seen(mpage.getByText("Only Sunaina and Siddharth can assign tasks.")));
  check("member's assignee field is disabled", await mpage.locator("main:visible").getByLabel("Assigned to").isDisabled());
  check("member sees no Delete", (await mpage.getByRole("button", { name: "Delete task" }).filter({ visible: true }).count()) === 0);

  // Event page: Tasks tab with tick boxes, and + Add task.
  await page.goto(`${BASE}/dashboard/events/${mehendi.id}?tab=tasks`);
  const tab = main();
  check("the event's Tasks tab lists its tasks", await seen(tab.getByText("Confirm mehendi artist and timing")));
  check("…and not other events' tasks", !(await tab.innerText()).includes("Final headcount"));
  await tab.getByRole("checkbox", { name: 'Mark "Book mehendi cones" done' }).check();
  check("the tick shows straight away", await tab.getByRole("checkbox", { name: 'Mark "Book mehendi cones" not done' }).isChecked());
  // The save finishes in the background; poll until it's stored.
  let stored = "";
  for (let i = 0; i < 20 && stored !== "completed"; i++) {
    stored = (await (await page.request.get(`${W}/tasks/${mt.id}`)).json()).data.task.status;
    if (stored !== "completed") await page.waitForTimeout(500);
  }
  check("ticking a task marks it done", stored === "completed", stored);
  await tab.getByRole("link", { name: "+ Add task" }).first().click();
  await page.waitForURL("**/dashboard/tasks?new=1**");
  check("+ Add task opens a new task for the event", (await main().getByLabel("Event", { exact: true }).inputValue()) === mehendi.id);
  await main().getByRole("button", { name: "Cancel" }).click();

  // Deleting an event keeps its tasks, without the event.
  const temp = await ev("Cocktails", 72);
  const tt = (await (await T({ title: "Order mixers", eventId: temp.id })).json()).data.task;
  await page.request.delete(`${W}/events/${temp.id}?confirm=true`);
  const orphan = (await (await page.request.get(`${W}/tasks/${tt.id}`)).json()).data.task;
  check("deleting an event keeps its tasks without the event", orphan && orphan.event === null);

  // Completed shows the latest five.
  for (let i = 0; i < 5; i++) await T({ title: `Done thing ${i}`, status: "completed" });
  await page.goto(`${BASE}/dashboard/tasks`);
  const done = main().locator("section", { has: page.getByRole("heading", { name: "Completed", exact: true }) });
  check("Completed offers Show all", await seen(done.getByRole("button", { name: /Show all \d+/ })));

  // Someone who leaves is unassigned from their tasks.
  const leaver = await (await browser.newContext()).newPage();
  const lsign = await leaver.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Rohan Kapoor", email: `test+${stamp}tl@example.com`, password } });
  const leaverId = (await lsign.json()).data.user.id;
  await db.collection("workspacemembers").insertOne({ weddingId: oid(weddingId), userId: oid(leaverId), role: "member", joinedAt: new Date(), createdAt: new Date(), updatedAt: new Date() });
  const lt = (await (await T({ title: "Pick up the turbans", assigneeId: leaverId })).json()).data.task;
  check("an admin can assign a member", lt?.assignee?.id === leaverId);
  await leaver.request.post(`${W}/members/me/leave`);
  const after = (await (await page.request.get(`${W}/tasks/${lt.id}`)).json()).data.task;
  check("leaving the wedding unassigns their tasks", after.assignee === null);
  const assignedLog = await db.collection("activitylogs").countDocuments({ weddingId: oid(weddingId), module: "tasks", action: "assigned" });
  check("assignments are logged as assigned", assignedLog >= 2, String(assignedLog));
  const linked = await db.collection("emailmessages").countDocuments({ type: "task_assigned", taskId: oid(lt.id) });
  check("the assignment email is linked to its task", linked === 1);

  // Outsider.
  await opage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Kavya Rao", email: `test+${stamp}to@example.com`, password } });
  const theirs = (await (await opage.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Kavya Rao", "Arjun Rao") })).json()).data.wedding.id;
  check("outsider can't list tasks (404)", (await opage.request.get(`${W}/tasks`)).status() === 404);
  check("outsider can't read a task (404)", (await opage.request.get(`${W}/tasks/${first.id}`)).status() === 404);
  check("a task id under the wrong wedding is 404", (await opage.request.get(`${BASE}/api/v1/weddings/${theirs}/tasks/${first.id}`)).status() === 404);
  check("…and can't be deleted there (404)", (await opage.request.delete(`${BASE}/api/v1/weddings/${theirs}/tasks/${first.id}`)).status() === 404);
  check("another wedding's event can't be linked (422)", (await T({ title: "X", eventId: mehendi.id }, opage).then(() => opage.request.post(`${BASE}/api/v1/weddings/${theirs}/tasks`, { data: { title: "X", eventId: mehendi.id } }))).status() === 422);

  // Overview card.
  await page.goto(`${BASE}/dashboard`);
  const card = main().locator("section", { has: page.getByRole("heading", { name: "Needs attention" }) });
  const cardText = await card.innerText();
  check("Needs attention lists overdue first", cardText.indexOf("Final headcount") > -1 && cardText.indexOf("Final headcount") < cardText.indexOf("Confirm mehendi"), cardText.replace(/\n/g, " | "));

  // Delete from the panel.
  await page.goto(`${BASE}/dashboard/tasks?task=${old.id}`);
  await main().getByRole("button", { name: "Delete task" }).click();
  check("delete asks to confirm", (await page.evaluate(() => document.activeElement?.textContent)) === "Delete");
  await main().getByRole("button", { name: "Delete", exact: true }).click();
  check("deleting shows a confirmation", await seen(main().getByText("Task deleted.")));
  check("the deleted task is gone (404)", (await page.request.get(`${W}/tasks/${old.id}`)).status() === 404);

  // Phone and screenshots.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [label, url] of [["board", "/dashboard/tasks"], ["panel", `/dashboard/tasks?task=${first.id}`], ["event tasks", `/dashboard/events/${mehendi.id}?tab=tasks`]]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForSelector("main h1");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`${label}: no horizontal scroll at 390px`, overflow <= 0, `${overflow}px`);
    await page.screenshot({ path: `${OUT}/phone-${label.replace(/ /g, "-")}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [name, url] of [["board", "/dashboard/tasks"], ["panel", `/dashboard/tasks?task=${first.id}`], ["overview", "/dashboard"], ["event", `/dashboard/events/${mehendi.id}`]]) {
    await page.goto(`${BASE}${url}`);
    await page.waitForSelector("main h1");
    await page.screenshot({ path: `${OUT}/desktop-${name}.png`, fullPage: true });
  }

  const log = await db.collection("activitylogs").find({ weddingId: oid(weddingId), module: "tasks" }).toArray();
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
