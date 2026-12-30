import assert from "node:assert/strict";
import { test } from "node:test";
import { assistantError, assistantMode, readAssistant, readHistory, readProposal, readTurn, reachedServer } from "../src/lib/client/assistant.ts";
import { readCredits, readEntries, rememberTopUp, returningTopUp, topUpState, wompiAddress } from "../src/lib/client/credits.ts";
import { invitationText, readTeam } from "../src/lib/client/team.ts";
import { homeGroups } from "../src/lib/client/panel-bar.ts";

test("a member is driven by has_balance and never by the capped number", () => {
  const member = readAssistant({ available: true, voice: true, balance: 0, has_balance: true, recharge_in_panel: false });
  assert.equal(assistantMode(member), "talk");
  assert.equal(member.recharge, false);
  assert.equal(assistantMode(readAssistant({ available: true, balance: 1, has_balance: false })), "empty");
  assert.equal(readAssistant({ available: true, balance: 5000, has_balance: true, recharge_in_panel: true }).recharge, true);
});

test("history keeps dictation, proposals and the thread", () => {
  const history = readHistory({ conversation_id: "c1", messages: [{ role: "user", text: "Hola", dictated: true, seconds: 8 }, { role: "assistant", text: "Listo" }], proposals: [{ id: 4, title: "Crear cliente", summary: "Ana", status: "pending" }] });
  assert.equal(history.conversation, "c1");
  assert.deepEqual(history.messages, [{ mine: true, text: "Hola", seconds: 8 }, { mine: false, text: "Listo", seconds: null }]);
  assert.equal(history.proposals[0].id, 4);
  assert.deepEqual(readHistory({}), { conversation: null, messages: [], proposals: [] });
  assert.equal(reachedServer(history, "Hola", 0), true);
  assert.equal(reachedServer(history, "Hola", 1), false);
  assert.equal(reachedServer(history, "Otra cosa", 0), false);
});

test("suggested replies come only with the live turn", () => {
  assert.deepEqual(readTurn({ reply: "¿Cuál?", options: ["La primera", 3, "", "Las dos"] }).options, ["La primera", "Las dos"]);
  assert.deepEqual(readTurn({ reply: "Listo" }).options, []);
});

test("each refusal has its own sentence", () => {
  const texts = [
    assistantError(429, { code: "assistant_daily_cap" }),
    assistantError(429, { code: "speech_daily_cap" }),
    assistantError(429, {}),
    assistantError(409, { code: "in_progress" }),
    assistantError(409, { code: "not_applied" }),
    assistantError(403, { code: "not_applied" }),
    assistantError(503, { code: "in_progress" }),
    assistantError(503, { code: "ai_unavailable" }),
    assistantError(502, { code: "transcription_failed" }),
    assistantError(403, {}),
    assistantError(402, { code: "no_credits" }),
    assistantError(422, { code: "empty_transcript" }),
    assistantError(422, { code: "too_long" }),
  ];
  assert.equal(new Set(texts).size, texts.length);
  assert.equal(readProposal({ proposal: { id: 9, title: "Crear cliente", status: "dismissed" } }).status, "dismissed");
  assert.equal(readProposal({}), null);
});

test("credits show only what the server sends", () => {
  const credits = readCredits({ balance: 1200, credit_cop: 20, topup_min: 20000, presets: [{ amount_cop: 20000, credits: 1000 }, { amount_cop: "x" }], auto_recharge: { enabled: true, threshold: 100, credits: 1000, card_last_four: "4242" } });
  assert.equal(credits.balance, 1200);
  assert.deepEqual(credits.presets, [{ amount: 20000, credits: 1000 }]);
  assert.equal(credits.minimum, 20000);
  assert.equal(credits.auto.card, "4242");
  assert.equal(readCredits({}), null);
  assert.deepEqual(readEntries({ data: [{ id: 1, type: "consumption", credits: -3, description: "Nota de voz", created_at: "2026-12-30T10:00:00Z" }], current_page: 1, last_page: 2 }), { rows: [{ id: 1, credits: -3, text: "Nota de voz", at: "2026-12-30T10:00:00Z" }], more: true });
});

