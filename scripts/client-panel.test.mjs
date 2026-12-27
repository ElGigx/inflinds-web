import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { localUrls } from "./check-public-urls.mjs";
import { crossesPrivacy, isPrivatePath } from "../src/lib/private-path.ts";
import { accountSection, captured, checkoutTarget, classifyAccount, classifyLogin, webLink, withoutEntryParams } from "../src/lib/client/entry.ts";
import { ACCESS_KEY, ACCOUNT_KEY, CLAIM_KEY, DECLINED_KEY, PKCE_PREFIX, createClient } from "../src/lib/client/session.ts";
import { loadRequestTypes, parseRequestTypes, typedProblem, typedRequest } from "../src/lib/client/request-types.ts";
import { chooseSite, featureAbsent, howToPay, needsPayment, nextAction, quoteChanged, nextCharge, paymentState, products, renewal, returnedPayment, termLines } from "../src/lib/client/rules.ts";

const ORIGIN = "https://inflinds.com";

function store(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    key: (index) => [...map.keys()][index] ?? null,
    get length() {
      return map.size;
    },
  };
}

function server(routes) {
  const calls = [];
  const handler = async (url, init) => {
    const path = url.replace("https://api.test/api", "");
    const body = typeof init.body === "string" ? JSON.parse(init.body) : init.body;
    calls.push({ path, method: init.method, body, token: init.headers.Authorization ?? null, url });
    const route = routes[`${init.method} ${path.replace(/\?.*$/, "")}`];
    const found = typeof route === "function" ? route(calls.at(-1), calls) : route;
    if (!found) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify(found[1]), { status: found[0] });
  };
  return { calls, handler };
}

function client(routes, session = store(), local = store()) {
  const fake = server(routes);
  const instance = createClient({ api: "https://api.test/api", partner: "inflinds", origin: ORIGIN, fetch: fake.handler, session, local });
  return { instance, calls: fake.calls, session, local };
}

const signedIn = () => store({ [ACCOUNT_KEY]: JSON.stringify({ token: "account-token" }) });

function identity(overrides = {}) {
  let state = "";
  return {
    "GET /identity/me": [200, {}],
    "POST /identity/requests": (call) => {
      state = call.body.state;
      return [201, { request: "req-1" }];
    },
    "GET /identity/requests/req-1": [200, { needs_link: false, service: { name: "Área de clientes" } }],
    "POST /identity/requests/req-1/authorize": () => [200, { redirect: `${ORIGIN}/login/?code=c-1&state=${state}` }],
    ...overrides,
  };
}

test("every entry link of the login page is routed", () => {
  for (const search of ["?portal", "?portal=1", "?portal&claim=abc", "?claim=abc", "?access=abc", "?id=1&env=test", "?portal&id=1"]) assert.equal(classifyLogin(search), "forward", search);
  for (const search of ["", "?service=learn&request=1", "?account_access=x", "?flow=reset", "?email_undo=x", "?code=x", "?error=access_denied", "?code=x&state=s&request=r"]) assert.equal(classifyLogin(search), "sdk", search);
  assert.equal(classifyLogin("?code=x&state=s"), "portal-return");
});

test("the account page sends identity returns to the login page", () => {
  assert.equal(classifyAccount("?code=x"), "google-return");
  assert.equal(classifyAccount("?code=x&state=s"), "portal-return");
  assert.equal(classifyAccount("?error=x&request=r&state=s"), "google-return");
  assert.equal(classifyAccount("?google_error=1&error=x"), "panel");
  assert.equal(classifyAccount("?tab=security"), "panel");
  assert.equal(accountSection("?tab=services"), "services");
  assert.equal(accountSection("?google=linked"), "security");
  assert.equal(accountSection("?tab=other"), null);
});

test("claim and access are captured and removed from the address", () => {
  assert.deepEqual(captured("?portal&claim=abc"), { claim: "abc", access: null });
  assert.equal(withoutEntryParams("?portal&claim=abc&tab=security"), "?tab=security");
  assert.equal(withoutEntryParams("?access=a&id=1&env=test"), "");
});

