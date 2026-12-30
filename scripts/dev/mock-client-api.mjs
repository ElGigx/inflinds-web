import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.MOCK_PORT ?? 3393);
const SITE = process.env.MOCK_SITE ?? "http://localhost:3392";
const SELF = `http://localhost:${PORT}`;
const REDIRECT = `${SITE}/login/`;

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

const WORK = ["chargereview", "work", "materials", "review", "last", "extra", "price", "toquote", "rejected", "silence", "team", "delivered", "expiredreview", "code", "moved", "stuck", "lost", "photos", "noname", "two", "noproject", "many", "pages", "vchanged", "answered", "finishing", "codetwo", "codespent", "codelate", "silentreview", "oldserver", "oldcode"];
const OLD = ["oldserver", "oldcode"];
const CODE = "246810";
const CODED = ["code", "codetwo", "codespent", "codelate"];
const PER_PAGE = 20;
const proof = [
  { title: "Diseño de la página de inicio", type: "link", url: "https://prueba.example.test/v1" },
  { title: "Manual de uso", type: "file", file_id: 81, file_name: "manual.pdf" },
  { title: "Colores", type: "note", text: "Usamos los colores del aviso del local." },
];
const care = { name: "Cuidado del sitio", amount_cents: 6480000, interval: "monthly", first_charge_days: 30, included_units: 2 };

function makeProject(name) {
  const review = (over = {}) => ({ status: "pending", report: "Esta es la primera versión de tu sitio: inicio, menú de panes y contacto.\nMira cómo se ve en tu celular.", proofs: proof, photo_ids: [], billing_cents: 64080000, next_services: [], requires_code: false, expires_at: `${day(12)}T23:00:00+00:00`, ...over });
  const stage = (id, label, status, over = {}) => ({ id, name: label, status, rounds: { included: 2, used: 0 }, review: null, change_quote: null, changes_in_review: false, ...over });
  const base = { id: 2, number: "P-002", name: "Sitio de la panadería", status: "active", waiting_for_you: false, due_on: day(11), delivery: null };
  const extra = [{ name: "Cambios adicionales · Diseño", amount_cents: 6480000 }];
  const next = stage(23, "Publicación", "pending");
  const first = stage(21, "Contenidos", "paid", { review: review({ status: "accepted" }) });
  const sent = (over, rounds = { included: 2, used: 0 }) => ({ ...base, waiting_for_you: true, stages: [first, stage(22, "Diseño", "submitted", { rounds, review: review(over) }), next] });
  if (name === "materials") return { ...base, waiting_for_you: true, due_on: null, stages: [stage(21, "Contenidos", "in_progress"), stage(22, "Diseño", "pending"), next] };
  if (name === "silence") return { ...base, status: "paused", waiting_for_you: true, stages: [stage(21, "Contenidos", "in_progress"), stage(22, "Diseño", "pending"), next] };
  if (name === "team") return { ...base, status: "paused", stages: [first, stage(22, "Diseño", "in_progress"), next] };
  if (["review", "chargereview", "moved", "stuck", "lost", "noname", "two", "many", "pages", "vchanged", "answered", "oldserver"].includes(name)) return sent({}, name === "many" ? { included: 2, used: 1 } : undefined);
  if (name === "expiredreview") return sent({ status: "expired", expires_at: day(-1) });
  if (CODED.includes(name) || name === "oldcode") return sent({ requires_code: true });
  if (name === "silentreview") return { ...sent({}), status: "paused" };
  if (name === "photos") return sent({ proofs: [], photo_ids: [91, 92] });
  if (name === "extra") {
    const work = sent({}, { included: 2, used: 3 });
    work.stages[1].extras = extra;
    return work;
  }
  if (name === "last" || name === "finishing") return { ...sent({ next_services: [care] }, { included: 2, used: 2 }), stages: [first, stage(22, "Publicación", "submitted", { rounds: { included: 2, used: 2 }, review: review({ next_services: [care] }) })] };
  const open = (over) => ({ ...base, stages: [first, stage(22, "Diseño", "in_progress", over), next] });
  if (name === "price") return { ...open({ rounds: { included: 2, used: 3 }, change_quote: { amount_cents: 6480000, reason: "- Agregar una sección de recetas\n- Cambiar las fotos del menú", round: 3 } }), waiting_for_you: true };
  if (name === "toquote") return open({ rounds: { included: 2, used: 3 }, changes_in_review: true });
  if (name === "rejected") return open({ rounds: { included: 2, used: 3 }, change_price_rejected: true });
  if (name === "delivered") {
    const row = (label, at) => ({ name: label, report: "Quedó publicado y revisado en celular y computador.", accepted_at: `${day(at)}T15:00:00+00:00`, accepted_by: "Laura Gómez", proofs: proof.slice(0, 2) });
    return { ...base, status: "finished", stages: [first, stage(23, "Publicación", "billed", { review: review({ status: "accepted" }) })], delivery: { delivered_at: `${day(-1)}T15:00:00+00:00`, stages: [row("Diseño", -6), row("Publicación", -1)], next_services: [care] } };
  }
  return open({});
}

