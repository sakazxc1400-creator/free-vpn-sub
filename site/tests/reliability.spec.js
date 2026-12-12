import { test, expect } from "@playwright/test";

const UUID = "11111111-2222-3333-4444-555555555555";
const freshStats = () => ({ updated: new Date().toISOString(), published: 2, published_full: 3, verified: 3, countries: 2, best_latency_ms: 20, stable: 0, stable_runs: 6 });
const nodes = [
  { cc: "NL", proto: "vless", addr: "a-very-long-public-hostname-for-layout-check.example.com:443", ms: null, mbps: null, tls: true, url: `vless://${UUID}@1.2.3.4:443` },
  { cc: "", proto: "trojan", addr: "5.6.7.8:443", ms: 90, mbps: null, tls: false, url: "trojan://password@5.6.7.8:443" },
];

async function routeData(page, { stats = freshStats(), nodeData = nodes, statsStatus = 200, nodesStatus = 200, statsByHost = null } = {}) {
  await page.route(/\/output\/(stats|nodes)\.json/, (route) => {
    const isStats = route.request().url().includes("stats.json");
    const status = isStats ? statsStatus : nodesStatus;
    if (status !== 200) return route.fulfill({ status, body: "Unavailable" });
    const host = new URL(route.request().url()).hostname;
    const payload = isStats ? (statsByHost?.[host] ?? stats) : nodeData;
    return route.fulfill({ json: payload });
  });
}

