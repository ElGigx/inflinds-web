import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const [out, puppeteerPath] = process.argv.slice(2);
if (!out || !puppeteerPath) throw new Error("usage: node scripts/dev/panel-sample.mjs <out-dir> <puppeteer-core-dir>");

const puppeteer = createRequire(import.meta.url)(puppeteerPath);
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = Number(process.env.SAMPLE_PORT ?? 3392);
const SITE = `http://localhost:${PORT}`;
const brands = JSON.parse(readFileSync(new URL("./panel-brands.json", import.meta.url), "utf8"));
const SIZES = [[1280, 720], [375, 812], [375, 667], [320, 640]];
const SCREENS = ["home", "requests", "payments", "chat"];
const OVERLAYS = ["menu", "bell", "view"];

const request = (id, title, status, price) => ({ id, title, kind: "change", status, quoted_price_cop: price, quote_detail: null, has_quote_document: false });
const service = (key, kind, name, amount, next) => ({ key, ...(kind ? { kind } : {}), name, amount_cop: amount, interval: "monthly", status: "active", next_on: next });
const SERVICES = [service("subscription:1", "site", "Sitio web", 120000, "2027-01-15"), service("subscription:2", "mail", "Correo del equipo", 45000, "2027-01-30"), service("subscription:3", "maintenance", "Mantenimiento", 90000, "2027-01-15")];
const ME = { user: { name: "Ana Prueba", email: "ana@example.test" }, partner: { name: "Inflinds" }, businesses: [{ site_id: 1, name: "Negocio de ejemplo" }] };
const SHARED = { message: "Tu proveedor tiene este negocio junto con otro en la misma ficha. Mientras los separa, aquí solo puedes ver tus mensajes y solicitudes. Escríbele para que lo resuelva.", error: "shared_record" };

function replies(state) {
  const empty = state === "empty";
  const full = state === "full";
  const services = empty ? [] : full ? [...SERVICES, service("subscription:4", null, "Servicio sin tipo", 30000, "2027-02-01"), service("subscription:5", "domain", "Dominio del negocio", 96800, "2027-03-01")] : SERVICES;
  const rows = empty ? [] : [request(1, "Cambiar las fotos del inicio", "quoted", 180000), request(2, "Agregar un formulario", "requested", null), request(3, "Corregir un horario", "done", null)];
  if (full) for (let id = 10; id < 22; id += 1) rows.push({ ...request(id, `Ajuste de prueba ${id} con un nombre bastante largo`, "requested", null), type: id % 2 ? { key: "change", name: "Cambio" } : { key: "new", name: "Algo nuevo" } });
  const pending = empty ? [] : [{ key: "p1", concept: "Mensualidad de prueba", amount_cop: 120000, due_on: "2026-12-10", overdue: true }];
  if (full) for (let id = 2; id < 9; id += 1) pending.push({ key: `p${id}`, concept: `Cobro de prueba ${id}`, amount_cop: 90000, due_on: "2027-02-10" });
  return {
    "/me": state === "work" ? { ...ME, businesses: [...ME.businesses, { site_id: 2, name: "Segundo negocio de ejemplo" }] } : state === "ended" ? { ...ME, businesses: [{ site_id: 1, name: "Negocio de ejemplo", link: { status: "ended", ended_at: "2026-12-01" } }] } : ME,
    "/businesses/1": { overview: { services, pending, payment: { method: "transfer", key: "000-000", instructions: null }, payments: [{ rail: "bre-b", kind: "transfer", key: "000-000" }], can_pay_online: true } },
    "/businesses/1/requests": { requests: rows },
    "/businesses/1/requests/1/messages": { request: rows[0], messages: [{ id: 3, mine: false, system: false, body: "Te dejamos la propuesta.", created_at: "2026-12-21T14:00:00Z" }] },
    "/businesses/1/payments": { payments: empty ? [] : [{ key: "h1", concept: "Mensualidad anterior", amount_cop: 120000, paid_at: "2026-11-10T15:00:00Z", rail: "wompi", receipt_id: 1, receipt_number: "R-001" }] },
    "/businesses/1/messages": {
      messages: empty
        ? []
        : [
            { id: 1, mine: true, system: false, body: "Hola, necesito cambiar el horario de atención.", created_at: "2026-12-20T14:00:00Z" },
            { id: 2, mine: false, system: false, body: "Claro. Escríbenos el horario nuevo y lo dejamos hoy.", created_at: "2026-12-20T14:05:00Z" },
          ],
    },
    ...(state === "work" ? { "/businesses/1/project-starts": { data: [{ id: 9, quote_id: 1, status: "ready", start_condition: "purchase_order", next_step: { state: "purchase_order_needed", amount_cents: 0 }, project: null, materials: [] }] } } : {}),
  };
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function serve(theme) {
  const env = { ...process.env, PANEL_BRAND: theme ? JSON.stringify(theme) : "" };
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "ignore" });
  for (let tries = 0; tries < 100; tries += 1) {
    await wait(300);
    try {
      if ((await fetch(`${SITE}/account/`, { signal: AbortSignal.timeout(5000) })).ok) return child;
    } catch {
      continue;
    }
  }
  child.kill();
  throw new Error("server did not start");
}