test("only safe destinations are followed", () => {
  assert.equal(checkoutTarget("https://checkout.example.com/x"), "https://checkout.example.com/x");
  assert.equal(checkoutTarget("http://localhost:3393/pay"), "http://localhost:3393/pay");
  for (const bad of ["javascript:alert(1)", "http://evil.test/", "https://user:pw@evil.test/", "data:text/html,x", "/relative", null]) assert.equal(checkoutTarget(bad), null, String(bad));
  assert.equal(webLink("javascript:alert(1)"), null);
  assert.equal(webLink("https://a.test/x"), "https://a.test/x");
});

test("one account session gives the portal session with PKCE", async () => {
  const { instance, calls, session } = client({ ...identity(), "POST /portal/inflinds/session": [201, { token: "portal-token" }] }, signedIn());
  assert.deepEqual(await instance.open(), { kind: "ready", welcome: false });
  assert.equal(session.getItem("merez.portal.inflinds"), "portal-token");
  const created = calls.find((call) => call.path === "/identity/requests");
  const opened = calls.find((call) => call.path === "/portal/inflinds/session");
  assert.equal(created.body.redirect_uri, `${ORIGIN}/login/`);
  assert.equal(created.body.code_challenge_method, "S256");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(opened.body.code_verifier));
  assert.equal(created.body.code_challenge, Buffer.from(digest).toString("base64url"));
  assert.equal(opened.body.redirect_uri, `${ORIGIN}/login/`);
  assert.ok(calls.every((call) => !call.url.includes("account-token") && !call.url.includes("portal-token")));
});

test("the first link waits for the person", async () => {
  const { instance, calls } = client(identity({ "GET /identity/requests/req-1": [200, { needs_link: true, service: { name: "Área de clientes" } }] }), signedIn());
  const outcome = await instance.open();
  assert.equal(outcome.kind, "link");
  assert.ok(!calls.some((call) => call.path.endsWith("/authorize")));
});

test("a redirect to another place or with another state is refused", async () => {
  for (const redirect of ["https://evil.test/login/?code=c&state=x", `${ORIGIN}/login/?code=c&state=wrong`]) {
    const { instance, calls } = client(identity({ "POST /identity/requests/req-1/authorize": [200, { redirect }] }), signedIn());
    assert.equal((await instance.open()).kind, "expired");
    assert.ok(!calls.some((call) => call.path === "/portal/inflinds/session"));
  }
});

test("guests, expired sessions and failures are told apart", async () => {
  for (const reason of ["not_linked", "not_client"]) {
    const { instance } = client({ ...identity(), "POST /portal/inflinds/session": [403, { error: reason, message: "m" }] }, signedIn());
    assert.deepEqual(await instance.open(), { kind: "guest", reason, message: "m" });
  }
  assert.equal((await client({}).instance.open()).kind, "signin");
  const gone = client({ "GET /identity/me": [401, {}] }, signedIn());
  assert.equal((await gone.instance.open()).kind, "signin");
  assert.equal(gone.session.getItem(ACCOUNT_KEY), null);
  for (const status of [429, 503]) {
    const { instance, session } = client({ "GET /portal-session/me": [status, {}] }, store({ "merez.portal.inflinds": "t" }));
    const outcome = await instance.open();
    assert.equal(outcome.kind, "down");
    assert.equal(outcome.status, status);
    assert.equal(session.getItem("merez.portal.inflinds"), "t");
  }
});

test("an invitation is shown and only confirmed with the chosen business", async () => {
  const businesses = [{ id: 7, name: "Uno" }, { id: 8, name: "Dos" }];
  const { instance, calls, session, local } = client(
    {
      ...identity(),
      "POST /portal/inflinds/session": [409, { error: "invitation_pending", message: "m", invitation: { ticket: "ticket-1", businesses } }],
      "POST /portal/inflinds/invitation": (call) => (call.body.business_id ? [201, { token: "portal-token" }] : [422, { error: "business_required", businesses }]),
    },
    signedIn(),
  );
  const invitation = await instance.open();
  assert.deepEqual(invitation, { kind: "invitation", ticket: "ticket-1", businesses });
  assert.ok(!calls.some((call) => call.path === "/portal/inflinds/invitation"));
  assert.ok([...session.map.values(), ...local.map.values()].every((value) => !value.includes("ticket-1")));
  assert.equal((await instance.acceptInvitation(invitation, null)).kind, "invitation");
  assert.deepEqual(await instance.acceptInvitation(invitation, 8), { kind: "ready", welcome: false });
  assert.deepEqual(calls.at(-1).body, { ticket: "ticket-1", business_id: 8 });
  assert.ok(calls.every((call) => !call.url.includes("ticket-1")));
});

