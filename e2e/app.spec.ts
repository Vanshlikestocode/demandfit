import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { DEMO_DRAFTS } from "../src/lib/demo";
import { blankYear } from "../src/lib/bills";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => { throw e; });
  page.on("console", (m) => { if (m.type() === "error") throw new Error(m.text()); });
  page.on("request", (r) => { expect(new URL(r.url()).hostname).toBe(new URL(test.info().project.use.baseURL!).hostname); });
});

const n = new Date();
const months = blankYear(new Date(Date.UTC(n.getFullYear(), n.getMonth() - 1, 1)).toISOString().slice(0, 7)).map((d) => d.month);
const csv = (md: number | number[], kvah: number) => "month,md_kva,kvah,kwh\n" + months.map((m, i) => `${m},${Array.isArray(md) ? md[i] : md},${kvah},${Math.round(kvah * 0.9)}`).join("\n");
const upload = (page: Page, text: string) => page.locator("input[type=file]").setInputFiles({ name: "bills.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
const verdict = (page: Page) => page.locator(".verdict");
const axe = async (page: Page) => expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test("demo answers on arrival", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator(".tag")).toHaveText("Demo factory. Synthetic figures");
  await expect(verdict(page)).toHaveText("Lower it from 1,000 to 835 kVA");
  await expect(page.locator(".curve svg")).toBeVisible();
  await fits(page); await axe(page);
  await page.locator(".curve").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: `test-results/${info.project.name}-top.png` });
  await page.screenshot({ path: `test-results/${info.project.name}-full.png`, fullPage: true });
});

test("slider works from the keyboard and shows months over", async ({ page }) => {
  await page.goto("/");
  await page.locator("#try").focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".reads")).toContainText("12 of 12");
  await expect(verdict(page)).toHaveText("Lower it from 1,000 to 835 kVA");
});

test("own bills: type, reload, clear", async ({ page }) => {
  await page.goto("/");
  await page.locator(".pitch").getByRole("button", { name: "Use my bills" }).click();
  await expect(verdict(page)).toContainText("appears here");
  await page.getByLabel("Contract demand now").fill("1,000");
  for (const [i, d] of DEMO_DRAFTS.entries()) {
    const row = page.locator(".grid .gr:not(.gh)").nth(i);
    await row.locator("input").nth(0).fill(d.md);
    await row.locator("input").nth(1).fill(d.kvah);
  }
  await expect(verdict(page)).toContainText("Lower it");
  const sel = page.getByLabel("Last bill");
  const was = await sel.inputValue();
  await sel.selectOption({ index: 12 });
  await expect(verdict(page)).toContainText("appears here");
  await sel.selectOption(was);
  await expect(verdict(page)).toContainText("Lower it");
  await expect(page.locator(".plate")).toContainText("A Zone");
  await page.reload();
  await expect(page.locator(".tag")).toHaveText("Your factory");
  await expect(verdict(page)).toContainText("Lower it");
  await page.getByRole("button", { name: "Show demo" }).click();
  await expect(page.locator(".tag")).toContainText("Synthetic");
  await page.locator("#bills").getByRole("button", { name: "Use my bills" }).click();
  await expect(page.locator(".tag")).toHaveText("Your factory");
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Yes, erase all" }).click();
  await expect(verdict(page)).toContainText("appears here");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("CSV: keep, raise and lower, and a works quote", async ({ page }, info) => {
  await page.goto("/");
  await page.locator(".pitch").getByRole("button", { name: "Use my bills" }).click();
  await page.getByLabel("Contract demand now").fill("1000");
  await upload(page, csv(900, 300000));
  await expect(verdict(page)).toHaveText("Don’t change. Stay at 1,000 kVA");
  await fits(page); await axe(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `test-results/${info.project.name}-keep.png`, fullPage: true });
  await upload(page, csv(1200, 300000));
  await expect(verdict(page)).toContainText("Raise it");
  await expect(page.locator("#result")).toContainText("You went over 12 times");
  await page.getByLabel("quote for works").fill("9,00,00,000");
  await expect(verdict(page)).toContainText("Don’t change");
  await page.getByLabel("quote for works").fill("");
  await upload(page, csv([150, 160, 155, 150, 140, 150, 150, 150, 150, 150, 150, 150], 30000));
  await expect(page.locator("#result")).toContainText("low tension");
});

test("hostile and wrong input is explained", async ({ page }) => {
  await page.goto("/");
  await page.locator(".pitch").getByRole("button", { name: "Use my bills" }).click();
  await upload(page, "month,md_kva,kvah\n<img src=x onerror=alert(1)>,1,2");
  await expect(page.locator(".note.bad")).toContainText("Line 2");
  await upload(page, "\u0000\u0001\u0002binary");
  await expect(page.locator(".note.bad")).toContainText("heading");
  await upload(page, csv(900, 300000));
  await page.getByLabel("Contract demand now").fill("<script>");
  await expect(page.locator(".settings em")).toContainText("Enter contract demand");
  await page.getByLabel("Contract demand now").fill("200000");
  await expect(verdict(page)).toContainText("Lower it");
  await fits(page);
  const cell = page.locator(".grid .gr:not(.gh) input").first();
  await cell.fill("-5");
  await expect(page.locator(".gstatus")).toContainText("plain number");
  await expect(cell).toHaveAttribute("aria-invalid", "true");
  await page.evaluate(() => localStorage.setItem("demandfit-v1", '{"drafts":[null]}'));
  await page.reload();
  await expect(page.locator(".tag")).toContainText("Synthetic");
});

test("rules page", async ({ page }, info) => {
  await page.goto("/rules");
  await expect(page.getByRole("heading", { name: "How accurate it is" })).toBeVisible();
  await fits(page); await axe(page);
  await page.screenshot({ path: `test-results/${info.project.name}-rules.png`, fullPage: true });
});

test("report prints", async ({ page }, info) => {
  test.skip(info.project.name === "phone");
  await page.goto("/");
  await expect(page.locator(".curve svg")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#bills")).toBeHidden();
  await expect(page.locator(".printonly")).toBeVisible();
  await page.pdf({ path: "test-results/report.pdf", preferCSSPageSize: true, printBackground: true });
});

for (const width of [320, 768, 1280]) test(`fits ${width}px with reduced motion`, async ({ browser, baseURL }, info) => {
  test.skip(info.project.name === "phone");
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width, height: 800 }, baseURL });
  await page.goto("/");
  await expect(page.locator(".d-hand")).toBeVisible();
  await fits(page);
  await page.screenshot({ path: `test-results/w${width}.png` });
  await page.close();
});