const fontSheets = new Map();

async function fonts(browser, query) {
  if (!fontSheets.has(query)) {
    const sheet = await fetch(`https://fonts.googleapis.com/css2?${query}&display=swap`, { headers: { "user-agent": await browser.userAgent() }, signal: AbortSignal.timeout(15000) });
    if (!sheet.ok) throw new Error(`fonts ${sheet.status}`);
    let css = await sheet.text();
    for (const [, address] of css.matchAll(/url\((https:[^)]+)\)/g)) {
      const file = await fetch(address, { signal: AbortSignal.timeout(15000) });
      css = css.replace(address, `data:font/ttf;base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`);
    }
    fontSheets.set(query, css);
  }
  return fontSheets.get(query);
}

async function open(browser, entry, width, height, state) {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const data = replies(state);
  await page.setRequestInterception(true);
  page.on("request", (incoming) => {
    const url = new URL(incoming.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (url.pathname.includes("/portal-session")) {
      if (incoming.method() === "OPTIONS") return incoming.respond({ status: 204, headers: cors });
      const path = url.pathname.split("/portal-session")[1];
      const refused = state === "shared" && ["/businesses/1", "/businesses/1/payments", "/businesses/1/project-starts"].includes(path);
      const status = refused ? 403 : data[path] ? 200 : 404;
      return incoming.respond({ status, headers: cors, contentType: "application/json", body: JSON.stringify(refused ? SHARED : status === 200 ? data[path] : {}) });
    }
    if (url.pathname === "/__sample-logo.png") return incoming.respond({ status: 200, contentType: "image/png", body: readFileSync(entry.file) });
    if (url.origin === SITE || url.protocol === "data:") return incoming.continue();
    return incoming.abort();
  });
  await page.evaluateOnNewDocument(() => sessionStorage.setItem("merez.portal.inflinds", "sample"));
  await page.goto(`${SITE}/account/`, { waitUntil: "networkidle0" });
  if (entry?.fonts) await page.addStyleTag({ content: await fonts(browser, entry.fonts) });
  await page.waitForSelector(".cp .panel-view");
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((face) => face.load().catch(() => null)));
    await document.fonts.ready;
  });
  await wait(400);
  return page;
}

async function show(page, tab) {
  await page.click(`.cp [data-tab="${tab}"]`);
  await wait(400);
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await wait(150);
}

async function overlay(page, name) {
  if (name === "view") await show(page, "requests");
  await page.click({ menu: '.cp [aria-label="Abrir menú"]', bell: ".cp .bell", view: ".cp .view-switch" }[name]);
  await wait(300);
}

