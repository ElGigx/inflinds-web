import { run, sql, text } from "./lib.mjs";

await run("member-read-only", async ({ open, expect, note }) => {
  const id = JSON.parse(sql("select id from leads where site_id=5 and name='Persona interesada'"))[0].id;
  const page = await open("recepcion", `?tab=customers&i=${id}`);
  const seen = await text(page);
  expect(seen.includes("Persona interesada"), "cannot read the customer");
  const actions = await page.$$eval(".cp button", (nodes) => nodes.filter((node) => node.getClientRects().length).map((node) => (node.getAttribute("aria-label") || node.textContent).trim()));
  const writes = actions.filter((label) => /^(Editar|Guardar|Marcar|Cambiar|Nuevo|Agregar|Cotizar)/.test(label) && label !== "Editar menú");
  expect(writes.length === 0, `write actions offered: ${writes.join()}`);
  note(`buttons: ${actions.filter(Boolean).join(" · ").slice(0, 220)}`);
});
