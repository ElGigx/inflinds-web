import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, MEDIA_ORIGIN, SYSTEM_VARS } from "../src/lib/client/brand.ts";
import { businessTheme, INFLINDS_THEME, waitingTheme } from "../src/lib/client/brand-inflinds.ts";

const base = { ...INFLINDS_THEME, provider: "Proveedor de prueba" };
const used = (theme, name) => theme.vars[`--cp-${name}`];
const logo = `${MEDIA_ORIGIN}/sites/1/logo.png`;
const payload = (extra = {}) => ({ name: "Negocio de prueba", color: "#0b2545", colors: { brand: "#0b2545", ink: "#101820", paper: "#ffffff" }, shape: "sharp", logo: { url: logo, on_dark_url: null }, ...extra });
const unbranded = { name: "Negocio sin marca", color: null, colors: { brand: "#4a2c14", ink: "#2b2622", paper: "#f6efe4", accent: "#9c5517" }, typography: { display: "Alegreya" }, shape: "subtle", logo: { url: null, on_dark_url: null }, action_color: null };

test("a configured business takes its action, selection, shape and logo and keeps the provider", () => {
  const theme = businessTheme(base, payload(), "Conexion");
  assert.equal(theme.name, "Negocio de prueba");
  assert.equal(theme.provider, "Proveedor de prueba");
  assert.equal(theme.logo, logo);
  assert.equal(theme.wordmark, false);
  assert.equal(used(theme, "action"), "#0b2545");
  assert.equal(used(theme, "selected"), "#0b2545");
  assert.equal(used(theme, "r-btn"), "0px");
});

test("the main button stays readable on very different brand colors", () => {
  for (const color of ["#0b2545", "#ffd400", "#f2f2f2", "#000000", "#7f7f7f", "#e4007c"]) {
    const theme = businessTheme(base, payload({ color, colors: { brand: color } }), null);
    assert.ok(contrast(used(theme, "on-action"), used(theme, "action")) >= 4.5, color);
    assert.ok(contrast(used(theme, "on-selected"), used(theme, "selected")) >= 4.5, color);
  }
});

test("a business without a brand shows its name over the current style without a new color", () => {
  for (const source of [unbranded, {}, null, "nonsense"]) {
    const theme = businessTheme(base, source, "Nombre del vinculo");
    assert.deepEqual(theme.vars, base.vars);
    assert.equal(theme.logo, null);
    assert.equal(theme.wordmark, false);
    assert.equal(theme.name, source === unbranded ? "Negocio sin marca" : "Nombre del vinculo");
  }
});

test("a business with a logo and no color keeps the current style and does not take the server default color", () => {
  const theme = businessTheme(base, payload({ color: null, colors: { brand: "#1f1a2e", ink: "#18161f", paper: "#ffffff" } }), null);
  assert.deepEqual(theme.vars, base.vars);
  assert.equal(theme.logo, logo);
});

test("colors that are not valid hex never reach the styles", () => {
  const bad = "red;}body{background:url(https://evil.example.test)";
  const theme = businessTheme(base, payload({ color: bad, colors: { brand: bad, ink: bad, paper: bad, accent: bad }, action_color: bad, shape: bad, typography: { display: bad, body: bad } }), null);
  assert.ok(!JSON.stringify(theme.vars).includes("evil"));
});

test("a logo outside the origins of the panel policy is not loaded", () => {
  for (const url of ["https://other.example.test/logo.png", `${MEDIA_ORIGIN}.example.test/logo.png`, "//other.example.test/logo.png", "http://127.0.0.1:8000/logo.png", "javascript:alert(1)"]) {
    assert.equal(businessTheme(base, payload({ logo: { url } }), null).logo, null, url);
  }
});

test("a dark paper uses the logo made for dark grounds", () => {
  const dark = `${MEDIA_ORIGIN}/sites/1/dark.png`;
  const theme = businessTheme(base, payload({ colors: { brand: "#8ab4ff", ink: "#eef0f4", paper: "#101418" }, color: "#8ab4ff", logo: { url: logo, on_dark_url: dark } }), null);
  assert.equal(theme.logo, dark);
});

test("area, person and assistant colors of the system are the same for every business", () => {
  const themes = [base, businessTheme(base, payload(), null), businessTheme(base, payload({ color: "#ffd400", colors: { brand: "#ffd400" } }), null), businessTheme(base, unbranded, null)];
  for (const theme of themes) {
    for (const [name, value] of Object.entries(SYSTEM_VARS)) assert.equal(used(theme, name), value, name);
    assert.deepEqual(Object.keys(theme.vars).sort(), Object.keys(base.vars).sort());
  }
});

test("while the business is unknown the header shows no name or logo of anyone", () => {
  const theme = waitingTheme(base);
  assert.equal(theme.name, "");
  assert.equal(theme.logo, null);
  assert.equal(theme.wordmark, false);
});

test("a brand without a color that reads on the dark card uses its light ink for the amount", () => {
  const theme = businessTheme(base, payload({ color: "#14213d", colors: { brand: "#14213d", ink: "#101828", paper: "#ffffff" } }), null);
  assert.equal(theme.vars["night-hi"] ?? theme.vars["--cp-night-hi"], theme.vars["night-ink"] ?? theme.vars["--cp-night-ink"]);
  assert.ok(theme.vars["night-hi"] ?? theme.vars["--cp-night-hi"]);
});
