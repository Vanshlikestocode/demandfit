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

const go = async (page: Page, beat: string) => {
  await page.evaluate((b) => { const e = document.querySelector<HTMLElement>(`.beat[data-beat=${b}]`)!; scrollTo({ top: e.getBoundingClientRect().top + scrollY + (b === "bills" ? 0 : (e.offsetHeight - innerHeight) / 2), behavior: "instant" }); }, beat);
  await expect(page.locator(".story")).toHaveAttribute("data-beat", beat);
};
const say = (page: Page, beat: string) => page.locator(`.beat[data-beat=${beat}]`);
const mine = async (page: Page) => { await say(page, "hero").getByRole("button", { name: "Use my bills" }).click(); await expect(page.getByLabel("Contract demand now")).toBeFocused(); };
/** Everything a scene shows must be inside the screen and clear of the nav. */
const inView = async (page: Page, beat: string) => {
  const out = await page.evaluate((b) => {
    const nav = document.querySelector(".top")!.getBoundingClientRect().bottom;
    return [...document.querySelectorAll(`.beat[data-beat=${b}] .say :is(h1, h2, p, button, input, dl, .plot)`)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && !e.closest(".sr") && (r.top < nav - 12 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1); }).map((e) => `${e.tagName} ${e.textContent}`);
  }, beat);
  expect(out, beat).toEqual([]);
};
const SCENES = ["hero", "light", "over", "year", "pay", "moves", "curve"];

test("every scene fits, is accessible and clears the nav", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await expect(page.locator(".story")).toHaveAttribute("data-gl", "on");
  for (const b of [...SCENES, "bills"]) {
    await go(page, b);
    await page.waitForTimeout(700);
    await inView(page, b); await fits(page); await axe(page);
    await page.screenshot({ path: `test-results/${info.project.name}-${b}.png` });
  }
});

test("hero: holding pushes the load over contract", async ({ page }) => {
  await page.goto("/");
  const hero = say(page, "hero");
  await expect(hero.locator(".meter")).toHaveClass(/idle/);
  await hero.locator(".hold").hover();
  await page.mouse.down();
  await expect(hero.locator(".meter")).toHaveClass(/over/, { timeout: 8000 });
  await page.mouse.up();
  await expect(hero).toContainText("over");
  await hero.getByRole("slider").fill("50");
  await expect(hero.locator(".kva")).toHaveText("1,200 kVA");
  await expect(hero).toContainText("₹3,90,000");
  await hero.locator(".hold").focus();
  await page.keyboard.down("Space");
  await expect(hero.locator(".kva")).not.toHaveText("1,200 kVA");
  await page.keyboard.up("Space");
});

test("run light and run over are caused by the visitor", async ({ page }) => {
  await page.goto("/");
  await go(page, "light");
  const light = say(page, "light");
  for (const m of ["Motors", "Compressors", "Furnace"]) { await light.getByRole("switch", { name: m }).click(); await expect(light.getByRole("switch", { name: m })).toHaveAttribute("aria-checked", "false"); }
  await expect(light).toContainText("Billed for 1,800 kVA");
  await expect(light).toContainText("₹11,70,000");
  await go(page, "over");
  const over = say(page, "over");
  await expect(over.locator(".meter")).toHaveClass(/right/);
  for (let i = 0; i < 4; i++) await over.getByRole("button").click();
  await expect(over).toContainText("₹10,88,750");
  await over.getByRole("button", { name: "Shut them down" }).click();
  await expect(over).toContainText("₹0");
});

test("the level: drag, keyboard, settle", async ({ page }) => {
  await page.goto("/");
  await go(page, "year");
  await page.waitForTimeout(2500);
  const grip = page.locator(".grip > div");
  await expect(grip).toContainText("2,400 kVA");
  const r = (await grip.boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width / 2, r.y + 130, { steps: 12 });
  await page.mouse.up();
  await expect(grip).not.toContainText("2,400");
  await page.locator("#try").focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".reads")).toContainText("12 of 12");
  await say(page, "year").getByRole("button", { name: "Find the level" }).click();
  await expect(grip).toContainText("1,890 kVA", { timeout: 6000 });
  await go(page, "pay");
  await expect(page.locator(".tag").last()).toHaveText("Demo factory. Synthetic figures");
  await expect(verdict(page)).toHaveText("Lower it from 2,400 to 1,890 kVA");
  await expect(page.locator(".kept .good")).toHaveText("₹18,26,682", { timeout: 5000 });
});

