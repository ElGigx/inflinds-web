import { brandTheme, MEDIA_ORIGIN, readBrand, SYSTEM_VARS, themeVars, type PanelTheme } from "./brand.ts";

export const INFLINDS_THEME: PanelTheme = {
  name: "Inflinds",
  provider: "Inflinds",
  logo: "/brand/bolt.svg",
  wordmark: true,
  vars: themeVars({
    bg: "#faf6f0",
    surface: "#fff",
    ink: "#1b1430",
    muted: "#655f73",
    caption: "#5d5868",
    "on-brand": "#fff",
    highlight: "#c4037b",
    warm: "#a85f00",
    "account-ok": "#3d4f69",
    "account-bad": "#b4213f",
    rule: "rgba(27,20,38,.16)",
    "rule-strong": "rgba(27,20,38,.55)",
    wash: "rgba(117,28,180,.08)",
    line: "#e9dfd0",
    edge: "#e6dccd",
    side: "#eee5d6",
    block: "#fff",
    pick: "#eee5d6",
    ring: "#ece2d4",
    tint: "#f3ece1",
    chip: "#f1eadf",
    "field-line": "#85818f",
    "write-line": "#dccfbd",
    "brand-text": "#751cb4",
    focus: "#7a2fb8",
    action: "linear-gradient(100deg,#D40385,#C2410C)",
    "on-action": "#fff",
    "action-edge": "transparent",
    "avatar-bg": "#eadff8",
    "avatar-ink": "#5a1f8f",
    mine: "#ece3f8",
    own: "#dfeafd",
    night: "#171130",
    "night-ink": "#fff",
    "night-muted": "#cfc8de",
    "night-hi": "#ffd80a",
    ...SYSTEM_VARS,
    selected: "#171130",
    "on-selected": "#fff",
    error: "#a02b12",
    ok: "#0f6b46",
    "ok-bg": "#dcf3e7",
    "ok-ink": "#0b5136",
    human: "#fff3b8",
    "human-line": "#e0ab00",
    state: "#51647f",
    "on-state": "#fff",
    "state-bg": "#e3e9f1",
    "state-ink": "#3d4f69",
    "state-line": "#cfd6e1",
    "state-ring": "#a9b5c6",
    backdrop: "rgb(14 10 27/.55)",
    "glow-a": "#f8049c",
    "glow-b": "#ff8e00",
    "glow-c": "#8aa0bf",
    display: "var(--font-display)",
    body: "var(--font-sans)",
    "display-weight": "800",
    "body-weight": "400",
    "brand-style": "italic",
    "account-display": 'var(--font-raleway,"Raleway"),system-ui,sans-serif',
    "account-body": 'var(--font-lato,"Lato"),system-ui,sans-serif',
    "account-card": "16px",
    "account-control": "12px",
    avatar: "50%",
    "r-card": "22px",
    "r-lg": "18px",
    "r-btn": "16px",
    "r-box": "14px",
    "r-tile": "13px",
    "r-field": "12px",
    "r-write": "20px",
    "r-sm": "10px",
    "r-xs": "8px",
  }),
};

export function panelTheme(source: string | undefined, served: Record<string, string> = {}): PanelTheme {
  if (!source) return INFLINDS_THEME;
  try {
    return brandTheme(JSON.parse(source), undefined, served);
  } catch {
    return brandTheme(null);
  }
}

function allowedLogo(url: string | null): string | null {
  return url && (/^\/(?![/\\])/.test(url) || url.startsWith(`${MEDIA_ORIGIN}/`)) ? url : null;
}

export function businessTheme(base: PanelTheme, payload: unknown, name: string | null, served: Record<string, string> = {}): PanelTheme {
  const brand = readBrand(payload);
  const colored = brand.color !== null || brand.action_color !== null;
  const themed = colored ? brandTheme(payload, base.provider, served) : base;
  return { ...themed, name: brand.name ?? name ?? "Tu cuenta", provider: base.provider, logo: allowedLogo(colored ? themed.logo : brand.logo.url), wordmark: false };
}

export function waitingTheme(base: PanelTheme): PanelTheme {
  return { ...base, name: "", logo: null, wordmark: false };
}

export function foreignHost(home: string): boolean {
  return typeof window !== "undefined" && !ownHost(window.location.host, home);
}

export function ownHost(host: string, home: string): boolean {
  const name = host.toLowerCase().replace(/:\d+$/, "");
  let base = "inflinds.com";
  try {
    base = new URL(home).hostname.replace(/^www\./, "");
  } catch {
    base = "inflinds.com";
  }
  return ["", base, `www.${base}`, "inflinds.com", "www.inflinds.com", "localhost", "127.0.0.1", "[::1]"].includes(name) || name.endsWith(".vercel.app");
}
