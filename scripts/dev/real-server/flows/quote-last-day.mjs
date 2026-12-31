import { click, php, run, sql, text, wait } from "./lib.mjs";

const at = process.env.QA_NOW ? new Date(process.env.QA_NOW) : new Date();
const hour = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(at);

await run("quote-last-day", async ({ open, expect, note }) => {
  const id = php("quote.php");
  const page = await open("duena", `?tab=quotes&i=${id}`);
  note(`Bogota ${hour}, quote ${id} ends today`);
  await click(page, ".cp button", "Compartir");
  await click(page, "dialog[open] button", "Solo crear el enlace");
  await wait(2500);
  const url = await page.evaluate(() => [...document.querySelectorAll(".cp a, .cp input, .cp code, .cp p, .cp span")].map((node) => node.href || node.value || node.textContent).map((value) => String(value).match(/https?:\/\/\S+/)?.[0]).find((value) => value && !/wa\.me|whatsapp/.test(value)));
  expect(Boolean(url), "no link shown");
  if (!url) return;
  const outside = await open("duena");
  await outside.goto(url, { waitUntil: "networkidle0" });
  await outside.evaluate(() => {
    for (const box of document.querySelectorAll("input[type=checkbox]")) if (!box.checked) box.click();
    for (const field of document.querySelectorAll("input[type=text],input:not([type])")) field.value ||= "Persona de prueba";
  });
  let accept;
  for (const button of await outside.$$("button")) if (/acept/i.test(await button.evaluate((node) => node.textContent))) accept = button;
  expect(Boolean(accept), `no accept button: ${(await text(outside)).slice(0, 160)}`);
  await Promise.all([outside.waitForNavigation({ timeout: 8000 }).catch(() => {}), accept?.click()]);
  await wait(3000);
  const status = JSON.parse(sql("select status, expires_at from acceptance_requests order by id desc limit 1"))[0];
  expect(status.status === "accepted", `acceptance ${status.status}: ${(await text(outside)).replace(/\s+/g, " ").slice(0, 200)}`);
  note(`acceptance ${status.status}, link ends ${status.expires_at} UTC`);
});
