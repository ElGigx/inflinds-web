import { click, file, run, sql, text, wait } from "./lib.mjs";

const spent = () => Number(JSON.parse(sql("select coalesce(sum(credits),0) as total from credit_ledger_entries where site_id=4 and type='consumption'"))[0].total);
const count = () => Number(JSON.parse(sql("select count(*) as total from certificates where site_id=4"))[0].total);

await run("upload-batch-repeated", async ({ width, open, expect, note }) => {
  const page = await open("certificados", "?tab=certificates&i=new");
  const body = `%PDF-1.4\n%${width}-${Date.now()}\n%%EOF\n`;
  const before = { spent: spent(), count: count() };
  await click(page, ".cp button", "Subir varios");
  await (await page.$(".cp .batch input[type=file]")).uploadFile(file(`uno-${width}.pdf`, body), file(`dos-${width}.pdf`, body));
  await wait(500);
  await click(page, ".cp .batch summary", "Pegar desde una hoja");
  await page.type(".cp .batch textarea", `${width}1;Ana Prueba;Alturas\n${width}2;Luis Prueba;Alturas`);
  await click(page, ".cp .batch button", "Llenar");
  await click(page, ".cp .batch button", "Revisar");
  await click(page, ".cp .batch button", "Emitir");
  await wait(3000);
  const seen = await text(page);
  expect(seen.includes("ya está en el certificado"), "no repeated warning");
  expect(count() - before.count === 1, `saved ${count() - before.count} instead of 1`);
  note(`saved ${count() - before.count}, credits ${before.spent - spent()}`);
});
