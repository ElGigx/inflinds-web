import assert from "node:assert/strict";
import { test } from "node:test";
import { accountSection, captured, checkoutTarget, classifyAccount, classifyLogin, webLink, withoutEntryParams } from "../src/lib/client/entry.ts";
import { ACCESS_KEY, ACCOUNT_KEY, CLAIM_KEY, PKCE_PREFIX, createClient } from "../src/lib/client/session.ts";
import { loadRequestTypes, missingAnswer, parseRequestTypes, typedRequest } from "../src/lib/client/request-types.ts";
import { featureAbsent, howToPay, nextAction, nextCharge, paymentState, products, renewal, returnedPayment, termLines } from "../src/lib/client/rules.ts";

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

test("request types appear only when the server has them", async () => {
  let asked = 0;
  assert.equal(await loadRequestTypes(async () => ++asked, "/businesses/1", ""), null);
  assert.equal(asked, 0);
  assert.equal(await loadRequestTypes(async () => Promise.reject(new Error("404")), "/businesses/1", "types"), null);
  assert.equal(parseRequestTypes({ types: [] }), null);
  assert.equal(parseRequestTypes({ types: [{ key: "a", name: "A", questions: [{ key: "q", label: "Q", kind: "color" }] }] }), null);
  const types = parseRequestTypes({ types: [{ key: "a", name: "A", questions: [{ key: "q", label: "Sitio", kind: "url", required: true }] }] });
  assert.equal(missingAnswer(types[0], {}).key, "q");
  assert.equal(typedRequest(types[0], { q: "https://a.test" }, "más").get("message"), "Sitio: https://a.test\nmás");
});
