import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : "playwright");
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "chrome", headless: true });
const base = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const api = process.env.E2E_API_URL ?? "http://127.0.0.1:5159";
const storageKey = "lts_planner_state_v2";
const errors = [];
const failures = [];
const badResponses = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
page.on("requestfailed", (request) => failures.push({ url: request.url(), error: request.failure()?.errorText }));
page.on("response", (response) => { if (response.status() >= 400) badResponses.push({ url: response.url(), status: response.status() }); });
const nav = () => page.getByRole("navigation", { name: "Destination sections", exact: true });
const prompt = () => page.getByRole("dialog", { name: "Save your trip is recommended!", exact: true });
const pass = (name) => console.log(`PASS ${name}`);
const control = async (input) => { const response = await fetch(`${api}/__test/control`, { method: "POST", body: JSON.stringify(input) }); assert.equal(response.ok, true); };
const atSection = async (id) => {
  await page.waitForFunction((target) => {
    const top = document.getElementById(target)?.getBoundingClientRect().top;
    return top !== undefined && top >= 80 && top <= 120;
  }, id);
};
const openTop = async (name) => { await nav().getByRole("link", { name, exact: true }).click(); await prompt().waitFor(); };
const snapshot = () => page.evaluate((key) => JSON.parse(sessionStorage.getItem(key)), storageKey);
const readGroups = (section, attribute) => page.locator(`main #${section} [${attribute}]`).evaluateAll((nodes, attr) => nodes.map((node) => node.getAttribute(attr)), attribute);

