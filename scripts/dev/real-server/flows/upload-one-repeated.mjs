import { click, file, run, sql, text, wait } from "./lib.mjs";

const count = () => Number(JSON.parse(sql("select count(*) as total from certificates where site_id=4"))[0].total);
const spent = () => Number(JSON.parse(sql("select coalesce(sum(credits),0) as total from credit_ledger_entries where site_id=4 and type='consumption'"))[0].total);

async function send(page, path, number) {
  await page.waitForSelector(".cp form input");
  await page.evaluate((value) => {
    const fields = [...document.querySelectorAll(".cp form input:not([type=radio]):not([type=date]):not([type=file])")].filter((node) => node.getClientRects().length);
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    fields.forEach((node, at) => {
      set.call(node, at === 0 ? value : `Persona de prueba ${at}`);
      node.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }, number);
  await click(page, ".cp form button", "Seguir");
  await (await page.waitForSelector(".cp .file-field input[type=file]")).uploadFile(path);
  await wait(400);
  await click(page, ".cp form button", "Seguir");
  await click(page, ".cp form button", "Emitir certificado");
  await wait(3000);
}

await run("upload-one-repeated", async ({ width, open, expect, note }) => {
  const path = file(`same-${width}.pdf`, `%PDF-1.4\n%single-${width}-${Date.now()}\n%%EOF\n`);
  const start = count();
  await send(await open("certificados", "?tab=certificates&i=new"), path, `${width}100`);
  expect(count() - start === 1, `first upload saved ${count() - start}`);
  const paid = spent();
  const page = await open("certificados", "?tab=certificates&i=new");
  await send(page, path, `${width}200`);
  const seen = await text(page);
  expect(seen.includes("ya está en el certificado"), "no repeated warning");
  expect(seen.includes("Es otro certificado"), "no way to confirm");
  expect(count() - start === 1 && spent() === paid, "charged before asking");
  note(`saved ${count() - start}, credits charged by the repeat ${paid - spent()}`);
});
