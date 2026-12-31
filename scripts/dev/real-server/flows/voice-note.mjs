import { click, run, sql, text, wait } from "./lib.mjs";

const spent = () => Number(JSON.parse(sql("select coalesce(sum(credits),0) as total from credit_ledger_entries where site_id=3 and type='consumption' and concept like '%speech%'"))[0].total);

await run("voice-note", async ({ open, expect, note }) => {
  const before = spent();
  const page = await open("duena", "?tab=quotes");
  await page.click("#find-open");
  await wait(600);
  await click(page, ".cp button", "Grabar nota de voz");
  await wait(3000);
  note(`recording: ${(await page.$$eval(".cp button", (nodes) => nodes.filter((node) => node.getClientRects().length).map((node) => node.getAttribute("aria-label") || node.textContent.trim()))).filter(Boolean).slice(-6).join(" · ")}`);
  await click(page, ".cp button", "Detener y enviar");
  await wait(5000);
  const seen = await text(page);
  expect(seen.includes("Nota de voz simulada"), "the dictated text is not in the chat");
  note(`speech credits charged ${before - spent()}; ${page.calls.filter((line) => line.includes("voice")).join(" | ")}`);
});
