export const ACCOUNT_KEY = "merez.account.session";
export const CLAIM_KEY = "merez.portal.claim";
export const ACCESS_KEY = "inflinds.client.access";
export const PAY_KEY = "merez.portal.paying";
export const DECLINED_KEY = "inflinds.client.declined";
export const PKCE_PREFIX = "merez.account.pkce.";
const PAY_TTL_MS = 2 * 60 * 60 * 1000;
const ENTRY_TTL_MS = 10 * 60 * 1000;

export interface Environment {
  api: string;
  partner: string;
  origin: string;
  fetch: typeof fetch;
  session: Storage;
  local: Storage;
  request?: () => XMLHttpRequest;
}

export interface PendingLink {
  accountToken: string;
  request: string;
  state: string;
  verifier: string;
  service: string;
}

export type GuestReason = "not_linked" | "not_client" | "declined";

export interface Invitation {
  kind: "invitation";
  ticket: string;
  businesses: { id: number; name: string }[];
  notice?: string;
}

export type Outcome =
  | Invitation
  | { kind: "ready"; welcome: boolean }
  | { kind: "link"; pending: PendingLink }
  | { kind: "guest"; reason: GuestReason; message: string }
  | { kind: "signin" }
  | { kind: "verify" }
  | { kind: "unavailable" }
  | { kind: "expired"; message: string }
  | { kind: "down"; status: number; message: string };

function businessList(value: unknown): Invitation["businesses"] {
  return (Array.isArray(value) ? value : []).flatMap((row: { id?: unknown; name?: unknown } | null) =>
    row && typeof row.id === "number" ? [{ id: row.id, name: typeof row.name === "string" && row.name !== "" ? row.name : `Negocio ${row.id}` }] : [],
  );
}

export interface Reply {
  status: number;
  data: Record<string, unknown>;
}

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown>;

  constructor(status: number, message: string, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export function failureText(status: number, data: Record<string, unknown>): string {
  if (status === 401) return "Tu sesión venció. Entra de nuevo.";
  if (status === 0) return "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.";
  if (status === 413) return "El archivo pesa más de lo que el servidor acepta. Sube uno más liviano.";
  if (status === 429) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
  if (status >= 500) return "Tuvimos un problema de nuestro lado. Inténtalo de nuevo en unos minutos.";
  const errors = data.errors;
  if (errors && typeof errors === "object") {
    const first = Object.values(errors as Record<string, unknown>)[0];
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
  }
  return typeof data.message === "string" && data.message !== "" ? data.message : "No pudimos completar la acción. Inténtalo de nuevo.";
}

function read(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function write(storage: Storage, key: string, value: string): void {
  try {
    storage.setItem(key, value);
  } catch {
    return;
  }
}

function drop(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    return;
  }
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function randomToken(size: number): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(size)));
}