test("an expired invitation identifies again and offers the new ticket", async () => {
  let opened = 0;
  const { instance, calls } = client(
    {
      ...identity(),
      "POST /portal/inflinds/session": () => [409, { error: "invitation_pending", invitation: { ticket: `ticket-${++opened}`, businesses: [] } }],
      "POST /portal/inflinds/invitation": [400, { error: "invalid_grant" }],
    },
    signedIn(),
  );
  const first = await instance.open();
  const again = await instance.acceptInvitation(first, null);
  assert.equal(again.kind, "invitation");
  assert.equal(again.ticket, "ticket-2");
  assert.ok(again.notice);
  assert.deepEqual(calls.find((call) => call.path === "/portal/inflinds/invitation").body, { ticket: "ticket-1" });
});

test("the email claim travels once, only to the session call", async () => {
  const { instance, calls, session } = client({ ...identity(), "POST /portal/inflinds/session": [201, { token: "p" }] }, signedIn());
  instance.keepEntry("claim-1", null);
  await instance.open();
  assert.equal(calls.find((call) => call.path === "/portal/inflinds/session").body.claim, "claim-1");
  assert.equal(session.getItem(CLAIM_KEY), null);
});

test("a failure on the way keeps the email claim and the access link", async () => {
  for (const [route, keep, expected] of [["POST /portal/inflinds/session", "claim", "claim"], ["POST /portal/inflinds/access", "access", "token"]]) {
    let tries = 0;
    const { instance, calls } = client({ ...identity(), [route]: () => (++tries === 1 ? [503, {}] : [keep === "claim" ? 201 : 200, { token: "p" }]) }, signedIn());
    instance.keepEntry(keep === "claim" ? "value-1" : null, keep === "access" ? "value-1" : null);
    assert.equal((await instance.open()).kind, "down");
    assert.equal((await instance.open()).kind, "ready");
    const sent = calls.filter((call) => `${call.method} ${call.path}` === route);
    assert.equal(sent.length, 2);
    assert.equal(sent[1].body[expected], "value-1");
  }
});

test("a portal session is never shown under another account", async () => {
  const session = signedIn();
  const { instance, calls } = client({ ...identity(), "GET /portal-session/me": [200, {}], "POST /portal/inflinds/session": [201, { token: "p" }] }, session);
  await instance.open();
  await instance.open();
  assert.equal(calls.filter((call) => call.path === "/portal/inflinds/session").length, 1);
  session.setItem(ACCOUNT_KEY, JSON.stringify({ token: "someone-else" }));
  await instance.open();
  assert.equal(calls.filter((call) => call.path === "/portal/inflinds/session").length, 2);
  session.removeItem(ACCOUNT_KEY);
  assert.equal((await instance.open()).kind, "signin");
});

test("an access link opens the portal without the account", async () => {
  const { instance, session } = client({ "POST /portal/inflinds/access": [200, { token: "p" }] });
  instance.keepEntry(null, "a-1");
  assert.deepEqual(await instance.open(), { kind: "ready", welcome: true });
  assert.equal(session.getItem(ACCESS_KEY), null);
});

test("the return of an old sign-in needs its own unexpired record", async () => {
  const record = (expiresAt) => store({ [`${PKCE_PREFIX}s`]: JSON.stringify({ state: "s", verifier: "v", service: "portal", redirectUri: `${ORIGIN}/login/`, expiresAt }) });
  const good = client({ "POST /portal/inflinds/session": [201, { token: "p" }] }, store(), record(Date.now() + 1000));
  assert.equal((await good.instance.finishReturn("?code=c&state=s")).kind, "ready");
  const late = client({}, store(), record(Date.now() - 1000));
  assert.equal((await late.instance.finishReturn("?code=c&state=s")).kind, "expired");
  assert.equal(late.calls.length, 0);
});

