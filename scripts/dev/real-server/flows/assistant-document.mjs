import { join } from "node:path";
import { click, php, run, text, wait, WORK } from "./lib.mjs";

const ask = async (page, question) => {
  if (await page.$("#find-open")) await page.click("#find-open");
  await page.waitForSelector("#find", { visible: true });
  await page.type("#find", question);
  const reply = page.waitForResponse((response) => response.url().endsWith("/assistant/chat") && response.request().method() === "POST", { timeout: 20000 });
  await click(page, ".cp .finder button", "Enviar");
  const body = await (await reply).json();
  await wait(1500);
  return body.data ?? body;
};

const layer = (page) =>
  page.evaluate(() => {
    const node = document.querySelector("dialog.doc-view[open]");
    if (!node) return null;
    const box = node.getBoundingClientRect();
    const items = [...node.querySelectorAll("button, a")];
    const label = (item) => item.textContent.trim() || item.getAttribute("aria-label");
    return {
      width: Math.round(box.width),
      height: Math.round(box.height),
      side: node.classList.contains("side"),
      inside: node.contains(document.activeElement),
      buttons: items.map(label),
      small: items.filter((item) => item.getBoundingClientRect().height < 44 || item.getBoundingClientRect().width < 44).map(label),
      frame: Boolean(node.querySelector("iframe[src^='blob:']")),
      text: node.innerText,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });

const shot = (page, name) => page.screenshot({ path: join(WORK, `${name}.png`) });

await run("assistant-document", async ({ width, open, expect, note }) => {
  for (let made = 0; made < Number(process.env.QUOTES_TO_MAKE ?? 6); made += 1) php("quote.php");
  const close = width < 768 ? "Volver" : "Cerrar";
  for (const [who, search, question, kind] of [["duena", "?tab=quotes", "Muéstrame las cotizaciones", "quote"], ["certificados", "", "Muéstrame los certificados", "certificate"]]) {
    const page = await open(who, search);
    const reply = await ask(page, question);
    note(`${kind}: documents ${JSON.stringify((reply.documents ?? []).map((document) => document.type))}`);
    expect((reply.documents ?? []).some((document) => document.type === kind), `${kind}: the reply lists no document`);
    if (!(await page.$(".cp button.card-doc"))) {
      expect(false, `${kind}: no card to tap`);
      continue;
    }
    if (await page.$("#find")) await page.type("#find", "borrador");
    await shot(page, `${kind}-list-${width}`);
    const cards = await page.$$eval(".cp .talk li", (bubbles) => [...(bubbles.filter((bubble) => bubble.querySelector(".card-doc")).at(-1)?.querySelectorAll("button.card-doc") ?? [])].map((node) => node.innerText.replaceAll("\n", " | ")));
    const all = await page.$eval(".cp .doc-all", (node) => node.textContent).catch(() => "");
    note(`${kind}: ${cards.length} cards «${cards[0]}» ${all}`);
    expect(cards.length <= 3, `${kind}: more than three cards`);
    if (kind === "quote") expect(/^Ver las \d+$|^Ver todas$/.test(all) && !cards[0].includes("Cotización"), `${kind}: list shape «${all}»`);
    await page.click(".cp button.card-doc");
    await wait(2000);
    let seen = await layer(page);
    expect(seen, `${kind}: nothing opened over the chat`);
    if (!seen) continue;
    expect(seen.buttons.includes(close), `${kind}: no «${close}» in ${seen.buttons}`);
    expect(seen.inside, `${kind}: focus did not move into the view`);
    if (seen.text.includes("Ver PDF")) {
      note(`${kind}: charge told before (${seen.text.match(/El primer PDF[^\n]*/)?.[0]})`);
      expect(!page.calls.some((line) => line.includes("/pdf ")), `${kind}: the PDF was asked for before accepting`);
      await shot(page, `${kind}-price-${width}`);
      await click(page, "dialog.doc-view button", "Ver PDF");
    }
    await page.waitForFunction(() => [...document.querySelectorAll("dialog.doc-view a")].some((item) => item.textContent.trim() === "Descargar"), { timeout: 30000 }).catch(() => {});
    await wait(2000);
    seen = await layer(page);
    await shot(page, `${kind}-open-${width}`);
    note(`${kind}: view ${seen.width}x${seen.height} side=${seen.side} frame=${seen.frame} buttons=${seen.buttons.join(",")}`);
    expect(seen.buttons.includes("Descargar"), `${kind}: no «Descargar»; ${seen.text.slice(0, 200)}`);
    expect(seen.frame, `${kind}: no preview`);
    expect(seen.small.length === 0, `${kind}: under 44px ${seen.small}`);
    expect(seen.overflow <= 0, `${kind}: horizontal overflow ${seen.overflow}`);
    if (width < 768) expect(seen.width === width, `${kind}: not full screen, ${seen.width}`);
    note(`${kind}: ${page.calls.filter((line) => line.includes("/assistant/documents/") || line.includes("/pdf") || line.includes("certifi")).join(" | ")}`);
    if (seen.frame) {
      await page.click("dialog.doc-view iframe");
      await wait(400);
      expect((await layer(page)).inside && (await page.evaluate(() => document.activeElement?.tagName)) !== "IFRAME", `${kind}: the focus stayed in the viewer`);
    }
    await page.keyboard.press("Escape");
    await wait(600);
    expect(!(await layer(page)), `${kind}: Escape did not close`);
    const after = await page.evaluate(() => ({ focus: document.activeElement?.className, typed: document.querySelector("#find")?.value, cards: document.querySelectorAll(".cp button.card-doc").length }));
    expect(after.focus === "card-doc", `${kind}: focus went to «${after.focus}»`);
    expect(after.typed === "borrador" && after.cards > 0, `${kind}: the conversation changed ${JSON.stringify(after)}`);
    const address = page.url();
    await page.click(".cp button.card-doc");
    await wait(1500);
    await page.evaluate(() => window.history.back());
    await wait(900);
    const backed = await page.evaluate(() => ({ open: Boolean(document.querySelector("dialog.doc-view[open]")), cards: document.querySelectorAll(".cp button.card-doc").length, typed: document.querySelector("#find")?.value }));
    expect(!backed.open && backed.cards > 0 && backed.typed === "borrador" && page.url() === address, `${kind}: back changed more than the document ${JSON.stringify(backed)}`);
    if (kind === "quote" && (await page.$(".cp .doc-all"))) {
      await page.click(".cp .doc-all");
      await wait(1500);
      expect(page.url().includes("quotes") && (await text(page)).includes("Cotizaciones"), `${kind}: «Ver las» did not open the list ${page.url()}`);
      await shot(page, `${kind}-all-${width}`);
    }
  }
  const page = await open("auxiliar", "");
  const reply = await ask(page, "Muéstrame las cotizaciones");
  expect((reply.documents ?? []).length === 0, "denied: documents came back");
  expect((await text(page)).includes("No tienes acceso"), "denied: the chat does not say so");
  expect(!(await page.$(".cp button.card-doc")), "denied: there is a card");
  await shot(page, `denied-${width}`);
});
