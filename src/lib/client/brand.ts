export type BrandShape = "sharp" | "subtle" | "soft" | "pill";

export interface Brand {
  name: string | null;
  color: string | null;
  colors: { brand: string | null; ink: string | null; paper: string | null; accent: string | null; secondary: string | null };
  typography: { display: string | null; display_weight: number | null; body: string | null; body_weight: number | null };
  shape: BrandShape | null;
  tone: string | null;
  logo: { url: string | null; on_dark_url: string | null };
  action_color: string | null;
}

export interface PanelTheme {
  name: string;
  provider: string;
  logo: string | null;
  wordmark: boolean;
  vars: Record<string, string>;
}

export const MEDIA_ORIGIN = "https://media.merez.co";

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const FAMILY = /^[a-z][a-z0-9]*(?:[ -][a-z0-9]+){0,7}$/i;
const SYSTEM = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const RADII: Record<BrandShape, number[]> = {
  sharp: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  subtle: [8, 8, 6, 6, 6, 6, 8, 4, 3],
  soft: [16, 12, 10, 10, 10, 8, 12, 8, 6],
  pill: [28, 20, 999, 18, 16, 14, 28, 14, 10],
};

const RADIUS_NAMES = ["card", "lg", "btn", "box", "tile", "field", "write", "sm", "xs"];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function hex(value: unknown): string | null {
  if (typeof value !== "string" || !HEX.test(value)) return null;
  const digits = value.slice(1).toLowerCase();
  return `#${digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits}`;
}

function family(value: unknown): string | null {
  return typeof value === "string" && value.length <= 60 && FAMILY.test(value) ? value : null;
}

function weight(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 100 && value <= 900 ? value : null;
}

export function logoUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2000 || /[\s\\<>"'`]/.test(value)) return null;
  if (value.startsWith("/")) return value.startsWith("//") ? null : value;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;
    const local = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
    return url.protocol === "https:" || local ? value : null;
  } catch {
    return null;
  }
}

export function readBrand(payload: unknown): Brand {
  const outer = record(payload);
  const row = "data" in outer ? record(outer.data) : outer;
  const colors = record(row.colors);
  const type = record(row.typography);
  const logo = record(row.logo);
  const brand: Brand = {
    name: typeof row.name === "string" && row.name.trim() !== "" ? row.name.trim().slice(0, 80) : null,
    color: hex(row.color),
    colors: { brand: hex(colors.brand), ink: hex(colors.ink), paper: hex(colors.paper), accent: hex(colors.accent), secondary: hex(colors.secondary) },
    typography: { display: family(type.display), display_weight: weight(type.display_weight), body: family(type.body), body_weight: weight(type.body_weight) },
    shape: typeof row.shape === "string" && Object.hasOwn(RADII, row.shape) ? (row.shape as BrandShape) : null,
    tone: typeof row.tone === "string" ? row.tone.slice(0, 20) : null,
    logo: { url: logoUrl(logo.url), on_dark_url: logoUrl(logo.on_dark_url) },
    action_color: hex(row.action_color),
  };
  return unbranded(brand) ? { ...readBrand({}), name: brand.name, action_color: brand.action_color } : brand;
}

function unbranded(brand: Brand): boolean {
  return brand.color === null && brand.logo.url === null && brand.colors.brand === "#4a2c14" && brand.colors.paper === "#f6efe4" && brand.typography.display === "Alegreya";
}