let state = fresh("proposal");

const digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

function chargeOf(stage) {
  const lines = [{ kind: "stage", name: stage.name, amount_cents: stage.review.billing_cents }, ...(stage.extras ?? []).map((row) => ({ kind: "extra", ...row }))].filter((row) => row.amount_cents > 0);
  return { total_cents: lines.reduce((sum, row) => sum + row.amount_cents, 0), lines };
}

function codeState(stage) {
  if (!stage.review.requires_code || stage.review.status !== "pending") return null;
  const live = state.code.expires > Date.now();
  const at = (value) => new Date(value).toISOString();
  return {
    channels: [{ channel: "email", to: "l***@example.test" }, ...(state.name === "codetwo" ? [{ channel: "whatsapp", to: "*** *** 4567" }] : [])],
    sends_left: state.code.left,
    next_send_at: state.code.next > Date.now() ? at(state.code.next) : null,
    expires_at: live ? at(state.code.expires) : null,
    attempts_left: live ? state.code.attempts : null,
  };
}

const reviewVersion = (stage) => digest([stage.id, stage.review.report, stage.review.proofs, chargeOf(stage), stage.rounds]);
const quoteVersion = (stage) => digest(stage.change_quote);

function pausedBy(work) {
  if (work.status !== "paused") return null;
  if (state.name === "team") return "other";
  return state.name === "silence" ? "materials" : "silence";
}

function present(work) {
  const stages = work.stages.map(({ extras, ...stage }) => {
    if (OLD.includes(state.name)) return stage;
    const whole = { ...stage, extras };
    return {
      ...stage,
      review: stage.review && { ...stage.review, code: codeState(stage), version: reviewVersion(whole), charge: chargeOf(whole) },
      change_quote: stage.change_quote && { ...stage.change_quote, version: quoteVersion(stage) },
      change_price_rejected: stage.change_price_rejected ?? false,
    };
  });
  return { ...work, stages, ...(OLD.includes(state.name) ? {} : { pause_reason: pausedBy(work) }) };
}

const paid = (stage) => ["accepted", "billed", "paid"].includes(stage.status);

function summary(work) {
  return { id: work.id, number: work.number, name: work.name, status: work.status, pause_reason: pausedBy(work), waiting_for_you: work.waiting_for_you, due_on: work.due_on, stages_total: work.stages.length, stages_approved: work.stages.filter(paid).length, current_stage: work.stages.find((stage) => !paid(stage))?.name ?? null, delivered_at: work.delivery?.delivered_at ?? null };
}

function sideWork(id) {
  const [first] = state.project.stages;
  const done = id === 4;
  return { ...state.project, id, number: `P-${String(id).padStart(3, "0")}`, name: id === 3 ? "Redes de enero" : done ? "Tarjetas de presentación" : `Trabajo de prueba ${id}`, status: done ? "finished" : "active", waiting_for_you: false, stages: [{ ...first, id: id * 10 + 1, name: "Piezas del mes", status: done ? "paid" : "in_progress", review: null }], delivery: done ? { delivered_at: `${day(-20)}T15:00:00+00:00`, stages: [], next_services: [] } : null };
}

