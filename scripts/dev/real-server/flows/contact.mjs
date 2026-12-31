import { click, run, sql, wait } from "./lib.mjs";

await run("contact", async ({ width, open, expect, note }) => {
  const id = JSON.parse(sql("select id from leads where site_id=3 and name='Persona interesada'"))[0].id;
  const page = await open("duena", `?tab=customers&i=${id}`);
  if (width < 768) {
    await click(page, ".cp button", "Contactar");
    await wait(400);
  }
  const links = await page.$$eval(width < 768 ? "dialog[open] a" : ".cp a", (nodes) => nodes.map((node) => node.getAttribute("href")).filter((href) => /^tel:|wa\.me|whatsapp/.test(href)));
  expect(links.some((href) => href.startsWith("tel:")), `no call link ${links}`);
  expect(links.some((href) => /wa\.me|whatsapp/.test(href)), `no whatsapp link ${links}`);
  note(links.join(" , "));
});
