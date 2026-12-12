// End-to-end check of member invites: invite panel, join link, member view, remove, leave, expiry.
// Run with the dev server on http://localhost:3000:  node --env-file=.env.local e2e/members.mjs
// Uses throwaway accounts (test+<timestamp>…@example.com). Emails aren't really sent in development,
// so the test gives each invite a known link by writing a token hash to that test invite directly.
import { chromium } from "playwright";
import mongoose from "mongoose";
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "e2e/screenshots/members";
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
const emails = mongoose.connection.db.collection("emailmessages");
const invites = mongoose.connection.db.collection("workspaceinvites");
/** Gives the newest open test invite for `email` a known token, as if we had the email. */
async function linkFor(email) {
  const token = randomBytes(32).toString("base64url");
  const r = await invites.updateOne({ email, status: "pending" }, { $set: { tokenHash: createHash("sha256").update(token).digest("hex") } });
  if (r.matchedCount !== 1) throw new Error(`no open invite for ${email}`);
  return token;
}

const stamp = Date.now();
const adminEmail = `test+${stamp}@example.com`;
const memberEmail = `test+${stamp}m@example.com`;
const otherEmail = `test+${stamp}o@example.com`;
const expiredEmail = `test+${stamp}x@example.com`;
const removeEmail = `test+${stamp}r@example.com`;
const password = "testpass123";

const browser = await chromium.launch();
const admin = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const member = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const third = await browser.newContext();
const page = await admin.newPage();
const mpage = await member.newPage();

