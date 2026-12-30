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
const SIZES = [[1280, 720], [768, 1024], [375, 812], [375, 667], [320, 640]];
const DARK = { brand: { name: "Marca oscura", colors: { brand: "#8ab4ff", ink: "#eef0f4", paper: "#101418", accent: "#ffd80a" } } };
const ACCOUNT_SCRIPT = process.env.ACCOUNT_SCRIPT ?? "C:/Inflinds3/code/merez-unified-client-entry/packages/sdk/dist/merez-account-1.20.1.js";
const LONG = Array.from({ length: 16 }, (_, at) => `Renglón ${at + 1}: necesitamos ajustar el texto de la sección de servicios y las fotos.`).join("\n");
const PERSON = { name: "Ana Prueba", email: "ana@example.test", email_verified: true, created_at: "2026-02-10T12:00:00Z" };
const IDENTITY = {
  account: PERSON,
  reauth_fresh: true,
  password: { defined: true, changed_at: "2026-10-02T12:00:00Z" },
  google: { available: false, linked: false, email: null, linked_at: null },
  sessions: [{ id: 1, current: true, device: "Chrome en este equipo", last_used_at: "2026-12-30T12:00:00Z", created_at: "2026-12-30T12:00:00Z" }],
  services: [{ service: "merez", name: "Merez", domain: "panel.example.test", linked_at: "2026-05-01T12:00:00Z", last_used_at: "2026-12-30T12:00:00Z" }],
};
const SCREENS = ["today", "home", "chat", "requests", "payments"];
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
    "/businesses/1": { overview: { services, pending, ...(state === "transfer" ? { payment: { method: "transfer", key: "000-000", instructions: null }, payments: [{ rail: "bre-b", kind: "transfer", key: "000-000" }] } : { payment: null, payments: [{ rail: "wompi", kind: "online" }] }), can_pay_online: true } },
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

async function open(browser, entry, width, height, state, options = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.context = context;
  page.posts = [];
  page.seen = [];
  page.setDefaultTimeout(15000);
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const data = replies(state);
  page.data = data;
  await page.setRequestInterception(true);
  page.on("request", (incoming) => {
    const url = new URL(incoming.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (url.pathname.includes("/identity/")) {
      if (incoming.method() === "OPTIONS") return incoming.respond({ status: 204, headers: cors });
      return incoming.respond({ status: options.linked ? 200 : 401, headers: cors, contentType: "application/json", body: JSON.stringify(!options.linked ? {} : url.pathname.endsWith("/identity/account") ? IDENTITY : url.pathname.endsWith("/identity/me") ? { account: PERSON } : { google: false }) });
    }
    if (url.origin !== SITE && /merez-account[^/]*\.js$/.test(url.pathname)) return incoming.respond({ status: 200, headers: cors, contentType: "text/javascript", body: readFileSync(ACCOUNT_SCRIPT) });
    if (url.pathname.includes("/portal-session")) {
      if (incoming.method() === "OPTIONS") return incoming.respond({ status: 204, headers: cors });
      const path = url.pathname.split("/portal-session")[1];
      page.seen.push(path);
      if (incoming.method() === "POST") {
        const body = JSON.parse(incoming.postData() || "{}");
        page.posts.push({ path, body });
        if (path.endsWith("/messages")) data[path].messages.push({ id: 100 + page.posts.length, mine: true, system: false, body: body.body, created_at: "2026-12-30T15:00:00Z" });
        return incoming.respond({ status: 200, headers: cors, contentType: "application/json", body: "{}" });
      }
      if (options.failing && path.startsWith(options.failing.path)) return incoming.respond({ status: options.failing.status, headers: cors, contentType: "application/json", body: "{}" });
      const refused = state === "shared" && ["/businesses/1", "/businesses/1/payments", "/businesses/1/project-starts"].includes(path);
      const status = refused ? 403 : data[path] ? 200 : 404;
      return incoming.respond({ status, headers: cors, contentType: "application/json", body: JSON.stringify(refused ? SHARED : status === 200 ? data[path] : {}) });
    }
    if (url.pathname === "/__sample-logo.png") return incoming.respond({ status: 200, contentType: "image/png", body: readFileSync(entry.file) });
    if (url.origin === SITE || url.protocol === "data:") return incoming.continue();
    return incoming.abort();
  });
  await page.evaluateOnNewDocument((linked) => {
    sessionStorage.setItem("merez.portal.inflinds", "sample");
    if (linked) {
      sessionStorage.setItem("merez.account.session", JSON.stringify({ token: "sample" }));
      sessionStorage.setItem("merez.portal.inflinds.owner", "sample");
    }
  }, Boolean(options.linked));
  await page.goto(`${SITE}/account/${options.search ?? ""}`, { waitUntil: "networkidle0" });
  if (entry?.fonts) await page.addStyleTag({ content: await fonts(browser, entry.fonts) });
  await page.waitForSelector(".cp .panel-view, .cp .account-root").catch(async (failure) => {
    console.log("stuck", (await page.evaluate(() => document.body.innerText)).slice(0, 400), page.seen.join(" "));
    throw failure;
  });
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((face) => face.load().catch(() => null)));
    await document.fonts.ready;
  });
  await wait(400);
  return page;
}