function measure() {
  const root = document.querySelector(".cp");
  const top = document.querySelector("dialog[open]");
  const scope = top ?? root;
  const seen = (node) => {
    const box = node.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && getComputedStyle(node).visibility !== "hidden" && !node.closest(".sr,[hidden],dialog:not([open])");
  };
  const label = (node) => (node.textContent.trim() || node.getAttribute("aria-label") || node.tagName).slice(0, 30);
  const controls = [...scope.querySelectorAll("button,a[href],select,textarea,label.find")].filter(seen);
  const small = controls.filter((node) => node.getBoundingClientRect().height < 43.5 || node.getBoundingClientRect().width < 43.5).map((node) => `${label(node)} ${Math.round(node.getBoundingClientRect().width)}x${Math.round(node.getBoundingClientRect().height)}`);
  const cut = [...scope.querySelectorAll("button,h2,.value,.num,.view-switch,.main-nav span")]
    .filter(seen)
    .filter((node) => {
      const box = node.getBoundingClientRect();
      return box.right > innerWidth + 0.5 || box.left < -0.5 || (node.scrollWidth > node.clientWidth + 1 && node.clientWidth > 0 && getComputedStyle(node).textOverflow !== "ellipsis");
    })
    .map(label);
  window.scrollTo(0, document.documentElement.scrollHeight);
  const bar = root.querySelector(".dock") ?? (innerWidth < 768 ? root.querySelector(".main-nav") : null);
  const limit = bar ? bar.getBoundingClientRect().top : innerHeight;
  const last = [...root.querySelectorAll(".page .wrap *")].filter(seen).reduce((low, node) => Math.max(low, node.getBoundingClientRect().bottom), 0);
  window.scrollTo(0, 0);
  const filled = [...root.querySelectorAll(".page .act,.dock button.ask-new,.dock .send.go")].filter(seen).filter((node) => {
    const style = getComputedStyle(node);
    return node.matches(".act") || style.backgroundImage !== "none" || style.color === "rgb(255, 255, 255)";
  });
  return {
    overflow: document.documentElement.scrollWidth - innerWidth,
    small,
    cut,
    covered: top ? 0 : Math.max(0, Math.round(last - limit)),
    filled: filled.map(label),
    fields: [...scope.querySelectorAll("textarea,input:not([type=file]):not([type=checkbox])")].filter(seen).length,
  };
}

async function keyboard(page) {
  const found = { unringed: [], escape: {} };
  await show(page, "home");
  for (let step = 0; step < 14; step += 1) {
    await page.keyboard.press("Tab");
    const bare = await page.evaluate(() => {
      const node = document.activeElement;
      if (node === document.body) return null;
      const style = getComputedStyle(node);
      const boxed = node.closest(".write,.find");
      return style.outlineStyle !== "none" || (boxed && getComputedStyle(boxed).boxShadow !== "none") ? null : `${node.tagName} ${node.textContent.trim().slice(0, 20)}`;
    });
    if (bare) found.unringed.push(bare);
  }
  for (const name of OVERLAYS) {
    await show(page, "home");
    await overlay(page, name);
    await page.keyboard.press("Escape");
    await wait(300);
    found.escape[name] = await page.evaluate(() => `${document.querySelectorAll("dialog[open]").length} open, focus ${document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.className}`);
  }
  return found;
}

async function sheet(browser, file, title, rows) {
  const page = await browser.newPage();
  const width = Math.max(...rows.map((row) => row.reduce((sum, shot) => sum + shot.show + 16, 32)));
  await page.setViewport({ width, height: 600 });
  const card = ({ label, data, show: size }) => `<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${data}" style="width:${size}px"></figure>`;
  await page.setContent(`<style>body{margin:0;padding:16px;background:#d6d6d6;font:600 15px system-ui;color:#111}div{display:flex;gap:16px;align-items:flex-start;margin-bottom:20px}figure{margin:0}img{display:block;margin-top:6px}h1{margin:0 0 14px;font-size:22px}</style><h1>${title}</h1>${rows.map((row) => `<div>${row.map(card).join("")}</div>`).join("")}`, { waitUntil: "load" });
  writeFileSync(join(out, file), await page.screenshot({ fullPage: true }));
  await page.close();
}

mkdirSync(out, { recursive: true });
const report = {};
const shots = new Map();
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--host-resolver-rules=MAP api.merez.co 127.0.0.1:9"] });
let server = null;

async function keep(page, key, width) {
  report[key] = await page.evaluate(measure);
  const data = await page.screenshot({ encoding: "base64" });
  shots.set(key, { label: key, data, show: width >= 768 ? 640 : width === 320 ? 256 : 300 });
  writeFileSync(join(out, `${key.replace(/ /g, "-")}.png`), Buffer.from(data, "base64"));
}