test("the wompi address carries exactly what the server signed", () => {
  const url = new URL(wompiAddress({ url: "https://checkout.example.test/p/", public_key: "pub_test_x", currency: "COP", amount_in_cents: 2000000, reference: "r-1", signature_integrity: "abc", redirect_url: "https://panel.example.test/account/?tab=payments" }));
  assert.equal(url.searchParams.get("signature:integrity"), "abc");
  assert.equal(url.searchParams.get("amount-in-cents"), "2000000");
  assert.equal(url.searchParams.get("redirect-url"), "https://panel.example.test/account/?tab=payments");
  assert.equal(wompiAddress({ url: "javascript:alert(1)", public_key: "a", reference: "b", amount_in_cents: 1, signature_integrity: "c" }), null);
  assert.equal(wompiAddress({}), null);
});

test("a top up is remembered apart and expires", () => {
  const data = new Map();
  const store = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: (key) => data.delete(key) };
  rememberTopUp(store, 7, 1, 1000);
  assert.deepEqual(returningTopUp(store, 2000), { id: 7, siteId: 1 });
  assert.equal(returningTopUp(store, 1000 + 90000000), null);
  assert.equal(topUpState({ status: "credited", payment_status: null }), "paid");
  assert.equal(topUpState({ status: "new", payment_status: "approved" }), "review");
  assert.equal(topUpState({ status: "new", payment_status: null }), "waiting");
  assert.equal(topUpState({ status: "cancelled", payment_status: null }), "failed");
});

test("the team reads seats, profiles and invitation state", () => {
  const team = readTeam({ members: [{ id: 3, name: "Persona Uno", email: "uno@example.test", profile: "seller", profile_label: "Ventas", invitation: "expired" }], profiles: [{ key: "seller", label: "Ventas" }], limit: 3, used: 2, can: { invite: false }, reason: "Sin puestos." });
  assert.equal(team.members[0].invitation, "expired");
  assert.equal(team.invite, false);
  assert.equal(invitationText("expired"), "La invitación venció");
  assert.equal(invitationText("pending"), "Invitación enviada");
  assert.equal(invitationText(null), "");
  assert.equal(readTeam(null), null);
});

test("a folder takes the group name only when everything inside shares it", () => {
  const documents = { key: "documents", label: "Documentos" };
  const rows = [{ key: "certificates", label: "Certificados", icon: "award", area: "publish", group: documents }, { key: "companies", label: "Empresas", icon: "building", area: "publish", group: documents }];
  assert.equal(homeGroups(rows)[0].label, "Documentos");
  assert.equal(homeGroups([rows[0], { ...rows[1], group: null }])[0].label, "Publicar");
});

test("quote search goes to the server and only a pending link can be revoked", async () => {
  const { linkView, quotesPath } = await import("../src/lib/client/work-parts.ts");
  assert.equal(quotesPath("/b", "", "", 100), "/b/quotes?per_page=100");
  assert.equal(quotesPath("/b", "sent", " Ana & Co ", 4), "/b/quotes?per_page=4&status=sent&q=Ana+%26+Co");
  assert.equal(linkView({ status: "pending" }).live, true);
  for (const status of ["accepted", "declined", "expired", "revoked"]) assert.equal(linkView({ status }).live, false, status);
});

test("a member with Merez reaches the chat and the team address survives a reload", async () => {
  const { barEntries, destinations } = await import("../src/lib/client/panel-bar.ts");
  const { readPlace, writePlace } = await import("../src/lib/client/place.ts");
  const parts = [{ key: "customers", label: "Clientes", icon: "people" }, { key: "chat", label: "Chat", icon: "chat" }];
  assert.deepEqual(destinations(parts, true).map((entry) => entry.key), ["customers", "chat"]);
  assert.equal(barEntries(parts, { ended: false, member: true, third: null })[2].key, "chat");
  assert.equal(readPlace("?account=team").section, "team");
  assert.equal(writePlace("", readPlace("?account=team")), "?account=team");
});
