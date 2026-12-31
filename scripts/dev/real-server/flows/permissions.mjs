import { click, run, sql, wait } from "./lib.mjs";

const member = () => JSON.parse(sql("select m.profile_key as profile from site_user m join users u on u.id=m.user_id where u.email='vendedora@example.test'"))[0].profile;

await run("permissions", async ({ open, expect, note }) => {
  const page = await open("duena", "?account=team");
  await page.waitForSelector(".cp .team .row");
  const before = member();
  await page.click(".cp .team .row .icon-btn");
  await wait(600);
  await click(page, "dialog[open] button", "Cambiar permisos");
  const picked = await page.evaluate(() => {
    const radio = [...document.querySelectorAll("dialog[open] input[type=radio]")].find((node) => !node.checked);
    radio?.click();
    return radio?.value;
  });
  await wait(300);
  await click(page, "dialog[open] button", "Guardar permisos");
  await wait(1500);
  expect(Boolean(picked) && member() === picked, `profile ${before} to ${member()}, picked ${picked}`);
  note(`profile ${before} -> ${member()}`);
});
