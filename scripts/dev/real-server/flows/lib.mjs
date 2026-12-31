import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const [puppeteerPath] = process.argv.slice(2);
if (!puppeteerPath || !process.env.REAL_SERVER_WORK) throw new Error("usage: node scripts/dev/real-server/flows/<flow>.mjs <puppeteer-core-dir>, with env.sh sourced");

const puppeteer = createRequire(import.meta.url)(puppeteerPath);
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const PANEL = `http://localhost:${process.env.PANEL_PORT ?? 3396}`;
export const WORK = join(process.env.REAL_SERVER_WORK, "flows");
export const WIDTHS = (process.env.WIDTHS ?? "1280,375").split(",").map(Number);
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
mkdirSync(WORK, { recursive: true });

export const php = (script, ...args) => execFileSync("php", [join(process.env.REAL_SERVER_SCRIPTS, script), ...args], { encoding: "utf8" }).trim();

export const sql = (query) => execFileSync("php", [join(process.env.REAL_SERVER_SCRIPTS, "query.php"), query], { encoding: "utf8" }).trim();

export const file = (name, body) => {
  const path = join(WORK, name);
  writeFileSync(path, body);
  return path;
};

export async function launch() {
  return puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
}

export async function signIn(browser, who, width, search = "") {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height: width < 768 ? 812 : 800, deviceScaleFactor: 1 });
  page.calls = [];
  page.on("response", (response) => {
    const request = response.request();
    if (response.url().includes("/api/") && request.method() !== "OPTIONS") page.calls.push(`${request.method()} ${new URL(response.url()).pathname.replace(/^.*\/api\/v1/, "")} ${response.status()}`);
  });
  const token = JSON.parse(php("link.php", who))[who];
  await page.goto(`${PANEL}/account/?access=${token}`, { waitUntil: "networkidle0" });
  await wait(1200);
  if (search) {
    await page.goto(`${PANEL}/account/${search}`, { waitUntil: "networkidle0" });
    await wait(1200);
  }
  return page;
}

export async function click(page, selector, text) {
  const done = await page.evaluate(
    (css, label) => {
      const node = [...document.querySelectorAll(css)].find((item) => item.getClientRects().length && !item.disabled && (item.textContent.trim().includes(label) || item.getAttribute("aria-label") === label));
      node?.click();
      return Boolean(node);
    },
    selector,
    text,
  );
  if (!done) throw new Error(`nothing to click: ${selector} «${text}»`);
  await wait(900);
}

export const text = (page) => page.evaluate(() => document.body.innerText);

export const outline = (page) =>
  page.evaluate(() => [...document.querySelectorAll("button,summary,input,textarea,select,a.row-link,h1,h2,h3")].filter((node) => node.getClientRects().length).map((node) => `${node.tagName.toLowerCase()}${node.type ? `:${node.type}` : ""}[${(node.getAttribute("aria-label") || node.textContent || node.name || node.id).trim().slice(0, 40)}]`).join(" "));

export async function run(name, job) {
  const browser = await launch();
  let failed = 0;
  for (const width of WIDTHS) {
    const notes = [];
    const pages = [];
    const open = async (who, search) => {
      const page = await signIn(browser, who, width, search);
      pages.push(page);
      return page;
    };
    try {
      await job({ width, open, note: (line) => notes.push(line), expect: (ok, what) => ok || notes.push(`FAIL ${what}`) });
    } catch (failure) {
      notes.push(`FAIL ${String(failure.message).slice(0, 200)}`);
    }
    const bad = notes.some((line) => line.startsWith("FAIL"));
    if (bad) {
      failed += 1;
      const page = pages.at(-1);
      if (page) {
        notes.push(`at ${await page.url()} :: ${(await outline(page)).slice(0, 1500)}`);
        notes.push(`calls ${page.calls.slice(-8).join(" | ")}`);
      }
    }
    for (const [at, page] of pages.entries()) await page.screenshot({ path: join(WORK, `${name}-${width}-${at}.png`) }).catch(() => {});
    for (const page of pages) await page.browserContext().close();
    console.log(`${bad ? "FAIL" : "ok"} ${name} ${width}\n  ${notes.join("\n  ")}`);
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
}
