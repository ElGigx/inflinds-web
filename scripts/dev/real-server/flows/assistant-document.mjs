import { click, php, run, text, wait } from "./lib.mjs";

await run("assistant-document", async ({ open, expect, note }) => {
  php("quote.php");
  const page = await open("duena", "?tab=quotes");
  await page.click("#find-open");
  await page.type("#find", "Muéstrame las cotizaciones");
  await click(page, ".cp .finder button", "Enviar");
  const reply = await page.waitForResponse((response) => response.url().endsWith("/assistant/chat") && response.request().method() === "POST", { timeout: 15000 });
  note(`reply ${(await reply.text()).slice(0, 300)}`);
  await page.waitForSelector(".cp .card-doc", { timeout: 8000 });
  const address = page.url();
  await click(page, ".cp .card-doc", "Ver documento");
  await wait(1500);
  expect((await text(page)).includes("Trabajo de muestra"), "the document did not open with its content");
  expect((await page.$(".cp .card-doc, .cp .msg, .cp #msg, .cp #find")) !== null, "the chat was left behind");
  note(`from ${new URL(address).search} to ${new URL(page.url()).search}`);
});
