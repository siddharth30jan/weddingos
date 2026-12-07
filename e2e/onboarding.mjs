// End-to-end check of sign-up → onboarding → confirmation → dashboard against a local dev server.
// Run with the dev server on http://localhost:3000:  node e2e/onboarding.mjs
// Uses throwaway test accounts (test+<timestamp>@example.com) in the development database.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = "e2e/screenshots";
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
/** A date N days from today in India time, matching how the server counts days. */
const istDay = (n) => {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const base = new Date(`${get("year")}-${get("month")}-${get("day")}T00:00:00Z`);
  return new Date(base.getTime() + n * 86400000).toISOString().slice(0, 10);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const email = `test+${Date.now()}@example.com`;

try {
  // Signed out: onboarding and dashboard send you to sign in.
  await page.goto(`${BASE}/onboarding`);
  await page.waitForURL("**/signin", { timeout: 15000 });
  check("signed-out /onboarding redirects to /signin", true);

  // Sign up lands on onboarding.
  await page.goto(`${BASE}/signup`);
  await page.getByLabel("Your name").fill("Meera Kapoor");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("testpass123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/onboarding", { timeout: 20000 });
  check("sign-up goes to /onboarding", true);
  await page.screenshot({ path: `${OUT}/1-empty.png`, fullPage: true });

  // Phone width on the onboarding form: no sideways scroll.
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("onboarding: no horizontal scroll at 390px", overflow <= 0, `${overflow}px`);
  await page.screenshot({ path: `${OUT}/1b-phone.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 1000 });

  // Empty submit: every required field errors, focus on the first.
  await page.getByRole("button", { name: "Create wedding" }).click();
  await page.waitForSelector("main:visible [role=alert]");
  const alertText = await page.locator("main:visible [role=alert]").innerText();
  check("empty submit shows summary alert", /details need a look/.test(alertText), alertText.split("\n")[0]);
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("name"));
  check("focus moves to bride's name", focused === "brideName", String(focused));
  await page.screenshot({ path: `${OUT}/2-errors.png`, fullPage: true });

  // Fill in; end date mirrors the start; preview updates.
  await page.getByLabel("Bride's name").fill("Meera Kapoor");
  await page.getByLabel("Groom's name").fill("Aarav Mehta");
  const start = istDay(70);
  await page.getByLabel("Starts").fill(start);
  const endValue = await page.getByLabel("Ends").inputValue();
  check("end date copies start date", endValue === start, endValue);
  await page.getByLabel("City").fill("Jodhpur");
  await page.getByLabel("About the two of you").fill("We met at a Diwali party in Pune.");
  const preview = await page.locator("aside[data-surface=dark]:visible").innerText();
  check("preview shows names and city", /Meera & Aarav/.test(preview) && /Jodhpur/.test(preview));

  // End before start.
  const before = istDay(60);
  await page.getByLabel("Ends").fill(before);
  await page.getByRole("button", { name: "Create wedding" }).click();
  await page.waitForSelector("text=The end date can't be before the start date");
  check("end before start is rejected", true);
  await page.getByLabel("Ends").fill(start);

  await page.screenshot({ path: `${OUT}/3-filled.png`, fullPage: true });
  // Double click: only one wedding may be created.
  const createButton = page.getByRole("button", { name: "Create wedding" });
  await createButton.dblclick();
  await page.waitForSelector("h1:has-text('Congratulations')", { timeout: 20000 });
  const done = await page.locator("main:visible").innerText();
  check("confirmation greets the creator", /Congratulations, Meera!/.test(done));
  check("confirmation shows days to go", /70 days to go/.test(done), (done.match(/\d+ days? to go/) ?? ["none"])[0]);
  check("confirmation suggests inviting family", /Invite your family/.test(done) && /Share your sign-in with Aarav/.test(done));
  await page.screenshot({ path: `${OUT}/4-done.png`, fullPage: true });

  // The API returns the same wedding on a repeat submit, never a second one.
  const body = {
    brideName: "Meera Kapoor", groomName: "Aarav Mehta", creatorRole: "bride", story: "",
    startDate: start, endDate: start, city: "Jodhpur", venueName: "",
  };
  const again = await page.request.post(`${BASE}/api/v1/weddings`, { data: body });
  const list = await page.request.get(`${BASE}/api/v1/weddings`);
  const weddings = (await list.json()).data ?? [];
  check("repeat submit returns the existing wedding", again.status() === 200, String(again.status()));
  check("exactly one wedding exists for the user", weddings.length === 1, String(weddings.length));
  const bad = await page.request.post(`${BASE}/api/v1/weddings`, { data: { ...body, startDate: "2027-02-30" } });
  check("API rejects an impossible date", bad.status() === 422, String(bad.status()));

  await page.getByRole("link", { name: "Go to your dashboard" }).click();
  await page.waitForURL("**/dashboard", { timeout: 15000 });
  const dash = await page.locator("main:visible").innerText();
  check("dashboard shows the wedding", /Meera & Aarav's wedding/.test(dash) && /70 days to go/.test(dash));

  // Coming back to onboarding with a wedding goes to the dashboard.
  await page.goto(`${BASE}/onboarding`);
  await page.waitForURL("**/dashboard", { timeout: 15000 });
  check("/onboarding with a wedding redirects to /dashboard", true);

} catch (err) {
  check("run completed", false, err instanceof Error ? err.message.split("\n")[0] : String(err));
  await page.screenshot({ path: `${OUT}/failure.png`, fullPage: true }).catch(() => {});
} finally {
  await browser.close();
  console.log(results.join("\n"));
  const failed = results.some((r) => r.startsWith("FAIL"));
  console.log(failed ? "E2E: FAILED" : "E2E: ALL PASSED");
  process.exitCode = failed ? 1 : 0;
}
