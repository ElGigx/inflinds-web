import { sanitizeHtml } from "./sanitize";
import { esc } from "./escape";
import { icon } from "./icons";
import type { BusinessDirectory, BusinessType } from "./types";

const RESULT_LIMIT = 18;

export const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function typesIn(directory: BusinessDirectory, text: string): BusinessType[] {
  const line = ` ${plain(text)} `;
  const hits: { type: BusinessType; word: string }[] = [];
  for (const type of directory.types) {
    for (const word of type.words) if (line.includes(` ${word}${word.length <= 4 ? " " : ""}`)) hits.push({ type, word });
  }
  const best = hits.filter((hit) => !hits.some((other) => other.word !== hit.word && ` ${other.word}`.includes(` ${hit.word}`)));
  const found = [...new Set(best.map((hit) => hit.type))];
  const exact = found.filter((type) => !directory.generic?.includes(type.key));
  return exact.length ? exact : found;
}

export function searchTypes(directory: BusinessDirectory, text: string): BusinessType[] {
  const query = plain(text);
  if (!query) return [];
  const starts = (value: string) => ` ${plain(value)}`.includes(` ${query}`);
  const near = directory.types.filter((type) => starts(type.name));
  const byWord = directory.types.filter((type) => !near.includes(type) && type.words.some(starts));
  const said = typesIn(directory, text).filter((type) => !near.includes(type) && !byWord.includes(type));
  return [...said, ...near, ...byWord];
}

export type FinderHooks = {
  load(): Promise<BusinessDirectory>;
  query(): string;
  clearQuery(): void;
  pick(type: BusinessType): void;
  other(): void;
  closed(): void;
  dismiss(): void;
};

export type Finder = {
  element: HTMLElement;
  readonly open: boolean;
  show(): void;
  filter(): void;
  close(): void;
};

export function createFinder(doc: Document, hooks: FinderHooks): Finder {
  const element = doc.createElement("div");
  element.className = "mzb-types";
  element.hidden = true;
  element.setAttribute("role", "region");
  element.setAttribute("aria-labelledby", "mzb-types-title");
  const paint = (target: Element, markup: string) => {
    target.innerHTML = sanitizeHtml(markup);
  };
  paint(
    element,
    `<div class="mzb-types-head">
  <button type="button" class="mzb-talk-icon" data-types="back" aria-label="Volver a las familias" hidden>${icon("back")}</button>
  <h2 id="mzb-types-title" tabindex="-1"></h2>
  <button type="button" class="mzb-talk-icon" data-types="close" aria-label="Cerrar">×</button>
</div>
<div class="mzb-types-list"></div>
<p class="mzb-sr" role="status"></p>`,
  );
  const title = element.querySelector("h2") as HTMLElement;
  const back = element.querySelector('[data-types="back"]') as HTMLButtonElement;
  const list = element.querySelector(".mzb-types-list") as HTMLElement;
  const status = element.querySelector('[role="status"]') as HTMLElement;
  let directory: BusinessDirectory | null = null;
  let family = "";
  let failed = false;

  const cell = (attributes: string, name: string, note = "") =>
    `<button type="button" ${attributes}>${esc(name)}${note ? `<small>${esc(note)}</small>` : ""}</button>`;

  const draw = () => {
    if (element.hidden) return;
    const data = directory;
    const query = data ? hooks.query().trim() : "";
    const current = data?.families.find((item) => item.key === family);
    const found = data && query ? searchTypes(data, query) : [];
    const heading = query ? (found.length ? "Se parece a" : "No está en la lista") : current ? current.name : "¿Qué negocio tienes?";
    if (title.textContent !== heading) title.textContent = heading;
    back.hidden = !query && !current;
    if (!data) {
      paint(list, failed ? `<p>No pudimos cargar la lista. Puedes escribirlo abajo.</p>${cell('data-types="retry" class="mzb-types-retry"', "Intentar de nuevo")}` : "<p>Cargando la lista…</p>");
      return;
    }
    const other = cell('data-types="other"', "No está el mío", "Escríbelo abajo");
    const typeCell = (type: BusinessType, note?: string) => cell(`data-type="${esc(type.key)}"`, type.name, note);
    if (query) {
      const hits = found.slice(0, RESULT_LIMIT).map((type) => typeCell(type, data.families.find((item) => item.key === type.family)?.name));
      paint(list, found.length ? hits.join("") : `<p>Envía «${esc(query)}» y seguimos con eso.</p>`);
      status.textContent = found.length === 1 ? "1 negocio" : `${found.length} negocios`;
    } else if (current) {
      const kin = data.types.filter((type) => type.family === current.key).map((type) => typeCell(type));
      paint(list, kin.join("") + other);
    } else {
      paint(list, data.families.map((item) => cell(`data-family="${esc(item.key)}"`, item.name, item.examples)).join("") + other);
    }
  };

  const top = () => {
    draw();
    list.scrollTop = 0;
    title.focus({ preventScroll: true });
  };

  const fetchList = () => {
    failed = false;
    hooks.load().then(
      (loaded) => {
        directory = loaded;
        draw();
      },
      () => {
        failed = true;
        draw();
      },
    );
  };

  element.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button");
    if (!button) return;
    const { types, type, family: next } = button.dataset;
    if (next) {
      family = next;
      top();
    } else if (type) {
      const chosen = directory?.types.find((item) => item.key === type);
      if (chosen) hooks.pick(chosen);
    } else if (types === "back") {
      if (hooks.query().trim()) hooks.clearQuery();
      else family = "";
      top();
    } else if (types === "close") hooks.dismiss();
    else if (types === "other") hooks.other();
    else if (types === "retry") {
      fetchList();
      top();
    }
  });

  return {
    element,
    get open() {
      return !element.hidden;
    },
    show() {
      element.hidden = false;
      family = "";
      if (!directory) fetchList();
      top();
    },
    filter: draw,
    close() {
      if (element.hidden) return;
      element.hidden = true;
      family = "";
      hooks.closed();
    },
  };
}
