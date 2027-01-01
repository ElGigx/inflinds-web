import { spawn } from "node:child_process";
import { deflateSync } from "node:zlib";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [out, puppeteerPath] = process.argv.slice(2);
if (!out || !puppeteerPath) throw new Error("usage: node scripts/dev/panel-screens.mjs <out-dir> <puppeteer-core-dir>");

const puppeteer = createRequire(import.meta.url)(puppeteerPath);
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = Number(process.env.SAMPLE_PORT ?? 3395);
const SITE = `http://localhost:${PORT}`;
const OWN = `http://panel.negocio.localhost:${PORT}`;
const SET = process.env.SET ?? "screens";
const DARK = { name: "Marca oscura", colors: { brand: "#8ab4ff", ink: "#eef0f4", paper: "#101418", accent: "#ffd80a" } };
const OWN_BRAND = { name: "Negocio de ejemplo", colors: { brand: "#7a1f5c", ink: "#22141f", paper: "#fff8fc" } };
const HOST_BRANDS = [["academia", { name: "Academia Faro", colors: { brand: "#0f5c4d", ink: "#10221e", paper: "#f7faf8" } }], ["tienda", { name: "Taller Brisa", colors: { brand: "#8a3b12", ink: "#24160f", paper: "#fffaf6" } }]];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString();
const failures = [];
const report = {};
const expect = (ok, what) => {
  if (!ok) failures.push(what);
};

const documents = { key: "documents", label: "Documentos" };
const PARTS = [
  { key: "customers", label: "Clientes", area: "sell", position: 1 },
  { key: "quotes", label: "Cotizaciones", area: "sell", position: 2 },
  { key: "certificates", label: "Certificados", area: "publish", group: documents, position: 3 },
  { key: "service", label: "Mi servicio", area: null, position: 4 },
  { key: "inventory", label: "Inventario", area: "run", position: 5 },
];
const person = (id, name, attended) => ({ id, name, company: "Empresa de prueba", phone: "3000000000", email: "cliente@example.test", created_at: day(-3), stage: { id: 1, name: "Nuevo" }, attended, attended_at: attended ? day(-1) : null });
const PEOPLE = [person(7, "Persona de prueba 1", true), person(8, "Persona de prueba 2", false)];
const can = { create: true, edit: true, share: true };
const quote = (id, status, total, name) => ({ id, number: `COT-00${id}`, status, total, subtotal: total, vat_amount: 0, customer_name: name, customer_company: null, customer_email: "cliente@example.test", customer_phone: null, items: [{ product_id: 1, description: "Servicio de prueba", quantity: 1, unit_price: total, subtotal: total }], can: { share: true } });
const QUOTES = [quote(1, "sent", 850000, "Persona de prueba 1"), quote(2, "draft", 320000, "Persona de prueba 2")];
const PROPOSAL = { id: 41, title: "Crear cliente", summary: "Nombre: Persona de prueba · Teléfono: 300 000 0000", status: "pending" };
const HISTORY = {
  conversation_id: "c1",
  messages: [
    { role: "user", text: "Anota a Persona de prueba con su teléfono.", at: day(0) },
    { role: "assistant", text: "Dejé el cliente listo para que lo confirmes.", at: day(0) },
  ],
  proposals: [PROPOSAL],
};

const MANY = Array.from({ length: 40 }, (_, at) => at + 1);

function answer(path, query, who, funds, clear, full, only, topups = []) {
  const parts = only ? PARTS.filter((part) => only.includes(part.key)) : PARTS;
  const owner = who === "owner";
  const assistant = { available: true, name: "Merez", voice: true, balance: funds ? 1240 : 0, has_balance: funds, recharge_in_panel: owner };
  const people = clear ? [] : full ? PEOPLE.concat(MANY.map((id) => person(100 + id, `Persona de prueba ${100 + id} con un nombre bastante largo`, true))) : PEOPLE;
  const quotes = clear ? [] : full ? QUOTES.concat(MANY.map((id) => quote(100 + id, "confirmed", 1000 * id, `Persona de prueba ${100 + id} con un nombre bastante largo`))) : QUOTES;
  const count = (rows) => Object.fromEntries(rows.map((row) => [row.status, rows.filter((other) => other.status === row.status).length]));
  const match = (text) => !query.get("q") || text.toLowerCase().includes(query.get("q").toLowerCase());
  if (path === "/businesses/1/customers") {
    const rows = people.filter((row) => (query.get("attention") !== "unattended" || !row.attended) && match(row.name));
    return { data: rows, total: rows.length, stages: [{ id: 1, name: "Nuevo", count: people.length }], unattended: people.filter((row) => !row.attended).length, can };
  }
  if (path === "/businesses/1/quotes") {
    const rows = quotes.filter((row) => (!query.get("status") || row.status === query.get("status")) && match(row.customer_name));
    return { data: rows, total: rows.length, counts: count(quotes), totals: Object.fromEntries(quotes.map((row) => [row.status, row.total])), can };
  }
  return {
    "/me": { user: { name: "Ana Prueba", email: "ana@example.test" }, partner: { name: "Inflinds" }, businesses: [{ site_id: 1, name: "Negocio de ejemplo", role: who }] },
    "/businesses/1": { overview: { services: [{ key: "subscription:1", kind: "site", area: "publish", name: "Sitio web", amount_cop: 120000, interval: "monthly", status: "active", next_on: "2027-01-15" }], pending: [], payments: [{ rail: "wompi", kind: "online" }], can_pay_online: true, assistant, panel: { parts, available: parts } } },
    "/businesses/1/panel": { panel: { parts: parts.filter((part) => part.key !== "service"), available: parts.filter((part) => part.key !== "service") }, assistant },
    "/businesses/1/today": clear ? { items: [], total: 0, up_to_date: true } : { items: [{ key: "customers_unattended", part: "customers", count: 1 }, { key: "quotes_draft", part: "quotes", count: 1 }, { key: "quotes_sent", part: "quotes", count: 1 }], total: 3, up_to_date: false },
    "/businesses/1/customers/7": { ...PEOPLE[0], stages: [{ id: 1, name: "Nuevo" }, { id: 2, name: "En conversación" }], can },
    "/businesses/1/customers/7/quotes": { data: [QUOTES[0]], total: 1, counts: { sent: 1 }, totals: { sent: 850000 }, can },
    "/businesses/1/quotes/1": { ...QUOTES[0], can },
    "/businesses/1/quotes/1/links": { data: [{ id: 5, status: "pending", recipient_name: "Persona de prueba 1", requested_at: day(-2) }], can },
    "/businesses/1/requests": { requests: [] },
    "/businesses/1/project-starts": { data: [] },
    "/businesses/1/payments": { payments: [] },
    "/businesses/1/messages": { messages: [{ id: 1, mine: false, system: false, body: "Te comparto el archivo.", created_at: day(-1), attachment: { id: 3, name: "propuesta.pdf", mime: "application/pdf", bytes: 2000 } }], unread: 1 },
    "/businesses/1/messages/unread": { chat: 2, requests: [], total: 2 },
    "/businesses/1/messages/read": { unread: 0 },
    "/businesses/1/credits/topups/pending": { data: topups },
    "/businesses/1/assistant/conversation": HISTORY,
    "/businesses/1/assistant/chat": { reply: "Listo.", conversation_id: "c1", balance: assistant.balance, has_balance: funds, documents: [], proposals: [], options: [] },
    "/businesses/1/credits": { balance: assistant.balance, credit_cop: 20, topup_min: 20000, presets: [20000, 50000, 100000, 200000].map((amount) => ({ amount_cop: amount, credits: amount / 20 })), auto_recharge: null },
    "/businesses/1/credits/entries": { current_page: 1, last_page: 1, data: [{ id: 1, type: "topup", credits: 1000, description: "Recarga de saldo", created_at: day(-4) }] },
    "/businesses/1/team": { members: [{ id: 3, name: "Persona Uno", email: "uno@example.test", profile: "seller", profile_label: "Ventas", invitation: "pending" }, { id: 4, name: "Persona Dos con un nombre bastante más largo", email: "correo.muy.largo.de.prueba@example.test", profile: "operator", profile_label: "Operación", invitation: null }], profiles: [{ key: "seller", label: "Ventas" }], limit: 5, used: 3, can: { invite: true }, reason: null },
    "/businesses/1/certificates": { data: [], counts: {}, total: 0, can: { create: true, upload: true, edit: true } },
    "/businesses/1/certificates/expirations": { expired: [], expiring_soon: [] },
    "/businesses/1/companies": { data: [], can: { create: true, edit: true } },
    "/businesses/1/loyalty": { active: false, balance: 0, coupons: [], rewards: [] },
  }[path];
}