test("theme preference persists and system changes apply", async ({ page }) => {
  await routeData(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("fvps-theme"))).toBe("dark");
  await page.reload();
  await expect(page.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "System" }).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("storage failure does not block theme controls or content", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error("Storage denied"); };
    Storage.prototype.setItem = () => { throw new Error("Storage denied"); };
  });
  await routeData(page);
  await page.goto("/");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("nodes-only failure keeps real stats visible and marks the partial failure", async ({ page }) => {
  await routeData(page, { nodesStatus: 503 });
  await page.goto("/");
  await expect(page.getByText("Some network data is unavailable.")).toBeVisible();
  await expect(page.locator(".stat-value").first()).toHaveText("3");
  await expect(page.getByRole("heading", { name: "Server list unavailable" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Subscription URL" })).toHaveValue(/sub\.txt$/);
});

test("stats-only failure keeps real nodes and unavailable counts", async ({ page }) => {
  await routeData(page, { statsStatus: 503 });
  await page.goto("/");
  await expect(page.getByText("Some network data is unavailable.")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await expect(page.locator(".stat-value").first()).toHaveText("—");
  await expect(page.getByText("Server count unavailable")).toBeVisible();
});

test("different mirror generations are not presented as consistent", async ({ page }) => {
  await page.route(/\/output\/stats\.json/, (route) => route.request().url().includes("raw.githubusercontent.com")
    ? route.fulfill({ status: 503 }) : route.fulfill({ json: freshStats() }));
  await page.route(/\/output\/nodes\.json/, (route) => route.request().url().includes("raw.githubusercontent.com")
    ? route.fulfill({ json: nodes }) : route.fulfill({ status: 503 }));
  await page.goto("/");
  await expect(page.getByText(/Stats and nodes came from different mirrors/)).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(2);
});

test("future and stale timestamps are explicit, not fresh", async ({ page }) => {
  const future = { ...freshStats(), updated: new Date(Date.now() + 3600000).toISOString() };
  await routeData(page, { stats: future });
  await page.goto("/");
  await expect(page.getByText("This snapshot has a future timestamp. Its freshness cannot be verified.")).toBeVisible();
  await expect(page.getByText("Snapshot time is in the future").first()).toBeVisible();
  await expect(page.locator(".glass-snapshot")).toContainText("Snapshot time is in the future");
  await expect(page.locator(".glass-snapshot .status-dot")).toHaveClass(/neutral/);
  await routeData(page, { stats: { ...freshStats(), updated: new Date(Date.now() - 86400000).toISOString() } });
  await page.reload();
  await expect(page.getByText(/This snapshot is older than 8 hours/)).toBeVisible();
  await expect(page.locator(".glass-snapshot .status-dot")).toHaveClass(/neutral/);
  await expect(page.locator(".plan-count .status-dot")).toHaveClass(/neutral/);
});

test("the selected tab stays highlighted after changing screen width", async ({ page }) => {
  await routeData(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const active = page.getByRole("tab", { name: "Clash / Mihomo" });
  await active.click();
  await page.setViewportSize({ width: 1200, height: 850 });
  await expect.poll(async () => {
    const indicator = await page.locator(".tab-indicator").boundingBox();
    const tab = await active.boundingBox();
    return Math.max(Math.abs(indicator.x - tab.x), Math.abs(indicator.width - tab.width));
  }).toBeLessThan(2);
});

test("each named section points to its own heading", async ({ page }) => {
  await routeData(page);
  await page.goto("/");
  for (const id of ["connect", "network", "how-it-works"]) {
    const section = page.locator(`#${id}`);
    await expect(section).toHaveAccessibleName(await section.locator("h2").innerText());
  }
});

test("a missing count is distinct from an empty subscription", async ({ page }) => {
  await routeData(page, { stats: { updated: new Date().toISOString(), published: 2 } });
  await page.goto("/");
  await expect(page.getByText("2 servers in this snapshot")).toBeVisible();
  await page.getByRole("tab", { name: "Stable", exact: true }).click();
  await expect(page.getByText("Server count unavailable")).toBeVisible();
});

test("empty stable subscription has an honest state", async ({ page }) => {
  await routeData(page);
  await page.goto("/");
  await page.getByRole("tab", { name: "Stable", exact: true }).click();
  await expect(page.getByText(/The stable list is empty in this snapshot/)).toBeVisible();
  await expect(page.getByText("0 servers in this snapshot")).toBeVisible();
});

test("null metrics and long addresses do not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await routeData(page, { stats: { ...freshStats(), best_latency_ms: null } });
  await page.goto("/");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await expect(page.locator(".latency").last()).toHaveText("—");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("clipboard failure is reported and legacy fallback can succeed", async ({ page }) => {
  await routeData(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("Denied")) } });
    document.execCommand = () => false;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Copy subscription", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copy failed", exact: true })).toBeVisible();
  await page.evaluate(() => { document.execCommand = () => true; });
  await page.getByRole("button", { name: "Copy failed", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copied", exact: true })).toBeVisible();
});

test("retry ignores a late response from the cancelled request", async ({ page }) => {
  let first = true;
  await page.route(/\/output\/stats\.json/, async (route) => {
    if (!route.request().url().includes("raw.githubusercontent.com")) return route.fulfill({ status: 503 });
    const initial = first;
    first = false;
    await new Promise((resolve) => setTimeout(resolve, initial ? 1400 : 100));
    return route.fulfill({ json: { ...freshStats(), published: initial ? 11 : 77, published_full: 100 } }).catch(() => {});
  });
  await page.route(/\/output\/nodes\.json/, (route) => route.fulfill({ status: 503 }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Retry", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.getByText("77 servers in this snapshot")).toBeVisible();
  await page.waitForTimeout(1600);
  await expect(page.getByText("77 servers in this snapshot")).toBeVisible();
  await expect(page.getByText("11 servers in this snapshot")).toHaveCount(0);
});

test("missing IntersectionObserver does not hide content", async ({ page }) => {
  await page.addInitScript(() => { delete window.IntersectionObserver; });
  await routeData(page);
  await page.goto("/");
  await expect(page.locator(".hero-copy")).toHaveCSS("opacity", "1");
  await expect(page.locator(".principles-grid")).toHaveCSS("opacity", "1");
  await expect(page.locator("tbody tr")).toHaveCount(2);
});

test("reduced motion leaves all content available and focus visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await routeData(page);
  await page.goto("/");
  await expect(page.locator(".principles-grid")).toBeVisible();
  await page.getByRole("tab", { name: /Everyday/ }).focus();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Clash / Mihomo" })).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
});

test("mobile subscription stays usable at 320px with large text", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 320, height: 720 }, hasTouch: true, reducedMotion: "reduce" });
  try {
    await routeData(page);
    await page.goto("/free-vpn-sub/");
    await page.addStyleTag({ content: "html {font-size:24px}" });
    await expect(page.getByRole("button", { name: "Copy subscription" })).toBeInViewport();
    await expect(page.locator(".art")).toHaveCSS("animation-name", "none");
    const width = await page.evaluate(() => {
      const title = document.querySelector("h1 span");
      return { overflow: document.documentElement.scrollWidth > innerWidth, clipped: title.scrollWidth > title.clientWidth + 1 };
    });
    expect(width).toEqual({ overflow: false, clipped: false });
    await page.getByRole("tab", { name: "Clash / Mihomo" }).tap();
    await expect(page.getByRole("textbox", { name: "Subscription URL" })).toHaveValue(/clash\.yaml$/);
    await expect(page.getByRole("link", { name: "Open in Clash" })).toBeVisible();
  } finally {
    await page.close();
  }
});

