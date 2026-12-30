import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const [out, puppeteerPath, oldCss] = process.argv.slice(2);
if (!out || !puppeteerPath) throw new Error("usage: node scripts/dev/panel-sample.mjs <out-dir> <puppeteer-core-dir> [previous-panel.css]");

const puppeteer = createRequire(import.meta.url)(puppeteerPath);
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = Number(process.env.SAMPLE_PORT ?? 3392);
const SITE = `http://localhost:${PORT}`;
const brands = JSON.parse(readFileSync(new URL("./panel-brands.json", import.meta.url), "utf8"));

const day = (offset) => new Date(Date.UTC(2027, 0, 5) + offset * 86400000).toISOString().slice(0, 10);
const request = (id, title, status, price) => ({ id, title, kind: "change", status, quoted_price_cop: price, quote_detail: null, has_quote_document: false, created_at: `${day(-6)}T15:00:00Z` });
const REPLIES = {
  "/me": { user: { name: "Ana Prueba", email: "ana@example.test" }, businesses: [{ site_id: 1, name: "Negocio de ejemplo" }] },
  "/businesses/1": {
    overview: {
      services: [
        { key: "web", name: "Sitio web", amount_cop: 120000, interval: "monthly", status: "active", next_on: day(10) },
        { key: "mail", name: "Correo del equipo", amount_cop: 45000, interval: "monthly", status: "active", next_on: day(25) },
      ],
      pending: [{ key: "p1", concept: "Mensualidad de prueba", amount_cop: 120000, due_on: "2026-12-10", overdue: true }],
      payment: { method: "transfer", key: "000-000", instructions: null },
      payments: [],
      can_pay_online: true,
    },
  },
  "/businesses/1/requests": { requests: [request(1, "Cambiar las fotos del inicio", "quoted", 180000), request(2, "Agregar un formulario", "requested", null), request(3, "Corregir un horario", "done", null)] },
  "/businesses/1/payments": { payments: [{ key: "h1", concept: "Mensualidad anterior", amount_cop: 120000, paid_at: "2026-11-10T15:00:00Z", rail: "wompi", receipt_id: 1, receipt_number: "R-001" }] },
  "/businesses/1/messages": {
    messages: [
      { id: 1, mine: true, system: false, body: "Hola, necesito cambiar el horario de atención.", created_at: "2026-12-20T14:00:00Z" },
      { id: 2, mine: false, system: false, body: "Claro. Escríbenos el horario nuevo y lo dejamos hoy.", created_at: "2026-12-20T14:05:00Z" },
    ],
  },
};

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function serve(theme) {
  const env = { ...process.env, PANEL_BRAND: theme ? JSON.stringify(theme) : "" };
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "ignore" });
  for (let tries = 0; tries < 100; tries += 1) {
    await wait(300);
    try {
      if ((await fetch(`${SITE}/account/`)).ok) return child;
    } catch {
      continue;
    }
  }
  child.kill();
  throw new Error("server did not start");
}

async function open(browser, entry, width, height, failing) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const calls = [];
  await page.setRequestInterception(true);
  page.on("request", (incoming) => {
    const url = new URL(incoming.url());
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (url.pathname.includes("/portal-session")) {
      if (incoming.method() === "OPTIONS") return incoming.respond({ status: 204, headers: cors });
      const path = url.pathname.split("/portal-session")[1];
      calls.push(path);
      const status = failing && path.startsWith(failing) ? 500 : REPLIES[path] ? 200 : 404;
      return incoming.respond({ status, headers: cors, contentType: "application/json", body: JSON.stringify(status === 200 ? REPLIES[path] : {}) });
    }
    if (url.pathname === "/__sample-logo.png") return incoming.respond({ status: 200, contentType: "image/png", body: readFileSync(entry.file) });
    if (url.origin === SITE || url.protocol === "data:") return incoming.continue();
    return incoming.abort();
  });
  await page.evaluateOnNewDocument(() => sessionStorage.setItem("merez.portal.inflinds", "sample"));
  await page.goto(`${SITE}/account/`, { waitUntil: "networkidle0" });
  if (entry?.fonts) {
    const sheet = await fetch(`https://fonts.googleapis.com/css2?${entry.fonts}&display=swap`, { headers: { "user-agent": await browser.userAgent() } });
    if (!sheet.ok) throw new Error(`fonts ${sheet.status}`);
    let css = await sheet.text();
    for (const [, address] of css.matchAll(/url\((https:[^)]+)\)/g)) {
      const file = await fetch(address);
      css = css.replace(address, `data:font/ttf;base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`);
    }
    await page.addStyleTag({ content: css });
  }
  await page.waitForSelector("#tab-home");
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((face) => face.load().catch(() => null)));
    await document.fonts.ready;
  });
  await wait(500);
  return { page, calls };
}