test("signing out closes both sessions and forgets everything", async () => {
  const session = store({ [ACCOUNT_KEY]: JSON.stringify({ token: "a" }), "merez.portal.inflinds": "p", [CLAIM_KEY]: "c" });
  const { instance, calls } = client({}, session, store({ [`${PKCE_PREFIX}x`]: "{}" }));
  await instance.signOut();
  assert.deepEqual(calls.map((call) => call.path), ["/portal-session/logout", "/identity/signout"]);
  assert.equal(session.map.size, 0);
});

test("a remembered payment keeps its business", () => {
  const { instance } = client({});
  instance.rememberPayment("k", 7);
  assert.deepEqual(instance.returningPayment(), { key: "k", siteId: 7 });
  instance.forgetPayment();
  assert.equal(instance.returningPayment(), null);
});

test("only the server says a payment is made", () => {
  assert.equal(returnedPayment("paid"), "paid");
  assert.equal(returnedPayment("review"), "review");
  assert.equal(returnedPayment("pending"), "waiting");
  assert.equal(returnedPayment("approved"), "unknown");
  assert.equal(paymentState({ overdue: true, review: { declared_at: null, reference: null } }), "review");
  assert.equal(paymentState({ overdue: true }), "overdue");
  assert.equal(paymentState({}), "pending");
});

test("the home shows one thing to do, in order", () => {
  const overview = (pending) => ({ services: [], pending, payment: null });
  const due = { key: "a", concept: "A", amount_cop: 10, due_on: "2027-01-10" };
  const late = { ...due, key: "b", overdue: true };
  const quoted = { id: 1, status: "quoted" };
  assert.equal(nextAction(overview([late, due]), [quoted], []).kind, "overdue");
  assert.equal(nextAction(overview([due]), [quoted], []).kind, "proposal");
  assert.equal(nextAction(overview([due]), [], [{ next_step: { state: "purchase_order_needed" }, materials: [] }]).kind, "order");
  assert.equal(nextAction(overview([]), [], [{ next_step: null, materials: [{ required: true, status: "pending" }] }]).kind, "materials");
  assert.equal(nextAction(overview([due]), [], []).kind, "due");
  assert.equal(nextAction(overview([{ ...due, review: {} }]), [], []).kind, "clear");
  assert.deepEqual(nextCharge(overview([due, { ...due, key: "c", amount_cop: 5 }]), new Date("2026-12-26")), { on: "2027-01-10", amount: 15 });
});

test("renewals, products, payment instructions and start terms come from the data", () => {
  const today = new Date("2026-12-26T12:00:00");
  assert.equal(renewal({ interval: "yearly", status: "active", next_on: "2026-12-01" }, today).late, true);
  assert.equal(renewal({ interval: "monthly", status: "paused", next_on: null }, today).text, "Mensual · En pausa");
  assert.deepEqual(products([{ service: "merez", domain: "merez.co" }, { service: "portal", domain: "inflinds.com" }, { service: "learn", domain: "evil.test/x" }]).map((p) => p.key), ["merez"]);
  assert.match(howToPay({ payments: [{ rail: "bre-b", key: "llave-x" }] }, "Inflinds"), /llave-x/);
  assert.doesNotMatch(howToPay({ payments: [{ rail: "wompi" }], can_pay_online: false }, "Inflinds"), /Pagar»/);
  assert.equal(termLines({ start_condition: "payment", total_cents: 200000, charge_now_cents: 100000 }).length, 3);
});

test("a missing route hides the section, a failure does not", () => {
  assert.equal(featureAbsent(404), true);
  assert.equal(featureAbsent(403), true);
  for (const status of [0, 429, 500]) assert.equal(featureAbsent(status), false);
});

const offered = {
  types: [
    { key: "study", name: "Estudio", summary: "Resumen", pricing: "quote", price_cop: null, questions: [{ key: "site", label: "Sitio", kind: "url", required: true }, { key: "file", label: "Muestra", kind: "file", required: false }] },
    { key: "photos", name: "Fotos", summary: "", pricing: "fixed", price_cop: 96800, questions: [] },
    { key: "other", name: "Otra cosa", summary: "", pricing: "quote", price_cop: null, questions: [] },
  ],
};

