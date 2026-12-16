// End-to-end check of Budget (PRD 10): totals, allocations, expenses, payments, the summary
// tables, conflicts, overpayment, permissions and the members' private page.
// Run with the app on http://localhost:3000 (or BASE_URL):  node --env-file=.env.local e2e/budget.mjs
// Uses throwaway accounts (test+<timestamp>…@example.com).
import { chromium } from "playwright";
import mongoose from "mongoose";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "e2e/screenshots/budget";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
const istDay = (n) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return new Date(new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);
};
const seen = (locator) => locator.filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
const L = (rupees) => rupees * 100; // rupees → paise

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
  // ----- setup: admin, wedding, two events, a member, and an outsider with their own wedding -----
  await page.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Sunaina Kashyap", email: `test+${stamp}b@example.com`, password } });
  const weddingId = (await (await page.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Sunaina Kashyap", "Siddharth Singh") })).json()).data.wedding.id;
  const W = `${BASE}/api/v1/weddings/${weddingId}`;
  const ev = async (name, day) =>
    (await (await page.request.post(`${W}/events`, { data: { name, date: istDay(day), startTime: "16:00", endTime: "21:00" } })).json()).data.event;
  const mehendi = await ev("Mehendi", 70);
  const sangeet = await ev("Sangeet", 71);
  const msign = await mpage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Priya Sharma", email: `test+${stamp}bm@example.com`, password } });
  const memberId = (await msign.json()).data.user.id;
  await db.collection("workspacemembers").insertOne({ weddingId: oid(weddingId), userId: oid(memberId), role: "member", joinedAt: new Date(), createdAt: new Date(), updatedAt: new Date() });
  await opage.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Other Person", email: `test+${stamp}bo@example.com`, password } });
  const otherWeddingId = (await (await opage.request.post(`${BASE}/api/v1/weddings`, { data: wedding("Other Bride", "Other Groom") })).json()).data.wedding.id;
  const otherEvent = (await (await opage.request.post(`${BASE}/api/v1/weddings/${otherWeddingId}/events`, { data: { name: "Their party", date: istDay(70), startTime: "16:00", endTime: "21:00" } })).json()).data.event;
  check("setup: wedding, events, member and outsider", Boolean(mehendi?.id && sangeet?.id && memberId));

  // ----- empty page -----
  await page.goto(`${BASE}/dashboard`);
  await page.locator("nav:visible a", { hasText: "Budget" }).first().click();
  await page.waitForURL("**/dashboard/budget");
  check("sidebar Budget opens the page", await seen(main().getByRole("heading", { level: 1, name: "Budget" })));
  check("an empty budget invites a start", await seen(main().getByText("Start your budget")));
  check("…and says only the couple can see it", await seen(main().getByText("Only Sunaina and Siddharth can see the budget.")));
  await page.screenshot({ path: `${OUT}/01-empty.png`, fullPage: true });

  // ----- total from the empty page -----
  await main().getByLabel("Total budget").fill("abc");
  await main().getByRole("button", { name: "Save total" }).click();
  check("a bad total is refused on the page", await seen(main().getByText("Enter an amount like 68,000")));
  await main().getByLabel("Total budget").fill("25,00,000");
  await main().getByRole("button", { name: "Save total" }).click();
  check("saving the total confirms it", await seen(main().getByText(/Total budget set to ₹25,00,000/)));
  check("the tiles appear once there is a total", await seen(main().getByText("Left to commit")));
  let b = (await (await page.request.get(`${W}/budget`)).json()).data;
  check("the server stores the total in paise", b.summary.totalPaise === L(2500000), String(b.summary.totalPaise));

  // ----- add an expense in the UI -----
  await main().getByRole("button", { name: "Add expense" }).first().click();
  await main().getByRole("button", { name: "Add expense" }).last().click();
  check("an empty form shows errors", await seen(main().getByText("Say what it's for")));
  check("…the agreed quote is required", await seen(main().getByText("Enter the agreed quote, like 68,000")));
  check("focus moves to the first bad field", (await page.evaluate(() => document.activeElement?.id ?? "")).includes("title"));
  await main().getByLabel("What is it for?").fill("Mehendi artist");
  await main().getByLabel("Category").first().fill("Decoration");
  await main().getByLabel("Event", { exact: true }).selectOption({ label: "Mehendi" });
  await main().getByLabel("Agreed quote").fill("68,000");
  await main().getByLabel("Your estimate").fill("60000");
  await main().getByRole("button", { name: "Add expense" }).last().click();
  check("adding confirms it", await seen(main().getByText("Mehendi artist added.")));
  check("the panel switches to the saved expense with payments", await seen(main().getByRole("heading", { name: "Record a payment" })));
  check("the address points at the expense", page.url().includes("expense="));

  // ----- record a payment in the UI -----
  await main().getByLabel("Amount", { exact: true }).fill("80,000");
  await main().getByRole("button", { name: "Record payment" }).click();
  check("paying more than is owed is refused", await seen(main().getByText(/more than the ₹68,000 still to pay/)));
  await main().getByLabel("Amount", { exact: true }).fill("20,000");
  await main().getByLabel("Method").selectOption("upi");
  await main().getByRole("button", { name: "Record payment" }).click();
  check("a payment is recorded", await seen(main().getByText("Payment of ₹20,000 recorded.")));
  check("still to pay updates from the server", await seen(main().getByText("₹48,000 to pay")));
  await page.screenshot({ path: `${OUT}/02-expense-open.png`, fullPage: true });

  // ----- API: more expenses, allocations -----
  const add = async (data, p = page) => p.request.post(`${W}/expenses`, { data });
  const one = async (id) => (await (await page.request.get(`${W}/expenses/${id}`)).json()).data.expense;
  const venue = (await (await add({ title: "Umaid Bhawan lawns", category: "Venue", committedPaise: L(850000) })).json()).data.expense;
  const dj = (await (await add({ title: "Sangeet DJ", category: "Entertainment", eventId: sangeet.id, committedPaise: L(120000), actualPaise: L(135000) })).json()).data.expense;
  check("expenses can be added through the API", Boolean(venue?.id && dj?.id));
  check("no agreed quote is refused (422)", (await add({ title: "X", category: "Other" })).status() === 422);
  check("a negative amount is refused (422)", (await add({ title: "X", category: "Other", committedPaise: -5 })).status() === 422);
  check("a fraction of a paisa is refused (422)", (await add({ title: "X", category: "Other", committedPaise: 10.5 })).status() === 422);
  check("an event from another wedding is refused", (await add({ title: "X", category: "Other", committedPaise: 100, eventId: otherEvent.id })).status() === 422);
  await add({ title: "Lights", category: "  decoration ", committedPaise: L(40000), eventId: mehendi.id });

  const alloc = async (data) => page.request.post(`${W}/budget/allocations`, { data });
  const a1 = (await (await alloc({ category: "Venue", amountPaise: L(900000), notes: "" })).json()).data?.allocation;
  const a2 = (await (await alloc({ category: "Decoration", eventId: mehendi.id, amountPaise: L(150000), notes: "" })).json()).data?.allocation;
  check("allocations can be added", Boolean(a1?.id && a2?.id));

  b = (await (await page.request.get(`${W}/budget`)).json()).data;
  const s = b.summary;
  // committed: 68,000 + 8,50,000 + 1,35,000 (final cost wins) + 40,000 = 10,93,000; paid 20,000
  check("committed uses the final cost when there is one", s.committedPaise === L(1093000), String(s.committedPaise / 100));
  check("paid adds up the payments", s.paidPaise === L(20000), String(s.paidPaise / 100));
  check("still to pay = committed − paid", s.outstandingPaise === L(1073000), String(s.outstandingPaise / 100));
  check("left to commit = total − committed", s.leftPaise === L(2500000 - 1093000), String(s.leftPaise / 100));
  check("allocated adds up allocations", s.allocatedPaise === L(1050000), String(s.allocatedPaise / 100));
  const dec = s.byCategory.find((r) => r.name.toLowerCase() === "decoration");
  check("categories group regardless of case", dec && dec.committedPaise === L(108000), dec ? String(dec.committedPaise / 100) : "missing");
  const across = s.byEvent.find((r) => r.key === "none");
  check("venue sits under Across all events", across && across.committedPaise === L(850000));
  const totalsRow = s.totals.committedPaise === s.committedPaise;
  check("the totals row matches the tiles", totalsRow);

  // ----- page shows the totals; group by event -----
  await page.goto(`${BASE}/dashboard/budget`);
  check("tiles show committed", await seen(main().getByText("₹10,93,000")));
  await main().getByRole("button", { name: "Event", exact: true }).click();
  check("grouping by event shows Across all events", await seen(main().getByRole("rowheader", { name: "Across all events" })));
  await main().getByLabel("Filter by event").selectOption({ label: "Sangeet" });
  const filtered = await main().innerText();
  check("the event filter narrows expenses", filtered.includes("Sangeet DJ") && !filtered.includes("Umaid Bhawan lawns"));
  await main().getByLabel("Filter by event").selectOption("");
  await page.screenshot({ path: `${OUT}/03-overview.png`, fullPage: true });

  // ----- link to an expense -----
  await page.goto(`${BASE}/dashboard/budget?expense=${dj.id}`);
  check("a link opens that expense", await seen(main().getByRole("heading", { name: "Sangeet DJ" })));
  const onPage = (await (await page.request.get(`${W}/expenses/${dj.id}`)).json()).data.expense;
  await page.request.patch(`${W}/expenses/${dj.id}`, { data: { version: onPage.version, notes: "Changed elsewhere" } });
  await main().getByLabel("Notes").fill("My edit");
  await main().getByRole("button", { name: "Save changes" }).click();
  check("saving over someone else's change is stopped", await seen(main().getByText("This expense was just changed somewhere else.")));
  check("…and the form now shows their change", (await main().getByLabel("Notes").inputValue()) === "Changed elsewhere");
  await main().getByRole("button", { name: "Save changes" }).click();
  check("saving again doesn't undo their change", (await one(dj.id)).notes === "Changed elsewhere");

  // ----- conflicts -----
  const v1 = (await one(venue.id)).version;
  const ok1 = await page.request.patch(`${W}/expenses/${venue.id}`, { data: { version: v1, notes: "Lawns plus rooms" } });
  check("an edit with the right version works", ok1.status() === 200);
  const stale = await page.request.patch(`${W}/expenses/${venue.id}`, { data: { version: v1, notes: "Older edit" } });
  check("an edit with an old version is refused (409)", stale.status() === 409);
  const staleBody = await stale.json();
  check("…with edited_elsewhere", staleBody.error?.code === "edited_elsewhere", staleBody.error?.code);

  // ----- two payments at the same moment can't overpay -----
  const vc = (await one(dj.id)).version;
  const race = await Promise.all([1, 2].map(() => page.request.post(`${W}/expenses/${dj.id}/payments`, { data: { version: vc, amountPaise: L(100000), paidAt: istDay(0), method: "upi", note: "" } })));
  check("of two payments sent together, only one is recorded", race.filter((r) => r.ok()).length === 1, race.map((r) => r.status()).join(","));
  check("…and the expense isn't overpaid", (await one(dj.id)).paidPaise === L(100000));
  const djPaid = await one(dj.id);
  await page.request.delete(`${W}/expenses/${dj.id}/payments/${djPaid.payments[0].id}?version=${encodeURIComponent(djPaid.version)}`);

  // ----- overpayment and final cost -----
  let v = (await one(venue.id)).version;
  const p1 = await page.request.post(`${W}/expenses/${venue.id}/payments`, { data: { version: v, amountPaise: L(850000), paidAt: istDay(0), method: "bank_transfer", note: "" } });
  check("paying in full works", p1.status() === 201 || p1.status() === 200, String(p1.status()));
  v = (await p1.json()).data.expense.version;
  const p2 = await page.request.post(`${W}/expenses/${venue.id}/payments`, { data: { version: v, amountPaise: 100, paidAt: istDay(0), method: "cash", note: "" } });
  check("paying a paid-in-full expense is refused (422)", p2.status() === 422);
  const lower = await page.request.patch(`${W}/expenses/${venue.id}`, { data: { version: v, actualPaise: L(800000) } });
  check("a final cost below what's paid is refused (422)", lower.status() === 422);
  const future = await page.request.post(`${W}/expenses/${dj.id}/payments`, { data: { version: (await one(dj.id)).version, amountPaise: 100, paidAt: istDay(3), method: "cash", note: "" } });
  check("a payment date in the future is refused (422)", future.status() === 422, String(future.status()));
  const badDate = await page.request.post(`${W}/expenses/${dj.id}/payments`, { data: { version: (await one(dj.id)).version, amountPaise: 100, paidAt: "2026-02-30", method: "cash", note: "" } });
  check("an impossible date is refused (422)", badDate.status() === 422);

  // ----- remove a payment -----
  const paid = await one(venue.id);
  const rm = await page.request.delete(`${W}/expenses/${venue.id}/payments/${paid.payments[0].id}?version=${encodeURIComponent(paid.version)}`);
  check("a payment can be removed", rm.status() === 200);
  check("…and still to pay goes back up", (await one(venue.id)).outstandingPaise === L(850000));

  // ----- allocations: edit, delete -----
  const pa = await page.request.patch(`${W}/budget/allocations/${a1.id}`, { data: { amountPaise: L(950000) } });
  check("an allocation can be changed", pa.status() === 200);
  const da = await page.request.delete(`${W}/budget/allocations/${a2.id}`);
  check("an allocation can be removed", da.status() === 204 || da.status() === 200, String(da.status()));

  // ----- clearing the total -----
  const clr = await page.request.patch(`${W}/budget`, { data: { totalPaise: null } });
  check("the total can be cleared", clr.status() === 200 || clr.status() === 204);
  b = (await (await page.request.get(`${W}/budget`)).json()).data;
  check("without a total, left to commit is empty", b.summary.totalPaise === null && b.summary.leftPaise === null);

  // ----- deleting an event moves its costs to Across all events -----
  check("before: the DJ belongs to Sangeet", (await one(dj.id)).event?.id === sangeet.id);
  const delEv = await page.request.delete(`${W}/events/${sangeet.id}?confirm=true`);
  const djAfter = await one(dj.id);
  check("deleting an event keeps its expenses, now across all events", delEv.ok() && Boolean(djAfter) && djAfter.event === null);
  const raw = await db.collection("expenses").findOne({ _id: oid(dj.id) });
  check("…and the stored event link is removed", raw && raw.eventId === undefined);

  // ----- members and outsiders -----
  check("a member can't read the budget (403)", (await mpage.request.get(`${W}/budget`)).status() === 403);
  check("a member can't add an expense (403)", (await add({ title: "X", category: "Other", committedPaise: 100 }, mpage)).status() === 403);
  check("an outsider gets 404", (await opage.request.get(`${W}/budget`)).status() === 404);
  check("an outsider can't open an expense (404)", (await opage.request.get(`${W}/expenses/${venue.id}`)).status() === 404);
  await mpage.goto(`${BASE}/dashboard`);
  check("members don't see Budget in the sidebar", !(await mpage.locator("nav:visible").first().innerText()).includes("Budget"));
  await mpage.goto(`${BASE}/dashboard/budget`);
  check("a member who opens it is told it's private", await seen(main(mpage).getByText("The budget is private")));
  check("…naming the couple", await seen(main(mpage).getByText(/Only Sunaina and Siddharth can see/)));
  await mpage.screenshot({ path: `${OUT}/04-member.png`, fullPage: true });

  // ----- delete an expense in the UI -----
  await page.goto(`${BASE}/dashboard/budget?expense=${dj.id}`);
  await main().getByRole("button", { name: "Delete this expense" }).click();
  await main().getByRole("button", { name: "Delete expense" }).click();
  check("deleting an expense confirms it", await seen(main().getByText("Sangeet DJ deleted.")));
  check("…and it's gone from the server", (await page.request.get(`${W}/expenses/${dj.id}`)).status() === 404);

  // ----- activity log -----
  const logs = await db.collection("activitylogs").countDocuments({ weddingId: oid(weddingId), module: "budget" });
  check("budget changes are written to the activity log", logs >= 8, String(logs));

  // ----- phone width -----
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/dashboard/budget`);
  await seen(main().getByRole("heading", { level: 1, name: "Budget" }));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("no sideways scroll at phone width", overflow <= 1, String(overflow));
  await page.screenshot({ path: `${OUT}/05-phone.png`, fullPage: true });
  await main().getByRole("button", { name: "Add expense" }).first().click();
  await seen(main().getByLabel("What is it for?"));
  const overflowPanel = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("the expense panel fits at phone width", overflowPanel <= 1, String(overflowPanel));
  await page.screenshot({ path: `${OUT}/06-phone-panel.png`, fullPage: true });
} catch (err) {
  check("script finished without crashing", false, String(err?.message ?? err).slice(0, 300));
} finally {
  await browser.close();
  await mongoose.disconnect();
}

console.log(results.join("\n"));
const failed = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