async function serve(theme) {
  const hook = join(out, "brand-hook.mjs");
  writeFileSync(hook, `const real = globalThis.fetch;\nglobalThis.fetch = (input, init) => String(input?.url ?? input).includes("/portal/address/brand") ? Promise.resolve(Response.json({ data: (${JSON.stringify(HOST_BRANDS)}).find(([word]) => String(input?.url ?? input).includes(word))?.[1] ?? ${JSON.stringify(OWN_BRAND)} })) : real(input, init);\n`);
  const env = { ...process.env, PANEL_BRAND: theme ? JSON.stringify(theme) : "" };
  const child = spawn(process.execPath, ["--import", pathToFileURL(hook).href, "node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "ignore" });
  for (let tries = 0; tries < 100; tries += 1) {
    await wait(200);
    if (child.exitCode !== null) throw new Error("server exited");
    try {
      if ((await fetch(`${SITE}/account/`, { signal: AbortSignal.timeout(5000) })).ok) return child;
    } catch {
      continue;
    }
  }
  child.kill();
  throw new Error("server did not start");
}

let browser;

const ITEMS = [
  { id: 1, name: "Camisa de prueba", reference: "REF-001", stock: 12, reorder_point: 3 },
  { id: 2, name: "Gorra de prueba", reference: "REF-002", stock: 2, reorder_point: 3 },
  { id: 3, name: "Medias de prueba", reference: null, stock: 0, reorder_point: 1 },
  { id: 4, name: "Bolso de prueba", reference: null, stock: null, reorder_point: null },
];

function warehouse(who) {
  const items = ITEMS.map((item) => ({ ...item }));
  const moves = [{ id: 1, product_id: 1, type: "in", quantity: 12, who: "Ana Prueba", at: day(-2), reason: null }];
  const level = (item) => ({ ...item, low: item.reorder_point !== null && (item.stock ?? 0) <= item.reorder_point });
  let internal = false;
  return (method, path, query, body) => {
    const base = "/businesses/1/inventory";
    if (path === base) {
      const rows = items.filter((item) => !query.get("search") || item.name.toLowerCase().includes(query.get("search").toLowerCase())).map(level);
      return [200, { data: rows, total: rows.length, current_page: 1, last_page: 1, low_count: items.map(level).filter((item) => item.low).length, internal_only: internal, can: { create: true, edit: true }, reason: null }];
    }
    if (path === `${base}/movements`) return [200, { data: moves.filter((move) => move.product_id === Number(query.get("product_id"))).reverse(), total: moves.length }];
    if (path === `${base}/settings`) {
      if (who !== "owner") return [403, { message: "Solo el dueño puede cambiarlo." }];
      internal = body.internal_only;
      return [200, { internal_only: internal }];
    }
    const hit = path.match(/^\/businesses\/1\/inventory\/(\d+)\/movements$/);
    if (!hit || method !== "POST") return null;
    const item = items.find((entry) => entry.id === Number(hit[1]));
    const delta = body.type === "in" ? body.quantity : body.type === "out" ? -body.quantity : body.stock - (item.stock ?? 0);
    if ((item.stock ?? 0) + delta < 0) return [422, { message: "No hay tantas unidades. Si el conteo está mal, corrígelo primero." }];
    item.stock = (item.stock ?? 0) + delta;
    moves.push({ id: moves.length + 1, product_id: item.id, type: body.type, quantity: delta, who: "Ana Prueba", at: day(0), reason: body.reason ?? null });
    return [201, level(item)];
  };
}

async function open({ width, height, who = "owner", funds = true, search = "", clear = false, full = false, only, origin = OWN, topups, reply, ready = ".cp .panel-view, .cp .account-root, .cp .team" }) {
  const stock = warehouse(who);
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  page.context = context;
  page.sent = [];
  page.errors = [];
  page.on("pageerror", (error) => page.errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.setRequestInterception(true);
  page.on("request", (incoming) => {
    const url = new URL(incoming.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    const json = (status, body) => incoming.respond({ status, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname.includes("/portal-session")) {
      if (incoming.method() === "OPTIONS") return incoming.respond({ status: 204, headers: cors });
      const path = url.pathname.split("/portal-session")[1];
      if (incoming.method() !== "GET") page.sent.push(`${incoming.method()} ${path}`);
      let sent = null;
      try {
        sent = JSON.parse(incoming.postData() ?? "null");
      } catch {
        sent = null;
      }
      const special = reply?.(incoming.method(), path, sent, incoming) ?? stock(incoming.method(), path, url.searchParams, sent);
      if (special) return special === "done" ? undefined : json(special[0], special[1]);
      const body = answer(path, url.searchParams, who, funds, clear, full, only, topups);
      return body ? json(200, body) : json(404, {});
    }
    if (url.pathname.endsWith("/portal/inflinds/access")) return json(incoming.method() === "OPTIONS" ? 204 : 200, { token: "sample" });
    if (url.pathname.includes("/identity/")) return json(incoming.method() === "OPTIONS" ? 204 : 401, {});
    if (url.origin === origin || url.protocol === "data:") return incoming.continue();
    return incoming.abort();
  });
  await page.evaluateOnNewDocument(() => sessionStorage.setItem("merez.portal.inflinds", "sample"));
  await page.goto(`${origin}/account/${search}`, { waitUntil: "networkidle0" });
  await page.waitForSelector(ready);
  await page.evaluate(() => document.fonts.ready);
  await wait(250);
  return page;
}

function measure() {
  const root = document.querySelector(".cp");
  const scope = document.querySelector("dialog[open]") ?? root;
  const seen = (node) => {
    const box = node.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && getComputedStyle(node).visibility !== "hidden" && !node.closest(".sr,[hidden]");
  };
  const name = (node) => (node.textContent.trim() || node.getAttribute("aria-label") || node.tagName).slice(0, 24);
  const probe = root.appendChild(document.createElement("i"));
  probe.style.background = "var(--cp-surface)";
  const surface = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const controls = [...scope.querySelectorAll("button,a[href],select,textarea,input:not([type=hidden])")].filter(seen);
  const texts = [...scope.querySelectorAll("*")].filter((node) => seen(node) && [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim().length > 1));
  const boxed = [...root.querySelectorAll("*")].filter((node) => {
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    return seen(node) && box.width > 160 && box.height > 56 && !node.matches("button,input,select,textarea,a") && parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderLeftWidth) > 0;
  });
  return {
    overflow: document.documentElement.scrollWidth - innerWidth,
    small: controls.filter((node) => Math.min(node.getBoundingClientRect().width, node.getBoundingClientRect().height) < 43.5).map(name),
    filled: [...scope.querySelectorAll(".act")].filter((node) => seen(node) && getComputedStyle(node).backgroundColor !== surface).length,
    tabs: scope.querySelectorAll("[role=tab]").length,
    columns: scope.querySelectorAll("thead th").length,
    controlsOutsideRows: controls.filter((node) => !node.closest("li,tr")).length,
    borderedContainers: boxed.length,
    nestedBorders: boxed.filter((node) => boxed.some((other) => other !== node && other.contains(node))).length,
    sizes: new Set(texts.filter((node) => !node.closest(".main-nav,.top")).map((node) => Math.round(parseFloat(getComputedStyle(node).fontSize)))).size,
    sizeList: [...new Set(texts.filter((node) => !node.closest(".main-nav,.top")).map((node) => Math.round(parseFloat(getComputedStyle(node).fontSize))))].join(),
    loose: controls.filter((node) => !node.closest("li,tr,.main-nav,.top") && !node.matches('input[type="radio"]')).length + new Set(controls.filter((node) => node.matches('input[type="radio"]') && !node.closest("li,tr")).map((node) => node.name)).size,
    textLevels: new Set(texts.map((node) => `${Math.round(parseFloat(getComputedStyle(node).fontSize))}/${getComputedStyle(node).fontWeight}`)).size,
    pageScroll: document.documentElement.scrollHeight > innerHeight,
  };
}

const shot = async (page, name) => {
  await page.screenshot({ path: join(out, `${name}.png`) });
  const data = await page.evaluate(measure);
  report[name] = data;
  const covered = await page.evaluate(() => {
    const nav = document.querySelector(".cp .main-nav")?.getBoundingClientRect();
    const dock = document.querySelector(".cp .dock:not(:has(.finder.open))")?.getBoundingClientRect();
    return Boolean(nav && dock && innerWidth < 768 && nav.top < dock.bottom - 1);
  });
  expect(!covered, `${name}: the menu covers the composer`);
  expect(data.overflow <= 0, `${name}: horizontal overflow ${data.overflow}`);
  expect(data.small.length === 0, `${name}: small targets ${data.small.join(", ")}`);
  expect(data.filled <= 1, `${name}: ${data.filled} filled buttons`);
  expect(page.errors.length === 0, `${name}: ${page.errors.join(" ")}`);
};
const clickText = async (page, selector, text) => {
  const done = await page.evaluate((css, wanted) => {
    const node = [...document.querySelectorAll(css)].find((entry) => entry.textContent.trim().startsWith(wanted));
    node?.focus();
    node?.click();
    return Boolean(node);
  }, selector, text);
  expect(done, `missing ${selector} «${text}»`);
  await wait(350);
};
async function ended(size, who) {
  const tag = `${size.width} session ended ${who}`;
  let over = false;
  let email = null;
  const page = await open({
    ...size,
    reply: (method, path) => {
      if (over) return [401, { message: "Sesión vencida" }];
      if (path === "/me" && email) return [200, { ...answer("/me", new URLSearchParams(), "owner", true), user: { name: "Otra Persona", email } }];
      return null;
    },
  });
  await page.click("#find-open");
  over = true;
  await page.type("#find", "Texto sin enviar");
  over = true;
  await page.waitForFunction(() => location.pathname.startsWith("/login"), { timeout: 8000 });
  over = false;
  email = who === "other" ? "otra@example.test" : null;
  await page.goto(`${OWN}/account/`, { waitUntil: "networkidle0" });
  await page.waitForSelector(".cp .main-nav button");
  await wait(600);
  await page.waitForSelector("#find-open");
  await page.click("#find-open");
  await page.waitForSelector("#find");
  await wait(600);
  const text = await page.$eval("#find", (node) => node.value);
  report[tag] = text;
  expect(text === (who === "same" ? "Texto sin enviar" : ""), `${tag}: field «${text}»`);
  await page.context.close();
}

async function batch(size) {
  const tag = `${size.width} batch`;
  let sent = 0;
  const page = await open({
    ...size,
    search: "?tab=certificates&i=new",
    reply: (method, path) => {
      if (method !== "POST" || path !== "/businesses/1/certificates") return null;
      sent += 1;
      if (sent === 2) return [409, { code: "duplicate_file", message: "Este archivo ya está en el certificado de Ana (documento 1001)." }];
      return [201, { id: sent }];
    },
  });
  await clickText(page, ".cp button", "Subir varios");
  const sample = join(out, "batch.pdf");
  writeFileSync(sample, "%PDF-1.4");
  const second = join(out, "batch-2.pdf");
  writeFileSync(second, "%PDF-1.4");
  await (await page.$(".cp .batch input[type=file]")).uploadFile(sample, second);
  await wait(300);
  await clickText(page, ".cp .batch summary", "Pegar desde una hoja");
  await page.type(".cp .batch textarea", "1001;Ana;Alturas\n1002;Luis;Alturas");
  await clickText(page, ".cp .batch button", "Llenar");
  await clickText(page, ".cp .batch button", "Revisar");
  await clickText(page, ".cp .batch button", "Emitir");
  await wait(600);
  await shot(page, `${tag}-duplicate`);
  await clickText(page, ".cp .batch button", "Es otro certificado");
  await clickText(page, ".cp .batch button", "Reintentar");
  await wait(600);
  const data = await shot(page, `${tag}-done`);
  const ends = await page.$$eval(".cp .batch .links button", (nodes) => nodes.map((node) => `${node.textContent.trim()}:${node.className}`));
  expect(ends.join() === "Listo:act,Subir otra tanda:soft", `${tag}: ends ${ends}`);
  await clickText(page, ".cp .batch button", "Subir otra tanda");
  expect(Boolean(await page.$(".cp .batch input[type=file]")) && !(await page.$(".cp .batch .cards li")), `${tag}: another batch not empty`);
  await page.context.close();
}

function issued(id, name, expires) {
  return { id, source: "uploaded", document_number: String(5000 + id), recipient_name: name, achievement_name: "Curso de prueba", issuer: { id: 7, name: "Escuela Modelo", nit: "900000000-1" }, issued_at: "2026-01-10", expires_at: expires };
}

async function sheet(size, who) {
  const tag = `${size.width} sheet ${who}`;
  const may = who === "owner";
  const held = [issued(1, "Persona Vencida", day(-40).slice(0, 10)), issued(2, "Persona Por Vencer", day(10).slice(0, 10)), issued(3, "Persona Vigente con un nombre bastante largo para la fila", day(300).slice(0, 10))];
  let saved = [];
  let mode = "ok";
  let posts = 0;
  const can = { create: may, edit: may, upload: may };
  const page = await open({
    ...size,
    who,
    search: "?tab=certificates",
    reply: (method, path, body, incoming) => {
      if (mode === "offline" && path.includes("/certificates")) {
        incoming.abort("internetdisconnected");
        return "done";
      }
      if (path === "/businesses/1/companies") return [200, { data: [{ id: 7, name: "Escuela Modelo", nit: "900000000-1" }], can }];
      if (path === "/businesses/1/certificates/expirations") return [200, { expired: saved.slice(0, 1), expiring_soon: saved.slice(1, 2) }];
      if (path !== "/businesses/1/certificates") return null;
      if (method === "GET") return [200, { data: saved, counts: { valid: Math.max(0, saved.length - 2), expiring: Math.min(1, Math.max(0, saved.length - 1)), expired: Math.min(1, saved.length) }, can, reason: may ? null : "Tu perfil solo permite consultar.", issuing: { credits: 10, max_file_bytes: 5242880, required: [] }, storage: { used_bytes: saved.length * 3145728, limit_bytes: 104857600 } }];
      posts += 1;
      if (mode === "break" && posts === 2) return [500, {}];
      return [201, { id: 100 + posts }];
    },
  });
  await shot(page, `${tag}-empty`);
  saved = held;
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".cp .room");
  await shot(page, `${tag}-full`);
  const text = await page.$eval(".cp .panel-view", (node) => node.textContent);
  expect(text.includes("Espacio usado: 9 MB de 100 MB"), `${tag}: used space missing`);
  if (!may) {
    expect(!text.includes("Subir varios") && text.includes("Tu perfil solo permite consultar."), `${tag}: member can upload`);
    expect(posts === 0, `${tag}: member sent ${posts}`);
    await page.context.close();
    return;
  }
  await page.evaluate(() => {
    window.sentKeys = [];
    const real = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      if (body instanceof FormData) window.sentKeys.push(`${body.get("document_number")}:${body.get("client_request_id")}`);
      return real.call(this, body);
    };
  });
  const names = ["uno", "dos", "tres", "cuatro", "cinco", "seis"];
  const files = names.map((name) => {
    const path = join(out, `${name}.pdf`);
    writeFileSync(path, `%PDF-1.4 ${name}`);
    return path;
  });
  const csv = join(out, "sheet.csv");
  writeFileSync(csv, ["archivo;documento;nombre;certificación;expedición;vencimiento;empresa", 'uno.pdf;1001;"Persona Uno; de prueba";Curso de prueba;01/12/2026;01/12/2027;Escuela Modelo', "dos.pdf;=1+1;Persona Dos;Curso de prueba;01/12/2026;;", "tres.pdf;1003;Persona Tres;Curso de prueba;;;", "cuatro.pdf;1004;Persona Cuatro;Curso de prueba;31/02/2026;;", "cinco.pdf;5001;Persona Vencida;Curso de prueba;10/01/2026;;", "seis.pdf;1006;Persona Seis;Curso de prueba;01/12/2026;;Otra Escuela", "siete.pdf;1007;Persona Siete;Curso de prueba;01/12/2026;;"].join("\r\n"));
  const load = async () => {
    await (await page.$(".cp .batch input[type=file][multiple]")).uploadFile(...files);
    await wait(300);
    await clickText(page, ".cp .batch summary", "Pegar desde una hoja");
    await (await page.$(".cp .batch details input[type=file]")).uploadFile(csv);
    await wait(400);
  };
  const levels = () => page.$$eval(".cp .batch section[data-level]", (nodes) => nodes.map((node) => `${node.dataset.level}:${node.querySelectorAll("li").length}`).join());
  await clickText(page, ".cp button", "Subir varios");
  await load();
  mode = "offline";
  await clickText(page, ".cp .batch button", "Revisar");
  await wait(600);
  expect(!(await page.$(".cp .batch section[data-level]")), `${tag}: preview without connection`);
  await shot(page, `${tag}-offline-preview`);
  mode = "break";
  await clickText(page, ".cp .batch button", "Revisar");
  await wait(600);
  report[`${tag} levels`] = await levels();
  expect(report[`${tag} levels`] === "error:3,warn:1,ready:2", `${tag}: levels ${report[`${tag} levels`]}`);
  const preview = await page.$eval(".cp .batch", (node) => node.textContent);
  expect(preview.includes("30 créditos") && preview.includes("Filas de la hoja sin usar"), `${tag}: cost or unused lines`);
  expect(posts === 0, `${tag}: saved before confirming`);
  await shot(page, `${tag}-preview`);
  await page.setViewport({ width: size.width, height: 1900, deviceScaleFactor: 1 });
  await wait(300);
  await page.screenshot({ path: join(out, `${tag}-preview-block.png`) });
  await page.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 1 });
  await wait(300);
  await clickText(page, ".cp .batch button", "Emitir");
  await wait(700);
  await shot(page, `${tag}-broken`);
  expect(posts === 2, `${tag}: posts after the break ${posts}`);
  mode = "offline";
  await clickText(page, ".cp .batch button", "Reintentar");
  await wait(700);
  await shot(page, `${tag}-offline-send`);
  mode = "ok";
  await clickText(page, ".cp .batch button", "Reintentar");
  await wait(900);
  const keys = await page.evaluate(() => window.sentKeys);
  const byDocument = keys.map((key) => key.split(":")[0]);
  report[`${tag} sent`] = byDocument.join();
  expect(byDocument.join() === "1001,=1+1,=1+1,=1+1,1003", `${tag}: sent ${byDocument}`);
  expect(new Set(keys).size === 3, `${tag}: request keys changed on retry`);
  await shot(page, `${tag}-done`);
  saved = held.concat([["1001", "2026-12-01"], ["=1+1", "2026-12-01"]].map(([number, date], at) => ({ ...issued(20 + at, "Persona", null), document_number: number, issued_at: date })));
  const third = await page.evaluate(() => {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  });
  saved = saved.concat({ ...issued(30, "Persona Tres", null), document_number: "1003", issued_at: third });
  await clickText(page, ".cp .batch button", "Corregir los que quedaron");
  await clickText(page, ".cp .batch button", "Cerrar");
  await clickText(page, ".cp button", "Subir varios");
  await load();
  await clickText(page, ".cp .batch button", "Revisar");
  await wait(600);
  report[`${tag} again`] = await levels();
  expect(report[`${tag} again`] === "error:6", `${tag}: repeated sheet ${report[`${tag} again`]}`);
  expect(await page.$$eval(".cp .batch .links button.act", (nodes) => nodes.every((node) => node.disabled)), `${tag}: repeated sheet can be sent`);
  await shot(page, `${tag}-again`);
  await page.context.close();
}

