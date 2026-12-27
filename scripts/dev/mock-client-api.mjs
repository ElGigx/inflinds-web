import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 3393);
const SITE = process.env.MOCK_SITE ?? "http://localhost:3392";
const SELF = `http://localhost:${PORT}`;
const REDIRECT = `${SITE}/login/`;

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

let state = fresh("proposal");

function fresh(name) {
  const overdue = name === "overdue" || name === "stay";
  const quoted = ["proposal", "two", "new", "link", "changed"].includes(name) || name.startsWith("noportal");
  const empty = name === "empty";
  const business = (id, label) => ({ site_id: id, name: label });
  return {
    name,
    linked: name !== "link",
    verified: !["verify", "noportalnew"].includes(name),
    reads: 0,
    codes: new Map(),
    requests: new Map(),
    paying: null,
    polls: 0,
    invitationTries: 0,
    businesses: name === "two" ? [business(11, "Panadería La Espiga"), business(12, "Café del Parque")] : [business(11, "Panadería La Espiga")],
    services: empty
      ? []
      : [
          { key: "s1", name: "Cuidado y mejoras del sitio web", amount_cop: 180000, interval: "monthly", status: "active", next_on: day(9) },
          { key: "s2", name: "Dominio y correo del negocio", amount_cop: 96800, interval: "yearly", status: "active", next_on: day(74) },
        ],
    pending: empty || name === "clear"
      ? []
      : overdue
        ? [{ key: "c1", concept: "Cuidado del sitio web, mes anterior", amount_cop: 180000, due_on: day(-6), overdue: true }]
        : name === "due"
          ? [{ key: "c1", concept: "Cuidado del sitio web", amount_cop: 180000, due_on: day(5) }]
          : [],
    paid: empty ? [] : [{ key: "p1", concept: "Cuidado del sitio web", amount_cop: 180000, paid_at: day(-21), rail: "bre-b", receipt_id: 301, receipt_number: "A-0042" }],
    rows: empty
      ? []
      : [
          ...(quoted ? [{ id: 5, title: "Estudio para mejorar el sitio web", kind: "work", status: "quoted", quoted_price_cop: 640800, quote_detail: "Revisión de velocidad, textos y recorrido de compra.\nEntrega en 8 días hábiles.", has_quote_document: true, updated_at: day(-1) }] : []),
          { id: 4, title: "Cambiar las fotos del catálogo", kind: "work", status: "done", quoted_price_cop: null, quote_detail: null, has_quote_document: false, updated_at: day(-30) },
        ],
    chat: empty
      ? []
      : [
          { id: 1, mine: true, system: false, body: "Hola, ¿pueden cambiar el horario en la página?", created_at: day(-3) },
          { id: 2, mine: false, system: false, body: "Claro. Queda cambiado hoy en la tarde.", created_at: day(-3) },
        ],
    nextId: 100,
    materials: [
      { id: 61, label: "Logo del negocio", kind: "file", required: true, status: "pending", text: null, url: null, has_file: false },
      { id: 62, label: "Enlace a tus redes", kind: "link", required: false, status: "pending", text: null, url: null, has_file: false },
    ],
  };
}

function send(res, status, body, type = "application/json") {
  res.writeHead(status, {
    "Access-Control-Allow-Origin": SITE,
    "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
    "Access-Control-Expose-Headers": "Content-Disposition",
    "Content-Type": type,
  });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
}