try {
  // Admin: sign up and create a wedding.
  const signup = await page.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Meera Kapoor", email: adminEmail, password } });
  check("admin signs up", signup.status() === 201, String(signup.status()));
  const created = await page.request.post(`${BASE}/api/v1/weddings`, {
    data: { brideName: "Meera Kapoor", groomName: "Aarav Mehta", creatorRole: "bride", story: "", startDate: istDay(70), endDate: istDay(72), city: "Jodhpur", venueName: "" },
  });
  const weddingId = (await created.json()).data.wedding.id;
  check("admin creates a wedding", created.status() === 201, String(created.status()));

  // Members section inside the dashboard.
  await page.goto(`${BASE}/dashboard/members`);
  await page.waitForSelector("h1:has-text('Members')");
  const first = await page.locator("main:visible").innerText();
  check("members page shows the admin as You", /Meera Kapoor\s*You/.test(first) && /Admin/.test(first));
  check("members page starts empty", /No one yet/.test(first));
  check("sidebar marks Members as current", (await page.locator("nav:visible a[aria-current=page]").innerText()) === "Members");
  check("admin's sidebar shows Budget", (await page.locator("nav:visible").innerText()).includes("Budget"));

  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("members: no horizontal scroll at 390px", overflow <= 0, `${overflow}px`);
  await page.screenshot({ path: `${OUT}/1-phone.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 1000 });

  // Invite panel: empty submit, then the admin's own email, then a real invite.
  await page.getByRole("button", { name: "+ Invite someone" }).click();
  await page.getByRole("button", { name: "Send invite" }).click();
  check("empty invite shows name error", await seen(page.getByText("Enter their name")));
  check("focus moves to the name field", (await page.evaluate(() => document.activeElement?.getAttribute("name"))) === "name");
  check("panel says invites join as a member", await seen(page.getByText("Joins as a member.")));
  await page.screenshot({ path: `${OUT}/2-panel-errors.png`, fullPage: true });

  await page.getByLabel("Name").fill("Meera again");
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByRole("button", { name: "Send invite" }).click();
  await page.waitForSelector("text=is already in this wedding");
  check("inviting someone already in the wedding is refused", true);

  await page.getByLabel("Email").fill(memberEmail);
  await page.getByLabel("Name").fill("Priya Sharma");
  await page.getByRole("button", { name: "Send invite" }).dblclick();
  await page.waitForSelector("text=Just sent");
  const afterSend = await page.locator("main:visible").innerText();
  check("sent: pending row with Just sent", /Waiting to join/.test(afterSend) && /Priya Sharma\s*Just sent/.test(afterSend));
  check("double click sends one invite and one email", (await invites.countDocuments({ email: memberEmail })) === 1 && (await emails.countDocuments({ to: memberEmail })) === 1);
  await page.screenshot({ path: `${OUT}/3-sent.png`, fullPage: true });

  // API rules.
  const sneaky = await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites`, { data: { name: "X", email: otherEmail, role: "owner" } });
  check("API refuses an invite that names a role", sneaky.status() === 422, String(sneaky.status()));
  const twice = await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites`, { data: { name: "Priya", email: memberEmail } });
  check("API refuses a second open invite to the same email", twice.status() === 409, String(twice.status()));
  const stored = await invites.findOne({ email: memberEmail });
  check("stored invite is for the member role", stored?.role === "member");

  // Resend makes the previous link stop working.
  const oldToken = await linkFor(memberEmail);
  const pendingId = String((await invites.findOne({ email: memberEmail }))._id);
  const resent = await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites/${pendingId}/resend`);
  check("resend works (200)", resent.status() === 200, String(resent.status()));
  const oldLink = await page.request.get(`${BASE}/api/v1/invites/${oldToken}`);
  check("after a resend the old link stops working (410)", oldLink.status() === 410, String(oldLink.status()));

  // Invitee: join page signed out → sign up with ?next → back to join → join.
  const token = await linkFor(memberEmail);
  await mpage.goto(`${BASE}/join/${token}`);
  const joinText = await mpage.locator("main:visible").innerText();
  check("join page names the couple and the invited email", /Join Meera & Aarav's wedding/.test(joinText) && joinText.includes(memberEmail));
  await mpage.screenshot({ path: `${OUT}/4-join.png`, fullPage: true });
  // Forgot password from an invite keeps the way back to the invite.
  const probe = await third.newPage();
  await probe.goto(`${BASE}/signin?next=${encodeURIComponent(`/join/${token}`)}`);
  const forgotHref = await probe.getByRole("link", { name: "Forgot password?" }).getAttribute("href");
  check("sign-in's forgot-password link keeps the invite", forgotHref === `/forgot-password?next=${encodeURIComponent(`/join/${token}`)}`, forgotHref ?? "none");
  await probe.close();
  await mpage.getByRole("link", { name: "Create an account to join" }).click();
  await mpage.waitForURL(/\/signup\?next=/);
  check("sign-up pre-fills the invited email", (await mpage.getByLabel("Email").inputValue()) === memberEmail);
  check("the email is not in the URL", !mpage.url().includes("example.com"));
  await mpage.getByLabel("Your name").fill("Priya Sharma");
  await mpage.getByLabel("Password", { exact: true }).fill(password);
  await mpage.getByRole("button", { name: "Create account" }).click();
  await mpage.waitForURL(`**/join/${token}`, { timeout: 20000 });
  check("after sign-up the invitee returns to the join page", true);
  await mpage.getByRole("button", { name: "Join the wedding" }).dblclick();
  await mpage.waitForURL("**/dashboard/members", { timeout: 20000 });
  await mpage.waitForSelector("text=Only admins can invite people");
  const memberView = await mpage.locator("main:visible").innerText();
  check("member view: no invite button", (await mpage.getByRole("button", { name: "+ Invite someone" }).count()) === 0);
  check("member view: 'What you can do'", /What you can do/.test(memberView));
  check("member view: sees themselves as a member", /Priya Sharma\s*You/.test(memberView));
  check("member's sidebar hides Budget", !(await mpage.locator("nav:visible").innerText()).includes("Budget"));
  await mpage.screenshot({ path: `${OUT}/5-member-view.png`, fullPage: true });

  // Member permissions on the server.
  const mInvite = await mpage.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites`, { data: { name: "X", email: otherEmail } });
  check("member can't invite (403)", mInvite.status() === 403, String(mInvite.status()));
  const mList = await mpage.request.get(`${BASE}/api/v1/weddings/${weddingId}/invites`);
  check("member can't list invites (403)", mList.status() === 403, String(mList.status()));
  const mMembers = await (await mpage.request.get(`${BASE}/api/v1/weddings/${weddingId}/members`)).json();
  const adminRow = mMembers.data.members.find((m) => m.role === "owner");
  const mRemove = await mpage.request.delete(`${BASE}/api/v1/weddings/${weddingId}/members/${adminRow.id}`);
  check("member can't remove anyone (403)", mRemove.status() === 403, String(mRemove.status()));
  check("member sees no invites in the list", mMembers.data.invites.length === 0);
  const reuse = await mpage.request.get(`${BASE}/api/v1/invites/${token}`);
  check("a used join link stops working (410)", reuse.status() === 410, String(reuse.status()));
  const stranger = await third.request.get(`${BASE}/api/v1/weddings/${weddingId}/members`);
  check("signed-out request is refused (401)", stranger.status() === 401, String(stranger.status()));

  // Admin sees the new member; admins can't leave.
  await page.reload();
  const adminView = await page.locator("main:visible").innerText();
  check("admin sees the new member", /Priya Sharma/.test(adminView) && /Member/.test(adminView) && !/Just sent/.test(adminView));
  const adminLeave = await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/members/me/leave`);
  check("admins can't leave (403)", adminLeave.status() === 403, String(adminLeave.status()));

  // Wrong account: an invite opened while signed in as someone else.
  await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites`, { data: { name: "Other Person", email: otherEmail } });
  const otherToken = await linkFor(otherEmail);
  await page.goto(`${BASE}/join/${otherToken}`);
  check("join page warns about the wrong account", await seen(page.getByText("but this invite is for")));
  const wrong = await page.request.post(`${BASE}/api/v1/invites/${otherToken}/accept`);
  check("API refuses accepting with the wrong account (403)", wrong.status() === 403, String(wrong.status()));

  // Withdraw from the UI; the link stops working.
  await page.goto(`${BASE}/dashboard/members`);
  await page.locator("li", { hasText: "Other Person" }).getByRole("button", { name: "Withdraw" }).click();
  await page.waitForFunction(() => ![...document.querySelectorAll("main")].find((m) => m.offsetParent !== null || m.getClientRects().length)?.textContent?.includes("Other Person"));
  const withdrawn = await page.request.get(`${BASE}/api/v1/invites/${otherToken}`);
  check("withdrawn invite's link stops working (410)", withdrawn.status() === 410, String(withdrawn.status()));

  // Expired invite: shown as expired, link says it no longer works, "Send a new invite" renews it.
  await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites`, { data: { name: "Dev Mehta", email: expiredEmail } });
  const expiredToken = await linkFor(expiredEmail);
  await invites.updateOne({ email: expiredEmail, status: "pending" }, { $set: { expiresAt: new Date(Date.now() - 86400000) } });
  await page.reload();
  check("expired invite is marked expired", await seen(page.getByText(/Invite expired/)));
  const exp = await third.newPage();
  await exp.goto(`${BASE}/join/${expiredToken}`);
  check("expired link explains it no longer works", await seen(exp.getByText("This invite link no longer works")));
  await page.locator("li", { hasText: "Dev Mehta" }).getByRole("button", { name: "Send Dev Mehta a new invite" }).click();
  await page.waitForFunction(() => !document.body.innerText.includes("Invite expired"));
  check("send a new invite renews it", (await page.getByText(/Invite expired/).count()) === 0);
  await page.screenshot({ path: `${OUT}/6-admin.png`, fullPage: true });

  // Remove a member from the UI (with a confirm step).
  await page.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites`, { data: { name: "Rohan Kapoor", email: removeEmail } });
  const removeToken = await linkFor(removeEmail);
  const rctx = await browser.newContext();
  await rctx.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Rohan Kapoor", email: removeEmail, password } });
  const accepted = await rctx.request.post(`${BASE}/api/v1/invites/${removeToken}/accept`);
  check("accept by API returns 200", accepted.status() === 200, String(accepted.status()));
  const again = await rctx.request.post(`${BASE}/api/v1/invites/${removeToken}/accept`);
  check("accepting twice is harmless (200)", again.status() === 200, String(again.status()));
  await page.reload();
  const rohan = page.locator("li", { hasText: "Rohan Kapoor" });
  await rohan.getByRole("button", { name: "Remove" }).click();
  check("remove asks first", await seen(page.getByText("Remove Rohan?")));
  await rohan.getByRole("button", { name: "Remove" }).click();
  await page.waitForFunction(() => ![...document.querySelectorAll("main")].find((m) => m.offsetParent !== null || m.getClientRects().length)?.textContent?.includes("Rohan Kapoor"));
  const gone = await rctx.request.get(`${BASE}/api/v1/weddings/${weddingId}/members`);
  check("removed member loses access (404)", gone.status() === 404, String(gone.status()));
  await rctx.close();

  // Another couple's admin can't touch this wedding (404), and an admin of A can join wedding B.
  const other = await browser.newContext();
  const otherAdmin = `test+${stamp}b@example.com`;
  await other.request.post(`${BASE}/api/v1/auth/signup`, { data: { name: "Anika Rao", email: otherAdmin, password } });
  const b = await other.request.post(`${BASE}/api/v1/weddings`, {
    data: { brideName: "Anika Rao", groomName: "Kabir Shah", creatorRole: "bride", story: "", startDate: istDay(90), endDate: istDay(90), city: "Goa", venueName: "" },
  });
  const weddingB = (await b.json()).data.wedding.id;
  const openA = await invites.findOne({ weddingId: new mongoose.Types.ObjectId(weddingId), status: "pending" });
  const xList = await other.request.get(`${BASE}/api/v1/weddings/${weddingId}/members`);
  const xRemove = await other.request.delete(`${BASE}/api/v1/weddings/${weddingId}/members/${adminRow.id}`);
  const xWithdraw = await other.request.delete(`${BASE}/api/v1/weddings/${weddingId}/invites/${openA._id}`);
  const xResend = await other.request.post(`${BASE}/api/v1/weddings/${weddingId}/invites/${openA._id}/resend`);
  const xViaOwn = await other.request.delete(`${BASE}/api/v1/weddings/${weddingB}/invites/${openA._id}`);
  check(
    "another wedding's admin gets 404 everywhere",
    [xList, xRemove, xWithdraw, xResend, xViaOwn].every((r) => r.status() === 404),
    [xList, xRemove, xWithdraw, xResend, xViaOwn].map((r) => r.status()).join(","),
  );
  await other.request.post(`${BASE}/api/v1/weddings/${weddingB}/invites`, { data: { name: "Meera Kapoor", email: adminEmail } });
  const bToken = await linkFor(adminEmail);
  await page.goto(`${BASE}/join/${bToken}`);
  await page.getByRole("button", { name: "Join the wedding" }).click();
  await page.waitForURL("**/dashboard/members", { timeout: 20000 });
  check("joining a second wedding shows that wedding", await seen(page.getByText("Anika & Kabir")));
  check("the switcher offers the first wedding", await seen(page.getByText("Switch wedding")));
  await page.getByText("Switch wedding").first().click();
  await page.getByRole("button", { name: "Meera & Aarav" }).click();
  await page.waitForURL("**/dashboard", { timeout: 20000 });
  check("switching back shows the first wedding", await seen(page.getByText("Meera & Aarav's wedding")));
  await other.close();

  // Member leaves from the UI and ends up without a wedding.
  await mpage.reload();
  await mpage.getByRole("button", { name: "Leave this wedding" }).click();
  await mpage.getByRole("group").getByRole("button", { name: "Leave this wedding" }).click();
  await mpage.waitForURL("**/onboarding", { timeout: 20000 });
  check("member who leaves is sent to onboarding", true);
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