async function permits(size) {
  const tag = `${size.width} permissions`;
  const abilities = [{ label: "Cotizaciones", write: true }];
  const page = await open({
    ...size,
    search: "?account=team",
    reply: (method, path) => (path === "/businesses/1/team" ? [200, { members: [{ id: 3, name: "Persona Uno", email: "uno@example.test", profile: "seller", profile_label: "Ventas", invitation: null }], profiles: [{ key: "operator", label: "Operación", abilities }, { key: "seller", label: "Ventas", abilities }], limit: 20, used: 2, can: { invite: false }, can_change: true, reason: "Para invitar a más personas, escríbenos." }] : null),
  });
  await page.waitForSelector(".cp .team .row");
  const gaps = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".cp .team section > :not(.view-head)")].map((node) => node.getBoundingClientRect());
    return boxes.slice(1).map((box, at) => Math.round(box.top - boxes[at].bottom));
  });
  report[`${tag} gaps`] = gaps;
  expect(gaps.every((gap) => gap >= 8), `${tag}: gaps ${gaps}`);
  await shot(page, `${size.width}-team`);
  await page.click(".cp .team .row .icon-btn");
  await wait(300);
  await clickText(page, "dialog[open] button", "Cambiar permisos");
  const marked = await page.$$eval("dialog[open] input[type=radio]", (nodes) => nodes.filter((node) => node.checked).map((node) => `${node.value}:${getComputedStyle(node.nextElementSibling).backgroundColor}`));
  report[`${tag} marked`] = marked;
  expect(marked.length === 1 && marked[0].startsWith("seller:") && !marked[0].endsWith("rgba(0, 0, 0, 0)"), `${tag}: marked ${marked}`);
  await shot(page, `${size.width}-permissions`);
  await page.context.close();
}

const limits = (tag, data) => expect(data.loose <= 10 && data.sizes <= 5, `${tag}: ${data.loose} controls, sizes ${data.sizeList}`);
const found = (page) => page.$$eval(".cp .found b", (nodes) => nodes.map((node) => node.textContent));
const asked = (page) => page.sent.filter((line) => line.includes("/assistant/chat")).length;
const sections = (page) => page.$$eval(".cp .zones section", (nodes) => nodes.map((node) => [node.querySelector("h2").textContent, Number(node.querySelector("h2 small").textContent), node.querySelectorAll("li").length]));

async function today(size, who, funds) {
  const tag = `${size.width}x${size.height}-${who}-${funds ? "saldo" : "sin"}`;
  const page = await open({ ...size, who, funds, search: "?tab=today" });
  await page.waitForSelector(".cp .zones li");
  const rows = await sections(page);
  expect(rows.length === 2 && rows.every(([, count, shown]) => count > 0 && count === shown), `${tag} today: ${JSON.stringify(rows)}`);
  await shot(page, `${tag}-today`);
  await page.click("#find-open");
  await page.type("#find", "Persona de prueba 2");
  await wait(900);
  expect((await found(page)).length > 0, `${tag}: no matches while typing`);
  expect(asked(page) === 0, `${tag}: typing reached the assistant`);
  expect(Boolean(await page.$('.cp .finder [aria-label="Enviar"]')) === funds, `${tag}: send button with funds=${funds}`);
  await shot(page, `${tag}-typing`);
  if (funds) {
    const names = await page.$$eval(".cp .talk .bubble>span:last-child", (nodes) => nodes.map((node) => `${node.textContent}:${node.className || "shown"}`));
    report[`${tag} names`] = names;
    expect((await page.$$(".cp .bubble .proposal")).length === 0, `${tag}: proposal still nested`);
    await page.click('.cp .finder [aria-label="Enviar"]');
    await wait(600);
    expect(asked(page) === 1, `${tag}: send did not reach the assistant`);
  }
  await page.context.close();
}

async function tools(size, who, funds) {
  const tag = `${size.width}x${size.height}-${who}-${funds ? "saldo" : "sin"}`;
  const page = await open({ ...size, who, funds, search: "?tab=quotes" });
  const order = await page.$$eval(".cp .dock-row>*", (nodes) => nodes.map((node) => node.className));
  expect(order[0] === "tools" && order[2] === "plus", `${tag} dock order: ${order.join("|")}`);
  await shot(page, `${tag}-rest`);
  await page.click("#find-open");
  await wait(300);
  const inside = await page.evaluate(() => ({ outer: [...document.querySelectorAll(".cp .dock-row>:is(.tools,.plus)")].filter((node) => node.getClientRects().length).length, plus: document.querySelectorAll(".cp .finder.open .write .plus").length, mode: document.querySelector(".cp .write-row .mode")?.textContent }));
  expect(inside.outer === 0 && inside.plus === 1 && Boolean(inside.mode), `${tag}: open composer ${JSON.stringify(inside)}`);
  await shot(page, `${tag}-open`);
  await page.click(".cp .finder.open .write .plus");
  await wait(300);
  expect(Boolean(await page.$("dialog[open] [data-tools]")), `${tag}: the inner plus has no tools`);
  await page.keyboard.press("Escape");
  await wait(300);
  expect(Boolean(await page.$(".cp .finder.open")), `${tag}: escape in the menu closed the composer`);
  await page.keyboard.press("Escape");
  await wait(300);
  await page.click(".cp .tools");
  await wait(300);
  await shot(page, `${tag}-tools`);
  await clickText(page, "dialog[open] button", "Buscar en esta pantalla");
  await page.type("#find", "prueba 1");
  await page.keyboard.press("Enter");
  await wait(900);
  expect(asked(page) === 0, `${tag}: search mode reached the assistant`);
  expect((await page.$$eval(".cp .panel-view .row-link", (nodes) => nodes.length)) === 1, `${tag}: search mode did not filter the list`);
  await shot(page, `${tag}-search`);
  await page.click(".cp .tools");
  await wait(300);
  await clickText(page, "dialog[open] button", "Ver borradores");
  await wait(600);
  expect(await page.evaluate(() => /320\.000/.test(document.querySelector(".cp .panel-view").textContent)), `${tag}: drafts total missing`);
  await page.context.close();
}

async function credits(size, funds) {
  const tag = `${size.width}x${size.height}-owner-${funds ? "saldo" : "sin"}`;
  const page = await open({ ...size, funds, search: "?tab=payments" });
  await page.click(".cp .view-switch");
  await wait(300);
  await clickText(page, "dialog[open] button", "Créditos");
  await wait(600);
  const head = await page.evaluate(() => ({ back: document.querySelectorAll(".cp .panel-view .back").length, height: document.querySelector(".cp .view-head").getBoundingClientRect().height, text: document.querySelector(".cp .panel-view").textContent }));
  expect(head.back === 0 && head.height <= 52, `${tag} credits head: ${head.back} ${head.height}`);
  expect(head.text.includes("Recarga de saldo"), `${tag} credits: movements missing`);
  await shot(page, `${tag}-credits`);
  await page.context.close();
}

async function team(size, funds) {
  const tag = `${size.width}x${size.height}-owner-${funds ? "saldo" : "sin"}`;
  const page = await open({ ...size, funds, search: "?account=team" });
  await page.waitForSelector(".cp .team li");
  const rows = await page.$$eval(".cp .team li", (nodes) => nodes.map((node) => ({ height: node.getBoundingClientRect().height, buttons: node.querySelectorAll("button").length })));
  expect(rows.every((row) => row.height <= 76 && row.buttons === 2), `${tag} team rows: ${JSON.stringify(rows)}`);
  expect((await page.$$(".cp .account-root .back, .cp .team .back")).length === 0, `${tag} team: second back row`);
  await shot(page, `${tag}-team`);
  await page.click(".cp .team li .icon-btn");
  await wait(300);
  await clickText(page, "dialog[open] button", "Quitar del equipo");
  await page.keyboard.press("Escape");
  await wait(300);
  expect(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")?.startsWith("Opciones de")), `${tag} team: focus not returned`);
  expect(page.sent.length === 0, `${tag} team: ${page.sent.join(" ")}`);
  await page.context.close();
}

async function allClear(size) {
  const page = await open({ ...size, search: "?tab=today", clear: true, only: ["customers", "quotes", "certificates"] });
  await wait(500);
  const view = await page.$eval(".cp .panel-view", (node) => node.textContent);
  expect(view.includes("Todo al día") && !view.includes("Sin atender"), `${size.width} clear day: ${view}`);
  await page.context.close();
  const alone = await open({ ...size, who: "member", search: "?tab=today", clear: true, only: ["certificates"] });
  await wait(600);
  expect((await alone.$eval(".cp .panel-view", (node) => node.textContent)).includes("Todo al día"), `${size.width} member with certificates only: blank day`);
  await alone.context.close();
}

async function added(size) {
  const page = await open({ ...size, search: "" });
  const inside = await editMenu(page, size);
  await clickText(page, `${inside} label`, "Cotizaciones");
  await clickText(page, `${inside} label`, "Cotizaciones");
  await page.keyboard.press("Escape");
  await wait(300);
  expect(Boolean(await page.$('.cp [data-rail="quotes"]')), `${size.width}: added part not in the side menu`);
  await page.click('.cp [data-rail="quotes"]');
  await wait(600);
  const current = await page.$$eval(".cp .main-nav [aria-current]", (nodes) => nodes.map((node) => node.textContent));
  expect(current.length === 1, `${size.width}: current entries ${current}`);
  if (size.width < 1024) expect((await page.$eval('.cp .drawer [data-part="quotes"]', (node) => node.className)).includes("in-rail"), `${size.width}: drawer repeats the added part`);
  await page.focus('.cp [data-rail="quotes"]');
  await page.keyboard.down("Shift");
  await page.keyboard.press("Tab");
  await page.keyboard.up("Shift");
  await page.keyboard.press("Tab");
  expect((await page.$eval('.cp [data-rail="quotes"] .nav-label', (node) => node.getBoundingClientRect().width)) > 40, `${size.width}: no name on focus`);
  await shot(page, `wide-${size.width}-added`);
  await page.context.close();
}

async function chatting(size) {
  const tag = `${size.width}x${size.height}`;
  const page = await open({ ...size, search: "?tab=chat" });
  await wait(600);
  await shot(page, `${tag}-chat-rest`);
  await page.focus("#msg");
  await wait(300);
  const inside = await page.evaluate(() => ({ outer: [...document.querySelectorAll(".cp .dock-row>:is(.tools,.plus)")].filter((node) => node.getClientRects().length).length, plus: document.querySelectorAll(".cp .composer.open .write .plus").length, mode: Boolean(document.querySelector(".cp .composer.open .mode")) }));
  expect(inside.outer === 0 && inside.plus === 1 && inside.mode, `${tag}: open chat composer ${JSON.stringify(inside)}`);
  await shot(page, `${tag}-chat-open`);
  await page.context.close();
}

async function picking(size) {
  const tag = `${size.width}x${size.height}`;
  const page = await open({ ...size, search: "?tab=quotes" });
  await wait(400);
  for (const kind of ["tool", "create"]) {
    await page.click("#find-open");
    await wait(300);
    await page.click(".cp .finder.open .write .plus");
    await wait(300);
    if (kind === "tool") {
      await page.click("dialog[open] [data-tools]");
      await wait(200);
      await page.click('dialog[open] [data-tool="quotes:draft"]');
    } else await clickText(page, "dialog[open] button", "Cotización");
    await wait(600);
    expect(!(await page.$(".cp .finder.open")), `${tag}: composer stays open after a ${kind}`);
  }
  await page.context.close();
}

async function themed(size, origin, label) {
  for (const [screen, search] of [["today", "?tab=today"], ["team", "?account=team"], ["credits", "?tab=payments"], ["quotes", "?tab=quotes"]]) {
    const page = await open({ ...size, origin, search });
    if (screen === "credits") {
      await page.click(".cp .view-switch");
      await wait(300);
      await clickText(page, "dialog[open] button", "Créditos");
    }
    await wait(500);
    report[`${label}-${screen} colours`] = await page.evaluate(() => ({ back: getComputedStyle(document.querySelector(".cp")).backgroundColor, ink: getComputedStyle(document.querySelector(".cp")).color }));
    await shot(page, `${label}-${size.width}-${screen}`);
    await page.context.close();
  }
}

async function surfaces(origin, label) {
  const page = await open({ width: 1280, height: 720, origin, search: "?tab=customers&i=7" });
  await page.waitForSelector(".cp .split.open");
  await wait(400);
  const paints = await page.evaluate(() => [".cp", ".cp .split-list", ".cp .main-nav"].map((one) => getComputedStyle(document.querySelector(one)).backgroundColor));
  report[`${label} surfaces`] = paints;
  expect(paints[1] !== paints[0], `${label}: blocks share the page colour ${paints}`);
  await shot(page, `${label}-1280-record`);
  await page.context.close();
}

const edges = (page, selector) => page.$eval(selector, (node) => {
  const box = node.getBoundingClientRect();
  return [Math.round(box.left), Math.round(box.right), Math.round(box.width), Math.round(box.top), Math.round(box.bottom)];
});
const near = (one, two) => Math.abs(one[0] - two[0]) <= 1 && Math.abs(one[1] - two[1]) <= 1;
const centre = (box) => (box[0] + box[1]) / 2;

const boxes = (page) => page.evaluate(() => {
  const read = (selector) => {
    const node = document.querySelector(selector);
    if (!node || !node.getClientRects().length || getComputedStyle(node).display === "none") return null;
    const box = node.getBoundingClientRect();
    return [Math.round(box.left), Math.round(box.right), Math.round(box.width), Math.round(box.top), Math.round(box.bottom)];
  };
  return { rail: read(".cp .main-nav"), list: read(".cp .split-list"), centre: read(".cp .split-detail"), related: read(".cp .related"), rest: read(".cp .dock-row") };
});

const lum = (rgb) => {
  const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => (value / 255 <= 0.03928 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (one, two) => (Math.max(lum(one), lum(two)) + 0.05) / (Math.min(lum(one), lum(two)) + 0.05);

async function composerEdges(page, tag) {
  await page.click("#find-open");
  await wait(400);
  const opened = await edges(page, ".cp .finder.open");
  const text = await page.evaluate(() => {
    const node = document.querySelector(".cp .split-detail");
    if (!node || !node.getClientRects().length) return null;
    const box = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return [Math.round(box.left + parseFloat(style.paddingLeft)), Math.round(box.right - parseFloat(style.paddingRight) - parseFloat(style.marginRight) * 0)];
  });
  expect(!text || text[0] >= opened[1] || (Math.abs(opened[0] - text[0]) <= 8 && Math.abs(opened[1] - text[1]) <= 8), `${tag}: open composer ${opened} vs text ${text}`);
  await page.keyboard.press("Escape");
  await wait(400);
}

async function structure(size, search, screen) {
  const { width } = size;
  const tag = `${width} ${screen}`;
  const page = await open({ ...size, search, full: true });
  await page.waitForSelector(".cp .split.open");
  await wait(700);
  let now = await boxes(page);
  expect(now.rail && now.rail[2] === 64, `${tag}: rail ${now.rail}`);
  expect(Boolean(now.list), `${tag}: no list on arrival`);
  expect(Boolean(now.related) === width >= 1440, `${tag}: right on arrival ${now.related}`);
  expect(now.centre[2] >= 600, `${tag}: centre ${now.centre}`);
  expect(now.list[4] >= size.height - 14, `${tag}: list is not full height ${now.list}`);
  await composerEdges(page, `${tag} rest`);
  await shot(page, `wide-${width}-${screen}`);

  if (width < 1440) {
    await page.click(".cp .split-detail .to-right");
    await wait(400);
    now = await boxes(page);
    expect(!now.list && Boolean(now.related) && now.centre[2] >= 600 && now.rail[2] === 64, `${tag} turn: ${JSON.stringify(now)}`);
    const cross = await edges(page, ".cp .related .aside-head button");
    expect(Math.abs(now.related[1] - 12 - cross[1]) <= 2 && cross[3] - now.related[3] <= 20, `${tag}: right X ${cross} in ${now.related}`);
    await composerEdges(page, `${tag} turned`);
    await shot(page, `wide-${width}-${screen}-turn`);
    const back = await page.$(".cp .split-detail>.split-back");
    expect(Boolean(back), `${tag}: no way back to the list`);
    expect(!(await page.$('.cp [data-part][aria-controls="split-list"]')), `${tag}: list button on computer`);
    await back.click();
    await wait(400);
    now = await boxes(page);
    expect(Boolean(now.list) && !now.related, `${tag} back: ${JSON.stringify(now)}`);
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest(".split-list"))), `${tag}: focus not on the list`);
    await page.click(".cp .split-detail .to-right");
    await wait(300);
    await page.click(".cp .related .aside-head button");
    await wait(300);
    expect(Boolean((await boxes(page)).list), `${tag}: closing the right did not bring the list`);
  }

  await page.click(".cp .split-list .pin");
  await wait(400);
  if (!(await page.$(".cp .related")) || !(await boxes(page)).related) await page.click(".cp .split-detail .to-right");
  await wait(400);
  now = await boxes(page);
  expect(Boolean(now.list && now.related), `${tag} pinned: ${JSON.stringify(now)}`);
  if (width === 1280) expect(now.list[2] === 256 && now.related[2] === 256 && now.centre[2] >= 600, `${tag} pinned widths: ${JSON.stringify(now)}`);
  if (width >= 1280) expect(now.centre[1] <= now.related[0] && now.centre[2] >= 600, `${tag} pinned centre: ${JSON.stringify(now)}`);
  await shot(page, `wide-${width}-${screen}-pinned`);
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".cp .split-list .pin");
  await wait(500);
  expect((await page.$eval(".cp .split-list .pin", (node) => node.getAttribute("aria-pressed"))) === "true", `${tag}: pin forgotten`);
  await page.context.close();
}

