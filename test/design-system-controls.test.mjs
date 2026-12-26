import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = fileURLToPath(new URL("../src/", import.meta.url));

const files = (dir, extension) =>
  readdirSync(dir, { recursive: true })
    .map((name) => `${dir}${name}`)
    .filter((path) => extension.test(path) && statSync(path).isFile());

const DOCUMENTATION = /^(content[\\/]design-system|lib[\\/]ds|components[\\/]ds)[\\/]/;

const BORDERED = /(?:^|[\s:])(?:border|border-[1248]|border-\[[\d.]+px\]|ring-1|ring-2)(?=\s|$)/;
const ROUND = /(?:^|[\s:])rounded-full(?=\s|$)/;
const ICON_ONLY = /(?:^|\s)(?:h-(\d+)\s(?:.*\s)?w-\1|w-(\d+)\s(?:.*\s)?h-\2|size-\d+)(?=\s|$)/;

const isBorderedOval = (classes) => ROUND.test(classes) && BORDERED.test(classes) && !ICON_ONLY.test(classes);

function literals(node, declarations, seen) {
  if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) return [node.text];
  if (ts.isIdentifier(node)) {
    const target = declarations.get(node.text);
    if (!target || seen.has(node.text)) return [];
    seen.add(node.text);
    return literals(target, declarations, seen);
  }
  const found = [];
  node.forEachChild((child) => {
    found.push(...literals(child, declarations, seen));
  });
  return found;
}

function bordered(source) {
  const file = ts.createSourceFile("file.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const declarations = new Map();
  const elements = [];
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) declarations.set(node.name.text, node.initializer);
    if (ts.isFunctionDeclaration(node) && node.name && node.body) declarations.set(node.name.text, node.body);
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) elements.push(node);
    node.forEachChild(visit);
  };
  visit(file);
  return elements
    .filter((element) => {
      const attributes = element.attributes.properties.filter(ts.isJsxAttribute);
      const value = (name) => attributes.find((item) => item.name.getText() === name)?.initializer;
      const tag = element.tagName.getText();
      const role = value("role");
      const roleName = role && ts.isStringLiteral(role) ? role.text : "";
      const control = ["button", "a", "Link"].includes(tag) || !!value("aria-pressed") || roleName === "tab";
      const className = value("className");
      return control && roleName !== "switch" && !!className && isBorderedOval(literals(className, declarations, new Set()).join(" "));
    })
    .map((element) => file.getLineAndCharacterOfPosition(element.getStart()).line + 1);
}

function ovalRules(css) {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selector, body]) => {
      const applied = /@apply([^;]+);/.exec(body)?.[1] ?? "";
      if (isBorderedOval(applied)) return true;
      const round = /border-radius:\s*(?:999px|9999px)/.test(body);
      const edged = /(?:^|[;\s])border(?:-width)?:\s*[1-9]/.test(body);
      return round && edged && !/switch|::(before|after)/.test(selector);
    })
    .map(([, selector]) => selector.trim());
}

test("the gate catches a bordered oval and lets round icon buttons through", () => {
  assert.deepEqual(bordered('<button className="rounded-full border px-4">x</button>'), [1]);
  assert.deepEqual(bordered('const CHIP = "rounded-full border-2"; <a className={CHIP}>x</a>'), [1]);
  assert.deepEqual(bordered('<button className="h-11 w-11 rounded-full border">x</button>'), []);
  assert.deepEqual(bordered('<p className="rounded-full border">aviso</p>'), []);
});

test("no control in the site is a bordered oval", () => {
  const found = files(root, /\.tsx$/).flatMap((path) =>
    bordered(readFileSync(path, "utf8")).map((line) => `${path.slice(root.length)}:${line}`),
  );
  assert.deepEqual(found, []);
});

test("no style sheet draws a bordered oval", () => {
  for (const path of files(root, /\.css$/)) assert.deepEqual(ovalRules(readFileSync(path, "utf8")), [], path);
});

test("the removed pill classes do not come back", () => {
  for (const path of files(root, /\.(tsx|ts|css|json)$/)) {
    if (DOCUMENTATION.test(path.slice(root.length))) continue;
    assert.doesNotMatch(readFileSync(path, "utf8"), /option-pill|option-row(?!-)/, path);
  }
});