async function challengeFor(verifier: string): Promise<string> {
  return base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

export function createClient(env: Environment) {
  const portalKey = `merez.portal.${env.partner}`;
  const redirectUri = `${env.origin}/login/`;
  const ownerKey = `${portalKey}.owner`;
  const BY_ACCESS = "access:";

  function keepPortal(token: string, owner: string): void {
    write(env.session, portalKey, token);
    write(env.session, ownerKey, owner);
  }

  function belongsToAnother(): boolean {
    const owner = read(env.session, ownerKey);
    const account = accountToken();
    if (owner?.startsWith(BY_ACCESS)) return account !== null && account !== owner.slice(BY_ACCESS.length);
    return owner ? owner !== account : account !== null;
  }

  function openedByAccess(): boolean {
    return read(env.session, ownerKey)?.startsWith(BY_ACCESS) === true;
  }

  function holder(): string {
    return JSON.stringify([accountToken(), portalToken() !== null]);
  }

  function dropPortal(sent: string | null): void {
    if (portalToken() === sent) drop(env.session, portalKey);
  }

  function dropAccount(sent: string): void {
    if (accountToken() === sent) drop(env.session, ACCOUNT_KEY);
  }

  function keepAccount(token: string): void {
    write(env.session, ACCOUNT_KEY, JSON.stringify({ token }));
  }

  function portalToken(): string | null {
    const legacy = read(env.local, portalKey);
    drop(env.local, portalKey);
    const current = read(env.session, portalKey);
    if (current === null && legacy !== null) write(env.session, portalKey, legacy);
    return current ?? legacy;
  }

  function accountToken(): string | null {
    drop(env.local, ACCOUNT_KEY);
    const raw = read(env.session, ACCOUNT_KEY);
    if (raw === null) return null;
    try {
      const token = (JSON.parse(raw) as { token?: unknown }).token;
      return typeof token === "string" ? token : null;
    } catch {
      return null;
    }
  }

  async function send(path: string, method: string, body: unknown, token: string | null, extra: Record<string, string> = {}): Promise<Response | null> {
    const headers: Record<string, string> = { Accept: "application/json", ...extra };
    const form = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !form) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      return await env.fetch(`${env.api}${path}`, {
        method,
        headers,
        credentials: "omit",
        body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body),
      });
    } catch {
      return null;
    }
  }

  async function reply(path: string, method = "GET", body?: unknown, token: string | null = null, extra?: Record<string, string>): Promise<Reply> {
    const res = await send(path, method, body, token, extra);
    if (res === null) return { status: 0, data: {} };
    return { status: res.status, data: (await res.json().catch(() => ({}))) as Record<string, unknown> };
  }

  async function portal<T>(path: string, method = "GET", body?: unknown, extra?: Record<string, string>): Promise<T> {
    const sent = portalToken();
    const res = await reply(`/portal-session${path}`, method, body, sent, extra);
    if (res.status === 401) dropPortal(sent);
    if (res.status < 200 || res.status >= 300) throw new ApiError(res.status, failureText(res.status, res.data), res.data);
    return res.data as T;
  }

  function upload<T>(path: string, form: FormData, onProgress: (share: number) => void): Promise<T> {
    const sent = portalToken();
    return new Promise((done, fail) => {
      const call = env.request ? env.request() : new XMLHttpRequest();
      call.open("POST", `${env.api}/portal-session${path}`);
      call.setRequestHeader("Accept", "application/json");
      if (sent) call.setRequestHeader("Authorization", `Bearer ${sent}`);
      call.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
      };
      call.onerror = () => fail(new ApiError(0, failureText(0, {})));
      call.onabort = call.onerror;
      call.onload = () => {
        let data: Record<string, unknown> = {};
        try {
          data = JSON.parse(call.responseText) as Record<string, unknown>;
        } catch {
          data = {};
        }
        if (call.status === 401) dropPortal(sent);
        if (call.status < 200 || call.status >= 300) return fail(new ApiError(call.status, failureText(call.status, data), data));
        done(data as T);
      };
      call.send(form);
    });
  }

  async function portalFile(path: string): Promise<Response> {
    const sent = portalToken();
    const res = await send(`/portal-session${path}`, "GET", undefined, sent);
    if (res === null) throw new ApiError(0, failureText(0, {}));
    if (res.status === 401) dropPortal(sent);
    if (!res.ok) throw new ApiError(res.status, failureText(res.status, (await res.json().catch(() => ({}))) as Record<string, unknown>));
    return res;
  }

  function pendingClaim(): { claim?: string } {
    const claim = read(env.session, CLAIM_KEY);
    return claim ? { claim } : {};
  }

  function broken(res: Reply): Outcome {
    return { kind: "down", status: res.status, message: failureText(res.status, res.data) };
  }

  async function openPortal(code: string, verifier: string, uri: string): Promise<Outcome> {
    const res = await reply(`/portal/${env.partner}/session`, "POST", { code, code_verifier: verifier, redirect_uri: uri, ...pendingClaim() });
    if (res.status === 201 || res.status === 403 || res.status === 409) drop(env.session, CLAIM_KEY);
    if (res.status === 201 && typeof res.data.token === "string") {
      keepPortal(res.data.token, accountToken() ?? "");
      return { kind: "ready", welcome: false };
    }
    if (res.status === 403) {
      return { kind: "guest", reason: res.data.error === "not_client" ? "not_client" : "not_linked", message: typeof res.data.message === "string" ? res.data.message : "" };
    }
    const invitation = res.data.invitation as { ticket?: unknown; businesses?: unknown } | undefined;
    if (res.status === 409 && res.data.error === "invitation_pending" && typeof invitation?.ticket === "string") {
      return { kind: "invitation", ticket: invitation.ticket, businesses: businessList(invitation.businesses) };
    }
    if (res.status === 400) return { kind: "expired", message: "Este acceso venció. Inténtalo otra vez." };
    return broken(res);
  }

  async function authorize(pending: PendingLink, action: "link" | "continue"): Promise<Outcome> {
    const res = await reply(`/identity/requests/${pending.request}/authorize`, "POST", { action }, pending.accountToken);
    if (res.status === 401) {
      dropAccount(pending.accountToken);
      return { kind: "signin" };
    }
    if (res.status === 410) return { kind: "expired", message: "Este acceso venció. Inténtalo otra vez." };
    if (res.status !== 200 || typeof res.data.redirect !== "string") return broken(res);
    const rejected: Outcome = { kind: "expired", message: "No pudimos confirmar el acceso. Inténtalo otra vez." };
    let target: URL;
    try {
      target = new URL(res.data.redirect);
    } catch {
      return rejected;
    }
    const code = target.searchParams.get("code");
    if (`${target.origin}${target.pathname}` !== redirectUri || target.searchParams.get("state") !== pending.state || !code) return rejected;
    return openPortal(code, pending.verifier, redirectUri);
  }

  async function exchange(token: string): Promise<Outcome> {
    const verifier = randomToken(48);
    const state = randomToken(24);
    const created = await reply("/identity/requests", "POST", {
      service: "portal",
      redirect_uri: redirectUri,
      state,
      code_challenge: await challengeFor(verifier),
      code_challenge_method: "S256",
    });
    if (created.status === 422 || created.status === 404) return { kind: "unavailable" };
    if (created.status !== 201 || typeof created.data.request !== "string") return broken(created);
    const request = created.data.request;
    const shown = await reply(`/identity/requests/${request}`, "GET", undefined, token);
    if (shown.status === 401) {
      dropAccount(token);
      return { kind: "signin" };
    }
    if (shown.status !== 200) return broken(shown);
    if (shown.data.needs_verification === true) return { kind: "verify" };
    const service = (shown.data.service as { name?: unknown } | undefined)?.name;
    const pending = { accountToken: token, request, state, verifier, service: typeof service === "string" ? service : "tu área de cliente" };
    if (shown.data.needs_link === true) {
      return read(env.session, DECLINED_KEY) === token ? { kind: "guest", reason: "declined", message: "" } : { kind: "link", pending };
    }
    return authorize(pending, "continue");
  }

  async function redeemAccess(access: string): Promise<Outcome> {
    const res = await reply(`/portal/${env.partner}/access`, "POST", { token: access });
    if (res.status === 200 || res.status === 422) drop(env.session, ACCESS_KEY);
    if (res.status === 200 && typeof res.data.token === "string") {
      keepPortal(res.data.token, `${BY_ACCESS}${accountToken() ?? ""}`);
      return { kind: "ready", welcome: true };
    }
    if (res.status === 422) return { kind: "expired", message: failureText(res.status, res.data) };
    return broken(res);
  }

  async function open(): Promise<Outcome> {
    const access = read(env.session, ACCESS_KEY);
    if (access) return redeemAccess(access);
    if (portalToken() && belongsToAnother()) drop(env.session, portalKey);
    const current = portalToken();
    if (current) {
      const me = await reply("/portal-session/me", "GET", undefined, current);
      if (me.status === 200) return { kind: "ready", welcome: false };
      if (me.status !== 401) return broken(me);
      dropPortal(current);
    }
    const token = accountToken();
    if (!token) return { kind: "signin" };
    const me = await reply("/identity/me", "GET", undefined, token);
    if (me.status === 401) {
      dropAccount(token);
      return { kind: "signin" };
    }
    if (me.status !== 200) return broken(me);
    return exchange(token);
  }

  async function acceptInvitation(invitation: Invitation, businessId: number | null): Promise<Outcome> {
    const res = await reply(`/portal/${env.partner}/invitation`, "POST", { ticket: invitation.ticket, ...(businessId === null ? {} : { business_id: businessId }) });
    if (res.status === 201 && typeof res.data.token === "string") {
      keepPortal(res.data.token, accountToken() ?? "");
      drop(env.session, CLAIM_KEY);
      return { kind: "ready", welcome: false };
    }
    if (res.status === 422 && res.data.error === "business_required") {
      return { ...invitation, businesses: businessList(res.data.businesses), notice: "Elige el negocio que quieres conectar." };
    }
    if (res.status === 400 && res.data.error === "invalid_grant") {
      const again = await open();
      return again.kind === "invitation" ? { ...again, notice: "La confirmación anterior venció. Revísala y confirma otra vez." } : again;
    }
    return broken(res);
  }

  async function decline(pending: PendingLink): Promise<Outcome> {
    write(env.session, DECLINED_KEY, pending.accountToken);
    await reply(`/identity/requests/${pending.request}/authorize`, "POST", { action: "decline" }, pending.accountToken);
    return { kind: "guest", reason: "declined", message: "" };
  }

  function askAgain(): void {
    drop(env.session, DECLINED_KEY);
  }

  async function finishReturn(search: string): Promise<Outcome> {
    const query = new URLSearchParams(search);
    const key = PKCE_PREFIX + query.get("state");
    const raw = read(env.local, key);
    drop(env.local, key);
    let record: { service?: unknown; verifier?: unknown; redirectUri?: unknown; expiresAt?: unknown } | null = null;
    try {
      record = raw === null ? null : JSON.parse(raw);
    } catch {
      record = null;
    }
    const code = query.get("code");
    if (!record || record.service !== "portal" || typeof record.verifier !== "string" || typeof record.redirectUri !== "string" || Number(record.expiresAt) <= Date.now() || !code) {
      return { kind: "expired", message: "No se completó el acceso. Inténtalo otra vez." };
    }
    return openPortal(code, record.verifier, record.redirectUri);
  }

  async function signOut(): Promise<void> {
    const portalSession = portalToken();
    const account = accountToken();
    if (portalSession) await reply("/portal-session/logout", "POST", {}, portalSession);
    if (account) await reply("/identity/signout", "POST", {}, account);
    for (const key of [portalKey, ownerKey, ACCOUNT_KEY, CLAIM_KEY, ACCESS_KEY, DECLINED_KEY, "merez.account.request", "merez.account.request-params"]) drop(env.session, key);
    drop(env.local, PAY_KEY);
    try {
      for (let index = env.local.length - 1; index >= 0; index -= 1) {
        const key = env.local.key(index);
        if (key?.startsWith(PKCE_PREFIX)) env.local.removeItem(key);
      }
    } catch {
      return;
    }
  }

  async function entryUrl(accountHome: string): Promise<string> {
    const verifier = randomToken(48);
    const state = randomToken(24);
    const challenge = await challengeFor(verifier);
    write(env.local, PKCE_PREFIX + state, JSON.stringify({ service: "portal", verifier, redirectUri, expiresAt: Date.now() + ENTRY_TTL_MS }));
    const query = new URLSearchParams({ service: "portal", redirect_uri: redirectUri, state, code_challenge: challenge, code_challenge_method: "S256" });
    return `${accountHome.replace(/\/$/, "")}/login/?${query}`;
  }

  function keepEntry(claim: string | null, access: string | null): void {
    if (claim) {
      write(env.session, CLAIM_KEY, claim);
      drop(env.session, DECLINED_KEY);
    }
    if (access) write(env.session, ACCESS_KEY, access);
  }

  function rememberPayment(key: string, siteId: number): void {
    write(env.local, PAY_KEY, JSON.stringify({ key, siteId, expiresAt: Date.now() + PAY_TTL_MS }));
  }

  function returningPayment(): { key: string; siteId: number | null } | null {
    const raw = read(env.local, PAY_KEY);
    if (raw === null) return null;
    try {
      const record = JSON.parse(raw) as { key?: unknown; siteId?: unknown; expiresAt?: unknown };
      if (typeof record.key !== "string" || typeof record.expiresAt !== "number" || record.expiresAt <= Date.now()) return null;
      return { key: record.key, siteId: typeof record.siteId === "number" ? record.siteId : null };
    } catch {
      return null;
    }
  }

  function forgetPayment(): void {
    drop(env.local, PAY_KEY);
  }

  return { accountToken, portalToken, reply, portal, portalFile, upload, open, authorize, decline, askAgain, openedByAccess, holder, keepAccount, acceptInvitation, finishReturn, signOut, keepEntry, entryUrl, rememberPayment, returningPayment, forgetPayment };
}

export type Client = ReturnType<typeof createClient>;
