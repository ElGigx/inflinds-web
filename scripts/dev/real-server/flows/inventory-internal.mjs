import { run, text, wait } from "./lib.mjs";

await run("inventory-internal", async ({ open, expect, note }) => {
  const page = await open("duena", "?tab=inventory");
  expect((await text(page)).includes("Uso interno"), "no internal use switch");
  const names = () => page.$$eval(".cp .row-link", (nodes) => nodes.map((node) => node.textContent.trim()).join(" · "));
  const before = await names();
  await page.click(".cp input[type=checkbox]");
  await wait(1500);
  note(`off: ${before} / on: ${(await names()) || "empty"}; calls ${page.calls.filter((line) => line.includes("inventory")).slice(-2).join(" | ")}`);
  const member = await open("recepcion", "?tab=inventory");
  expect(!(await text(member)).includes("Uso interno"), "a member without inventory sees internal use");
});
