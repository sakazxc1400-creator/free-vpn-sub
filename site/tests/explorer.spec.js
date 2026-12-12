import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const nodes = Array.from({length:10},(_,i) => ({
  cc:i < 8 ? "JP" : "NL", addr:"server-" + Math.max(i,1) + ".example:443",
  proto:"vless", url:"vless://fixture-" + i + "@server.example:443#東京", tls:true,
  ms: i === 9 ? null : i*10+10, mbps:i === 0 ? null : i,
}));

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion:"reduce" });
  await page.route(/\/output\/(stats|nodes)\.json/,r => r.fulfill({ json:r.request().url().includes("stats.json") ? {
    published:10,published_full:20,updated:new Date().toISOString(),by_country:{JP:12,NL:8},by_protocol:{vless:20}
  } : nodes }));
});

test("Russian mobile UI and country search keep the chosen subscription",async ({page}) => {
  await page.setViewportSize({width:320,height:780});
  await page.goto("/");
  await page.getByRole("tab",{name:"Full network"}).click();
  await page.locator(".language").click();
  await expect(page.locator("html")).toHaveAttribute("lang","ru");
  await expect(page.getByRole("tab",{name:"Вся сеть"})).toHaveAttribute("aria-selected","true");
  await page.keyboard.press("Control+k");
  const field = page.getByLabel("Поиск страны");
  await expect(field).toBeFocused();
  await field.fill("Япо");
  await field.press("Enter");
  await expect(page.locator(".destination")).toContainText("Япония");
  await page.getByTitle("Вид из космоса").click();
  await expect(page.locator(".hero")).toHaveClass(/globe-view/);
  await page.locator(".destination").click();
  await expect(page.locator("#network h2")).toContainText("8");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(page.getByText("Бесплатный",{ exact:true })).toBeVisible();
});

test("report uses the full set while browsing uses Everyday",async ({page}) => {
  await page.goto("/");
  await expect(page.locator(".stat-value").first()).toHaveText("20");
  await expect(page.locator("#network h2")).toContainText("10");
  await page.getByRole("button",{name:"View report"}).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".histogram")).toContainText("VLESS");
  await expect(dialog.locator(".group-link").first()).toHaveAttribute("href",/output\/vless\.txt$/);
  await dialog.getByRole("button",{name:"Countries"}).click();
  await expect(dialog.locator(".histogram > div").first()).toContainText("Japan");
  await expect(dialog.locator(".histogram b").first()).toHaveText("12");
  await expect(dialog.locator(".group-link").first()).toHaveAttribute("href",/output\/by-country\/jp\.txt$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("an export includes all matches in order and encodes Unicode",async ({page}) => {
  await page.goto("/free-vpn-sub/?country=JP&sort=speed#network");
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await page.getByRole("button",{name:"Export",exact:true}).click();
  const dialog = page.getByRole("dialog");
  const expected = nodes.slice(0,8).reverse().map(n => n.url).join("\n");
  for (const encoded of [false,true]) {
    if (encoded) await dialog.getByRole("button",{name:"Base64"}).click();
    const event = page.waitForEvent("download");
    await dialog.getByRole("button",{name:"Download .txt"}).click();
    const file = await readFile(await (await event).path(),"utf8");
    expect(encoded ? Buffer.from(file,"base64").toString("utf8") : file).toBe(expected);
  }
});

test("filter links round trip without including search terms or server links",async ({page,context}) => {
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.goto("/free-vpn-sub/");
  await page.getByLabel("Filter by country").selectOption("JP");
  await page.getByLabel("More filters").click();
  await page.getByLabel("Max latency").selectOption("50");
  await page.getByLabel("One per address").check();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await page.getByLabel("Measured speed only").check();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await page.getByRole("searchbox").fill("server-1");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button",{name:"Export",exact:true}).click();
  await page.getByRole("button",{name:"Copy filter link"}).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toBe(new URL("/free-vpn-sub/?country=JP&max=50&measured=1&unique=1#network",page.url()).href);
  await page.goto(url);
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(page.getByRole("searchbox")).toHaveValue("");
  await page.getByRole("button",{name:"Reset filters"}).click();
  await expect(page.locator("#network h2")).toContainText("10");
});

test("the detail sheet can save and remove an endpoint",async ({page}) => {
  await page.goto("/");
  await page.locator(".location-cell").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("server-1.example");
  await dialog.getByRole("button",{name:"Save",exact:true}).click();
  await dialog.getByRole("button",{name:"Saved",exact:true}).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".row-tools button").first()).toHaveAttribute("aria-pressed","false");
});