function sideWorks() {
  if (state.name === "many") return [3, 4].map(sideWork);
  if (state.name === "finishing") return [sideWork(1)];
  return state.name === "pages" ? Array.from({ length: 22 }, (_, index) => sideWork(30 - index)) : [];
}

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
    code: { left: name === "codespent" ? 0 : 3, next: 0, expires: 0, attempts: 0 },
    answers: {},
    codes: new Map(),
    requests: new Map(),
    paying: null,
    polls: 0,
    invitationTries: 0,
    businesses: name === "ended" ? [{ ...business(11, "Panadería La Espiga"), link: { status: "ended", ended_at: day(-20) } }] : name === "two" ? [business(11, "Panadería La Espiga"), business(12, "Café del Parque")] : [business(11, "Panadería La Espiga")],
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
        : name === "due" || name === "transfer"
          ? [{ key: "c1", concept: "Cuidado del sitio web", amount_cop: 180000, due_on: day(5) }]
          : [],
    paid: empty ? [] : [{ key: "p1", concept: "Cuidado del sitio web", amount_cop: 180000, paid_at: day(-21), rail: "wompi", receipt_id: 301, receipt_number: "A-0042" }],
    rows: name === "ended"
      ? [{ id: 3, title: "Rediseño de la página de inicio", kind: "work", status: "accepted", quoted_price_cop: 640800, quote_detail: null, has_quote_document: true, updated_at: day(-60) }]
      : empty
      ? []
      : [
          ...(name.startsWith("plan")
            ? [
                { id: 7, title: "Cambiar el horario", kind: "work", status: "requested", attention: { category: "adjustment", handling: "included", respond_by: new Date(Date.now() + 20 * 3600000).toISOString() }, quoted_price_cop: null, quote_detail: null, has_quote_document: false, updated_at: day(0) },
                { id: 6, title: "La página no abre", kind: "work", status: "requested", attention: { category: "fault", handling: "person", respond_by: new Date(Date.now() - 3600000).toISOString() }, quoted_price_cop: null, quote_detail: null, has_quote_document: false, updated_at: day(0) },
              ]
            : []),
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
    posts: {},
    project: WORK.includes(name) ? makeProject(name) : null,
    kit: [
      { id: 71, label: "Logo del negocio", kind: "file", required: true, status: "pending", text: null, url: null, has_file: false, received_at: null },
      { id: 72, label: "Texto de quiénes son", kind: "text", required: true, status: "pending", text: null, url: null, has_file: false, received_at: null },
      { id: 73, label: "Enlace a tus redes", kind: "link", required: false, status: "pending", text: null, url: null, has_file: false, received_at: null },
      { id: 74, label: "Horario de atención", kind: "text", required: true, status: "received", text: "Lunes a sábado, 6 a. m. a 7 p. m.", url: null, has_file: false, received_at: `${day(-2)}T15:00:00+00:00` },
    ],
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
    { key: "web-study", name: "Estudio de mejora del sitio", summary: "Revisamos velocidad, textos y recorrido.", category: "new_work", pricing: "quote", price_cop: null, questions: [
      { key: "site", label: "¿Cuál es el sitio?", kind: "url", required: true },
      { key: "goal", label: "¿Qué quieres mejorar?", kind: "choice", options: ["Velocidad", "Ventas", "Textos"], required: true },
      { key: "file", label: "Algo que quieras mostrarnos", kind: "file", required: false },
    ] },
    { key: "text-change", name: "Ajustar un texto", summary: "Un cambio corto en tu sitio.", category: "adjustment", pricing: "quote", price_cop: null, questions: [{ key: "page", label: "¿En qué página está?", kind: "text", required: true }] },
    { key: "photos", name: "Cambio de fotos", summary: "Hasta diez fotos en tu sitio.", category: "new_work", pricing: "fixed", price_cop: 96800, questions: [] },
    { key: "other", name: "Otra cosa", summary: "Cuéntanos qué necesitas y lo revisamos.", category: null, pricing: "quote", price_cop: null, questions: [] },
  ],
};

