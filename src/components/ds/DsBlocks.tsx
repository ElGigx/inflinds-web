import Icon from "@/components/Icon";
import ExampleFrame from "@/components/ds/ExampleFrame";
import DsIsotypes from "@/components/ds/DsIsotypes";
import DsIdentity from "@/components/ds/DsIdentity";
import { ICON_NAMES } from "@/components/Icon";
import {
  allRules,
  antiPatterns,
  fontData,
  foundationRules,
  motionTokens,
  ruleText,
  shapeData,
  tokenGroup,
  type Block,
} from "@/lib/ds/model";

function Swatch({ hex }: { hex?: string | null }) {
  if (!hex) return <span className="inline-block h-6 w-6 rounded border border-dashed border-line" aria-hidden="true" />;
  return <span className="inline-block h-6 w-6 rounded border border-line" style={{ background: hex }} aria-hidden="true" />;
}

function Tokens({ group }: { group: "meaning" | "roles" | "status" | "category" | "anchors" }) {
  const rows = tokenGroup(group);
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <thead className="bg-paper-soft text-xs text-slate">
          <tr>
            <th className="px-3 py-2 font-bold">Token</th>
            <th className="px-3 py-2 font-bold">{group === "anchors" ? "Valor" : "Claro"}</th>
            {group !== "anchors" && <th className="px-3 py-2 font-bold">Oscuro</th>}
            {group === "roles" && <th className="px-3 py-2 font-bold">Contraste</th>}
            {group === "meaning" && <th className="px-3 py-2 font-bold">Uso</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} id={`token-${row.name}`} className="border-t border-line align-top">
              <td className="px-3 py-2 font-mono text-xs text-ink">{row.name}</td>
              <td className="px-3 py-2">
                <span className="flex items-center gap-2">
                  <Swatch hex={group === "anchors" ? row.hex : row.light} />
                  <span className="font-mono text-xs">{group === "anchors" ? row.hex : (row.light ?? "")}</span>
                </span>
              </td>
              {group !== "anchors" && (
                <td className="px-3 py-2">
                  <span className="flex items-center gap-2">
                    <Swatch hex={row.dark} />
                    <span className="font-mono text-xs">{row.dark ?? ""}</span>
                  </span>
                </td>
              )}
              {group === "roles" && (
                <td className="px-3 py-2 font-mono text-xs text-slate">
                  {row.contrastLight ? `${row.contrastLight}:1` : ""}
                  {row.contrastDark ? ` · ${row.contrastDark}:1` : ""}
                </td>
              )}
              {group === "meaning" && <td className="px-3 py-2 text-xs text-slate">{row.description}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RuleList({ ids }: { ids: string[] }) {
  if (ids.length === 0) return null;
  return (
    <ul className="space-y-3">
      {ids.map((id) => (
        <li key={id} id={`rule-${id}`} className="rounded-xl border border-line p-3 scroll-mt-20">
          <p className="font-mono text-xs text-slate">{id}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{ruleText(id)}</p>
        </li>
      ))}
    </ul>
  );
}

function TextList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-6 text-ink marker:text-human-ink">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default function DsBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4 leading-relaxed">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "p":
            return (
              <p key={index} className="text-ink">
                {block.text}
              </p>
            );
          case "h":
            return (
              <h3 key={index} id={block.id} className="pt-4 font-display text-xl font-extrabold text-ink scroll-mt-20">
                {block.text}
              </h3>
            );
          case "list":
            return block.ordered ? (
              <ol key={index} className="list-decimal space-y-1.5 pl-6 text-ink marker:text-human-ink">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            ) : (
              <TextList key={index} items={block.items} />
            );
          case "yesno":
            return (
              <div key={index} className="grid gap-3 sm:grid-cols-2">
                <p className="rounded-xl border border-line bg-paper-soft p-4 text-sm text-ink">
                  <strong className="block font-display text-human-ink">Sí</strong>
                  {block.yes}
                </p>
                <p className="rounded-xl border border-line p-4 text-sm text-ink">
                  <strong className="block font-display text-slate">No</strong>
                  {block.no}
                </p>
              </div>
            );
          case "table":
            return (
              <div key={index} className="overflow-x-auto rounded-xl border border-line">
                <table className={`w-full border-collapse text-left text-sm ${block.head.length > 2 ? "min-w-[34rem]" : ""}`}>
                  <thead className="bg-paper-soft text-xs text-slate">
                    <tr>
                      {block.head.map((cell) => (
                        <th key={cell} className="px-3 py-2 font-bold">
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row) => (
                      <tr key={row[0]} className="border-t border-line align-top">
                        {row.map((cell, position) => (
                          <td key={position} className="px-3 py-2">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "example":
            return <ExampleFrame key={index} id={block.id} title={block.title} height={block.height} />;
          case "code":
            return (
              <pre key={index} className="overflow-x-auto rounded-xl border border-line bg-paper-soft p-4 font-mono text-xs leading-relaxed text-ink">
                <code>{block.text}</code>
              </pre>
            );
          case "links":
            return (
              <ul key={index} className="space-y-2">
                {block.items.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} className="link-sales min-h-11">
                      {item.label} <span aria-hidden="true">↗</span>
                    </a>
                    <p className="text-sm text-slate">{item.text}</p>
                  </li>
                ))}
              </ul>
            );
          case "tokens":
            return <Tokens key={index} group={block.group} />;
          case "rules":
            return <RuleList key={index} ids={block.ids} />;
          case "ruleList":
            if (block.scope === "all") {
              return <RuleList key={index} ids={allRules().map((rule) => rule.id)} />;
            }
            return <TextList key={index} items={block.scope === "foundation" ? foundationRules() : antiPatterns()} />;
          case "type":
            return (
              <dl key={index} className="divide-y divide-line rounded-xl border border-line">
                <div className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-xs text-slate">Titular · Raleway 800</dt>
                  <dd className="font-display text-3xl font-extrabold leading-tight text-ink">Productos digitales con criterio</dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-xs text-slate">Marca · Raleway 800 itálica</dt>
                  <dd className="brand-name text-2xl text-ink">Merez · Learn · Llévalo</dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-xs text-slate">Cuerpo · Lato 400 y 700</dt>
                  <dd className="text-base text-ink">Texto corrido de lectura con <strong>negrita</strong> para lo que importa.</dd>
                </div>
                <div className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-xs text-slate">Técnico · JetBrains Mono</dt>
                  <dd className="font-mono text-sm text-ink">1.250 · 24 h · #FFD80A</dd>
                </div>
                {fontData().map((font) => (
                  <div key={font.name} className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr]">
                    <dt className="text-xs text-slate">Pila {font.name}</dt>
                    <dd className="break-words font-mono text-xs text-slate">{font.stack}</dd>
                  </div>
                ))}
              </dl>
            );
          case "shape": {
            const radii = Object.entries(shapeData().radius);
            return (
              <div key={index} className="space-y-3">
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                  {radii.map(([name, value]) => (
                    <li key={name} className="text-center">
                      <span className="mx-auto grid h-16 w-full place-items-center border border-action bg-paper-soft font-mono text-xs text-ink" style={{ borderRadius: value }}>
                        {value}
                      </span>
                      <span className="mt-1 block text-xs text-slate">{name}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-slate">Alto de control: {shapeData().controlHeight}.</p>
                <p className="text-sm text-slate">
                  Espacio: {Object.values(shapeData().space).join(", ")}. Tramos desde {Object.values(shapeData().breakpoint).join(", ")}. La escala se ve en «Grillas y espaciado».
                </p>
              </div>
            );
          }
          case "motion":
            return (
              <div key={index} className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
                  <tbody>
                    {motionTokens().map(([name, value, use]) => (
                      <tr key={name} id={`token-${name.replace("--", "")}`} className="border-t border-line first:border-t-0">
                        <td className="px-3 py-2 font-mono text-xs">{name}</td>
                        <td className="px-3 py-2 font-mono text-xs text-slate">{value}</td>
                        <td className="px-3 py-2 text-xs text-slate">{use}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "icons":
            return (
              <ul key={index} className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {ICON_NAMES.map((name) => (
                  <li key={name} id={`icon-${name}`} className="flex flex-col items-center gap-1 rounded-xl border border-line p-2 text-ink">
                    <Icon name={name} className="h-6 w-6" />
                    <span className="text-[10px] text-slate">{name}</span>
                  </li>
                ))}
              </ul>
            );
          case "isotype":
            return <DsIsotypes key={index} part={block.part} />;
          case "identity":
            return <DsIdentity key={index} part={block.part} />;
          case "sketch":
            return null;
        }
      })}
    </div>
  );
}
