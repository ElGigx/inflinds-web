const ALLOWED = new Set(["p", "br", "strong", "em", "a", "ul", "ol", "li", "h2", "h3", "blockquote"]);
const ALIASES: Record<string, string> = { b: "strong", i: "em", div: "p" };
const DROPPED = new Set(["script", "style", "iframe", "object", "embed", "template", "noscript"]);

export function safeUrl(value: string): boolean {
  return /^(https?:|mailto:|tel:)/i.test(value.trim());
}

function copy(source: Node, target: Node, doc: Document): void {
  source.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      target.appendChild(doc.createTextNode(child.textContent ?? ""));
      return;
    }
    if (child.nodeType !== 1) return;
    const el = child as Element;
    const raw = el.tagName.toLowerCase();
    if (DROPPED.has(raw)) return;
    const tag = ALIASES[raw] ?? raw;
    if (!ALLOWED.has(tag)) {
      copy(el, target, doc);
      return;
    }
    const clean = doc.createElement(tag);
    if (tag === "a") {
      const href = el.getAttribute("href") ?? "";
      if (!safeUrl(href)) {
        copy(el, target, doc);
        return;
      }
      clean.setAttribute("href", href.trim());
      clean.setAttribute("rel", "noopener noreferrer");
    }
    copy(el, clean, doc);
    target.appendChild(clean);
  });
}

export function sanitizeRich(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const out = doc.createElement("div");
  copy(doc.body, out, doc);
  return out.innerHTML.trim();
}

export function plainLength(html: string): number {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  return (doc.body.textContent ?? "").length;
}
