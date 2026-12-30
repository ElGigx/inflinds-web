import assert from "node:assert/strict";
import { test } from "node:test";
import { brandTheme, contrast } from "../src/lib/client/brand.ts";
import { INFLINDS_THEME, ownHost, panelTheme } from "../src/lib/client/brand-inflinds.ts";
import { acceptedQuote, endedText, howToPay, linkEnded } from "../src/lib/client/rules.ts";
import { createClient, PKCE_PREFIX } from "../src/lib/client/session.ts";

const vars = (brand, served) => brandTheme(brand, undefined, served).vars;
const brand = (extra = {}) => ({ name: "Muestra", colors: { brand: "#1000DF", ink: "#1A1B25", paper: "#FCF8FF" }, ...extra });

test("the action colour drives the main button and keeps a readable label", () => {
  for (const action of ["#FF700E", "#ffd80a", "#0b0b3b", "#777777", "#ffffff"]) {
    const theme = vars(brand({ action_color: action }));
    assert.equal(theme["--cp-action"], action.toLowerCase());
    assert.ok(contrast(theme["--cp-on-action"], theme["--cp-action"]) >= 4.5, action);
    assert.ok(contrast(theme["--cp-action-edge"], theme["--cp-bg"]) >= 3, action);
  }
});

test("without a usable action colour the button keeps the main colour", () => {
  for (const extra of [{}, { action_color: null }, { action_color: "orange" }]) assert.equal(vars(brand(extra))["--cp-action"], "#1000df");
});

test("a served family is used and any other name falls back to the system", () => {
  const theme = vars(brand({ typography: { display: "Anton", body: "Desconocida" } }), { Anton: "'__Anton'" });
  assert.match(theme["--cp-display"], /^'__Anton', system-ui/);
  assert.match(theme["--cp-body"], /^"Desconocida", system-ui/);
  assert.equal(panelTheme(undefined, { Anton: "x" }), INFLINDS_THEME);
});

test("only the platform hosts count as its own", () => {
  for (const host of ["inflinds.com", "www.inflinds.com", "localhost:3000", "127.0.0.1", "x-git-y.vercel.app"]) assert.equal(ownHost(host, "https://inflinds.com"), true, host);
  for (const host of ["panel.example.test", "inflinds.com.example.test", "panel.negocio.localhost"]) assert.equal(ownHost(host, "https://inflinds.com"), false, host);
});

test("link states come only from what the server sends", () => {
  assert.equal(linkEnded(undefined), false);
  assert.equal(linkEnded({ status: "active", ended_at: null }), false);
  assert.equal(linkEnded({ status: "ended", ended_at: null }), true);
  assert.match(endedText("Inflinds", null), /Inflinds terminó:/);
  assert.match(endedText("Inflinds", "2026-12-15T12:00:00Z"), /terminó el /);
  assert.deepEqual(["quoted", "accepted", "done", "rejected"].filter((status) => acceptedQuote({ status })), ["accepted", "done"]);
});

test("online payment leaves no help line behind", () => {
  assert.equal(howToPay({ payments: [{ rail: "wompi" }], can_pay_online: true }, "Inflinds"), "");
  assert.equal(howToPay({ can_pay_online: true }, "Inflinds"), "");
});

test("the client address sends the browser to the account with its own return path", async () => {
  const map = new Map();
  const local = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
  const client = createClient({ api: "https://api.example.test", partner: "inflinds", origin: "https://panel.example.test", fetch: () => assert.fail("no request expected"), session: local, local });
  const url = new URL(await client.entryUrl("https://inflinds.com/"));
  assert.equal(url.origin + url.pathname, "https://inflinds.com/login/");
  assert.equal(url.searchParams.get("redirect_uri"), "https://panel.example.test/login/");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  const record = JSON.parse(map.get(PKCE_PREFIX + url.searchParams.get("state")));
  assert.equal(record.service, "portal");
  assert.equal(record.redirectUri, "https://panel.example.test/login/");
});