try {
  for (const name of (process.env.BRANDS ?? "inflinds,fusion").split(",")) {
    const entry = brands[name];
    server = await serve(entry?.brand);
    for (const [width, height] of SIZES) {
      for (const state of ["normal", "full", "empty"]) {
        const page = await open(browser, entry, width, height, state);
        for (const tab of SCREENS) {
          await show(page, tab);
          await keep(page, `${name} ${width}x${height} ${state} ${tab}`, width);
        }
        if (state === "normal") {
          for (const item of OVERLAYS) {
            await show(page, "home");
            await overlay(page, item);
            await keep(page, `${name} ${width}x${height} ${state} ${item}`, width);
            await page.keyboard.press("Escape");
            await wait(300);
          }
          await show(page, "payments");
          await page.click(".cp .page .row .link");
          await wait(300);
          await keep(page, `${name} ${width}x${height} ${state} paying`, width);
          report[`${name} ${width}x${height} keyboard`] = await keyboard(page);
          await show(page, "home");
          await page.type("#find", "fotos");
          await wait(300);
          await keep(page, `${name} ${width}x${height} ${state} search`, width);
        }
        if (state === "empty") {
          await show(page, "home");
          await overlay(page, "bell");
          await keep(page, `${name} ${width}x${height} ${state} bell`, width);
          await page.keyboard.press("Escape");
        }
        if (state === "full") {
          await show(page, "requests");
          await page.click(".cp .view-head .filter");
          await wait(300);
          await keep(page, `${name} ${width}x${height} ${state} filter`, width);
          await page.keyboard.press("Escape");
        }
        await page.close();
      }
    }
    for (const state of ["ended", "shared", "work"]) {
      const page = await open(browser, entry, 375, 812, state);
      await keep(page, `${name} 375x812 ${state} first`, 375);
      report[`${name} ${state} nav`] = await page.evaluate(() => [...document.querySelectorAll(".cp [data-tab]")].map((node) => node.textContent.trim()));
      await overlay(page, "menu");
      report[`${name} ${state} menu`] = await page.evaluate(() => [...document.querySelectorAll("dialog[open] label span, dialog[open] .item, dialog[open] h2")].map((node) => node.textContent.trim()));
      if (state === "work") {
        await keep(page, `${name} 375x812 ${state} menu`, 375);
        await page.evaluate(() => [...document.querySelectorAll("dialog[open] .item")].find((node) => node.textContent.trim() === "Trabajo").click());
        await wait(700);
        await keep(page, `${name} 375x812 ${state} view`, 375);
      }
      await page.close();
    }
    server.kill();
    server = null;
    await wait(800);
  }
  for (const [width, height] of [[375, 812], [320, 640]]) {
    server = await serve(brands.inflinds?.brand);
    const posts = [];
    const page = await open(browser, null, width, height, "normal");
    page.on("request", (sent) => {
      if (sent.method() === "POST") posts.push(new URL(sent.url()).pathname.split("/portal-session")[1]);
    });
    await page.type("#find", "zzz nada");
    await page.keyboard.press("Enter");
    await wait(900);
    await keep(page, `flow ${width}x${height} search to request`, width);
    report[`flow ${width} search posts`] = posts.filter((path) => path?.endsWith("/messages"));
    await show(page, "home");
    await keep(page, `flow ${width}x${height} request half done`, width);
    await show(page, "requests");
    await page.click(".cp .row-link");
    await wait(900);
    await keep(page, `flow ${width}x${height} quoted detail`, width);
    await page.close();
    server.kill();
    server = null;
    await wait(800);
  }
  const pick = (key) => shots.get(key);
  const row = (name, size, items) => items.map((item) => pick(`${name} ${size} normal ${item}`));
  if (shots.has("inflinds 375x812 normal home")) await sheet(browser, "sheet-inflinds-phone.png", "Inflinds, teléfono 375x812", [row("inflinds", "375x812", SCREENS), row("inflinds", "375x812", [...OVERLAYS, "search"])]);
  if (shots.has("inflinds 1280x720 normal home") && shots.has("fusion 375x812 normal home"))
    await sheet(browser, "sheet-desktop-and-client.png", "Escritorio 1280x720 y marca de cliente", [row("inflinds", "1280x720", ["home", "requests", "payments"]), row("inflinds", "1280x720", ["chat", "bell", "view"]), row("fusion", "1280x720", ["home", "requests", "payments"]), row("fusion", "375x812", [...SCREENS, ...OVERLAYS])]);
} finally {
  server?.kill();
  await browser.close();
  writeFileSync(join(out, "measures.json"), JSON.stringify(report, null, 1));
}
for (const [key, value] of Object.entries(report)) {
  if (value.overflow === 0 && value.small?.length === 0 && value.cut?.length === 0 && value.covered === 0 && value.filled.length <= 1 && value.fields <= 1) continue;
  console.log(key, JSON.stringify(value));
}
console.log("measured", Object.keys(report).length);