async function show(page, tab) {
  await page.click(`#tab-${tab}`);
  await wait(700);
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
  });
  await wait(200);
}

function measure() {
  const root = document.querySelector(".cp");
  const seen = (node) => {
    const box = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && !node.closest("[inert],.sr");
  };
  const parse = (value) => (value.match(/[\d.]+/g) ?? []).map(Number);
  const light = ([r, g, b]) => {
    const [x, y, z] = [r, g, b].map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const ratio = (one, two) => {
    const [high, low] = [light(one), light(two)].sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
  };
  const behind = (node) => {
    for (let at = node; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.backgroundImage.startsWith("linear-gradient") && at.matches(".act")) return style.backgroundImage.match(/rgba?\([^)]+\)/g).map(parse);
      const color = parse(style.backgroundColor);
      if (color.length === 3 || color[3] > 0.9) return [color];
    }
    return [[255, 255, 255]];
  };
  const texts = [...root.querySelectorAll("*")].filter((node) => seen(node) && [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim()));
  let lowest = { ratio: 99 };
  for (const node of texts) {
    const color = parse(getComputedStyle(node).color);
    const worst = Math.min(...behind(node).map((ground) => ratio(color, ground)));
    if (worst < lowest.ratio) lowest = { ratio: Math.round(worst * 100) / 100, text: node.textContent.trim().slice(0, 30) };
  }
  const small = [...root.querySelectorAll("button,a[href],select,textarea")]
    .filter(seen)
    .filter((node) => node.getBoundingClientRect().height < 43.5 || node.getBoundingClientRect().width < 43.5)
    .map((node) => `${node.textContent.trim().slice(0, 20) || node.tagName} ${Math.round(node.getBoundingClientRect().width)}x${Math.round(node.getBoundingClientRect().height)}`);
  return {
    overflow: document.documentElement.scrollWidth - innerWidth,
    small,
    lowest,
    alerts: document.querySelectorAll(".cp [role=alert]").length,
    filled: [...root.querySelectorAll(".act")].filter(seen).length,
    display: getComputedStyle(root.querySelector(".page h2,.page h3") ?? root).fontFamily.split(",")[0],
    loaded: [...document.fonts].filter((face) => face.status === "loaded").map((face) => face.family.replace(/"/g, "")).filter((name, at, all) => all.indexOf(name) === at),
  };
}

function load() {
  const root = document.querySelector(".cp .page");
  const vis = (e) => {
    const r = e.getBoundingClientRect();
    const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const all = [...root.querySelectorAll("*")].filter(vis);
  const ctl = all.filter((e) => e.matches("button,a[href],[role=button],[role=tab],[role=switch],[role=radio],input:not([type=hidden]),select,textarea,summary"));
  const bordered = all.filter((e) => {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const edged = (parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0) || /0px 0px 0px 1px/.test(s.boxShadow);
    return edged && r.width > 160 && r.height > 56 && !e.matches("button,input,select,textarea,a");
  });
  const levels = new Set(all.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)).map((e) => `${Math.round(parseFloat(getComputedStyle(e).fontSize))}/${getComputedStyle(e).fontWeight}`));
  return {
    tabs: ctl.filter((e) => e.matches("[role=tab]")).length,
    controlsOutsideRows: ctl.filter((e) => !e.closest("tr,li,[role=row],[data-row]")).length,
    borderedContainers: bordered.length,
    nestedBorders: bordered.filter((e) => bordered.some((p) => p !== e && p.contains(e))).length,
    filledButtons: [...root.querySelectorAll(".act")].filter(vis).length,
    textLevels: levels.size,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    pageScroll: document.documentElement.scrollHeight > innerHeight,
  };
}

async function focusRing(page) {
  const rings = [];
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press("Tab");
    rings.push(
      await page.evaluate(() => {
        const style = getComputedStyle(document.activeElement);
        const node = document.activeElement;
        const ring = style.outlineStyle !== "none" ? `${style.outlineWidth} ${style.outlineColor}` : node.closest(".write") ? `box ${getComputedStyle(node.closest(".write")).boxShadow}` : `none on ${node.tagName} ${node.textContent.trim().slice(0, 20)}`;
        return node === document.body || !node.closest(".cp") ? `outside ${node.tagName}` : ring;
      }),
    );
  }
  return [...new Set(rings)];
}

async function parity(page, previous) {
  const after = await page.screenshot({ encoding: "base64" });
  await page.evaluate((css) => {
    const strip = (list) => {
      for (let at = list.cssRules.length - 1; at >= 0; at -= 1) {
        const rule = list.cssRules[at];
        if (rule.selectorText?.includes(".cp")) list.deleteRule(at);
        else if (rule.cssRules) strip(rule);
      }
    };
    [...document.styleSheets].forEach(strip);
    const style = document.createElement("style");
    style.id = "previous";
    style.textContent = css;
    document.head.append(style);
  }, previous);
  await wait(500);
  const before = await page.screenshot({ encoding: "base64" });
  return page.evaluate(
    async (one, two) => {
      const pixels = async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height).data;
      };
      const [a, b] = [await pixels(one), await pixels(two)];
      let changed = 0;
      for (let at = 0; at < a.length; at += 4) if (Math.abs(a[at] - b[at]) + Math.abs(a[at + 1] - b[at + 1]) + Math.abs(a[at + 2] - b[at + 2]) > 6) changed += 1;
      return changed;
    },
    after,
    before,
  );
}