async function talking(size) {
  const { width } = size;
  const page = await open({ ...size, search: "?tab=customers&i=7" });
  await page.waitForSelector(".cp .split.open");
  await wait(500);
  await page.click("#find-open");
  await page.type("#find", "Qué más hay de este cliente");
  await page.click('.cp .finder [aria-label="Enviar"]');
  await wait(1200);
  await page.type("#find", "algo a medio escribir");
  const talk = await edges(page, ".cp .finder.open");
  let now = await boxes(page);
  expect(Boolean(now.centre) && talk[1] <= now.centre[0], `${width} talk: record not on the right ${talk} ${JSON.stringify(now)}`);
  expect(Boolean(now.list) === width >= 1440, `${width} talk: list ${now.list}`);
  expect(talk[2] >= 560 || width < 1280, `${width} talk: conversation ${talk}`);
  await shot(page, `wide-${width}-talk`);
  limits(`${width} talk customers`, report[`wide-${width}-talk`]);
  const level = await page.evaluate(() => [".cp .sheet-head label", ".cp .split-detail .record"].map((one) => {
    const box = document.querySelector(one).getBoundingClientRect();
    return Math.round(box.top + box.height / 2);
  }));
  report[`${width} talk heads`] = level;
  expect(Math.abs(level[0] - level[1]) <= 3, `${width} talk heads ${level}`);
  await page.click(".cp .split-detail .split-back");
  await wait(400);
  now = await boxes(page);
  expect(!now.centre && Boolean(now.list), `${width} talk: closing the right ${JSON.stringify(now)}`);
  expect((await page.$eval("#find", (node) => node.value)) === "algo a medio escribir", `${width}: typed text lost`);
  expect(Boolean(await page.$(".cp .split-detail .record")), `${width}: record lost`);
  await page.context.close();
}

async function desk(width) {
  const size = { width, height: width === 1920 ? 1000 : 720 };
  for (const [screen, search] of [["today", "?tab=today"], ["home", ""], ["quotes", "?tab=quotes"], ["team", "?account=team"], ["payments", "?tab=payments"]]) {
    const page = await open({ ...size, search });
    await wait(300);
    const wrap = await edges(page, ".cp .wrap");
    const rest = (await page.$(".cp .dock-row")) ? await edges(page, ".cp .dock-row") : null;
    expect(wrap[2] <= 896, `${width} ${screen}: content ${wrap[2]}`);
    if (rest) expect(rest[2] <= 672 && Math.abs(centre(rest) - centre(wrap)) <= 1, `${width} ${screen}: resting composer ${rest} vs ${wrap}`);
    expect((await edges(page, ".cp .main-nav"))[2] === 64, `${width} ${screen}: menu not narrow`);
    await shot(page, `wide-${width}-${screen}`);
    if (screen !== "team" && (await page.$("#find-open"))) {
      await page.click("#find-open");
      await wait(300);
      const opened = await edges(page, ".cp .finder.open");
      expect(near(opened, wrap), `${width} ${screen}: open composer ${opened} vs content ${wrap}`);
      await shot(page, `wide-${width}-${screen}-open`);
    }
    await page.context.close();
  }
  for (const [screen, search] of [["customers", "?tab=customers&i=7"], ["quotes", "?tab=quotes&i=1"]]) await structure(size, search, screen);
  await talking(size);
  for (const [who, funds] of [["owner", false], ["member", true], ["member", false]]) {
    const tag = `${width} ${who} ${funds}`;
    const other = await open({ ...size, who, funds, search: "?tab=customers&i=7" });
    await other.waitForSelector(".cp .split.open");
    await wait(700);
    const seen = await boxes(other);
    expect(seen.rail && seen.rail[2] === 64 && Boolean(seen.list) && seen.centre[2] >= 600, `${tag}: ${JSON.stringify(seen)}`);
    await composerEdges(other, tag);
    await shot(other, `wide-${width}-${who}-${funds ? "saldo" : "sin"}`);
    await other.context.close();
  }
  const page = await open({ ...size, search: "?tab=customers&i=7" });
  await page.waitForSelector(".cp .related, .cp .split.open");
  await wait(500);
  const paints = await page.evaluate(() => [".cp", ".cp .split-list", ".cp .main-nav"].map((one) => getComputedStyle(document.querySelector(one)).backgroundColor));
  report[`${width} surfaces`] = { paints, contrast: ratio(paints[0], paints[1]) };
  const radius = await page.$eval(".cp .split-list", (node) => parseFloat(getComputedStyle(node).borderTopLeftRadius));
  const apart = await boxes(page);
  expect(lum(paints[1]) >= lum(paints[0]) && paints[1] !== paints[0] && radius >= 24 && apart.centre[0] - apart.list[1] === 8, `${width}: blocks ${paints} radius ${radius}`);
  await page.click(".cp .rail-toggle").catch(() => null);
  await wait(400);
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector(".cp .main-nav");
  await wait(700);
  const rail = (await boxes(page)).rail[2];
  report[`${width} open rail`] = rail;
  expect(rail === 216 || width < 1280, `${width}: open rail not kept ${rail}`);
  await page.context.close();
}

async function contract(size) {
  const tag = `${size.width}x${size.height}`;
  for (const [payable, label] of [[true, "Seguir con el pago"], [false, "Tu pago se está confirmando"]]) {
    const page = await open({ ...size, search: "?tab=payments", topups: [{ id: 9, amount_cop: 20000, payable }] });
    await page.click(".cp .view-switch");
    await wait(300);
    await clickText(page, "dialog[open] button", "Créditos");
    await wait(700);
    const text = await page.$eval(".cp .panel-view", (node) => node.textContent);
    expect(text.includes(label) && (payable || !text.includes("Pagar con Wompi")), `${tag} top up ${payable}: ${text.slice(0, 160)}`);
    await shot(page, `${tag}-topup-${payable}`);
    await page.context.close();
  }
  const chat = await open({ ...size, search: "?tab=chat" });
  await wait(600);
  await clickText(chat, ".cp .chat-with button", "Inflinds");
  await wait(900);
  expect(Boolean(await chat.$(".cp .thread .card-doc")), `${tag}: attachment of the provider not shown`);
  expect(chat.sent.includes("POST /businesses/1/messages/read"), `${tag}: chat not marked read ${chat.sent}`);
  expect((await chat.$eval('.cp .main-nav [data-tab="chat"]', (node) => node.textContent)).includes("sin leer"), `${tag}: no unread count`);
  await shot(chat, `${tag}-provider-chat`);
  await chat.context.close();
  const bare = await open({ ...size, funds: false, search: "?tab=quotes" });
  await bare.click("#find-open");
  await wait(400);
  expect((await bare.$$(".cp .finder .talk")).length === 0, `${tag}: search without balance shows the conversation`);
  await bare.context.close();
}

const heads = (page) => page.evaluate(() => [".cp .split-list .view-head h2", ".cp .split-detail .record", ".cp .related h3"].map((one) => {
  const node = document.querySelector(one);
  if (!node || !node.getClientRects().length) return null;
  const box = node.getBoundingClientRect();
  return [Math.round(box.top + box.height / 2), getComputedStyle(node).fontSize];
}));

async function inventory(size, who) {
  const tag = `${size.width}x${size.height}-${who}`;
  const page = await open({ ...size, who, search: "?tab=inventory" });
  await page.waitForSelector(".cp .row-link.stocked");
  await wait(500);
  expect((await page.$$(".cp .internal")).length === (who === "owner" ? 1 : 0), `${tag}: internal switch for ${who}`);
  await shot(page, `${tag}-stock-list`);
  await page.evaluate(() => [...document.querySelectorAll(".cp .row-link.stocked")][0].click());
  await page.waitForSelector(".cp .stock-form input");
  await wait(500);
  await shot(page, `${tag}-stock-record`);
  await page.type(".cp .stock-form input", "99");
  await clickText(page, ".cp .stock-form button", "Salió");
  expect((await page.$eval(".cp .stock-form .error", (node) => node.textContent)).includes("No hay tantas"), `${tag}: refusal not said`);
  expect((await page.$eval(".cp .stock-form input", (node) => node.value)) === "99", `${tag}: typed text erased`);
  await page.$eval(".cp .stock-form input", (node) => node.select());
  await page.type(".cp .stock-form input", "2");
  const before = page.sent.length;
  await page.evaluate(() => {
    const out = [...document.querySelectorAll(".cp .stock-form button")].find((node) => node.textContent === "Salió");
    out.click();
    out.click();
  });
  await wait(700);
  expect(page.sent.length - before === 1, `${tag}: double tap sent ${page.sent.length - before}`);
  expect((await page.$eval(".cp .on-hand b", (node) => node.textContent)) === "10", `${tag}: stock after out`);
  await shot(page, `${tag}-stock-out`);
  await clickText(page, ".cp .stock-form button", "Corregir");
  await page.type(".cp .stock-form input", "8");
  await clickText(page, ".cp .stock-form button", "Guardar corrección");
  expect((await page.$eval(".cp .stock-form .error", (node) => node.textContent)).includes("por qué"), `${tag}: reason not required`);
  await page.evaluate(() => document.querySelectorAll(".cp .stock-form input")[1].focus());
  await page.keyboard.type("Conteo");
  await shot(page, `${tag}-stock-correct`);
  await clickText(page, ".cp .stock-form button", "Guardar corrección");
  await wait(500);
  expect((await page.$eval(".cp .on-hand b", (node) => node.textContent)) === "8", `${tag}: stock after correction`);
  if (size.width >= 768) {
    if (!(await boxes(page)).related) await page.click(".cp .split-detail .to-right");
    await wait(400);
    const moved = await page.$eval(".cp .related", (node) => node.textContent);
    expect(moved.includes("Conteo") && moved.includes("Ana Prueba"), `${tag}: movements ${moved}`);
    await shot(page, `${tag}-stock-moves`);
  }
  await page.context.close();
  const none = await open({ ...size, who: "member", search: "?tab=inventory", only: ["customers"] });
  await wait(900);
  expect((await none.$$(".cp .stocked")).length === 0 && !(await none.evaluate(() => document.body.textContent.includes("Uso interno"))), `${tag}: member without permission sees inventory`);
  await none.context.close();
}