async function show(page, tab) {
  if (await page.$(`.cp [data-tab="${tab}"]`)) await page.click(`.cp [data-tab="${tab}"]`);
  else {
    await page.goto(`${SITE}/account/${tab === "home" ? "" : `?tab=${tab}`}`, { waitUntil: "networkidle0" });
    await page.waitForSelector(".cp .panel-view");
  }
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
  const filled = [...root.querySelectorAll(".page .act,.dock button.ask-new,.dock .send.go")].filter(seen).filter((node) => !node.closest("[inert]")).filter((node) => {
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

const at = (page) => page.evaluate(() => location.search || "(inicio)");
const title = (page) => page.evaluate(() => [document.querySelector('.cp [data-tab][aria-current]')?.textContent.trim(), document.querySelector(".cp .panel-view h2:not(.sr)")?.textContent.trim()].join(" / "));
const settle = () => wait(900);
const clickText = (page, selector, text) => page.evaluate((one, two) => [...document.querySelectorAll(one)].find((node) => node.textContent.trim().startsWith(two))?.click(), selector, text);

async function behaviour(browser) {
  const card = [];
  const take = async (page, set, label, width) => {
    const data = await page.screenshot({ encoding: "base64" });
    card.push({ set, label, data, show: width >= 768 ? 620 : width === 320 ? 256 : 290 });
    report[`${set} ${label}`] = await page.evaluate(measure);
  };
  const run = async (name, job) => {
    if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
    try {
      await job();
    } catch (failure) {
      report[`${name} FAILED`] = String(failure).slice(0, 300);
    }
  };
  let server = await serve(null);
  for (const [set, width, height] of [["phone", 375, 812], ["desktop", 1280, 720]]) {
    await run(`${set} addresses`, async () => {
      const page = await open(browser, null, width, height, "normal");
      const trail = [await at(page)];
      for (const tab of ["payments", "requests"]) {
        await show(page, tab);
        await settle();
        trail.push(await at(page));
      }
      await page.click(".cp .row-link");
      await settle();
      trail.push(await at(page));
      await page.reload({ waitUntil: "networkidle0" });
      await settle();
      trail.push(`reload ${await at(page)} ${await title(page)}`);
      for (const move of ["goBack", "goBack", "goBack", "goForward", "goForward"]) {
        await page[move]();
        await settle();
        trail.push(`${move} ${await at(page)} ${await title(page)}`);
      }
      report[`${set} trail`] = trail;
      await page.context.close();
      for (const search of ["?tab=work", "?tab=requests&r=999", "?tab=zzz", "?tab=services", "?tab=profile"]) {
        const bad = await open(browser, null, width, height, "normal", { search });
        await wait(1200);
        report[`${set} invalid ${search}`] = `${await at(bad)} ${await title(bad)} alerts=${await bad.evaluate(() => document.querySelectorAll(".cp [role=alert]").length)}`;
        await bad.context.close();
      }
    });
    await run(`${set} composer`, async () => {
      const page = await open(browser, null, width, height, "normal");
      await take(page, set, "1. Inicio, el campo en pequeño", width);
      await page.click("#find-open");
      await page.type("#find", "Quiero cambiar las fotos del equipo.");
      for (const line of ["También el horario de los sábados.", "Y agregar el número nuevo."]) {
        await page.keyboard.down("Shift");
        await page.keyboard.press("Enter");
        await page.keyboard.up("Shift");
        await page.type("#find", line);
      }
      await wait(300);
      await take(page, set, "2. Campo abierto, pedido de varias líneas", width);
      report[`${set} composer open`] = await page.evaluate(() => ({ height: document.querySelector("#find").offsetHeight, headerShown: getComputedStyle(document.querySelector(".cp .top")).visibility, menuShown: getComputedStyle(document.querySelector(".cp .main-nav")).visibility }));
      await page.keyboard.press("Escape");
      await wait(300);
      const closed = await page.evaluate(() => `${document.activeElement?.id} ${document.querySelector("#find-open .draft")?.textContent.split("\n").length}`);
      await show(page, "payments");
      await settle();
      await page.click("#find-open");
      report[`${set} composer kept`] = `${closed} | after section change lines=${await page.evaluate(() => document.querySelector("#find").value.split("\n").length)}`;
      await clickText(page, ".cp .finder button", "Solicitud");
      await settle();
      report[`${set} composer asked`] = await page.evaluate(() => `${location.search} ${document.querySelector(".cp .bubble.mine")?.textContent.split("\n").length}`);
      await take(page, set, "3. El pedido llega completo", width);
      await show(page, "home");
      await settle();
      await page.click("#find-open");
      await page.type("#find", "otra cosa distinta");
      await clickText(page, ".cp .finder button", "Seguir");
      await settle();
      report[`${set} seguir`] = await page.evaluate(() => [...document.querySelectorAll(".cp .replies button")].map((node) => node.textContent.trim().slice(0, 30)));
      await take(page, set, "4. Había un pedido a medias: seguir o empezar", width);
      await page.context.close();
    });
    await run(`${set} chat`, async () => {
      const page = await open(browser, null, width, height, "normal");
      const list = page.data["/businesses/1/messages"].messages;
      list.length = 0;
      for (let id = 1; id <= 14; id += 1) list.push({ id, mine: id % 2 === 0, system: false, body: `Mensaje de prueba ${id} sobre el sitio.`, created_at: "2026-12-20T14:00:00Z" });
      await show(page, "chat");
      await settle();
      report[`${set} chat opens at end`] = await page.evaluate(() => Math.round(document.documentElement.scrollHeight - innerHeight - scrollY));
      list.push({ id: 90, mine: false, system: false, body: "Llega sin que hayas enviado nada.", created_at: "2026-12-30T14:00:00Z" });
      await wait(16000);
      report[`${set} chat arrival at end`] = await page.evaluate(() => {
        const last = [...document.querySelectorAll(".cp .bubble")].at(-1);
        return { text: last.textContent.slice(0, 20), seen: last.getBoundingClientRect().bottom <= document.querySelector(".cp .dock").getBoundingClientRect().top };
      });
      await page.evaluate((text) => {
        const field = document.querySelector("#msg");
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(field, text);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }, LONG);
      await page.click(".cp .composer .send");
      await wait(1500);
      const place = () => page.evaluate(() => {
        const mine = [...document.querySelectorAll(".cp .bubble.mine")].at(-1);
        const button = mine.querySelector(".unfold");
        return { top: Math.round(mine.getBoundingClientRect().top), header: Math.round(document.querySelector(".cp .top").getBoundingClientRect().bottom), height: Math.round(mine.getBoundingClientRect().height), button: button?.textContent, expanded: button?.getAttribute("aria-expanded"), y: Math.round(scrollY) };
      });
      report[`${set} chat sent`] = await place();
      await take(page, set, "5. Chat: lo enviado sube y queda recogido", width);
      await page.click(".cp .bubble .unfold");
      await wait(400);
      report[`${set} chat unfolded`] = await place();
      await page.click(".cp .bubble .unfold");
      await wait(400);
      list.push({ id: 500, mine: false, system: false, body: "Listo, lo revisamos hoy mismo y te contamos.", created_at: "2026-12-30T15:05:00Z" });
      const before = await page.evaluate(() => Math.round(scrollY));
      await wait(16000);
      report[`${set} chat reply arrives`] = { before, after: await page.evaluate(() => Math.round(scrollY)), shown: await page.evaluate(() => document.body.textContent.includes("lo revisamos hoy")) };
      await take(page, set, "6. La respuesta crece debajo", width);
      await page.evaluate(() => window.scrollTo(0, 120));
      list.push({ id: 501, mine: false, system: false, body: "Otra respuesta mientras lees arriba.", created_at: "2026-12-30T15:09:00Z" });
      await wait(16000);
      report[`${set} chat reading above`] = await page.evaluate(() => Math.round(scrollY));
      await page.context.close();
    });
    await run(`${set} popovers`, async () => {
      const page = await open(browser, null, width, height, "normal");
      for (const [selector, label] of [[".cp .bell", "7. Campana"], [".cp .view-switch", "8. Escoger la vista"]]) {
        if (selector === ".cp .view-switch") {
          await show(page, "requests");
          await settle();
          await take(page, set, "9. Solicitudes: se ve que hay terminadas", width);
        }
        await page.click(selector);
        await wait(300);
        await take(page, set, label, width);
        const shade = await page.evaluate(() => getComputedStyle(document.querySelector("dialog[open]"), "::backdrop").backgroundColor);
        await page.mouse.click(5, 5);
        await wait(300);
        const outside = await page.evaluate(() => `${document.querySelectorAll("dialog[open]").length} open, focus ${document.activeElement?.className}`);
        report[`${set} ${label}`] = { ...report[`${set} ${label}`], shade, outside };
      }
      await page.context.close();
    });
    await run(`${set} done only`, async () => {
      const page = await open(browser, null, width, height, "normal");
      page.data["/businesses/1/requests"].requests.splice(0, 2);
      await show(page, "requests");
      await settle();
      await take(page, set, "10. Cero abiertas y una terminada", width);
      await clickText(page, ".cp .list button", "Ver 1 terminada");
      await settle();
      report[`${set} done shown`] = await page.evaluate(() => [...document.querySelectorAll(".cp .row-link b")].map((node) => node.textContent));
      await page.context.close();
    });
    await run(`${set} work`, async () => {
      const page = await open(browser, null, width, height, "work");
      await page.click('.cp [aria-label="Abrir menú"]');
      await wait(400);
      await take(page, set, "11. Menú con Trabajo y dos negocios", width);
      await clickText(page, "dialog[open] .item", "Trabajo");
      await settle();
      report[`${set} work address`] = `${await at(page)} where=${await page.evaluate(() => document.querySelector(".cp .top .where")?.textContent)}`;
      await take(page, set, "12. Trabajo", width);
      await page.goBack();
      await settle();
      report[`${set} work back`] = `${await at(page)} ${await title(page)}`;
      await page.context.close();
    });
    await run(`${set} linked`, async () => {
      const page = await open(browser, null, width, height, "normal", { linked: true });
      await page.click('.cp [aria-label="Abrir menú"]');
      await wait(400);
      report[`${set} linked menu`] = await page.evaluate(() => [...document.querySelectorAll("dialog[open] .item")].map((node) => `${node.textContent.trim()}${node.href ? ` -> ${node.href}` : ""}`));
      await take(page, set, "13. Cuenta vinculada: Abrir Merez", width);
      await page.goto(`${SITE}/account/`, { waitUntil: "networkidle0" });
      await page.click('.cp [aria-label="Abrir menú"]');
      await clickText(page, "dialog[open] .item", "Mi cuenta");
      await clickText(page, "dialog[open] .item", "Perfil");
      await wait(2000);
      const moves = [await at(page)];
      for (const move of ["goBack", "goForward"]) {
        await page[move]();
        await wait(2000);
        moves.push(`${move} ${await at(page)}`);
      }
      report[`${set} profile history`] = moves;
      await page.context.close();
      for (const [key, label] of [["profile", "14. Perfil"], ["security", "15. Seguridad"]]) {
        const account = await open(browser, null, width, height, "normal", { linked: true, search: `?tab=${key}` });
        await wait(3000);
        report[`${set} ${key} address`] = await at(account);
        report[`${set} ${key} shown`] = await account.evaluate(() => {
          const root = document.querySelector(".cp .account-root")?.shadowRoot;
          const green = [...(root?.querySelectorAll("*") ?? [])].filter((node) => node.textContent.trim() && getComputedStyle(node).color === "rgb(27, 116, 67)");
          return { text: (root?.textContent ?? "").replace(/\s+/g, " ").slice(-200), green: green.map((node) => node.textContent.trim().slice(0, 30)) };
        });
        await take(account, set, label, width);
        await account.context.close();
      }
    });
    for (const [state, label] of [["ended", "16. Vínculo terminado"], ["shared", "17. Ficha compartida"]]) {
      await run(`${set} ${state}`, async () => {
        const page = await open(browser, null, width, height, state);
        await wait(800);
        report[`${set} ${state} address`] = await at(page);
        await take(page, set, label, width);
        await page.context.close();
      });
    }
  }
  for (const status of [404, 500]) {
    await run(`request-types ${status}`, async () => {
      const page = await open(browser, null, 375, 812, "normal", { failing: { path: "/businesses/1/request-types", status }, search: "?tab=requests" });
      await page.click("#find-open");
      await page.type("#find", "Necesito una página nueva");
      await clickText(page, ".cp .finder button", "Solicitud");
      await settle();
      await clickText(page, ".cp .reply", "Pedir un trabajo");
      await settle();
      report[`request-types ${status}`] = { asked: page.seen.includes("/businesses/1/request-types"), shown: await page.evaluate(() => [...document.querySelectorAll(".cp .turn p, .cp .turn .bubble, .cp .turn h2")].map((node) => node.textContent)) };
      await page.context.close();
    });
  }
  server.kill();
  await wait(800);
  for (const [name, entry] of [["Fusion", brands.fusion], ["Acertar", brands.acertar], ["Marca oscura", DARK]]) {
    server = await serve(entry.brand);
    await run(name, async () => {
      for (const [tab, label] of [["home", "Inicio"], ["chat", "Chat"]]) {
        const page = await open(browser, entry.file ? entry : null, 375, 812, "normal", { search: tab === "home" ? "" : `?tab=${tab}` });
        await wait(600);
        await take(page, "phone", `${name}: ${label}`, 375);
        await page.context.close();
      }
      const page = await open(browser, entry.file ? entry : null, 1280, 720, "normal", { search: "?tab=chat" });
      await wait(600);
      await take(page, "desktop", `${name}: Chat`, 1280);
      await page.context.close();
    });
    server.kill();
    await wait(800);
  }
  server = await serve(null);
  await run("narrow", async () => {
    const page = await open(browser, null, 320, 640, "normal");
    report["320 field text"] = await page.evaluate(() => {
      const node = document.querySelector("#find-open .clip");
      return { text: [...node.children].find((part) => getComputedStyle(part).display !== "none")?.textContent, scroll: node.scrollWidth, client: node.clientWidth };
    });
    await take(page, "phone", "320 de ancho: Inicio", 320);
    await page.context.close();
  });
  server.kill();
  await wait(800);
  for (const [set, name, columns] of [["phone", "sheet-phone.png", 5], ["desktop", "sheet-desktop.png", 3]]) {
    const mine = card.filter((item) => item.set === set);
    const rows = [];
    for (let from = 0; from < mine.length; from += columns) rows.push(mine.slice(from, from + columns));
    if (rows.length) await sheet(browser, name, set === "phone" ? "Teléfono (375 x 812)" : "Computador (1280 x 720)", rows);
  }
}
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
    for (const [width, height] of SIZES.filter(([w, h]) => !process.env.SIZES || process.env.SIZES.includes(`${w}x${h}`))) {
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
          const told = await open(browser, entry, width, height, "transfer");
          await show(told, "payments");
          await told.click(".cp .page .row .link");
          await wait(300);
          await keep(told, `${name} ${width}x${height} ${state} paying`, width);
          await told.context.close();
          report[`${name} ${width}x${height} keyboard`] = await keyboard(page);
          await show(page, "home");
          await page.click("#find-open");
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
    await page.click("#find-open");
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
  await behaviour(browser);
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