async function sheet(browser, name, shots) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 900 });
  const card = ({ label, data, width }) => `<figure style="width:${width}px"><figcaption>${label}</figcaption><img src="data:image/png;base64,${data}" style="width:${width}px"></figure>`;
  const rows = [shots.filter((shot) => shot.wide), shots.filter((shot) => !shot.wide)];
  await page.setContent(`<style>body{margin:0;padding:24px;background:#9a9a9a;font:600 15px system-ui;color:#111;width:1552px}div{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:20px}figure{margin:0}img{display:block;margin-top:6px}h1{margin:0 0 16px;font-size:24px}</style><h1>${name}</h1><div>${rows[0].map((shot) => card({ ...shot, width: 768 })).join("")}</div><div>${rows[1].map((shot) => card({ ...shot, width: 298 })).join("")}</div>`, { waitUntil: "load" });
  writeFileSync(join(out, `${name}.png`), await page.screenshot({ fullPage: true }));
  await page.close();
}

mkdirSync(out, { recursive: true });
const report = {};
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--host-resolver-rules=MAP api.merez.co 127.0.0.1:9"] });
let server = null;
try {
  for (const [name, entry] of Object.entries(brands)) {
    server = await serve(entry?.brand);
    const shots = [];
    const sizes = [[1280, 720], [375, 812], ...(name === "fusion" ? [[375, 667], [320, 640]] : [])];
    for (const [width, height] of sizes) {
      const { page, calls } = await open(browser, entry, width, height);
      const tabs = height === 667 || width === 320 ? ["home", "payments"] : ["home", "payments", "requests", "chat"];
      for (const tab of tabs) {
        await show(page, tab);
        report[`${name} ${width}x${height} ${tab}`] = await page.evaluate(measure);
        if (width === 1280 && tab === "chat") continue;
        shots.push({ label: `${tab} ${width}x${height}`, data: await page.screenshot({ encoding: "base64" }), wide: width === 1280 });
      }
      await show(page, "home");
      report[`${name} ${width} focus`] = await focusRing(page);
      const before = calls.length;
      await wait(3000);
      report[`${name} ${width} idle calls`] = calls.length - before;
      if (!entry && oldCss) {
        for (const tab of tabs) {
          await page.goto(`${SITE}/account/`, { waitUntil: "networkidle0" });
          await page.waitForSelector("#tab-home");
          await page.evaluate(() => document.fonts.ready);
          await show(page, tab);
          report[`parity ${width} ${tab} changed pixels`] = await parity(page, readFileSync(oldCss, "utf8"));
        }
      }
      await page.close();
    }
    if (entry) {
      for (const failing of ["/businesses/1/projects", "/businesses/1/project-starts"]) {
        const { page } = await open(browser, entry, 375, 812, failing);
        report[`${name} 500 on ${failing}`] = await page.evaluate(() => [...document.querySelectorAll(".cp [role=alert] p")].map((node) => node.textContent));
        await page.close();
      }
    }
    for (const status of [404, 500]) {
      const { page } = await open(browser, entry, 375, 812, status === 500 ? "/businesses/1/request-types" : undefined);
      await show(page, "requests");
      await page.evaluate(() => [...document.querySelectorAll(".cp .section-head button")].at(-1).click());
      await wait(1200);
      report[`${name} new request with request-types ${status}`] = await page.evaluate(() => ({ alerts: [...document.querySelectorAll(".cp [role=alert]")].map((node) => node.textContent.trim()), screen: document.querySelector(".cp .panel-view").innerText.replace(/\s+/g, " ").slice(0, 200), composer: document.querySelector("#msg")?.placeholder }));
      await page.close();
    }
    for (const [width, height] of [[1280, 800], [375, 812]]) {
      const { page } = await open(browser, entry, width, height);
      for (const tab of ["home", "payments", "requests"]) {
        await show(page, tab);
        report[`load ${name} ${width}x${height} ${tab}`] = await page.evaluate(load);
      }
      await page.close();
    }
    await sheet(browser, name, shots);
    server.kill();
    server = null;
    await wait(800);
  }
} finally {
  server?.kill();
  await browser.close();
  writeFileSync(join(out, "measures.json"), JSON.stringify(report, null, 1));
}
for (const [key, value] of Object.entries(report)) console.log(key, JSON.stringify(value));
