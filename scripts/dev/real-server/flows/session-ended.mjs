import { PANEL, click, php, run, sql, wait } from "./lib.mjs";

await run("session-ended", async ({ open, expect, note }) => {
  const page = await open("duena", "?tab=quotes");
  await page.click("#find-open");
  await page.type("#find", "Texto sin enviar");
  sql("delete t from personal_access_tokens t join users u on u.id=t.tokenable_id where u.email='duena@example.test'");
  await click(page, ".cp .finder button", "Enviar");
  await page.waitForFunction(() => location.pathname.startsWith("/login"), { timeout: 8000 });
  note("sent to sign in");
  const token = JSON.parse(php("link.php", "duena")).duena;
  await page.goto(`${PANEL}/account/?access=${token}`, { waitUntil: "networkidle0" });
  await page.waitForSelector("#find-open", { timeout: 10000 });
  await wait(1200);
  await page.click("#find-open");
  await wait(600);
  const kept = await page.$$eval("#find, textarea", (nodes) => nodes.map((node) => node.value).filter(Boolean).join(" | "));
  expect(kept.trim() === "Texto sin enviar", `field «${kept}»`);
  note(`back with «${kept}»`);
});