test("refresh updates the selection without changing the chosen mirror", async ({ page }) => {
  await routeData(page);
  await page.goto("/");
  await expect(page.getByText("2 servers in this snapshot")).toBeVisible();
  await page.locator("#mirror").selectOption("1");
  await routeData(page, { stats: { ...freshStats(), published: 1 }, nodeData: nodes.slice(0, 1) });
  await page.getByRole("button", { name: "Refresh network data" }).click();
  await expect(page.getByText("1 server in this snapshot")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("#mirror")).toHaveValue("1");
});

test("the globe filters servers and the search shortcut stays available", async ({ page }) => {
  await routeData(page, { nodeData: [nodes[0], { ...nodes[1], cc: "JP" }] });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const country = page.locator(".destination");
  await expect(country).toContainText("Netherlands");
  await page.getByRole("button", { name: "Next country" }).click();
  await expect(country).toContainText("Japan");
  await country.click();
  await expect(page.getByLabel("Filter by country")).toHaveValue("JP");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("Japan");
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox")).toBeFocused();
  await page.getByRole("button", { name: "Previous country" }).click();
  await expect(country).toContainText("Netherlands");
});

test("speed order and favorite addresses survive filtering", async ({ page }) => {
  await routeData(page, { nodeData: [{ ...nodes[0], mbps: 40 }, { ...nodes[1], mbps: 8 }] });
  await page.goto("/");
  await expect(page.locator("tbody tr").first()).toContainText("trojan");
  await page.getByRole("button", { name: "Speed" }).click();
  await expect(page.locator("tbody tr").first()).toContainText("Netherlands");
  await page.getByRole("button", { name: "Favorite Netherlands vless endpoint" }).click();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("fvps-endpoints")));
  expect(stored).toEqual(["vless|" + nodes[0].addr]);
  await page.reload();
  await page.getByRole("button", { name: "Favorites only" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("Netherlands");
});

test("the QR dialog updates for the mirror and exports the selected plan", async ({ page }) => {
  await routeData(page);
  await page.goto("/");
  await page.getByRole("tab", { name: "Full network" }).click();
  const open = page.getByRole("button", { name: "Show subscription QR code" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Full network" });
  await expect(dialog).toBeVisible();
  const code = dialog.locator(".qr-image svg");
  const original = await code.innerHTML();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.locator("#mirror").selectOption("1");
  await open.click();
  await expect(dialog).toBeVisible();
  expect(await code.innerHTML()).not.toBe(original);
  const event = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Save QR code" }).click();
  expect((await event).suggestedFilename()).toBe("FreeVPN-Full.svg");
  await page.getByRole("button", { name: "Close QR code" }).click();
  await expect(dialog).toBeHidden();
});

test("setup instructions and phone illustration change together", async ({ page }) => {
  await routeData(page);
  await page.goto("/");
  await page.getByRole("button", { name: /Add your subscription/ }).click();
  await expect(page.locator("#instruction-1")).toHaveAttribute("aria-hidden", "false");
  await expect(page.locator(".device-screen")).toContainText("New profile");
  await page.getByRole("button", { name: /Select a location/ }).click();
  await expect(page.locator("#instruction-1")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".device-screen")).toContainText("Locations");
});