const secure = (value) => /^https:\/\/[^\s]+$/.test(value ?? "") && value.length <= 500;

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
    const typed = String(answers[question.key] ?? "").trim();
    const value = files[question.key]?.name ?? typed;
    if (question.kind === "file" && !files[question.key] && typed && !secure(typed)) return send(res, 422, { message: `Pega un enlace completo que empiece por https:// en «${question.label}».` });
    if (!value && question.required) return send(res, 422, { message: `Falta responder «${question.label}».` });
    if (value) rows.push({ label: question.label, kind: question.kind === "file" && !files[question.key] ? "url" : question.kind, value, file_id: files[question.key] ? 700 : null });
  }
  const fixed = type?.pricing === "fixed";
  const row = { id: (state.nextId += 1), title: String(body.title || type?.name || message.slice(0, 80)), kind: "work", status: fixed ? "quoted" : "requested", type: type ? { key: type.key, name: type.name } : null, answers: rows, quoted_price_cop: fixed ? type.price_cop : null, quote_detail: fixed ? type.name : null, has_quote_document: fixed, updated_at: day(0), thread: [{ id: (state.nextId += 1), mine: true, system: false, body: message || type.name, created_at: day(0) }] };
  state.rows.unshift(row);
  state.posted = (state.posted ?? 0) + 1;
  state.lastBody = { type: body.type ?? null, message, answers, files: Object.keys(files) };
  return send(res, 201, { request: row });
}

function receipt() {
  return `<!doctype html><html lang="es"><body><h1>Comprobante de pago A-0042</h1><dl><dt>Recibido de</dt><dd>Panadería La Espiga</dd><dt>Concepto</dt><dd>Cuidado del sitio web</dd><dt>Valor</dt><dd>$ 180.000</dd><dt>Medio</dt><dd>Transferencia bancaria</dd></dl><small>Este comprobante no es una factura.</small><script>window.__injected = true</script></body></html>`;
}

