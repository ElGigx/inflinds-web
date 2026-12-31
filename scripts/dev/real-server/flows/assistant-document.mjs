import { click, php, run, text, wait } from "./lib.mjs";

const ask = async (page, question) => {
  await page.click("#find-open");
  await page.type("#find", question);
  const reply = page.waitForResponse((response) => response.url().endsWith("/assistant/chat") && response.request().method() === "POST", { timeout: 20000 });
  await click(page, ".cp .finder button", "Enviar");
  const body = await (await reply).json();
  await wait(1500);
  return body.data ?? body;
};

await run("assistant-document", async ({ width, open, expect, note }) => {
  php("quote.php");
  const close = width < 768 ? "Volver" : "Cerrar";
  for (const [who, search, question, kind] of [["duena", "?tab=quotes", "Muéstrame las cotizaciones", "quote"], ["certificados", "", "Muéstrame los certificado", "certificate"]]) {
    const page = await open(who, search);
    const reply = await ask(page, question);
    note(`${kind}: documents ${JSON.stringify((reply.documents ?? []).map((document) => document.type))}`);
    expect((reply.documents ?? []).some((document) => document.type === kind), `${kind}: the reply lists no document`);
    if (!(await page.$(".cp .card-doc"))) continue;
    await click(page, ".cp .card-doc", "Ver documento");
    await wait(1500);
    note(`${kind}: ${page.calls.filter((line) => line.includes("/assistant/documents/")).join(" | ")}`);
    const layer = await page.evaluate((label) => [...document.querySelectorAll("dialog[open], [role=dialog]")].some((node) => node.getClientRects().length && [...node.querySelectorAll("button")].some((button) => button.textContent.trim() === label || button.getAttribute("aria-label") === label)), close);
    expect(layer, `${kind}: nothing opened over the chat with «${close}»; ${(await text(page)).includes("No pudimos abrir el documento.") ? "the panel says it could not open it" : "no message"}`);
  }
});