async function pending(size) {
  const tag = `${size.width}x${size.height}`;
  const chat = await open({ ...size, search: "?tab=chat" });
  await wait(700);
  await chat.focus(".cp .dock textarea");
  await wait(300);
  await chat.click('.cp .dock .mode input[value="search"]');
  await wait(600);
  expect((await chat.$eval('.cp .main-nav [aria-current="page"]', (node) => node.textContent)).includes("Chat"), `${tag}: search from Chat left Chat`);
  expect((await chat.$$eval(".cp .finder.open textarea", (nodes) => nodes.map((node) => node.placeholder))).join() === "Escribe lo que buscas", `${tag}: search field not shown from Chat`);
  await shot(chat, `${tag}-chat-search`);
  await chat.context.close();

  const clash = await open({ ...size, search: "?tab=payments", reply: (method, path) => (method === "POST" && path === "/businesses/1/credits/topups" ? [409, { code: "payment_in_progress", message: "Ya hay un pago en curso." }] : null) });
  await clash.click(".cp .view-switch");
  await wait(300);
  await clickText(clash, "dialog[open] button", "Créditos");
  await wait(600);
  await shot(clash, `${tag}-credits-amounts`);
  await clickText(clash, ".cp .form button", "Pagar con Wompi");
  await wait(600);
  expect((await clash.$eval(".cp .panel-view", (node) => node.textContent)).includes("Tu pago se está confirmando"), `${tag}: 409 not shown`);
  await clash.context.close();

  const keys = [];
  const terms = { credits: 2, max_file_bytes: 5000000, required: ["document_number", "recipient_name", "achievement_name", "issued_at"] };
  const paper = await open({
    ...size,
    search: "?tab=certificates&i=new",
    reply: (method, path, body) => {
      if (path !== "/businesses/1/certificates") return null;
      if (method === "GET") return [200, { data: [], counts: {}, total: 0, can: { create: true, upload: false, edit: true }, issuing: terms }];
      keys.push(body?.client_request_id);
      return [503, { code: "charge_not_recorded", message: "No pudimos registrar el cobro. Inténtalo de nuevo." }];
    },
  });
  await wait(900);
  const fields = await paper.$$(".cp .panel-view form input:not([type=radio]):not([type=file]):not([type=date])");
  for (const field of fields) await field.type("Dato de prueba");
  const emit = () => paper.evaluate(() => [...document.querySelectorAll(".cp .panel-view button")].find((node) => node.textContent === "Emitir certificado")?.click() ?? null);
  for (let step = 0; step < 2; step += 1) {
    await paper.evaluate(() => document.querySelector(".cp .panel-view form")?.requestSubmit());
    await wait(500);
  }
  const cost = await paper.evaluate(() => document.body.textContent.includes("gasta 2 créditos"));
  for (let again = 0; again < 2; again += 1) {
    await emit();
    await wait(800);
  }
  const kept = await paper.$eval(".cp .panel-view", (node) => node.textContent.split("Dato de prueba").length - 1);
  expect(cost, `${tag}: certificate cost not said`);
  expect(keys.length === 2 && Boolean(keys[0]) && keys[0] === keys[1], `${tag}: request id ${keys}`);
  expect(kept === fields.length && kept > 0, `${tag}: certificate text lost ${kept}/${fields.length}`);
  await shot(paper, `${tag}-certificate-503`);
  await paper.context.close();

  const uploads = [];
  const thread = await open({
    ...size,
    search: "?tab=chat",
    reply: (method, path, body, incoming) => {
      if (path === "/businesses/1/messages/attachments/3") {
        uploads.push("opened");
        incoming.respond({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/pdf", body: "%PDF-1.4" });
        return "done";
      }
      if (method === "POST" && path === "/businesses/1/messages") {
        uploads.push(incoming.headers()["content-type"] ?? "");
        return [201, { messages: [] }];
      }
      return null;
    },
  });
  await wait(600);
  await clickText(thread, ".cp .chat-with button", "Inflinds");
  await wait(900);
  await thread.evaluate(() => document.querySelector(".cp .thread .card-doc").click());
  await wait(700);
  expect(uploads.includes("opened"), `${tag}: attachment not requested`);
  await thread.click(".cp .dock-row>.plus");
  await wait(300);
  await thread.keyboard.press("Escape");
  await wait(300);
  const input = await thread.$(".cp .dock-row>input[data-attach]");
  const sample = join(out, "sample.txt");
  writeFileSync(sample, "archivo de prueba");
  await input?.uploadFile(sample);
  await wait(500);
  await thread.type("#msg", "Va el archivo");
  report[`${tag} held`] = await thread.$eval(".cp .dock", (node) => node.textContent);
  await thread.click('.cp .composer [aria-label="Enviar"]');
  await wait(900);
  expect(uploads.some((type) => type.startsWith("multipart/form-data")), `${tag}: file not sent ${uploads}`);
  await thread.context.close();

  for (const search of ["?tab=today", "?tab=quotes", "?tab=chat", "?tab=inventory"]) {
    const page = await open({ ...size, search });
    await wait(600);
    const scroll = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const gap = await page.evaluate(() => {
      const first = document.querySelector(".cp .chat-with button, .cp .view-head h2, .cp .panel-view h2");
      if (!first) return null;
      const range = document.createRange();
      range.selectNodeContents(first.firstChild);
      const box = range.getBoundingClientRect();
      return Math.round(box.top + box.height / 2 - document.querySelector(".cp .top").getBoundingClientRect().bottom);
    });
    report[`${tag} ${search} gap`] = { gap, scroll };
    const excepted = size.width === 320 && ["?tab=today", "?tab=chat", "?tab=inventory"].includes(search);
    expect(scroll <= 0 || excepted, `${tag} ${search}: page scrolls ${scroll}`);
    await page.context.close();
  }
}

async function talk(size, search, screen) {
  const page = await open({ ...size, search });
  await page.waitForSelector(".cp .split.open");
  await wait(600);
  await page.click("#find-open");
  await page.type("#find", "Qué más hay");
  await page.click('.cp .finder [aria-label="Enviar"]');
  await wait(1200);
  await shot(page, `${size.width}-talk-${screen}`);
  limits(`${size.width} talk ${screen}`, report[`${size.width}-talk-${screen}`]);
  await page.context.close();
}

async function entries(size) {
  const tag = `${size.width} entries`;
  const start = async () => {
    const page = await open({ ...size, search: "?tab=customers&i=7", reply: (method, path) => (method === "PATCH" ? [200, {}] : null) });
    await page.waitForSelector(".cp .split.open");
    await wait(600);
    await page.click("#find-open");
    await page.type("#find", "Hola");
    await page.click('.cp .finder [aria-label="Enviar"]');
    await wait(1200);
    return page;
  };
  const pickFrom = async (page, menu, text) => {
    await page.click(`.cp [aria-label="${menu}"]`).catch(() => { throw new Error(`cannot click ${menu} before ${text}`); });
    await wait(300);
    await clickText(page, "dialog[open] button", text);
    await wait(500);
  };
  const first = await start();
  await first.click(".cp .stage-fact");
  await wait(300);
  await clickText(first, "dialog[open] button", "En conversación");
  await wait(500);
  expect(first.sent.includes("PATCH /businesses/1/customers/7"), `${tag}: stage not sent ${first.sent}`);
  await first.type("#find", "algo");
  await pickFrom(first, "Más de este mensaje", "Borrar");
  expect((await first.$eval("#find", (node) => node.value)) === "", `${tag}: not erased`);
  await pickFrom(first, "Más del cliente", "Editar");
  expect(Boolean(await first.$(".cp .split-detail form")), `${tag}: edit not opened`);
  await first.context.close();
  const fourth = await start();
  await pickFrom(fourth, "Más de este mensaje", "Ir al chat");
  expect((await fourth.$eval('.cp .main-nav [aria-current="page"]', (node) => node.textContent)).includes("Chat"), `${tag}: chat not opened`);
  await fourth.context.close();
  const second = await start();
  await second.type("#find", "Un pedido");
  await pickFrom(second, "Más de este mensaje", "Pedirlo a");
  expect((await second.evaluate(() => location.search)).includes("tab=requests"), `${tag}: request not opened`);
  await second.context.close();
  const third = await start();
  await clickText(third, ".cp .split-detail button", "Hacer cotización");
  await wait(500);
  expect((await third.evaluate(() => location.search)).includes("tab=quotes"), `${tag}: quote not opened`);
  await third.context.close();
}

async function editMenu(page, size) {
  if (size.width >= 768) {
    await page.click('.cp [data-group="edit"]');
    await wait(200);
    return ".cp .fly-panel";
  }
  await page.click('.cp [aria-label="Abrir menú"]');
  await clickText(page, "dialog[open] button", "Editar menú");
  return "dialog[open]";
}

const spacing = (page) => page.evaluate(() => {
  const box = (selector) => {
    const node = document.querySelector(selector);
    if (!node || !node.getClientRects().length || getComputedStyle(node).display === "none") return null;
    return node.getBoundingClientRect();
  };
  const rail = box(".cp .main-nav");
  const list = box(".cp .split-list");
  const right = box(".cp .related");
  const detail = document.querySelector(".cp .split-detail");
  const inner = [...detail.querySelectorAll(":scope > :not(.related), :scope > :not(.related) *")].filter((node) => node.getClientRects().length && node.getBoundingClientRect().width > 1).map((node) => node.getBoundingClientRect());
  const left = Math.min(...inner.map((one) => one.left));
  const far = Math.max(...inner.map((one) => one.right));
  const round = Math.round;
  return {
    burger: Boolean(box(".cp .burger")),
    rail: round(rail.width),
    list: list && { x: round(list.left), width: round(list.width), bottomGap: round(innerHeight - list.bottom), radius: parseFloat(getComputedStyle(document.querySelector(".cp .split-list")).borderTopLeftRadius) },
    right: right && { width: round(right.width), edge: round(innerWidth - right.right) },
    airLeft: list ? round(left - list.right) : null,
    airRight: right ? round(right.left - far) : null,
    heads: [".cp .split-list .view-head", ".cp .split-detail .record-head", ".cp .related .aside-head"].map((one) => box(one)).map((one) => one && [round(one.top), round(one.height)]),
  };
});

async function rail(size) {
  const { width } = size;
  const page = await open({ ...size, search: "?tab=customers&i=7", full: true });
  await page.waitForSelector(".cp .split.open");
  await wait(700);
  if (!(await boxes(page)).related) await page.click(".cp .split-detail .to-right");
  await page.mouse.move(width / 2, 300);
  await wait(400);
  if (!(await boxes(page)).list) {
    await page.click(".cp .related .aside-head button");
    await wait(400);
  }
  await page.click(".cp .split-list .pin");
  await wait(400);
  if (!(await boxes(page)).related) await page.click(".cp .split-detail .to-right");
  await page.evaluate(() => document.activeElement?.blur());
  await page.mouse.move(width / 2, 400);
  await wait(500);
  const seen = await spacing(page);
  report[`${width} spacing`] = seen;
  expect(!seen.burger && seen.rail === 64, `${width}: rail ${seen.rail} burger ${seen.burger}`);
  expect(seen.list && seen.right && seen.list.width === seen.right.width && seen.list.x === 64, `${width}: sides ${JSON.stringify(seen)}`);
  expect(seen.right.edge === 12 && seen.list.bottomGap === 12 && seen.list.radius >= 24, `${width}: edges ${JSON.stringify(seen)}`);
  expect(seen.airLeft >= 24 && (width < 1280 || seen.airRight >= 24), `${width}: air ${seen.airLeft} ${seen.airRight}`);
  expect(seen.heads.every((one, at) => one && (at === 0 || one[1] === 56) && one[0] === seen.heads[0][0]), `${width}: heads ${JSON.stringify(seen.heads)}`);
  await shot(page, `rail-${width}-blocks`);
  const before = await boxes(page);
  await page.hover('.cp [data-group="sell"]');
  await wait(300);
  expect(Boolean(await page.$(".cp .fly-panel")), `${width}: group does not open on hover`);
  expect(JSON.stringify(await boxes(page)) === JSON.stringify(before), `${width}: content moved`);
  await shot(page, `rail-${width}-second`);
  await page.mouse.move(width / 2, 400);
  await wait(400);
  expect(!(await page.$(".cp .fly-panel")), `${width}: group does not close on leaving`);
  await page.focus('.cp [data-group="account"]');
  await wait(200);
  expect((await page.$$(".cp .fly-panel")).length === 1, `${width}: account does not open on focus`);
  await shot(page, `rail-${width}-account`);
  await page.keyboard.press("Escape");
  await wait(200);
  expect(!(await page.$(".cp .fly-panel")), `${width}: Escape does not close`);
  await page.evaluate(() => document.activeElement?.blur());
  await page.hover(".cp .rail-toggle");
  await wait(200);
  await shot(page, `rail-${width}-mark`);
  await page.click(".cp .rail-toggle");
  await wait(500);
  const wide = (await boxes(page)).rail[2];
  report[`${width} expanded`] = wide;
  if (wide === 216) {
    await page.reload({ waitUntil: "networkidle0" });
    await page.waitForSelector(".cp .split.open");
    await wait(600);
    expect((await boxes(page)).rail[2] === 216, `${width}: expanded not remembered`);
    await shot(page, `rail-${width}-expanded`);
  } else expect(width < 1440, `${width}: rail does not expand`);
  await page.context.close();
}

async function menuPin(size) {
  const page = await open({ ...size, search: "" });
  const inside = await editMenu(page, size);
  await clickText(page, `${inside} label`, "Fijar lista de Clientes");
  await page.keyboard.press("Escape");
  await page.goto(`${SITE}/account/?tab=customers&i=7`, { waitUntil: "networkidle0" });
  await page.waitForSelector(".cp .split-list .pin");
  expect((await page.$eval(".cp .split-list .pin", (node) => node.getAttribute("aria-pressed"))) === "true", `${size.width}: menu pin not applied`);
  await page.context.close();
}

async function aligned(size) {
  const page = await open({ ...size, search: "?tab=customers&i=7", full: true });
  await page.waitForSelector(".cp .split.open");
  await wait(600);
  await page.click(".cp .split-list .pin");
  await wait(500);
  if (!(await boxes(page)).related) await page.click(".cp .split-detail .to-right");
  await wait(500);
  const rows = (await heads(page)).filter(Boolean);
  report[`${size.width} heads`] = rows;
  expect(rows.length === 3 && Math.max(...rows.map((row) => row[0])) - Math.min(...rows.map((row) => row[0])) <= 3, `${size.width}: heads ${JSON.stringify(rows)}`);
  const names = await page.$$eval(".cp .split-list .row-link", (nodes) => nodes.slice(0, 4).map((node) => ({ height: Math.round(node.getBoundingClientRect().height), width: node.querySelector("b").clientWidth, over: node.querySelector("b").scrollWidth - node.querySelector("b").clientWidth })));
  report[`${size.width} rows`] = names;
  expect(names.length === 4 && names.every((row) => row.height <= 76 && row.width > 100) && names[0].over <= 0 && names[1].over <= 0, `${size.width}: rows ${JSON.stringify(names)}`);
  await shot(page, `${size.width}-heads`);
  await page.context.close();
}

const LEAD_FIELDS = { channel: "web", service: "Trabajo de prueba", place: "Centro", measurements: "Ancho 2,00 m", message: "Texto de prueba", attachments_count: 2 };
const NOTICES = {
  low: { state: "low", title: "Te quedan pocos créditos", body: "Recarga para no quedarte sin saldo." },
  empty: { state: "empty", title: "Se acabaron tus créditos", body: "Recarga para seguir usando la IA." },
  recharge_failed: { state: "recharge_failed", title: "No se pudo hacer la recarga automática", body: "Revisa la tarjeta o recarga a mano." },
};

const noticed = (state) => (method, path) => (method === "GET" && path === "/businesses/1/today" ? [200, { items: [], total: 0, up_to_date: true, balance_notice: NOTICES[state] }] : null);

function marks() {
  const box = (node) => node.getBoundingClientRect();
  const seen = (node) => node && box(node).width > 1 && box(node).height > 1;
  const current = [...document.querySelectorAll(".cp .main-nav [aria-current]")].filter((node) => seen(node) && !node.closest(".fly-panel"));
  return current.map((node) => node.getAttribute("data-tab") ?? node.getAttribute("data-group") ?? node.getAttribute("data-rail"));
}

function blocks() {
  const rect = (one) => {
    const node = document.querySelector(one);
    if (!node || node.getBoundingClientRect().width < 2) return null;
    return node.getBoundingClientRect();
  };
  const textLeft = (node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    return range.getBoundingClientRect().left;
  };
  const read = (block, name, row) => {
    const outer = rect(block);
    if (!outer) return null;
    const title = document.querySelector(name);
    const line = document.querySelector(row);
    return { name: title ? Math.round(textLeft(title) - outer.left) : null, row: line ? Math.round(line.getBoundingClientRect().left - outer.left) : null, rowRight: line ? Math.round(outer.right - line.getBoundingClientRect().right) : null, text: line ? Math.round(textLeft(line.querySelector("b")) - outer.left) : null };
  };
  const middle = (one) => {
    const node = rect(one);
    return node ? Math.round(node.top + node.height / 2) : null;
  };
  return {
    list: read(".cp .split-list", ".cp .split-list .view-head h2", ".cp .split-list .row-link"),
    right: read(".cp .related", ".cp .related .aside-head h3", ".cp .related .row-link"),
    crosses: [middle(".cp .split-detail>.split-back"), middle(".cp .related .aside-head button")],
  };
}

async function active(size) {
  const { width } = size;
  for (const [search, wanted] of [["", "home"], ["?tab=today", "today"], ["?tab=customers&i=7", "sell"], ["?tab=quotes", "sell"], ["?tab=inventory", "run"], ["?tab=payments", "service"], ["?account=team", "account"]]) {
    const page = await open({ ...size, search });
    await wait(400);
    const found = await page.evaluate(marks);
    const expected = width >= 768 ? [wanted] : ["home", "today"].includes(wanted) ? [wanted] : [];
    report[`${width} active ${search || "home"}`] = found;
    expect(JSON.stringify(found) === JSON.stringify(expected), `${width} ${search}: marked ${found} instead of ${expected}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} ${search}: horizontal overflow`);
    await page.context.close();
  }
}

async function record(size) {
  const { width } = size;
  const page = await open({ ...size, search: "?tab=customers&i=7", full: true, reply: (method, path) => (method === "GET" && path === "/businesses/1/customers/7" ? [200, { ...PEOPLE[1], id: 7, form_data: LEAD_FIELDS, custom_fields: { invented_field: "Dato de prueba" }, stages: [{ id: 1, name: "Nuevo" }, { id: 2, name: "En conversación" }], can }] : null) });
  await page.waitForSelector(".cp .facts");
  await wait(600);
  const terms = await page.$$eval(".cp .facts dt", (nodes) => nodes.map((node) => node.textContent));
  for (const term of ["Tipo de trabajo", "Barrio o municipio", "Medidas", "Descripción", "Archivos adjuntos", "Invented field"]) expect(terms.includes(term), `${width} record: missing ${term} in ${terms}`);
  expect(!terms.includes("Channel"), `${width} record: tracking key shown`);
  await shot(page, `record-${width}`);
  if (width >= 768) {
    await page.click('.cp [aria-label="Más del cliente"]');
    await wait(300);
    await clickText(page, "dialog[open] button", "Editar");
    await wait(500);
    expect(Boolean(await page.$(".cp .work-form")), `${width}: edit not reachable`);
  }
  await page.context.close();
}

async function expanding(size) {
  const { width } = size;
  const page = await open({ ...size, search: "?tab=customers&i=7", full: true });
  await page.waitForSelector(".cp .split.open");
  await wait(700);
  await page.click(".cp .split-list .pin");
  await wait(400);
  if (!(await boxes(page)).related) await page.click(".cp .split-detail .to-right");
  await wait(500);
  const before = await boxes(page);
  const spaced = await page.evaluate(blocks);
  report[`${width} blocks`] = spaced;
  for (const side of [spaced.list, spaced.right]) expect(side && side.name === 20 && side.row === 12 && side.rowRight === 12 && side.text === 20, `${width}: block spacing ${JSON.stringify(spaced)}`);
  expect(spaced.crosses[0] !== null && Math.abs(spaced.crosses[0] - spaced.crosses[1]) <= 1, `${width}: crosses ${spaced.crosses}`);
  report[`${width} loose`] = await page.evaluate(measure);
  await shot(page, `three-${width}`);
  expect(!(await page.$eval(".cp .rail-toggle", (node) => node.disabled)), `${width}: expand disabled`);
  await page.click(".cp .rail-toggle");
  await wait(600);
  const opened = await boxes(page);
  report[`${width} opened`] = opened;
  expect(opened.rail[2] === 216, `${width}: did not expand ${opened.rail}`);
  expect(Boolean(opened.related), `${width}: right lost on expanding`);
  if (width <= 1280) expect(!opened.list, `${width}: list not stowed`);
  await shot(page, `expanded-${width}`);
  await page.click(".cp .rail-toggle");
  await wait(600);
  const after = await boxes(page);
  expect(Boolean(after.list) === Boolean(before.list) && Boolean(after.related), `${width}: list did not come back`);
  expect((await page.$eval(".cp .split-list .pin", (node) => node.getAttribute("aria-pressed"))) === "true", `${width}: pin lost`);
  await page.hover('.cp [data-group="sell"]');
  await wait(300);
  await shot(page, `second-${width}`);
  await page.context.close();
}

async function stocked(size) {
  const { width } = size;
  const page = await open({ ...size, search: "?tab=inventory&i=1" });
  await page.waitForSelector(".cp .record-head");
  await wait(600);
  const fill = async () =>
    page.evaluate(() => {
      const row = document.querySelector(".cp .split-list .row-link[aria-current]");
      if (!row || row.getBoundingClientRect().width < 2) return null;
      const card = row.closest(".cards").getBoundingClientRect();
      return [Math.round(row.getBoundingClientRect().left - card.left), Math.round(card.right - row.getBoundingClientRect().right)];
    });
  if (width >= 768) {
    const listed = () => page.$eval(".cp .split-list", (node) => node.getBoundingClientRect().width > 100);
    let gaps = await fill();
    if (!(await listed())) {
      await page.click(".cp .split-detail>.split-back");
      await wait(500);
      gaps = await fill();
    }
    expect(await listed(), `${width} inventory: list did not come back with the X`);
    expect(width < 1024 || (gaps && Math.max(...gaps) <= 1), `${width} inventory: highlighted row gaps ${gaps}`);
    expect(!(await page.$('.cp [aria-controls="split-list"]')), `${width} inventory: list button`);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} inventory: horizontal overflow`);
  await shot(page, `stock-${width}`);
  await page.context.close();
}

async function notice(size, state) {
  const { width } = size;
  const funds = state === "low";
  const page = await open({ ...size, search: "?tab=today", funds, reply: noticed(state) });
  await page.waitForSelector(".cp .notices");
  await wait(500);
  const seen = await page.evaluate(() => {
    const node = document.querySelector(".cp .notices");
    const paint = getComputedStyle(node.querySelector("b")).color;
    return { count: document.querySelectorAll(".cp .notices").length, paint, ink: getComputedStyle(document.querySelector(".cp")).color, text: node.textContent, done: document.body.textContent.includes("Todo al día"), refill: [...document.querySelectorAll(".cp button")].filter((button) => button.textContent === "Recargar" && button.getBoundingClientRect().width > 1).length };
  });
  report[`${width} notice ${state}`] = seen;
  expect(seen.count === 1 && seen.text.includes(NOTICES[state].title) && seen.text.includes(NOTICES[state].body), `${width} ${state}: strip ${seen.text}`);
  expect((seen.paint !== seen.ink) === (state === "recharge_failed"), `${width} ${state}: red ${seen.paint}`);
  expect(!seen.done && seen.refill === 1, `${width} ${state}: done ${seen.done} refill ${seen.refill}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} ${state}: horizontal overflow`);
  await shot(page, `notice-${width}-${state}`);
  await page.click(".cp .notices .link");
  await wait(900);
  expect(await page.evaluate(() => new URLSearchParams(location.search).get("tab") === "payments"), `${width} ${state}: recharge does not lead to payments`);
  await page.context.close();
}

async function stacked(size) {
  const { width } = size;
  const page = await open({ ...size, search: "?access=sample", reply: noticed("low") });
  await wait(1200);
  const count = await page.$$eval(".cp .notices", (nodes) => nodes.length);
  const more = await page.$(".cp .notices-more");
  report[`${width} stacked`] = { count, more: Boolean(more), text: await page.$$eval(".cp .notices", (nodes) => nodes.map((node) => node.textContent)) };
  expect(count === 1 && Boolean(more), `${width}: stacked ${count} ${Boolean(more)}`);
  if (more) {
    await more.click();
    await wait(400);
    expect((await page.$$(".cp dialog[open] .notices-list li")).length === 2, `${width}: list of notices`);
    await shot(page, `notice-${width}-more`);
    await page.keyboard.press("Escape");
    await wait(300);
    expect(await page.evaluate(() => document.activeElement?.classList.contains("notices-more")), `${width}: focus not back on +N`);
  }
  await page.context.close();
}

async function edgesOfUse(size) {
  const { width } = size;
  const phone = width < 768;
  const reader = await open({ ...size, search: "?tab=inventory", reply: (method, path) => (method === "GET" && path === "/businesses/1/inventory" ? [200, { data: [{ ...ITEMS[0], low: false }], total: 1, current_page: 1, last_page: 1, low_count: 0, internal_only: false, can: { create: false, edit: false }, reason: null }] : null), who: "member" });
  await reader.waitForSelector(".cp .row-link");
  await reader.evaluate(() => document.querySelector(".cp .split-list .row-link")?.click());
  await wait(600);
  expect(!(await reader.$(".cp .stock-form")), `${width}: read only member can record`);
  await reader.context.close();

  const empty = await open({ ...size, search: "?tab=inventory", reply: (method, path) => (method === "GET" && path === "/businesses/1/inventory" ? [200, { data: [], total: 0, current_page: 1, last_page: 1, low_count: 0, internal_only: false, can: { create: true, edit: true }, reason: null }] : null) });
  await wait(600);
  expect(await empty.evaluate(() => document.body.textContent.includes("Todavía no hay productos para contar")), `${width}: empty inventory text`);
  await shot(empty, `empty-${width}`);
  await empty.context.close();

  const far = await open({ ...size, search: "?tab=inventory&i=4", reply: (method, path, body, incoming) => {
    if (method !== "GET" || path !== "/businesses/1/inventory") return null;
    const second = new URL(incoming.url()).searchParams.get("page") === "2";
    return [200, { data: [{ ...ITEMS[second ? 3 : 0], low: false }], total: 2, current_page: second ? 2 : 1, last_page: 2, low_count: 0, internal_only: false, can: { create: true, edit: true }, reason: null }];
  } });
  await wait(1200);
  expect((await far.$$eval(".cp .record-head h2", (nodes) => nodes.map((node) => node.textContent))).includes("Bolso de prueba"), `${width}: product beyond the first page`);
  await far.context.close();

  const many = await open({ ...size, search: "", reply: (method, path) => (method === "GET" && path === "/me" ? [200, { user: { name: "Ana Prueba", email: "ana@example.test" }, partner: { name: "Inflinds" }, businesses: [{ site_id: 1, name: "Negocio de ejemplo", role: "owner" }, { site_id: 2, name: "Segundo negocio", role: "owner" }] }] : null) });
  await wait(700);
  if (width < 768) await many.click('.cp [aria-label="Abrir menú"]');
  else await many.click('.cp [data-group="account"]');
  await wait(400);
  const options = await many.$$eval(".cp .business select", (nodes) => nodes.filter((node) => node.getBoundingClientRect().width > 1).map((node) => node.options.length));
  expect(options.length === 1 && options[0] === 2, `${width}: business picker ${options}`);
  await shot(many, `businesses-${width}`);
  await many.context.close();

  const person = await open({ ...size, search: "?tab=customers&i=7", reply: (method, path) => (method === "GET" && path === "/businesses/1/customers/7" ? [200, { ...PEOPLE[1], id: 7, stages: [], can }] : method === "POST" && path === "/businesses/1/customers/7/attended" ? [200, {}] : null) });
  await person.waitForSelector(".cp .facts");
  await wait(600);
  if (width >= 1024) {
    await person.click("#find-open");
    await person.type("#find", "Qué más hay de este cliente");
    await person.click('.cp .finder [aria-label="Enviar"]');
    await wait(1200);
    await person.click('.cp [aria-label="Más del cliente"]');
    await wait(300);
  }
  const shownLinks = () => person.$$eval(".cp a[href^='tel:'], .cp a[href*='wa.me']", (nodes) => nodes.filter((node) => node.getBoundingClientRect().width > 1).map((node) => node.getAttribute("href")));
  if (width < 768) {
    await clickText(person, ".cp button", "Contactar");
    await wait(300);
  }
  const links = await shownLinks();
  expect(links.includes("tel:3000000000") && links.includes("https://wa.me/573000000000"), `${width}: call and WhatsApp ${links}`);
  if (width < 768) {
    await person.keyboard.press("Escape");
    await wait(300);
  }
  if (width < 1024) {
    await person.click('.cp [aria-label="Más del cliente"]');
    await wait(300);
  }
  await clickText(person, "dialog[open] button", "Marcar como atendido");
  await wait(600);
  expect(person.sent.includes("POST /businesses/1/customers/7/attended"), `${width}: attended not sent ${person.sent}`);
  await person.context.close();
}

async function touched(size) {
  const page = await open({ ...size, search: "" });
  await page.setViewport({ ...size, deviceScaleFactor: 1, hasTouch: true, isMobile: false });
  await wait(500);
  const address = await page.evaluate(() => location.search);
  await page.tap('.cp [data-group="sell"]');
  await wait(600);
  expect((await page.$$(".cp .fly-panel")).length === 1, `${size.width} touch: group does not open`);
  expect((await page.evaluate(() => location.search)) === address, `${size.width} touch: tap navigated`);
  await shot(page, `touch-${size.width}`);
  await page.tap('.cp [data-fly="customers"]');
  await wait(700);
  expect(await page.evaluate(() => location.search.includes("tab=customers")), `${size.width} touch: part does not open`);
  expect(!(await page.$(".cp .fly-panel")), `${size.width} touch: panel stays open`);
  await page.context.close();
}

const crcOf = (bytes) => {
  let value = ~0;
  for (const byte of bytes) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit += 1) value = (value >>> 1) ^ (0xedb88320 & -(value & 1));
  }
  return ~value >>> 0;
};

function gradient(from, to) {
  const width = 640;
  const height = 480;
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const sized = Buffer.alloc(4);
    sized.writeUInt32BE(data.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crcOf(body));
    return Buffer.concat([sized, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const rows = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const mix = (x / width + y / height) / 2;
      rows.set(from.map((value, at) => Math.round(value + (to[at] - value) * mix)), y * (width * 3 + 1) + 1 + x * 3);
    }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

const PHOTOS = [[[214, 160, 90], [90, 60, 140]], [[60, 120, 170], [220, 220, 200]], [[150, 90, 70], [40, 40, 60]]].map(([from, to]) => gradient(from, to));
const STAGES = [{ id: 1, name: "Nuevo" }, { id: 2, name: "En conversación" }];
const CAPTURED = { ...PEOPLE[0], attended: false, attended_at: null, stages: STAGES, can, form_data: { service: "Trabajo de prueba", place: "Centro", whatsapp: "+573000000001", phone_is_whatsapp: "false", attachments_count: 3 }, photos: [1, 2, 3].map((id) => ({ id, name: `foto-${id}.png` })) };

const photoReply = (method, path, sent, incoming) => {
  if (method === "GET" && path === "/businesses/1/customers/7") return [200, CAPTURED];
  const hit = path.match(/customers\/7\/photos\/(\d)$/);
  if (!hit) return null;
  incoming.respond({ status: 200, headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-type" }, contentType: "image/png", body: PHOTOS[Number(hit[1]) - 1] });
  return "done";
};

async function clientRecord(size, theme) {
  const tag = `client-${theme}-${size.width}x${size.height}`;
  const desk = size.width >= 768;
  const page = await open({ ...size, search: "?tab=customers&i=7", full: true, reply: photoReply });
  await page.waitForSelector(".cp .form-photos img");
  await wait(600);
  await shot(page, tag);
  const data = report[tag];
  if (!desk) expect(data.loose <= 9, `${tag}: ${data.loose} controls`);
  expect(data.filled === 1, `${tag}: ${data.filled} filled`);
  const seen = await page.evaluate(() => {
    const shown = (selector) => {
      const node = document.querySelector(selector);
      return Boolean(node) && node.getBoundingClientRect().width > 1;
    };
    return {
      primary: [...document.querySelectorAll(".cp .split-detail .act")].map((node) => node.textContent),
      stage: shown(".cp .stage-fact"),
      burger: shown(".cp .burger"),
      rail: Math.round(document.querySelector(".cp .main-nav").getBoundingClientRect().width),
      groups: [...document.querySelectorAll(".cp [data-group]")].filter((node) => node.getBoundingClientRect().width > 1).map((node) => node.dataset.group),
      list: shown(".cp .split-list"),
      terms: [...document.querySelectorAll(".cp .facts dt")].map((node) => node.textContent),
    };
  });
  report[`${tag} seen`] = seen;
  expect(seen.primary.join() === "Hacer cotización" && seen.stage, `${tag}: daily actions ${JSON.stringify(seen)}`);
  expect(seen.terms.includes("Otro WhatsApp") && !seen.terms.includes("Phone is whatsapp"), `${tag}: terms ${seen.terms}`);
  if (desk) expect(!seen.burger && seen.groups.includes("account"), `${tag}: burger ${seen.burger} groups ${seen.groups}`);
  if (size.width >= 768 && size.width < 1024) expect(seen.rail <= 72 && !seen.list, `${tag}: rail ${seen.rail} list ${seen.list}`);

  if (!desk) {
    await page.$eval(".cp .form-photos", (node) => node.scrollIntoView({ block: "center" }));
    await wait(200);
    await shot(page, `${tag}-thumbs`);
  }
  await page.focus(".cp .form-photos button");
  await page.keyboard.press("Enter");
  await page.waitForSelector("dialog.viewer[open] img");
  await page.keyboard.press("ArrowRight");
  await wait(200);
  expect(await page.$eval("dialog.viewer p", (node) => node.textContent.trim() === "2 de 3"), `${tag}: arrows`);
  await shot(page, `${tag}-photo`);
  await page.keyboard.press("Escape");
  await wait(300);
  expect(await page.evaluate(() => !document.querySelector("dialog.viewer") && Boolean(document.activeElement?.closest(".form-photos"))), `${tag}: escape or focus`);

  await page.focus(".cp .stage-fact");
  await page.keyboard.press("Enter");
  await page.waitForSelector("dialog[open] .choose");
  await shot(page, `${tag}-stage`);
  await clickText(page, "dialog[open] button", "En conversación");
  expect(page.sent.includes("PATCH /businesses/1/customers/7"), `${tag}: stage not sent`);

  await page.click('.cp [aria-label="Más del cliente"]');
  await wait(300);
  const menu = await page.$$eval("dialog[open] .choose button, dialog[open] .choose a", (nodes) => nodes.map((node) => node.textContent));
  expect(menu.join() === "Marcar como atendido,Editar", `${tag}: menu ${menu}`);
  await page.keyboard.press("Escape");
  await wait(300);

  if (desk && !seen.list) {
    const current = await page.evaluate(() => {
      const node = [...document.querySelectorAll('.cp .main-nav [aria-current]')].find((one) => one.getBoundingClientRect().width > 1);
      node?.setAttribute("data-saved", "");
      return Boolean(node);
    });
    expect(current, `${tag}: no current access`);
    const frameOf = () => page.$eval(".cp .split-detail", (node) => JSON.stringify(node.getBoundingClientRect()));
    await page.mouse.move(size.width / 2, 300);
    await wait(300);
    const before = await frameOf();
    await page.hover(".cp [data-saved]");
    await wait(400);
    expect(Boolean(await page.$(".cp[data-peek]")) && (await page.$eval(".cp .split-list", (node) => node.getBoundingClientRect().width)) >= 200, `${tag}: saved list does not come out`);
    expect((await frameOf()) === before, `${tag}: centre moved`);
    await shot(page, `${tag}-saved`);
    await page.mouse.move(size.width - 100, 300);
    await wait(500);
    expect(!(await page.$(".cp[data-peek]")), `${tag}: saved list stays`);
    await page.focus(".cp [data-saved]");
    await wait(200);
    expect(Boolean(await page.$(".cp[data-peek]")), `${tag}: saved list not on focus`);
    await page.keyboard.press("Escape");
    await wait(300);
    expect(!(await page.$(".cp[data-peek]")), `${tag}: escape keeps saved list`);
  }
  if (size.width >= 768 && size.width < 1024) {
    for (const id of seen.groups) {
      await page.mouse.move(size.width - 100, 300);
      await wait(300);
      await page.click(`.cp [data-group="${id}"]`);
      await wait(300);
      report[`${tag} ${id}`] = await page.$$eval(".cp .fly-panel :is(button,a,select,label)", (nodes) => nodes.map((node) => node.textContent.trim()).filter(Boolean));
      expect(Boolean(await page.$(".cp .fly-panel")), `${tag}: group ${id} does not open`);
      if (id === "account") await shot(page, `${tag}-account`);
      await page.keyboard.press("Escape");
    }
  }
  await page.context.close();
  if (!desk) await contact(size, tag);
}

async function contact(size, tag) {
  const page = await open({ ...size, search: "?tab=customers&i=7", full: true, reply: photoReply });
  await page.waitForSelector(".cp .contact");
  await page.click(".cp .contact");
  await wait(300);
  const ways = await page.$$eval("dialog[open] .choose a", (nodes) => nodes.map((node) => node.textContent));
  expect(ways.join() === "Llamar,WhatsApp", `${tag}: contact ${ways}`);
  await shot(page, `${tag}-contact`);
  await page.click('dialog[open] [aria-label="Cerrar"]');
  await wait(300);
  expect(Boolean(await page.$(".cp .dock-row>.tools")), `${tag}: tools not outside the resting composer`);
  await page.click("#find-open");
  await wait(400);
  await page.click('.cp .finder.open .plus');
  await wait(400);
  expect(await page.evaluate(() => [...document.querySelectorAll("dialog[open] button")].some((node) => node.textContent.trim().startsWith("Herramientas"))), `${tag}: tools not in the plus`);
  await page.context.close();
}

const SIZES = { phone: { width: 375, height: 812 }, short: { width: 375, height: 667 }, small: { width: 320, height: 640 }, desktop: { width: 1280, height: 720 } };

mkdirSync(out, { recursive: true });
let server;
const part = (key, label, area, position, group) => ({ key, label, area, position, ...(group ? { group } : {}) });
const ACADEMY_PARTS = [part("certificates", "Certificados", "publish", 1, documents), part("companies", "Empresas", "publish", 2, documents), part("service", "Mi servicio", null, 3)];
const SELLER_PARTS = [part("quotes", "Cotizaciones", "sell", 1), part("customers", "Clientes", "sell", 2), part("inventory", "Inventario", "run", 3), part("service", "Mi servicio", null, 4)];
const ACADEMY_ORIGIN = `http://panel.academia.localhost:${PORT}`;
const SELLER_ORIGIN = `http://panel.tienda.localhost:${PORT}`;
const TRADE_PATHS = /\/businesses\/1\/(customers|quotes|certificates|companies|inventory)/;

function course(id, name, course, issued, expires) {
  return { id, source: "uploaded", document_number: String(70000 + id), recipient_name: name, achievement_name: course, access_code: `FA-${100 + id}`, issuer: { id: 7, name: "Academia Faro", nit: null }, issued_at: issued, expires_at: expires };
}

const HELD = [course(1, "Laura Quintero", "Trabajo en alturas", "2025-12-01", day(-20).slice(0, 10)), course(2, "Andrés Mora", "Primeros auxilios", "2026-01-20", day(18).slice(0, 10))];
const ISSUED = [course(3, "Camila Ríos", "Manipulación de alimentos", "2026-12-28", "2027-12-28"), course(4, "Julián Peña", "Trabajo en alturas", "2026-12-22", "2027-12-22"), course(5, "Marta León", "Primeros auxilios", "2026-12-15", null)];

const contracted = (overdue) => ({
  overview: {
    services: [{ key: "subscription:1", kind: "site", area: "publish", name: "Sitio web", amount_cop: 120000, interval: "monthly", status: "active", next_on: "2027-01-15" }],
    pending: overdue ? [{ key: "charge:1", concept: "Sitio web · diciembre", amount_cop: 120000, due_on: day(-6).slice(0, 10), overdue: true }] : [],
    payment: null,
    payments: [],
    extras: { projects: true, loyalty: true },
  },
});

function sample(parts, { overdue = true } = {}) {
  return (method, path) => {
    if (method !== "GET") return null;
    const shown = parts.filter((row) => row.key !== "service");
    if (path === "/businesses/1") return [200, { overview: { ...contracted(overdue).overview, panel: { parts, available: shown } } }];
    if (path === "/businesses/1/panel") return [200, { panel: { parts: shown, available: shown }, assistant: { available: true, name: "Merez", voice: true, balance: 1240, has_balance: true } }];
    if (path === "/businesses/1/certificates") return [200, { data: [...HELD, ...ISSUED], counts: { valid: 3, expiring: 1, expired: 1 }, can: { create: true, upload: true, edit: true } }];
    if (path === "/businesses/1/certificates/expirations") return [200, { expired: [HELD[0]], expiring_soon: [HELD[1]] }];
    if (path === "/businesses/1/loyalty") return [200, { active: true, balance: 50, coupons: [], rewards: [] }];
    return null;
  };
}

const paint = async (page) => {
  await wait(500);
  await page.evaluate(() => document.fonts.ready);
};

async function visit(size, origin, parts, { who = "owner", search = "", ready, overdue } = {}) {
  const asked = [];
  const base = sample(parts, { overdue });
  const page = await open({
    ...size,
    who,
    origin,
    search,
    ready,
    reply: (method, path) => {
      asked.push(`${method} ${path}`);
      return base(method, path);
    },
  });
  page.asked = asked;
  await paint(page);
  return page;
}

const words = (page) => page.evaluate(() => document.querySelector(".cp").innerText);
const navKeys = (page) => page.$$eval(".cp [data-tab], .cp [data-app], .cp [data-part], .cp [data-rail], .cp [data-folder]", (nodes) => nodes.map((node) => node.dataset.tab ?? node.dataset.app ?? node.dataset.part ?? node.dataset.rail ?? node.dataset.folder));

async function portal(size) {
  const tag = `${size.width} portal`;
  for (const [who, search] of [["owner", ""], ["owner", "?tab=certificates"], ["owner", "?tab=certificates&i=new"], ["owner", "?tab=quotes&i=1"], ["owner", "?tab=inventory"], ["owner", "?tab=today"], ["member", "?tab=certificates"], ["member", ""]]) {
    const parts = search.includes("certificates") ? ACADEMY_PARTS : SELLER_PARTS;
    const page = await visit(size, SITE, parts, { who, search, ready: ".cp .panel-view, .cp [role=status]" });
    await wait(600);
    const label = `${tag} ${who} ${search || "home"}`;
    const trade = (await navKeys(page)).filter((key) => ["customers", "quotes", "certificates", "companies", "inventory", "sell", "run", "publish"].includes(key));
    expect(trade.length === 0, `${label}: trade access ${trade}`);
    const read = page.asked.filter((line) => TRADE_PATHS.test(line));
    expect(read.length === 0, `${label}: trade reads ${read}`);
    const text = await words(page);
    expect(!/Certificad|Cotizaci|Inventario|Empresas|Sin atender/.test(text), `${label}: trade words`);
    const at = await page.evaluate(() => location.search);
    report[label] = at;
    if (search.includes("certificates") || search.includes("quotes") || search.includes("inventory")) expect(!/certificates|quotes|inventory/.test(at) || who === "member", `${label}: stayed at ${at}`);
    if (who === "member") expect(text.includes("Tu panel está en el sitio de tu negocio."), `${label}: sentence missing`);
    if (who === "owner" && !search) await shot(page, `${size.width}-portal-home`);
    if (who === "member" && !search) await shot(page, `${size.width}-portal-member`);
    await page.context.close();
  }
}

async function ownLink(size) {
  const address = "https://panel.negocio.test/";
  for (const [who, panel_url] of [["member", address], ["owner", address], ["member", null]]) {
    const base = sample(SELLER_PARTS, {});
    const me = { user: { name: "Ana Prueba", email: "ana@example.test" }, partner: { name: "Inflinds" }, businesses: [{ site_id: 1, name: "Negocio de ejemplo", role: who, panel_url }] };
    const page = await open({ ...size, who, origin: SITE, ready: ".cp .panel-view, .cp [role=status]", reply: (method, path) => (path === "/me" ? [200, me] : base(method, path)) });
    await wait(900);
    const label = `${size.width} link ${who} ${panel_url ? "on" : "off"}`;
    const found = await page.$$eval(".cp a", (nodes) => nodes.filter((node) => node.textContent.trim() === "Abrir mi panel").map((node) => ({ href: node.href, height: node.getBoundingClientRect().height })));
    expect(found.length === (panel_url ? 1 : 0) && found.every((link) => link.href === address && link.height >= 44), `${label}: links ${JSON.stringify(found)}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${label}: overflow`);
    report[label] = found;
    await shot(page, `${size.width}-link-${who}-${panel_url ? "on" : "off"}`);
    await page.context.close();
  }
}

async function academy(size) {
  let page = await visit(size, ACADEMY_ORIGIN, ACADEMY_PARTS);
  await shot(page, `${size.width}-academy-home`);
  let text = await words(page);
  expect(text.includes("Nuevo certificado") && text.includes("Camila Ríos"), "academy home: lead missing");
  expect(!text.includes("Próximo cobro") && !text.includes("Tus servicios") && !text.includes("Laura Quintero"), "academy home: provider or repeated rows");
  await page.click(".cp .lead-search");
  await page.waitForSelector("#find");
  await page.type("#find", "FA-104");
  await wait(700);
  expect((await words(page)).includes("Julián Peña"), "academy home: search by code");
  await shot(page, `${size.width}-academy-search`);
  await page.context.close();
  page = await visit(size, ACADEMY_ORIGIN, ACADEMY_PARTS, { search: "?tab=today" });
  await shot(page, `${size.width}-academy-today`);
  text = await words(page);
  expect(text.includes("Laura Quintero") && text.includes("Con Inflinds: 1 vencido"), "academy today: rows");
  expect(!text.includes("Camila Ríos"), "academy today: repeats the home list");
  await page.context.close();
  page = await visit(size, ACADEMY_ORIGIN, ACADEMY_PARTS, { search: "?tab=certificates" });
  expect((await page.evaluate(() => location.search)).includes("certificates"), "academy certificates: direct link");
  await shot(page, `${size.width}-academy-certificates`);
  await page.context.close();
}

async function seller(size) {
  let page = await visit(size, SELLER_ORIGIN, SELLER_PARTS);
  await shot(page, `${size.width}-seller-home`);
  let text = await words(page);
  expect(text.includes("Nueva cotización") && !text.includes("Próximo cobro"), "seller home: lead");
  await page.context.close();
  page = await visit(size, SELLER_ORIGIN, SELLER_PARTS, { search: "?tab=today" });
  await shot(page, `${size.width}-seller-today`);
  text = await words(page);
  expect(/Sin atender/i.test(text) && /Sin respuesta/i.test(text) && /Por agotarse/i.test(text), "seller today: blocks");
  await page.context.close();
}

async function service(size) {
  const page = await visit(size, SELLER_ORIGIN, SELLER_PARTS);
  const burger = await page.$eval(".cp .burger", (node) => node.getBoundingClientRect().width > 0).catch(() => false);
  if (burger) {
    await page.click(".cp .burger");
    await wait(300);
    await shot(page, `${size.width}-menu`);
    await page.click('.cp dialog.drawer [data-part="service"]');
  } else {
    await page.click('.cp .rail-more [data-group="service"]');
    await wait(300);
    await shot(page, `${size.width}-menu`);
    await page.click('.cp [data-fly="service"]');
  }
  await wait(700);
  await shot(page, `${size.width}-service`);
  const text = await words(page);
  for (const wanted of ["Solicitudes", "Pagos", "Chat con Inflinds", "Créditos", "Próximo cobro", "Tus servicios", "Tus puntos"]) expect(text.includes(wanted), `${size.width} service: ${wanted} missing`);
  for (const [key, wanted] of [["requests", "requests"], ["payments", "payments"], ["chat", "chat"], ["credits", "payments"]]) {
    await page.click(`.cp [data-service-link="${key}"]`);
    await wait(500);
    expect((await page.evaluate(() => location.search)).includes(`tab=${wanted}`), `${size.width} service: ${key} does not open`);
    await page.goto(`${SELLER_ORIGIN}/account/?tab=service`, { waitUntil: "networkidle0" });
    await page.waitForSelector(".cp [data-service-link]");
  }
  await page.context.close();
}

async function plainBusiness(size) {
  const page = await visit(size, ACADEMY_ORIGIN, [part("home", "Inicio", null, 1), part("service", "Mi servicio", null, 2)]);
  const text = await words(page);
  expect(text.includes("Próximo cobro") && text.includes("Tus servicios"), `${size.width} plain business: base home lost`);
  await page.context.close();
}

async function backHome(size) {
  let attended = false;
  const base = sample(SELLER_PARTS);
  const page = await open({
    ...size,
    origin: SELLER_ORIGIN,
    search: "?tab=today",
    reply: (method, path) => (attended && path === "/businesses/1/customers" ? [200, { data: [], total: 0, stages: [], unattended: 0, can: { create: true, edit: true } }] : base(method, path)),
  });
  await paint(page);
  expect((await words(page)).includes("Persona de prueba 2"), `${size.width} back: row missing`);
  await clickText(page, ".cp .zones .row-link", "Persona de prueba 2");
  attended = true;
  await page.goBack();
  await wait(900);
  expect(!/Sin atender/i.test(await words(page)), `${size.width} back: stale unattended row`);
  await page.context.close();
}

async function member(size) {
  const page = await visit(size, ACADEMY_ORIGIN, ACADEMY_PARTS, { who: "member" });
  await shot(page, `${size.width}-academy-member`);
  expect((await words(page)).includes("Nuevo certificado"), `${size.width} member: lead missing`);
  await page.context.close();
}

async function assemble(width) {
  const columns = [
    ["Portal de Inflinds", ["portal-home", "portal-member"]],
    ["Academia que certifica", ["academy-home", "academy-today", "academy-certificates", "academy-search"]],
    ["Vendedor", ["seller-home", "seller-today"]],
    ["☰ y Mi servicio", ["menu", "service"]],
  ];
  const source = (name) => `data:image/png;base64,${readFileSync(join(out, `${width}-${name}.png`)).toString("base64")}`;
  const names = { "portal-home": "Dueño", "portal-member": "Solo permisos de oficio", "academy-home": "Inicio", "academy-today": "Hoy", "academy-certificates": "Certificados", "academy-search": "Buscar por código", "seller-home": "Inicio", "seller-today": "Hoy", menu: "Menú", service: "Mi servicio" };
  const shown = width > 600 ? 620 : 300;
  const html = `<body style="margin:0;padding:24px;background:#d9d6d0;font:600 16px system-ui">${columns.map(([title, shots]) => `<h2 style="margin:24px 0 8px">${title} · ${width}</h2><div style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start">${shots.map((name) => `<figure style="margin:0"><figcaption style="padding:4px 0">${names[name]}</figcaption><img src="${source(name)}" style="width:${shown}px;display:block;box-shadow:0 0 0 1px #888"></figure>`).join("")}</div>`).join("")}</body>`;
  const page = await browser.newPage();
  await page.setViewport({ width: width > 600 ? 1300 : 1300, height: 800 });
  await page.setContent(html, { waitUntil: "load" });
  await page.screenshot({ path: join(out, `sheet-${width}.png`), fullPage: true });
  await page.close();
}

try {
  server = await serve(SET === "dark" ? DARK : null);
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--font-render-hinting=none"] });
  const run = async (name, job) => {
    try {
      await job();
    } catch (failure) {
      failures.push(`${name}: ${String(failure).slice(0, 200)} ${String(failure.stack).match(/panel-screens\.mjs:\d+/g)?.join(" ") ?? ""}`);
    }
  };
  if (SET === "dark") {
    await run("dark phone", () => themed(SIZES.phone, OWN, "dark"));
    await run("dark surfaces", () => surfaces(OWN, "dark"));
    await run("dark desktop", () => themed(SIZES.desktop, OWN, "dark"));
  } else if (SET === "link") {
    for (const size of [SIZES.phone, { width: 1280, height: 720 }]) await run(`link ${size.width}`, () => ownLink(size));
  } else if (SET === "rail") {
    for (const width of (process.env.WIDTHS ?? "1024,1280,1440,1920").split(",").map(Number)) await run(`rail ${width}`, () => rail({ width, height: width === 1920 ? 1000 : 720 }));
  } else if (SET === "desk") {
    for (const width of (process.env.WIDTHS ?? "1024,1280").split(",").map(Number)) {
      await run(`desk ${width}`, () => desk(width));
      await run(`added ${width}`, () => added({ width, height: 720 }));
      await run(`chat ${width}`, () => chatting({ width, height: 720 }));
    }
  } else if (SET === "more") {
    for (const width of (process.env.WIDTHS ?? "375").split(",").map(Number)) {
      const size = { width, height: width === 375 ? 812 : width === 376 ? 667 : width === 320 ? 640 : width === 1920 ? 1000 : 720 };
      if (width === 376) size.width = 375;
      for (const who of ["owner", "member"]) await run(`inventory ${width} ${who}`, () => inventory(size, who));
      if (size.width >= 768) {
        await run(`menu pin ${width}`, () => menuPin(size));
        await run(`aligned ${width}`, () => aligned(size));
        for (const [screen, search] of [["quotes", "?tab=quotes&i=1"], ["inventory", "?tab=inventory&i=1"]]) await run(`talk ${screen} ${width}`, () => talk(size, search, screen));
        await run(`entries ${width}`, () => entries(size));
      } else await run(`pending ${width}`, () => pending(size));
      for (const who of ["same", "other"]) await run(`ended ${width} ${who}`, () => ended(size, who));
      await run(`batch ${width}`, () => batch(size));
      await run(`permits ${width}`, () => permits(size));
    }
  } else if (SET === "sheet") {
    for (const size of [{ width: 1280, height: 800 }, { width: 375, height: 812 }]) for (const who of ["owner", "member"]) await run(`sheet ${size.width} ${who}`, () => sheet(size, who));
    writeFileSync(join(out, "report-sheet.json"), JSON.stringify({ failures, report }, null, 1));
  } else if (SET === "changed") {
    const size = SIZES.phone;
    for (const who of ["same", "other"]) await run(`ended ${who}`, () => ended(size, who));
    await run("batch", () => batch(size));
    await run("permits", () => permits(size));
    await run("permits desk", () => permits(SIZES.desktop));
  } else if (SET === "polish") {
    for (const width of (process.env.WIDTHS ?? "320,375,376,768,1024,1280,1440,1920").split(",").map(Number)) {
      const size = width === 320 ? { width, height: 640 } : width === 376 ? { width: 375, height: 667 } : width === 375 ? { width, height: 812 } : { width, height: width === 1920 ? 1000 : 720 };
      await run(`active ${width}`, () => active(size));
      await run(`record ${width}`, () => record(size));
      await run(`stock ${width}`, () => stocked(size));
      for (const state of ["low", "empty", "recharge_failed"]) await run(`notice ${width} ${state}`, () => notice(size, state));
      await run(`stacked ${width}`, () => stacked(size));
      if (size.width >= 1024) await run(`expanding ${width}`, () => expanding(size));
      if (size.width >= 1024) await run(`touch ${width}`, () => touched(size));
      if ([375, 768, 1280].includes(width)) await run(`use ${width}`, () => edgesOfUse(size));
    }
  } else if (SET === "client") {
    for (const [width, height] of [[375, 667], [320, 640], [768, 1024], [1024, 720], [1280, 720], [1440, 900]]) await run(`client ${width}`, () => clientRecord({ width, height }, "light"));
    await server.kill();
    server = await serve(DARK);
    for (const [width, height] of [[375, 667], [320, 640], [768, 1024], [1024, 720], [1280, 720], [1440, 900]]) await run(`client dark ${width}`, () => clientRecord({ width, height }, "dark"));
  } else if (SET === "split") {
    for (const size of [{ width: 1280, height: 860 }, { width: 375, height: 812 }]) {
      await run(`portal ${size.width}`, () => portal(size));
      await run(`academy ${size.width}`, () => academy(size));
      await run(`seller ${size.width}`, () => seller(size));
      await run(`service ${size.width}`, () => service(size));
      await run(`plain ${size.width}`, () => plainBusiness(size));
      await run(`member ${size.width}`, () => member(size));
      await run(`back ${size.width}`, () => backHome(size));
      await run(`sheet ${size.width}`, () => assemble(size.width));
    }
  } else if (SET === "own") {
    await run("own domain", () => themed(SIZES.phone, OWN, "own"));
    await run("own surfaces", () => surfaces(OWN, "own"));
  } else {
    const size = SIZES[process.env.SIZE ?? "phone"];
    for (const [who, funds] of [["owner", true], ["owner", false], ["member", true], ["member", false]]) {
      await run(`today ${who} ${funds}`, () => today(size, who, funds));
      await run(`tools ${who} ${funds}`, () => tools(size, who, funds));
    }
    for (const funds of [true, false]) {
      await run(`credits ${funds}`, () => credits(size, funds));
      await run(`team ${funds}`, () => team(size, funds));
    }
    await run("clear day", () => allClear(size));
    await run("contract", () => contract(size));
    if (size.width < 768) {
      await run("chat", () => chatting(size));
      await run("picking", () => picking(size));
    }
  }
} finally {
  await browser?.close();
  server?.kill();
}
writeFileSync(join(out, `report-${SET}-${process.env.WIDTHS ?? process.env.SIZE ?? "phone"}.json`), JSON.stringify(report, null, 1));
console.log(failures.length ? failures.join("\n") : "all screens passed");
process.exit(failures.length ? 1 : 0);