function read(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

async function fields(req) {
  const raw = await read(req);
  const type = req.headers["content-type"] ?? "";
  if (type.includes("application/json")) return JSON.parse(raw.toString() || "{}");
  if (!type.includes("multipart/form-data")) return {};
  const form = await new Response(raw, { headers: { "Content-Type": type } }).formData();
  return Object.fromEntries(form.entries());
}

const account = { name: "Laura Gómez", email: "laura@example.test", email_verified: true, created_at: "2026-02-10T12:00:00Z" };

function identity(method, path, body, token, res) {
  if (path === "/google/providers") return send(res, 200, { google: false });
  const person = { ...account, email_verified: state.verified };
  if (path === "/signin") return send(res, 200, { token: "mock-account", account: person, next: null });
  if (path === "/signout") return send(res, 200, {});
  if (path === "/requests" && method === "POST") {
    if (state.name.startsWith("noportal")) return send(res, 422, { message: "No reconocemos el sitio desde el que entraste." });
    if (state.name === "portaldown") return send(res, 503, { message: "Service Unavailable" });
    if (body.redirect_uri !== REDIRECT || body.service !== "portal" || body.code_challenge_method !== "S256") return send(res, 422, { message: "Destino no permitido." });
    const id = randomUUID();
    state.requests.set(id, body);
    return send(res, 201, { request: id, service: { key: "portal", name: "Área de clientes", domain: "inflinds.com" } });
  }
  if (state.name === "expired" || token !== (state.confirmed ? "mock-account-verified" : "mock-account")) return send(res, 401, { message: "Sesión vencida." });
  if (path === "/me") return send(res, 200, { account: person });
  if (path === "/verification/send") return send(res, 202, { message: "Te enviamos un código.", retry_after: 60 });
  if (path === "/verification/confirm") {
    if (body.code !== "123456") return send(res, 422, { message: "Ese código no es correcto." });
    state.verified = true;
    state.confirmed = true;
    return send(res, 200, { token: "mock-account-verified", account: { ...account, email_verified: true }, next: null });
  }
  if (path === "/account") {
    return send(res, 200, {
      account: person,
      reauth_fresh: true,
      password: { defined: true, changed_at: "2026-10-02T12:00:00Z" },
      google: { available: false, linked: false, email: null, linked_at: null },
      sessions: [{ id: 1, current: true, device: "Chrome en este equipo", last_used_at: new Date().toISOString(), created_at: new Date().toISOString() }],
      services: state.name === "empty" || state.name === "clear" ? [] : [{ service: "merez", name: "Merez", domain: "merez.co", linked_at: "2026-05-01T12:00:00Z", last_used_at: new Date().toISOString() }],
    });
  }
  const match = path.match(/^\/requests\/([^/]+)(\/authorize)?$/);
  const request = match && state.requests.get(match[1]);
  if (!request) return send(res, 410, { message: "Este acceso venció." });
  if (!match[2]) return send(res, 200, { needs_link: !state.linked, needs_verification: !state.verified, service: { key: "portal", name: "Área de clientes", domain: "inflinds.com" } });
  if (body.action === "decline") return send(res, 200, {});
  if (!state.linked && body.action !== "link") return send(res, 409, { message: "Falta vincular." });
  state.linked = true;
  const code = randomUUID();
  state.codes.set(code, request);
  return send(res, 200, { redirect: `${REDIRECT}?code=${code}&state=${encodeURIComponent(request.state)}` });
}

function invitationBusinesses() {
  if (state.name === "invite2") return [{ id: 11, name: "Panadería La Espiga" }, { id: 12, name: "Café del Parque" }];
  return state.name === "invite0" ? [] : [{ id: 11, name: "Panadería La Espiga" }];
}

function partner(path, body, res) {
  if (state.name === "portaldown") return send(res, 503, { message: "Service Unavailable" });
  if (path === "/session") {
    if (state.name === "badlink") return send(res, 400, { error: "invalid_grant", message: "Este acceso venció." });
    const request = state.codes.get(body.code);
    state.codes.delete(body.code);
    const challenge = createHash("sha256").update(String(body.code_verifier)).digest("base64url");
    if (!request || request.code_challenge !== challenge || body.redirect_uri !== REDIRECT) return send(res, 400, { error: "invalid_grant", message: "Este acceso venció." });
    if (state.name === "guest") return send(res, 403, { error: "not_linked", message: "Revisa tu correo." });
    if (state.name === "notclient") return send(res, 403, { error: "not_client", message: "Esta cuenta no es de un cliente." });
    if (state.name.startsWith("invite")) return send(res, 409, { error: "invitation_pending", message: "Tienes una invitación.", invitation: { ticket: randomUUID(), businesses: invitationBusinesses() } });
    return send(res, 201, { token: "mock-portal" });
  }
  if (path === "/invitation") {
    const businesses = invitationBusinesses();
    state.invitationTries += 1;
    if (state.name === "inviteold" && state.invitationTries === 1) return send(res, 400, { error: "invalid_grant", message: "Esta confirmación venció." });
    if (businesses.length > 0 && !businesses.some((business) => business.id === body.business_id)) return send(res, 422, { error: "business_required", message: "Elige cuál de tus negocios quieres conectar.", businesses });
    state.name = "proposal";
    return send(res, 201, { token: "mock-portal" });
  }
  if (path === "/access") return body.token === "mock-access" ? send(res, 200, { token: "mock-portal" }) : send(res, 422, { message: "Ese enlace ya se usó o venció. Pide uno nuevo." });
  return send(res, 404, {});
}

const terms = { version: "v1", start_condition: "payment", credit_days: null, total_cents: 64080000, charge_now_cents: 32040000, payment_plan: { mode: "advance", advance_cents: 32040000, stages: [] } };

const types = {
  types: [
    { key: "web-study", name: "Estudio de mejora del sitio", summary: "Revisamos velocidad, textos y recorrido.", pricing: "quote", price_cop: null, questions: [
      { key: "site", label: "¿Cuál es el sitio?", kind: "url", required: true },
      { key: "goal", label: "¿Qué quieres mejorar?", kind: "choice", options: ["Velocidad", "Ventas", "Textos"], required: true },
      { key: "file", label: "Algo que quieras mostrarnos", kind: "file", required: false },
    ] },
    { key: "photos", name: "Cambio de fotos", summary: "Hasta diez fotos en tu sitio.", pricing: "fixed", price_cop: 96800, questions: [] },
    { key: "other", name: "Otra cosa", summary: "Cuéntanos qué necesitas y lo revisamos.", pricing: "quote", price_cop: null, questions: [] },
  ],
};

function createRequest(body, res) {
  const answers = { ...(body.answers ?? {}) };
  const files = {};
  for (const [key, value] of Object.entries(body)) {
    const found = key.match(/^(answers|files)\[(.+)\]$/);
    if (found) (found[1] === "answers" ? answers : files)[found[2]] = value;
  }
  const type = body.type && body.type !== "other" ? types.types.find((entry) => entry.key === body.type) : null;
  if (type === undefined) return send(res, 422, { message: "Ese tipo de solicitud ya no está disponible." });
  const message = String(body.message ?? "").trim();
  if (!body.type && (!body.title || !message)) return send(res, 422, { message: "Falta información.", errors: { message: ["Cuéntanos qué necesitas."] } });
  if (body.type === "other" && !message) return send(res, 422, { message: "Cuéntanos qué necesitas." });
  const rows = [];
  for (const question of type?.questions ?? []) {
    const value = question.kind === "file" ? files[question.key]?.name : String(answers[question.key] ?? "").trim();
    if (!value && question.required) return send(res, 422, { message: `Falta responder «${question.label}».` });
    if (value) rows.push({ label: question.label, kind: question.kind, value, file_id: question.kind === "file" ? 700 : null });
  }
  const fixed = type?.pricing === "fixed";
  const row = { id: (state.nextId += 1), title: String(body.title || type?.name || message.slice(0, 80)), kind: "work", status: fixed ? "quoted" : "requested", type: type ? { key: type.key, name: type.name } : null, answers: rows, quoted_price_cop: fixed ? type.price_cop : null, quote_detail: fixed ? type.name : null, has_quote_document: fixed, updated_at: day(0), thread: [{ id: (state.nextId += 1), mine: true, system: false, body: message || type.name, created_at: day(0) }] };
  state.rows.unshift(row);
  state.posted = (state.posted ?? 0) + 1;
  state.lastBody = { type: body.type ?? null, message, answers, files: Object.keys(files) };
  return send(res, 201, { request: row });
}

function receipt() {
  return `<!doctype html><html lang="es"><body><h1>Comprobante de pago A-0042</h1><dl><dt>Recibido de</dt><dd>Panadería La Espiga</dd><dt>Concepto</dt><dd>Cuidado del sitio web</dd><dt>Valor</dt><dd>$ 180.000</dd><dt>Medio</dt><dd>Transferencia Bre-B</dd></dl><small>Este comprobante no es una factura.</small><script>window.__injected = true</script></body></html>`;
}

function portal(method, path, url, body, token, res) {
  if (state.name === "expired") return send(res, 401, { message: "Sesión vencida." });
  if (token !== "mock-portal") return send(res, 401, { message: "Unauthenticated." });
  if (path === "/me") return send(res, 200, { user: state.name === "foreign" ? { name: "Carlos Ruiz", email: "carlos@example.test" } : state.name === "renamed" ? { name: account.name, email: "anterior@example.test" } : { name: account.name, email: account.email }, partner: { name: "Inflinds" }, businesses: state.businesses });
  if (path === "/logout") return send(res, 200, {});
  if (path === "/password") return send(res, 200, { ok: true });
  const match = path.match(/^\/businesses\/(\d+)(\/.*)?$/);
  if (!match || !state.businesses.some((business) => business.site_id === Number(match[1]))) return send(res, 403, { message: "No tienes acceso a ese negocio." });
  const rest = match[2] ?? "";
  const messages = (list) => list.filter((message) => message.id > Number(url.searchParams.get("after") ?? 0));
  const say = (list, text) => {
    const message = { id: (state.nextId += 1), mine: true, system: false, body: text, created_at: day(0) };
    list.push(message);
    return send(res, 201, { message });
  };

  if (rest === "") {
    return send(res, 200, {
      overview: {
        id: Number(match[1]),
        partner: { name: "Inflinds" },
        can_operate: false,
        conversation_id: 1,
        services: state.services,
        pending: state.pending,
        payment: { method: "bre-b", key: "llave-de-prueba", instructions: null },
        payments: [
          { rail: "wompi", kind: "gateway" },
          { rail: "bre-b", kind: "transfer", key: "llave-de-prueba", instructions: null },
        ],
        can_pay_online: true,
        since: "2026-02-01",
      },
    });
  }
  const chat = state.name === "two" && match[1] === "12" ? (state.second ??= [{ id: 90, mine: false, system: false, body: "Mensaje del café", created_at: day(-1) }]) : state.chat;
  if (rest === "/messages") return method === "POST" ? say(chat, body.body) : send(res, 200, { messages: messages(chat) });
  if (rest === "/payments") return send(res, 200, { payments: state.paid });
  if (rest === "/payments/301/document") return send(res, 200, receipt(), "text/html; charset=utf-8");
  if (rest === "/pay") {
    state.paying = body.key;
    state.polls = 0;
    return send(res, 200, { checkout_url: `${SELF}/checkout`, reference: "ref-1" });
  }
  if (rest === "/pay/status") {
    state.polls += 1;
    if (state.name === "unknownpay") return send(res, 200, { status: "expired" });
    if (state.polls < 2) return send(res, 200, { status: "pending" });
    const item = state.pending.find((pending) => pending.key === url.searchParams.get("key"));
    if (item) state.paid.unshift({ key: item.key, concept: item.concept, amount_cop: item.amount_cop, paid_at: day(0), rail: "wompi", receipt_id: null, receipt_number: null });
    state.pending = state.pending.filter((pending) => pending !== item);
    return send(res, 200, { status: "paid" });
  }
  if (rest === "/paid") {
    const item = state.pending.find((pending) => pending.key === body.key);
    if (!item) return send(res, 422, { message: "Ese cobro ya no está pendiente." });
    item.review = { declared_at: day(0), reference: body.reference ?? null };
    return send(res, 200, { ok: true });
  }
  if (rest === "/loyalty") {
    if (state.name === "two") return send(res, 200, { active: true, balance: match[1] === "12" ? 7 : 120, expiring: null, terms: null, rewards: [], coupons: [] });
    return state.name === "proposal"
      ? send(res, 200, { active: true, balance: 120, expiring: null, terms: null, rewards: [{ id: 1, name: "Una revisión de textos", points_cost: 100, can_redeem: true }], coupons: [] })
      : send(res, 200, { active: false, balance: 0, expiring: null, terms: null, rewards: [], coupons: [] });
  }
  if (rest === "/loyalty/redeem") return send(res, 200, { code: "PRUEBA-10", ends_on: day(30) });
  if (rest === "/requests") {
    if (method !== "POST") return send(res, 200, { requests: state.rows });
    return createRequest(body, res);
  }
  if (rest === "/request-types") {
    if (state.name === "typesdown") return send(res, 500, {});
    return state.name === "new" ? send(res, 200, types) : send(res, 404, {});
  }
  const request = rest.match(/^\/requests\/(\d+)\/(messages|accept|reject|quote-pdf)$/);
  if (request) {
    const row = state.rows.find((entry) => entry.id === Number(request[1]));
    if (!row) return send(res, 404, { message: "No encontramos esa solicitud." });
    row.thread ??= [{ id: row.id * 10, mine: false, system: false, body: "Te dejamos la propuesta. Cualquier duda, aquí.", created_at: day(-1) }];
    const shown = { ...row, thread: undefined, ...(state.name === "new" && row.status === "quoted" && !row.type ? { start_terms: terms } : {}) };
    if (state.name === "changed" && request[2] === "messages" && method !== "POST" && (state.reads += 1) > 1) shown.quoted_price_cop = 910800;
    if (request[2] === "messages") return method === "POST" ? say(row.thread, body.body) : send(res, 200, { request: shown, messages: messages(row.thread) });
    if (request[2] === "quote-pdf") return send(res, 200, "%PDF-1.4\n%%EOF\n", "application/pdf");
    if (state.name === "new" && !row.type && request[2] === "accept" && body.start_version !== terms.version) return send(res, 422, { message: "Las condiciones cambiaron. Revísalas.", start_terms: terms });
    row.status = request[2] === "accept" ? "accepted" : "rejected";
    return send(res, 200, { request: row });
  }
  if (state.name === "new" && rest === "/project-starts") {
    return send(res, 200, {
      data: [{ id: 9, quote_id: 3, status: "open", start_condition: "payment", next_step: { state: "purchase_order_needed", amount_cents: 32040000 }, project: { id: 2, number: "P-002", name: "Tienda en línea", status: "active" }, materials: state.materials }],
    });
  }
  if (state.name.startsWith("charge") && rest === "/project-starts") {
    const payment = state.name === "charge"
      ? { method: "link", checkout_url: `${SELF}/checkout`, transfer: null }
      : state.name === "chargetransfer"
        ? { method: "transfer", checkout_url: null, transfer: { rail: "bre-b", key: "llave-de-prueba", qr_image: null, instructions: "Escribe el número del proyecto.", holder: "Titular de prueba" } }
        : { method: "none", checkout_url: null, transfer: null };
    return send(res, 200, { data: [{ id: 9, quote_id: 3, status: "ready", start_condition: "payment", next_step: { state: "awaiting_payment", amount_cents: 32040000, payment }, project: null, materials: [] }] });
  }
  if (state.name === "new" && rest === "/project-starts/9/purchase-order") return send(res, 200, {});
  const material = state.name === "new" && rest.match(/^\/project-materials\/(\d+)$/);
  if (material) {
    const found = state.materials.find((entry) => entry.id === Number(material[1]));
    if (!found) return send(res, 404, {});
    Object.assign(found, { status: "received", url: body.url ?? null, has_file: Boolean(body.file) });
    return send(res, 200, found);
  }
  return send(res, 404, {});
}

createServer(async (req, res) => {
  const url = new URL(req.url, SELF);
  const method = req.method;
  if (method === "OPTIONS") return send(res, 204, {});
  if (url.pathname === "/__scenario") {
    state = fresh(url.searchParams.get("name") ?? "proposal");
    return send(res, 200, { scenario: state.name });
  }
  if (url.pathname === "/__posted") return send(res, 200, { count: state.posted ?? 0, last: state.lastBody ?? null });
  if (url.pathname === "/checkout") {
    if (state.name === "stay") {
      res.writeHead(204);
      return res.end();
    }
    res.writeHead(302, { Location: `${SITE}/login/?id=mock-transaction&env=test` });
    return res.end();
  }
  if (state.name === "down") return send(res, 503, { message: "Service Unavailable" });
  if (state.name === "rate") return send(res, 429, { message: "Too Many Attempts." });
  const body = method === "GET" ? {} : await fields(req).catch(() => ({}));
  const token = (req.headers.authorization ?? "").replace(/^Bearer /, "") || null;
  const path = url.pathname.replace(/^\/api/, "");
  if (path === "/leads") return send(res, 201, { ok: true });
  if (path.startsWith("/identity/")) return identity(method, path.slice(9), body, token, res);
  if (path.startsWith("/portal-session/")) return portal(method, path.slice(15), url, body, token, res);
  if (path.startsWith("/portal/inflinds/")) return partner(path.slice(16), body, res);
  return send(res, 404, {});
}).listen(PORT, "127.0.0.1", () => console.log(`mock client api on ${SELF} for ${SITE}`));
