import { safeUrl } from "./editor/sanitize";

const TAGS = new Set(["a", "b", "button", "dd", "div", "dl", "dt", "em", "h2", "h3", "h4", "i", "li", "p", "path", "small", "span", "strong", "svg", "ul"]);
const ATTRIBUTES = new Set(["autofocus", "class", "d", "focusable", "hidden", "id", "popover", "popovertarget", "rel", "role", "tabindex", "target", "type", "viewbox"]);
const CUSTOM_PROPERTIES = /^(\s*--[\w-]+\s*:\s*[\d.]+\s*;?)+$/;
const LOCAL_PATH = /^(\/(?![/\\])|[#?]|\.{1,2}\/)/;

function allowed(name: string, value: string): boolean {
  if (name.startsWith("aria-") || name.startsWith("data-")) return true;
  if (name === "href") return safeUrl(value) || LOCAL_PATH.test(value.trim());
  if (name === "style") return CUSTOM_PROPERTIES.test(value);
  return ATTRIBUTES.has(name);
}

function copy(source: Node, target: Node, doc: Document): void {
  source.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      target.appendChild(doc.createTextNode(child.textContent ?? ""));
      return;
    }
    if (child.nodeType !== 1 || !TAGS.has((child as Element).tagName.toLowerCase())) return;
    const clean = doc.importNode(child as Element, false);
    for (const { name, value } of Array.from(clean.attributes)) {
      if (!allowed(name.toLowerCase(), value)) clean.removeAttribute(name);
    }
    copy(child, clean, doc);
    target.appendChild(clean);
  });
}

export function sanitizeHtml(markup: string): string {
  const doc = new DOMParser().parseFromString(`<body>${markup}</body>`, "text/html");
  const out = doc.createElement("div");
  copy(doc.body, out, doc);
  return out.innerHTML;
}