test("request types come from the server, and only a 404 means they do not exist", async () => {
  const failing = (status) => async () => Promise.reject(Object.assign(new Error("x"), { status }));
  let asked = "";
  const found = await loadRequestTypes(async (path) => ((asked = path), offered), "/businesses/1");
  assert.equal(asked, "/businesses/1/request-types");
  assert.deepEqual(found.types.map((type) => [type.key, type.priceCop]), [["study", null], ["photos", 96800], ["other", null]]);
  assert.deepEqual(await loadRequestTypes(failing(404), "/b"), { kind: "absent" });
  for (const status of [0, 500, 429]) assert.deepEqual(await loadRequestTypes(failing(status), "/b"), { kind: "failed" });
  await assert.rejects(() => loadRequestTypes(failing(401), "/b"));
});

test("answers and files are checked before sending", () => {
  const [study, photos, other] = parseRequestTypes(offered);
  const file = (name, type, size) => new File([new Uint8Array(size)], name, { type });
  assert.match(typedProblem(study, {}, ""), /Falta responder: Sitio/);
  assert.match(typedProblem(study, { site: "mi sitio" }, ""), /enlace completo/);
  assert.match(typedProblem(study, { site: "https://a.test", file: file("a.gif", "image/gif", 10) }, ""), /PDF/);
  assert.match(typedProblem(study, { site: "https://a.test", file: file("a.png", "image/png", 1536 * 1024 + 1) }, ""), /1,5 MB/);
  assert.equal(typedProblem(study, { site: "https://a.test", file: file("a.pdf", "application/pdf", 10) }, ""), null);
  assert.equal(typedProblem(photos, {}, ""), null);
  assert.match(typedProblem(other, {}, "  "), /qué necesitas/);
});

test("a typed request carries the written text as the message", () => {
  const [study, photos] = parseRequestTypes(offered);
  assert.deepEqual(typedRequest(photos, {}, ""), { type: "photos" });
  assert.deepEqual(typedRequest(study, { site: " https://a.test " }, "Quiero cambiar"), { type: "study", message: "Quiero cambiar", answers: { site: "https://a.test" } });
  const form = typedRequest(study, { site: "https://a.test", file: new File(["x"], "a.png", { type: "image/png" }) }, "Nota");
  assert.equal(form.get("type"), "study");
  assert.equal(form.get("message"), "Nota");
  assert.equal(form.get("answers[site]"), "https://a.test");
  assert.equal(form.get("files[file]").name, "a.png");
  assert.equal(form.get("title"), null);
});

test("a missing portal service is its own state, with the account still signed in", async () => {
  const { instance, session } = client(identity({ "POST /identity/requests": [422, { message: "No reconocemos el sitio desde el que entraste." }] }), signedIn());
  assert.deepEqual(await instance.open(), { kind: "unavailable" });
  assert.ok(session.getItem(ACCOUNT_KEY));
});

test("not now is remembered until a new invitation link arrives", async () => {
  const routes = identity({ "GET /identity/requests/req-1": [200, { needs_link: true, service: { name: "Área de clientes" } }] });
  const { instance, session } = client(routes, signedIn());
  const first = await instance.open();
  assert.equal((await instance.decline(first.pending)).reason, "declined");
  assert.deepEqual(await instance.open(), { kind: "guest", reason: "declined", message: "" });
  instance.keepEntry("claim-2", null);
  assert.equal(session.getItem(DECLINED_KEY), null);
  assert.equal((await instance.open()).kind, "link");
});

test("a late 401 does not delete the session that replaced it", async () => {
  const session = store({ "merez.portal.inflinds": "old", "merez.portal.inflinds.owner": "account-token" });
  const { instance } = client({ "GET /portal-session/me": () => (session.setItem("merez.portal.inflinds", "new"), [401, {}]) }, session);
  await assert.rejects(() => instance.portal("/me"));
  assert.equal(session.getItem("merez.portal.inflinds"), "new");
  const other = signedIn();
  const account = client({ "GET /identity/me": () => (other.setItem(ACCOUNT_KEY, JSON.stringify({ token: "fresh" })), [401, {}]) }, other);
  await account.instance.open();
  assert.match(other.getItem(ACCOUNT_KEY), /fresh/);
});