test("next year and the curve move the same skyline", async ({ page }) => {
  await page.goto("/");
  await go(page, "moves");
  const m = say(page, "moves");
  await expect(m).toContainText("₹18,26,682");
  await m.getByRole("button", { name: "+10%" }).click();
  await expect(m).not.toContainText("₹18,26,682");
  await expect(m).toContainText("3 of 12 months go over");
  await go(page, "curve");
  const plot = (await say(page, "curve").locator(".plot").boundingBox())!;
  await page.mouse.move(plot.x + plot.width * 0.5, plot.y + 40);
  await page.mouse.down();
  await page.mouse.move(plot.x + plot.width * 0.02, plot.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(say(page, "curve")).toContainText("more than now");
  await page.locator("#scrub").focus();
  await page.keyboard.press("End");
  await expect(page.locator("#scrub")).toHaveAttribute("aria-valuetext", /2,6\d0 kVA/);
});

test("tabbing brings a faded scene back", async ({ page }) => {
  await page.goto("/");
  await page.locator("#try").focus();
  await expect(page.locator(".story")).toHaveAttribute("data-beat", "year");
  await expect(say(page, "year").locator(".say")).toHaveCSS("opacity", "1");
});

test("own bills, one at a time: type, reload, clear", async ({ page }) => {
  await page.goto("/");
  await mine(page);
  const head = (await page.locator("#bills-h").boundingBox())!;
  expect(head.y).toBeGreaterThanOrEqual((await page.locator(".top").boundingBox())!.height);
  await expect(verdict(page)).toContainText("appears here");
  await expect(page.locator(".beat[data-beat=moves]")).toHaveCount(0);
  await page.getByLabel("Contract demand now").fill("2,400");
  for (const [i, d] of DEMO_DRAFTS.entries()) {
    await page.getByLabel("This bill, Recorded MD").fill(d.md);
    await page.getByLabel("This bill, Units, kVAh").fill(d.kvah);
    if (i < 11) await page.getByRole("button", { name: "Add this bill" }).click();
    await expect(page.locator(".chips .in")).toHaveCount(i + 1);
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
  await expect(page.locator(".plate .tag")).toHaveText("Your factory");
  await expect(verdict(page)).toContainText("Lower it");
  await go(page, "bills");
  await page.getByRole("button", { name: "Show demo" }).click();
  await expect(page.locator(".plate .tag")).toContainText("Synthetic");
  await page.locator("#bills").getByRole("button", { name: "Use my bills" }).click();
  await expect(page.locator(".plate .tag")).toHaveText("Your factory");
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Yes, erase all" }).click();
  await expect(verdict(page)).toContainText("appears here");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("CSV: keep, raise and lower, and a works quote", async ({ page }) => {
  await page.goto("/");
  await mine(page);
  await page.getByLabel("Contract demand now").fill("1000");
  await upload(page, csv(900, 300000));
  await expect(verdict(page)).toHaveText("Don’t change. Stay at 1,000 kVA");
  await expect(page.locator(".note")).toBeInViewport();
  for (const b of ["pay", "moves", "curve"]) { await go(page, b); await page.waitForTimeout(600); await inView(page, b); await fits(page); await axe(page); }
  await expect(say(page, "moves")).toContainText("a year at 1,000 kVA");
  const box = page.getByLabel("Contract demand now");
  await go(page, "bills");
  await box.focus();
  const y = (await box.boundingBox())!.y;
  await box.fill("");
  expect(Math.abs((await box.boundingBox())!.y - y)).toBeLessThan(40);
  await box.fill("1000");
  await expect(page.locator(".beat[data-beat=curve]")).toHaveCount(1);
  expect(Math.abs((await box.boundingBox())!.y - y)).toBeLessThan(40);
  await upload(page, csv(1200, 300000));
  await expect(verdict(page)).toContainText("Raise it");
  await go(page, "pay"); await page.waitForTimeout(600); await inView(page, "pay");
  await expect(page.locator("#result")).toContainText("You went over 12 times");
  await go(page, "bills");
  await page.locator(".all summary").click();
  await page.getByLabel("quote for works").fill("9,00,00,000");
  await expect(verdict(page)).toContainText("Don’t change");
  await fits(page); await axe(page);
  await page.getByLabel("quote for works").fill("");
  await upload(page, csv([150, 160, 155, 150, 140, 150, 150, 150, 150, 150, 150, 150], 30000));
  await expect(page.locator("#result")).toContainText("low tension");
});

test("slips cost nothing: double Clear, last month first, blocked storage", async ({ page }) => {
  await page.goto("/");
  await mine(page);
  await page.getByLabel("Contract demand now").fill("1234");
  await page.getByRole("button", { name: "Clear" }).dblclick();
  await expect(page.getByLabel("Contract demand now")).toHaveValue("1234");
  await page.locator(".chips button").last().click();
  await page.getByLabel("This bill, Recorded MD").fill("900");
  await page.getByLabel("This bill, Units, kVAh").fill("300000");
  await page.getByRole("button", { name: "Add this bill" }).click();
  await expect(page.locator(".chips button").first()).toHaveAttribute("aria-pressed", "true");
  await page.addInitScript(() => { Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error("blocked"); }; });
  await page.reload();
  await go(page, "hero");
  await mine(page);
  await page.getByLabel("Contract demand now").fill("1234");
  await page.getByRole("button", { name: "Show demo" }).click();
  await page.locator("#bills").getByRole("button", { name: "Use my bills" }).click();
  await expect(page.getByLabel("Contract demand now")).toHaveValue("1234");
});

test("a short or zoomed screen can reach every control", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto("/");
  for (const [b, sel] of [["hero", ".hold"], ["light", ".switches button >> nth=2"], ["over", ".hold"], ["year", ".btn"], ["pay", ".btn >> nth=1"], ["moves", ".steps button >> nth=4"], ["curve", "#scrub"]]) {
    await go(page, b);
    await page.waitForTimeout(400);
    const c = say(page, b).locator(sel);
    await c.evaluate((e) => e.scrollIntoView({ block: "nearest", behavior: "instant" }));
    await expect(c, b).toBeInViewport({ ratio: 0.9 });
    await expect(page.locator(".story")).toHaveAttribute("data-beat", b);
  }
});

test("hostile and wrong input is explained", async ({ page }) => {
  await page.goto("/");
  await mine(page);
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
  const cell = page.getByLabel("This bill, Recorded MD");
  await cell.fill("-5");
  await expect(page.locator(".gstatus")).toContainText("plain number");
  await expect(cell).toHaveAttribute("aria-invalid", "true");
  await page.evaluate(() => localStorage.setItem("demandfit-v1", '{"drafts":[null]}'));
  await page.reload();
  await expect(page.locator(".plate .tag")).toContainText("Synthetic");
});

test("the working is hidden until asked for", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Month by month" })).toBeHidden();
  await page.getByRole("button", { name: "Show the working" }).click();
  await expect(page.getByRole("heading", { name: "Month by month" })).toBeVisible();
  await fits(page); await axe(page);
});

test("works without WebGL", async ({ page }) => {
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return t === "webgl2" ? null : (get as (...x: unknown[]) => unknown).call(this, t, ...a); } as typeof get; });
  await page.goto("/");
  await expect(page.locator(".story")).toHaveAttribute("data-gl", "off");
  await go(page, "year");
  await page.locator("#try").focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".reads")).toContainText("12 of 12");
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
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#bills")).toBeHidden();
  await expect(page.locator(".world")).toBeHidden();
  await expect(page.locator("p.printonly")).toBeVisible();
  await expect(page.locator(".top")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.getByRole("heading", { name: "Month by month" })).toBeVisible();
  await page.pdf({ path: "test-results/report.pdf", preferCSSPageSize: true, printBackground: true });
});

for (const [width, height] of [[320, 640], [768, 1024], [1024, 700], [1920, 1080]]) test(`fits ${width}x${height} with reduced motion`, async ({ browser, baseURL }, info) => {
  test.skip(info.project.name === "phone");
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width, height }, baseURL });
  await page.goto("/");
  for (const b of SCENES) { await go(page, b); await inView(page, b); await fits(page); await page.screenshot({ path: `test-results/w${width}-${b}.png` }); }
  await page.close();
});