function channels(color: string): number[] {
  return [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
}

function luminance(color: string): number {
  const [r, g, b] = channels(color).map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(one: string, two: string): number {
  const [high, low] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (high + 0.05) / (low + 0.05);
}

export function mix(one: string, two: string, share: number): string {
  const other = channels(two);
  return `#${channels(one)
    .map((value, at) => Math.round(value + (other[at] - value) * share).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function readable(color: string, grounds: string[], ratio: number): string {
  const passes = (candidate: string) => grounds.every((ground) => contrast(candidate, ground) >= ratio);
  if (passes(color)) return color;
  for (let step = 1; step <= 50; step += 1) {
    for (const pole of ["#000000", "#ffffff"]) {
      const candidate = mix(color, pole, step / 50);
      if (passes(candidate)) return candidate;
    }
  }
  const worst = (pole: string) => Math.min(...grounds.map((ground) => contrast(pole, ground)));
  return worst("#000000") >= worst("#ffffff") ? "#000000" : "#ffffff";
}

function page(paper: string): string {
  const level = luminance(paper);
  if (level >= 0.6 || level <= 0.05) return paper;
  return mix(paper, level > 0.2 ? "#ffffff" : "#000000", 0.85);
}

function stack(name: string | null, served: Record<string, string>): string {
  if (!name) return SYSTEM;
  return `${Object.hasOwn(served, name) ? served[name] : `"${name}"`}, ${SYSTEM}`;
}

function textOn(ground: string, preferred: string): string {
  if (contrast(preferred, ground) >= 4.5) return preferred;
  return contrast("#ffffff", ground) >= contrast("#000000", ground) ? "#ffffff" : "#000000";
}

export const SYSTEM_VARS: Record<string, string> = {
  "area-publish-bg": "#dee5fa",
  "area-publish-ink": "#2b459f",
  "area-sell-bg": "#fbd9ec",
  "area-sell-ink": "#b8036f",
  "area-run-bg": "#e6d6f3",
  "area-run-ink": "#6a1ba3",
  "area-none-bg": "#e3e9f1",
  "area-none-ink": "#3d4f69",
  "area-service-full": "#657281",
  "area-service-soft": "#e3e9f1",
  "area-service-ink": "#5a6672",
  "tile-glyph": "#ffffff",
  "tile-count": "#ffd80a",
  "tile-count-ink": "#080a12",
  "area-assist-full": "#26541c",
  "area-assist-bg": "#dcf3d7",
  "area-assist-ink": "#26541c",
};

export function themeVars(vars: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(vars).map(([key, value]) => [`--cp-${key}`, value]));
}

export function brandTheme(payload: unknown, provider = "tu proveedor", served: Record<string, string> = {}): PanelTheme {
  const brand = readBrand(payload);
  const bg = page(brand.colors.paper ?? "#ffffff");
  const dark = luminance(bg) < 0.2;
  const surface = dark ? mix(bg, "#ffffff", 0.06) : "#ffffff";
  const base = readable(brand.colors.ink ?? (dark ? "#f2f2f3" : "#1c1c1f"), [bg, surface], 7);
  const main = brand.colors.brand ?? brand.color ?? "#3f3f46";
  const accent = brand.colors.accent ?? main;
  const tint = mix(surface, base, 0.06);
  const chip = mix(surface, base, 0.09);
  const mine = mix(surface, main, 0.14);
  const human = mix(surface, "#ffd80a", dark ? 0.16 : 0.3);
  const own = mix(surface, "#1f6feb", dark ? 0.26 : 0.14);
  const okBg = mix(surface, "#1b7443", 0.15);
  const stateBg = mix(surface, "#51647f", 0.15);
  const side = mix(bg, base, 0.09);
  const block = surface === bg ? mix(surface, base, 0.045) : surface;
  const pick = mix(block, base, 0.09);
  const grounds = [bg, surface, tint, chip, side, block, pick];
  const ink = readable(base, [...grounds, mine, human, own], 4.5);
  const muted = readable(mix(ink, bg, 0.3), [...grounds, mine, own], 4.5);
  const line = mix(surface, ink, 0.14);
  const control = readable(mix(surface, ink, 0.45), grounds, 3);
  const night = dark ? mix(surface, main, 0.18) : readable(mix(ink, main, 0.15), ["#ffffff"], 12);
  const nightInk = readable("#ffffff", [night], 7);
  const state = readable("#51647f", grounds, 3);
  const logo = dark ? (brand.logo.on_dark_url ?? brand.logo.url) : brand.logo.url;
  const radii = RADII[brand.shape ?? "soft"];
  const action = brand.action_color ?? main;
  const onAction = textOn(action, ink);

  const brandText = readable(main, grounds, 4.5);
  const selected = contrast(main, surface) >= 4.5 ? main : ink;
  const vars: Record<string, string> = {
    bg,
    surface,
    ink,
    muted,
    caption: muted,
    "on-brand": readable("#ffffff", [brandText], 4.5),
    highlight: brandText,
    warm: readable("#a85f00", grounds, 4.5),
    "account-ok": readable("#3d4f69", grounds, 4.5),
    "account-bad": readable("#b4213f", grounds, 4.5),
    rule: line,
    "rule-strong": control,
    side,
    block,
    pick,
    wash: mix(surface, main, 0.08),
    line,
    edge: line,
    ring: line,
    tint,
    chip,
    "field-line": control,
    "write-line": control,
    "brand-text": brandText,
    focus: readable(main, grounds, 3),
    action,
    "on-action": onAction,
    "action-edge": readable(action, grounds, 3),
    "avatar-bg": mine,
    "avatar-ink": readable(main, [mine], 4.5),
    mine,
    own,
    night,
    "night-ink": nightInk,
    "night-muted": readable(mix(nightInk, night, 0.2), [night], 4.5),
    "night-hi": [accent, main].find((color) => contrast(color, night) >= 4.5) ?? readable(accent, [night], 4.5),
    ...SYSTEM_VARS,
    selected,
    "on-selected": textOn(selected, surface),
    error: readable("#a02b12", grounds, 4.5),
    ok: readable("#0f6b46", [...grounds, okBg], 4.5),
    "ok-bg": okBg,
    "ok-ink": readable("#0b5136", [okBg], 4.5),
    human,
    "human-line": readable("#e0ab00", grounds, 3),
    state,
    "on-state": readable(bg, [state], 3),
    "state-bg": stateBg,
    "state-ink": readable("#3d4f69", [stateBg], 4.5),
    "state-line": mix(surface, state, 0.35),
    "state-ring": readable("#a9b5c6", grounds, 3),
    backdrop: "rgb(0 0 0 / 0.55)",
    "glow-a": main,
    "glow-b": accent,
    "glow-c": state,
    display: stack(brand.typography.display, served),
    body: stack(brand.typography.body, served),
    "display-weight": String(brand.typography.display_weight ?? 700),
    "body-weight": String(brand.typography.body_weight ?? 400),
    "brand-style": "normal",
    "account-display": stack(brand.typography.display, served),
    "account-body": stack(brand.typography.body, served),
    "account-card": `${radii[0]}px`,
    "account-control": `${radii[5]}px`,
    avatar: brand.shape === "sharp" ? "0px" : "50%",
    ...Object.fromEntries(RADIUS_NAMES.map((name, at) => [`r-${name}`, `${radii[at]}px`])),
  };

  return { name: brand.name ?? "Tu cuenta", provider, logo, wordmark: false, vars: themeVars(vars) };
}