function portal(method, path, url, body, token, res) {
  if (state.name === "expired") return send(res, 401, { message: "Sesión vencida." });
  if (token !== "mock-portal") return send(res, 401, { message: "Unauthenticated." });
  if (path === "/me") return send(res, 200, { user: state.name === "foreign" ? { name: "Carlos Ruiz", email: "carlos@example.test" } : state.name === "noname" ? { name: "", email: account.email } : state.name === "renamed" ? { name: account.name, email: "anterior@example.test" } : { name: account.name, email: account.email }, partner: { name: "Inflinds" }, businesses: state.businesses });
  if (path === "/logout") return send(res, 200, {});
  if (path === "/password") return send(res, 200, { ok: true });
  const match = path.match(/^\/businesses\/(\d+)(\/.*)?$/);
  if (!match || !state.businesses.some((business) => business.site_id === Number(match[1]))) return send(res, 403, { message: "No tienes acceso a ese negocio." });
  const rest = match[2] ?? "";
  if (state.name === "shared" && ["", "/payments", "/project-starts"].includes(rest)) return send(res, 403, { message: "Tu proveedor tiene este negocio junto con otro en la misma ficha. Mientras los separa, aquí solo puedes ver tus mensajes y solicitudes. Escríbele para que lo resuelva.", error: "shared_record" });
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
        payment: state.name === "transfer" ? { method: "bre-b", key: "llave-de-prueba", instructions: null } : null,
        payments: [{ rail: "wompi", kind: "gateway" }, ...(state.name === "transfer" ? [{ rail: "bre-b", kind: "transfer", key: "llave-de-prueba", instructions: null }] : [])],
        can_pay_online: true,
        since: "2026-02-01",
        ...(state.name.startsWith("assistant") ? { assistant: { available: true, name: "Merez", voice: true, balance: state.name === "assistantempty" ? 0 : 120 } } : {}),
      },
    });
  }
  const chat = state.name === "two" && match[1] === "12" ? (state.second ??= [{ id: 90, mine: false, system: false, body: "Mensaje del café", created_at: day(-1) }]) : state.chat;
  if (rest === "/messages") return method === "POST" ? say(chat, body.body) : send(res, 200, { messages: messages(chat) });
  if (state.name.startsWith("assistant") && rest.startsWith("/assistant/")) {
    if (rest === "/assistant/documents/3") return send(res, 200, "%PDF-1.4\n%%EOF\n", "application/pdf");
    if (/^\/assistant\/proposals\/\d+\/(apply|dismiss)$/.test(rest)) return send(res, 200, {});
    if (state.name === "assistantdown") return send(res, 503, { code: "ai_unavailable" });
    const spoken = rest === "/assistant/voice";
    if (spoken && !body.audio?.size) return send(res, 422, { code: "empty_transcript" });
    return send(res, 201, {
      reply: "Te preparé el cambio de horario y te dejo la propuesta vigente.",
      conversation_id: "mock-thread",
      balance: 118,
      ...(spoken ? { transcript: "Cambia el horario de los sábados y muéstrame la propuesta.", voice: { seconds: Number(body.duration_seconds) } } : {}),
      documents: [{ id: 3, title: "Propuesta de mejora del sitio", kind: "quote" }],
      proposals: [{ id: 41, title: "Cambiar el horario del sábado", summary: "De 7 a. m. a 2 p. m.", status: "pending" }],
    });
  }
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
    const included = { plan: { name: "Mantenimiento Base", state: "active", limit: 2, used: 1, remaining: 1 }, planunit: { name: "Mantenimiento Base", state: "active", limit: 4, used: 1, remaining: 3, unit: "medias horas" }, planfew: { name: "Mantenimiento Base", state: "active", limit: 2, used: 1, remaining: 1, unit: "medias horas" }, planout: { name: "Mantenimiento Base", state: "active", limit: 2, used: 2, remaining: 0 }, planlate: { name: "Mantenimiento Base", state: "overdue", limit: 2, used: 0, remaining: 2 } }[state.name];
    return state.name === "new" || included ? send(res, 200, { types: types.types.map((type) => ({ ...type, included_units: included && type.category === "adjustment" ? (included.unit ? 2 : 1) : null })), included: included ? { unit: null, ...included } : null }) : send(res, 404, {});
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
      : ["chargetransfer", "chargereview"].includes(state.name)
        ? { method: "transfer", checkout_url: null, transfer: { rail: "bre-b", key: "llave-de-prueba", qr_image: "https://media.merez.co/prueba/qr.png", instructions: "Escribe el número del proyecto.", holder: "Titular de prueba" } }
        : { method: "none", checkout_url: null, transfer: null };
    const waiting = { id: 9, quote_id: 3, status: "ready", start_condition: "payment", next_step: { state: "awaiting_payment", amount_cents: 32040000, payment }, project: null, materials: [] };
    const started = state.project && { ...waiting, id: 7, status: "started", next_step: { state: "started", amount_cents: 0, payment: null }, project: { id: 2, number: "P-002", name: state.project.name, status: "active" } };
    return send(res, 200, { data: started ? [waiting, started] : [waiting] });
  }
  if (state.name === "new" && rest === "/project-starts/9/purchase-order") return send(res, 200, {});
  const material = state.name === "new" && rest.match(/^\/project-materials\/(\d+)$/);
  if (material) {
    const found = state.materials.find((entry) => entry.id === Number(material[1]));
    if (!found) return send(res, 404, {});
    Object.assign(found, { status: "received", url: body.url ?? null, has_file: Boolean(body.file) });
    return send(res, 200, found);
  }
  if (state.project) {
    const work = state.project;
    const count = () => (state.posts[rest] = (state.posts[rest] ?? 0) + 1);
    if (rest === "/project-starts") {
      const row = (id, project, materials) => ({ id, quote_id: id, status: "started", start_condition: "payment", next_step: { state: "started", amount_cents: 0, payment: null }, project: project && { id: project.id, number: project.number, name: project.name, status: project.status }, materials });
      const kept = ["materials", "silence", "oldserver"].includes(state.name) ? state.kit : state.kit.map((entry) => ({ ...entry, status: "received", received_at: `${day(-9)}T15:00:00+00:00` }));
      const rows = [row(9, work, kept)];
      if (state.name === "many") rows.push(row(8, { id: 3, number: "P-001", name: "Redes de enero", status: "active" }, []));
      return send(res, 200, { data: rows });
    }
    if (rest === "/projects" && method === "GET") {
      if (state.name === "noproject" || OLD.includes(state.name)) return send(res, 404, {});
      const all = state.name === "two" && match[1] === "12" ? [] : [...sideWorks(), work].sort((first, second) => second.id - first.id);
      const page = Number(url.searchParams.get("page") ?? 1);
      return send(res, 200, { data: all.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(summary), meta: { current_page: page, last_page: Math.max(1, Math.ceil(all.length / PER_PAGE)), total: all.length } });
    }
    if (rest === "/projects/2" && method === "GET") {
      if (state.name === "noproject") return send(res, 404, {});
      state.reads += 1;
      if (state.name === "moved" && state.reads === 2) work.stages[1].review.report = "Versión nueva: cambiamos la portada.";
      if (state.name === "two" && match[1] === "12") return send(res, 404, {});
      return send(res, 200, present(work));
    }
    const side = rest.match(/^\/projects\/(\d+)$/);
    if (side) return send(res, 200, present(sideWork(Number(side[1]))));
    const file = rest.match(/^\/projects\/2\/files\/(\d+)$/);
    if (file && file[1] === "81") return send(res, 200, Buffer.from("%PDF-1.4\n%%EOF"), "application/pdf");
    if (file) return send(res, 200, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"), "image/png");
    const answer = rest.match(/^\/project-stages\/(\d+)\/(accept|request-changes|change-quote|code)$/);
    if (answer && method === "POST") {
      count();
      const stage = work.stages.find((entry) => entry.id === Number(answer[1]));
      if (!stage) return send(res, 404, {});
      state.lastBody = body;
      if (OLD.includes(state.name)) delete body.version;
      if (answer[2] === "code") {
        if (OLD.includes(state.name)) return send(res, 404, {});
        if (stage.status !== "submitted") return send(res, 409, { message: "Esta etapa no está esperando tu respuesta.", reason: "not_waiting" });
        const known = codeState(stage);
        const channel = body.channel ?? known?.channels[0].channel;
        if (!known) return send(res, 422, { message: "Este documento no pide código.", reason: "no_code" });
        if (!known.channels.some((entry) => entry.channel === channel)) return send(res, 422, { message: "Ese medio no está disponible para este documento.", reason: "no_channel" });
        if (state.code.left <= 0) return send(res, 429, { message: "Ya se enviaron los códigos permitidos. Pídele al negocio un enlace nuevo.", reason: "too_many_codes" });
        if (state.code.next > Date.now()) return send(res, 429, { message: "Espera un minuto antes de pedir otro código.", reason: "cooldown" });
        if (state.name === "codelate" && !state.failed) {
          state.failed = true;
          return send(res, 502, { message: "No pudimos enviar el código. Inténtalo de nuevo en un momento.", reason: "delivery_failed" });
        }
        state.code = { left: state.code.left - 1, next: Date.now() + (state.name === "codelate" ? 3000 : 60000), expires: Date.now() + (state.name === "codelate" ? 6000 : 600000), attempts: 5 };
        return send(res, 200, present(work));
      }
      const given = JSON.stringify([answer[2], body.version, body.text ?? body.decision ?? null]);
      if (body.version && state.answers[stage.id] === given) return send(res, 200, present(work));
      const current = answer[2] === "change-quote" ? stage.change_quote && quoteVersion(stage) : stage.review && stage.status === "submitted" && reviewVersion(stage);
      if (state.name === "vchanged" && !stage.extras) {
        stage.extras = [{ name: "Cambios adicionales · Diseño", amount_cents: 6480000 }];
        return send(res, 409, { message: "Lo que ibas a responder cambió. Revísalo de nuevo antes de continuar.", reason: "version_changed" });
      }
      if (state.name === "answered") {
        if (answer[2] === "request-changes") Object.assign(stage, { status: "in_progress", review: null, rounds: { ...stage.rounds, used: stage.rounds.used + 1 } });
        else stage.status = "billed";
        return send(res, 409, { message: "Esta etapa no está esperando tu respuesta.", reason: "not_waiting" });
      }
      if (body.version && current && body.version !== current) return send(res, 409, { message: "Lo que ibas a responder cambió. Revísalo de nuevo antes de continuar.", reason: "version_changed" });
      if (answer[2] === "change-quote") {
        if (!stage.change_quote) return send(res, 409, { message: "Este valor ya no está pendiente de tu respuesta.", reason: "no_change" });
        if (stage.change_quote.amount_cents !== body.amount_cents) return send(res, 409, { message: "El valor cambió. Revísalo antes de responder.", reason: "amount_changed" });
        stage.change_quote = null;
        stage.change_price_rejected = body.decision === "reject";
        work.waiting_for_you = false;
        state.answers[stage.id] = given;
        return send(res, 200, present(work));
      }
      if (stage.status !== "submitted") return send(res, 409, { message: "Esta etapa no está esperando tu respuesta.", reason: "not_waiting" });
      if (state.name === "stuck") return send(res, 409, { message: "El documento cambió después de enviarte el enlace. Pídele al negocio uno nuevo.", reason: "changed" });
      if (answer[2] === "accept") {
        if (String(body.signer_name ?? "").length < 3 || body.consent !== true) return send(res, 422, { message: "Falta tu nombre.", errors: { signer_name: ["Escribe tu nombre completo."] } });
        if (stage.review.requires_code) {
          if (state.code.expires <= Date.now()) return send(res, 422, { message: "Pide un código nuevo para aceptar.", reason: "code_missing" });
          if (state.code.attempts <= 0) return send(res, 429, { message: "Demasiados intentos con este código. Pide uno nuevo.", reason: "code_locked" });
          state.code.attempts -= 1;
          if (body.code !== CODE) return send(res, 422, { message: "El código no es correcto.", reason: "code_wrong" });
          stage.review.status = "accepted";
        }
        const total = chargeOf(stage).total_cents;
        stage.status = "billed";
        const following = work.stages.find((entry) => entry.status === "pending");
        if (following) following.status = "in_progress";
        if (state.name === "finishing") work.status = "finished";
        if (total > 0) state.pending.push({ key: "stage-1", concept: `Etapa ${stage.name}`, amount_cop: total / 100, due_on: day(5) });
      } else {
        if (String(body.text ?? "").length < 3 || body.text.length > 500) return send(res, 422, { message: "Revisa el texto." });
        stage.rounds.used += 1;
        stage.status = "in_progress";
        stage.review = null;
        stage.changes_in_review = stage.rounds.used > stage.rounds.included;
      }
      work.waiting_for_you = false;
      if (work.status === "paused") work.status = "active";
      state.answers[stage.id] = given;
      if (state.name === "lost") return res.destroy();
      return send(res, 200, present(work));
    }
    const sent = rest.match(/^\/project-materials\/(\d+)$/);
    if (sent && method === "POST") {
      count();
      const found = state.kit.find((entry) => entry.id === Number(sent[1]));
      if (!found) return send(res, 404, {});
      if (found.kind === "text" && !body.text) return send(res, 422, { message: "Escribe la información." });
      if (found.kind === "link" && !/^https?:\/\//.test(body.url ?? "")) return send(res, 422, { message: "Pega un enlace completo que empiece por https://" });
      state.lastBody = { ...body, file: Boolean(body.file) };
      if (found.kind === "file" && !body.file && (OLD.includes(state.name) || !body.url)) return send(res, 422, { message: "Adjunta el archivo o pega un enlace." });
      if (found.kind === "file" && !body.file && !secure(body.url)) return send(res, 422, { message: "Pega un enlace completo que empiece por https://" });
      Object.assign(found, { status: "received", text: body.text ?? null, url: body.url ?? null, has_file: Boolean(body.file), received_at: new Date().toISOString() });
      if (work.status === "paused") Object.assign(work, { status: "active", due_on: day(16) });
      if (!state.kit.some((entry) => entry.required && entry.status === "pending")) Object.assign(work, { waiting_for_you: false, due_on: work.due_on ?? day(14) });
      return send(res, 200, found);
    }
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
  if (url.pathname === "/__posted") return send(res, 200, { count: state.posted ?? 0, last: state.lastBody ?? null, posts: state.posts });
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
  if (path === "/portal/address/brand") return (url.searchParams.get("host") ?? "").startsWith("panaderia.") ? send(res, 200, { data: { name: "Panadería La Espiga", colors: { brand: "#8a3b12", ink: "#1c130d", paper: "#fbf6ef", accent: "#7a4a00" } } }) : send(res, 404, {});
  if (path === "/leads") return send(res, 201, { ok: true });
  if (path.startsWith("/identity/")) return identity(method, path.slice(9), body, token, res);
  if (path.startsWith("/portal-session/")) return portal(method, path.slice(15), url, body, token, res);
  if (path.startsWith("/portal/inflinds/")) return partner(path.slice(16), body, res);
  return send(res, 404, {});
}).listen(PORT, "127.0.0.1", () => console.log(`mock client api on ${SELF} for ${SITE}`));