test("a session opened by an access link is released when another account enters", async () => {
  const { instance, session } = client({ ...identity(), "POST /portal/inflinds/access": [200, { token: "from-link" }], "GET /portal-session/me": [200, {}], "POST /portal/inflinds/session": [201, { token: "from-account" }] });
  instance.keepEntry(null, "access-1");
  await instance.open();
  assert.equal(instance.openedByAccess(), true);
  await instance.open();
  assert.equal(session.getItem("merez.portal.inflinds"), "from-link");
  instance.keepAccount("account-token");
  await instance.open();
  assert.equal(session.getItem("merez.portal.inflinds"), "from-account");
  assert.equal(instance.openedByAccess(), false);
});

test("the chosen business survives a new session while it is still listed", () => {
  const list = [{ site_id: 1 }, { site_id: 2 }, { site_id: 3 }];
  assert.equal(chooseSite(list, 2, 3), 2);
  assert.equal(chooseSite(list, 9, 3), 3);
  assert.equal(chooseSite(list, null, null), 1);
  assert.equal(chooseSite([], 2, null), null);
});

test("a proposal that changed is not the one on screen", () => {
  const terms = { version: "v1", total_cents: 100, charge_now_cents: 50 };
  const shown = { status: "quoted", title: "Sitio", quoted_price_cop: 100, quote_detail: "A", has_quote_document: false, start_terms: terms };
  assert.equal(quoteChanged(shown, { ...shown, start_terms: { ...terms } }), false);
  assert.equal(quoteChanged(shown, { ...shown, quoted_price_cop: 200 }), true);
  assert.equal(quoteChanged(shown, { ...shown, quote_detail: "B" }), true);
  assert.equal(quoteChanged(shown, { ...shown, start_terms: { ...terms, version: "v2" } }), true);
  assert.equal(quoteChanged(shown, { ...shown, start_terms: null }), true);
});

test("an initial charge to pay is the next action", () => {
  const start = { quote_id: 1, materials: [], project: null, next_step: { state: "awaiting_payment", amount_cents: 100, payment: null } };
  assert.equal(needsPayment(start), true);
  assert.equal(nextAction({ pending: [], upcoming: [] }, [], [start]).kind, "charge");
});

test("private pages are the account ones and crossing them loads a new document", () => {
  for (const path of ["/login", "/login/", "/account/", "/auth/google/done", "/auth/google/done/"]) assert.equal(isPrivatePath(path), true, path);
  for (const path of ["/", "/logs/", "/accounts/", "/apps/accounts-receivable/", "/auth/"]) assert.equal(isPrivatePath(path), false, path);
  assert.equal(crossesPrivacy("https://inflinds.com/", "/login/"), true);
  assert.equal(crossesPrivacy("https://inflinds.com/account/", "/"), true);
  assert.equal(crossesPrivacy("https://inflinds.com/", "/pricing/"), false);
  assert.equal(crossesPrivacy("https://inflinds.com/", "https://other.test/login/"), false);
  for (const name of ["MetaPixel", "MerezSdk", "MerezAnalytics"]) assert.match(readFileSync(new URL(`../src/components/${name}.tsx`, import.meta.url), "utf8"), /isPrivatePath\(pathname\)/, name);
  assert.match(readFileSync(new URL("../src/proxy.ts", import.meta.url), "utf8"), /"\/auth\/google\/done\/:path\*"/);
});

test("a production build refuses addresses of this computer", () => {
  for (const value of ["http://localhost:8000/api", "http://127.0.0.1/api", "http://app.localhost", "http://[::1]:3000", "localhost:3000", "http://0.0.0.0"]) assert.deepEqual(localUrls({ NEXT_PUBLIC_MEREZ_API_URL: value }), ["NEXT_PUBLIC_MEREZ_API_URL"], value);
  assert.deepEqual(localUrls({ NEXT_PUBLIC_MEREZ_ACCOUNT_HOME: "http://localhost:3392" }), ["NEXT_PUBLIC_MEREZ_ACCOUNT_HOME"]);
  assert.deepEqual(localUrls({ NEXT_PUBLIC_MEREZ_API_URL: "https://api.merez.co/api/v1", NEXT_PUBLIC_MEREZ_ACCOUNT_HOME: "" }), []);
  assert.match(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).scripts.build, /^node scripts\/check-public-urls\.mjs &&/);
});

test("the guest form keeps air under its title", () => {
  assert.match(readFileSync(new URL("../src/components/account/panel.css", import.meta.url), "utf8"), /\.cp \.next \.form\{margin-top:18px\}/);
});