try {
  if (process.env.E2E_SCENARIO) {
    const scenario = process.env.E2E_SCENARIO;
    await control({ mode: scenario });
    await page.goto(`${base}/plan`);
    if (scenario === "partial") await page.evaluate((key) => sessionStorage.setItem(key, JSON.stringify({ preferences: {}, itinerary: [null, {}, { city: "Kandy" }, { city: "Kandy" }, { city: "Ella" }, { city: "Unknown Town" }] })), storageKey);
    await page.goto(`${base}/destinations`);
    await nav().waitFor();
    if (scenario === "standalone") {
      for (const [path, result] of [["hotels", "stay"], ["activities", "activity"]]) {
        await page.goto(`${base}/${path}`);
        await page.getByRole("combobox", { name: "Destination", exact: true }).selectOption("kandy");
        await page.waitForURL((url) => url.searchParams.get("destination") === "kandy");
        await page.getByRole("searchbox").fill("Kandy");
        await page.locator(`main a[href="/${path}/kandy-${result}"]`).waitFor();
        assert.equal(await page.locator(`main a[href="/${path}/ella-${result}"]`).count(), 0);
      }
      await page.goto(`${base}/car-rental`);
      await page.locator('main a[href*="/go/car?"]').first().waitFor();
    } else if (scenario === "empty") {
      await page.getByText("No vehicles available yet.", { exact: true }).waitFor();
      assert.equal(await page.locator('main #things-to-do a[href^="/activities/"]').count(), 0);
      await openTop("Stays");
      await prompt().getByRole("button", { name: "Continue without saving", exact: true }).click();
      await atSection("stays");
    } else if (scenario === "cars-error") {
      await page.locator("main #vehicles").getByRole("alert").filter({ hasText: "couldn't load vehicles" }).waitFor();
      assert.equal(await page.locator("main #vehicles").getByRole("button", { name: "Try again", exact: true }).count(), 1);
      assert.equal(await page.locator('main #things-to-do a[href^="/activities/"]').count() > 0, true);
    } else if (scenario === "partial") {
      await page.waitForFunction(() => document.querySelectorAll("#things-to-do [data-result-destination]").length === 3);
      assert.deepEqual(await readGroups("things-to-do", "data-result-destination"), ["kandy", "ella", "unknown-town"]);
      assert.equal(await page.locator('main #things-to-do a[href="/activities/kandy-activity"]').count(), 1);
      await page.locator("main #things-to-do").getByRole("searchbox").fill("activity");
      assert.equal(await page.locator('main #things-to-do a[href="/activities/ella-activity"]').count(), 1);
      await page.getByText("No vehicles available in Unknown Town.", { exact: true }).waitFor();
    } else throw new Error(`Unknown E2E scenario ${scenario}`);
    assert.deepEqual(errors, []);
    assert.deepEqual(badResponses, []);
    pass(`${scenario}: usable real page, correct empty/partial/error handling, no browser errors`);
  } else {
  await control({ mode: "normal" });
  await page.goto(`${base}/destinations`);
  await nav().waitFor();
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  assert.equal(await nav().getByRole("link").count(), 4);
  pass("direct destinations opens at top with four accessible section links");

  await page.goto(`${base}/plan?days=10&cities=Kandy,Ella`);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("heading", { name: "First and last days", exact: true }).waitFor();
  await page.locator(".lts-bookbar button").last().click();
  await page.waitForFunction((key) => JSON.parse(sessionStorage.getItem(key) ?? "null")?.itinerary?.length > 0, storageKey);
  const original = await snapshot();
  assert.equal(original.step, 3);
  const route = [...new Set(original.itinerary.map((day) => day.city))];
  const routeSlugs = route.map((name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  pass(`actual Plan Builder generates and persists ${route.join(" -> ")}`);

  const staysLink = page.getByRole("link", { name: "Stays here", exact: true }).nth(1);
  const staysHref = await staysLink.getAttribute("href");
  await staysLink.focus();
  await page.keyboard.press("Enter");
  await prompt().waitFor();
  assert.equal(await page.locator("dialog[open]").count(), 1);
  assert.equal(await prompt().evaluate((node) => node.contains(document.activeElement)), true);
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press("Tab");
    assert.equal(await prompt().evaluate((node) => node.contains(document.activeElement)), true);
  }
  await page.keyboard.press("Escape");
  await page.locator("dialog[open]").waitFor({ state: "detached" });
  assert.equal(await staysLink.evaluate((node) => node === document.activeElement), true);
  assert.deepEqual(await snapshot(), original);
  pass("builder Stays keyboard prompt is single, contains focus, Escape restores trigger and draft");

  await page.getByRole("button", { name: "Save this trip", exact: true }).click();
  await staysLink.click();
  await prompt().getByRole("button", { name: "Save my trip draft", exact: true }).click();
  const sharedSave = page.getByRole("dialog", { name: "Save my trip draft", exact: true });
  await sharedSave.getByLabel("Your name", { exact: true }).fill("Overlay Traveller");
  const nameIds = await page.locator('input[autocomplete="name"]').evaluateAll((nodes) => nodes.map((node) => node.id));
  assert.equal(new Set(nameIds).size, nameIds.length);
  await sharedSave.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.deepEqual(await snapshot(), original);
  await page.getByRole("button", { name: "Save this trip", exact: true }).click();
  pass("existing inline Save and shared overlay reuse unique labels; Cancel preserves route/draft");

  await staysLink.click();
  await prompt().getByRole("button", { name: "Continue without saving", exact: true }).click();
  await page.waitForURL(`${base}${staysHref}`);
  await nav().waitFor();
  await atSection("stays");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.deepEqual(await snapshot(), original);
  pass("builder Stays Continue retains requested city, section and complete draft");

  await page.goto(`${base}/destinations`);
  await page.waitForFunction(() => document.querySelector("[data-result-destination]"));
  assert.deepEqual(await readGroups("things-to-do", "data-result-destination"), routeSlugs);
  assert.deepEqual(await readGroups("stays", "data-result-destination"), routeSlugs);
  assert.deepEqual(await readGroups("vehicles", "data-vehicle-destination"), routeSlugs);
  for (const slug of routeSlugs) {
    const activities = page.locator(`main #things-to-do [data-result-destination="${slug}"]`);
    const links = await activities.locator('a[href^="/activities/"]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
    assert(links.length > 0);
    assert(links.every((href) => href.includes(`/${slug}-activity`)));
    const cars = page.locator(`main #vehicles [data-vehicle-destination="${slug}"]`);
    assert((await cars.textContent()).includes(`${route[routeSlugs.indexOf(slug)]} test car`));
  }
  assert.equal(await page.locator('main #vehicles a[href*="from_page=%2Fdestinations"]').count() > 0, true);
  pass("Stays, activities and cars use generated order; each activity/car belongs to its group");

  for (const [label, section] of [["Stays", "stays"], ["Activities / Things to Do", "things-to-do"]]) {
    await openTop(label);
    await prompt().getByRole("button", { name: "Continue without saving", exact: true }).click();
    await atSection(section);
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.deepEqual(await snapshot(), original);
    pass(`${label} top navigation Continue reaches correct section without losing draft`);
  }

  for (const [label, section] of [["Stays", "stays"], ["Activities / Things to Do", "things-to-do"]]) {
    await openTop(label);
    await prompt().getByRole("button", { name: "Save my trip draft", exact: true }).click();
    const save = page.getByRole("dialog", { name: "Save my trip draft", exact: true });
    await save.getByLabel("Your name", { exact: true }).fill("Browser Traveller");
    await save.getByLabel("Email", { exact: true }).fill("traveller@example.test");
    await save.getByLabel("Country", { exact: true }).fill("Sri Lanka");
    await control({ failSave: true });
    await save.getByRole("button", { name: "Save trip", exact: true }).click();
    await save.getByRole("alert").filter({ hasText: "Fixture save failed" }).waitFor();
    assert.equal(await save.getByLabel("Your name", { exact: true }).inputValue(), "Browser Traveller");
    await control({ failSave: false });
    await save.getByRole("button", { name: "Save trip", exact: true }).click();
    await page.locator("dialog[open]").waitFor({ state: "detached" });
    await atSection(section);
    const current = await snapshot();
    assert.deepEqual(current.itinerary, original.itinerary);
    assert.deepEqual(current.preferences, original.preferences);
    assert.equal(current.savedDraftId, "browser-draft");
    pass(`${label} existing Save overlay retains data on failure, retries and proceeds on success`);
  }
  const saves = await (await fetch(`${api}/__test/saves`)).json();
  for (const request of saves.slice(-4)) {
    assert.deepEqual(request.payload.tripData.dailyPlan, original.itinerary);
    assert.deepEqual(request.payload.tripData.preferences, original.preferences);
    assert.equal(request.payload.tripData.departureDate, original.departureDate);
  }
  assert.equal(saves.at(-1).method, "PUT");
  assert.equal(saves.at(-1).key, "a".repeat(64));
  pass("original draft payload and private saved-draft update key reach existing service");

  for (const [label, id] of [["Plan your trip", "plan-your-trip"], ["Vehicles / Cars", "vehicles"]]) {
    await nav().getByRole("link", { name: label, exact: true }).click();
    await atSection(id);
  }
  await page.goBack();
  await atSection("plan-your-trip");
  await page.goForward();
  await atSection("vehicles");
  pass("Plan and Vehicles anchors plus browser back/forward respect fixed-header offset");

  await page.goto(`${base}/destinations#things-to-do`);
  await atSection("things-to-do");
  await page.locator("main #things-to-do").getByRole("combobox", { name: "Destination", exact: true }).selectOption(routeSlugs[1]);
  await page.waitForURL((url) => url.searchParams.get("destination") === routeSlugs[1] && url.hash === "#things-to-do");
  assert.deepEqual(await readGroups("things-to-do", "data-result-destination"), [routeSlugs[1]]);
  pass("direct hash waits for route hydration and activity filter preserves fragment");

  await page.goto(`${base}/plan`);
  await page.getByRole("link", { name: "Browse activities", exact: true }).click();
  await prompt().getByRole("button", { name: "Continue without saving", exact: true }).click();
  await page.waitForURL(`${base}/destinations#things-to-do`);
  await atSection("things-to-do");
  pass("builder Things to Do Continue reaches shared activities section");

  await page.evaluate((key) => sessionStorage.removeItem(key), storageKey);
  await page.goto(`${base}/destinations`);
  await openTop("Stays");
  await prompt().getByRole("button", { name: "Save my trip draft", exact: true }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Plan your trip", exact: true }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");
  pass("no draft is usable, never fabricates a trip and closes cleanly");

  await openTop("Stays");
  await prompt().getByRole("button", { name: "Close", exact: true }).click();
  await openTop("Activities / Things to Do");
  await page.mouse.click(2, 2);
  await page.locator("dialog[open]").waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");
  pass("recommendation Close and backdrop dismiss without navigation or scroll lock");

  await page.goto(`${base}/plan`);
  await page.locator('footer a[href="/destinations"]').first().click();
  await nav().waitFor();
  await page.waitForFunction(() => window.scrollY === 0);
  pass("client navigation from footer opens destinations at top");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/destinations`);
  await openTop("Activities / Things to Do");
  const box = await prompt().boundingBox();
  assert(box && box.x >= 0 && box.x + box.width <= 390 && box.height <= 844);
  await prompt().getByRole("button", { name: "Continue without saving", exact: true }).click();
  await atSection("things-to-do");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.screenshot({ path: join(tmpdir(), "lts-destinations-mobile.png"), fullPage: false });
  pass("mobile navigation/modal fit viewport and section remains usable without horizontal overflow");

  await page.evaluate(({ key, value }) => sessionStorage.setItem(key, JSON.stringify(value)), { key: storageKey, value: original });
  await page.goto(`${base}/destinations`);
  await openTop("Stays");
  await prompt().getByRole("button", { name: "Save my trip draft", exact: true }).click();
  const mobileSave = page.getByRole("dialog", { name: "Save my trip draft", exact: true });
  await mobileSave.getByLabel("Your name", { exact: true }).fill("Mobile Traveller");
  await mobileSave.getByLabel("Email", { exact: true }).fill("mobile@example.test");
  await mobileSave.getByLabel("Country", { exact: true }).fill("Sri Lanka");
  const mobileBox = await mobileSave.boundingBox();
  assert(mobileBox && mobileBox.x >= 0 && mobileBox.x + mobileBox.width <= 390 && mobileBox.height <= 844);
  let releaseSave;
  const pendingSave = new Promise((resolve) => { releaseSave = resolve; });
  await page.route("**/api/drafts", async (route) => {
    await pendingSave;
    await route.fulfill({ json: { id: "dismissed-save", accessKey: "b".repeat(64) } });
  });
  const requestStarted = page.waitForRequest((request) => new URL(request.url()).pathname === "/api/drafts" && request.method() === "POST");
  await mobileSave.getByRole("button", { name: "Save trip", exact: true }).click();
  await requestStarted;
  await mobileSave.getByRole("button", { name: "Close", exact: true }).click();
  const savedUrl = page.url();
  releaseSave();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("lts_saved_trips") ?? "[]").some((trip) => trip.id === "dismissed-save"));
  assert.equal(page.url(), savedUrl);
  assert.deepEqual(await snapshot(), original);
  await page.unroute("**/api/drafts");
  pass("mobile Save fits; closing during a pending save prevents late navigation/draft overwrite");

  const unexpectedErrors = errors.filter((error) => !error.includes("503 (Service Unavailable)"));
  assert.deepEqual(unexpectedErrors, []);
  assert.equal(badResponses.length, 2);
  assert(badResponses.every((response) => response.status === 503 && new URL(response.url).pathname.startsWith("/api/drafts")));
  assert.deepEqual(failures.filter((failure) => !failure.error?.includes("ERR_ABORTED")), []);
  pass("no unexpected browser console errors, runtime exceptions or failed requests");
  console.log(JSON.stringify({ expectedSaveErrors: errors.length - unexpectedErrors.length, navigationAborts: failures.length, screenshot: join(tmpdir(), "lts-destinations-mobile.png") }));
  }
} catch (error) {
  console.error("BROWSER FAILURE", error);
  console.error(JSON.stringify({ url: page.url(), errors, failures }));
  await page.screenshot({ path: join(tmpdir(), "lts-destinations-failure.png"), fullPage: false });
  process.exitCode = 1;
} finally {
  await browser.close();
}
