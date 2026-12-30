import type { CSSProperties } from "react";
import { FILES_BASE, ISOTYPES, contrastRows, familyLabel, hex, markColorsRows, type IsotypePart } from "@/lib/ds/isotypes";

type Theme = "light" | "dark";
type Kind = "folder" | "element" | "app" | "add";
type Variant = { secondLine?: string; dot?: number[]; stroke?: number; line?: string };

const art = ISOTYPES.art as Record<string, string>;
const symbols = ISOTYPES.symbols as Record<string, string>;
const DOT_STYLE = /style="fill:var\(--isotype-dot[^"]*"/g;

function familyVars(family: string): CSSProperties {
  if (family === "assist") {
    const { soft, ink, softDark, inkDark, full } = ISOTYPES.colors.assist;
    return { "--iso-soft": hex(soft), "--iso-ink": hex(ink), "--iso-soft-dark": hex(softDark), "--iso-ink-dark": hex(inkDark), "--iso-full": hex(full) } as CSSProperties;
  }
  return {
    "--iso-soft": hex(`${family}-100`),
    "--iso-ink": hex(`${family}-700`),
    "--iso-soft-dark": hex(`${family}-900`),
    "--iso-ink-dark": hex(`${family}-300`),
    "--iso-full": hex(`${family}-700`),
  } as CSSProperties;
}

function baseVars(): CSSProperties {
  return {
    "--iso-night": hex(ISOTYPES.colors.tile),
    "--iso-glyph": hex(ISOTYPES.colors.glyph),
    "--iso-yellow": hex(ISOTYPES.colors.dot),
    "--iso-border": hex(ISOTYPES.colors.nightBorder.token),
  } as CSSProperties;
}

function Glyph({ symbol }: { symbol: string }) {
  const markup = (symbols[symbol] ?? "").replace(DOT_STYLE, 'style="fill:var(--isotype-dot);stroke:var(--isotype-dot);stroke-width:4"');
  return <svg viewBox="0 0 512 512" aria-hidden="true" className="iso-svg" dangerouslySetInnerHTML={{ __html: markup }} />;
}

function AppArt({ markup }: { markup: string }) {
  return <svg viewBox="0 0 512 512" aria-hidden="true" className="iso-svg" dangerouslySetInnerHTML={{ __html: markup }} />;
}

export function Mark({ kind, name, family, size, theme }: { kind: Kind; name: string; family: string; size: number; theme?: Theme }) {
  const forced = theme ? ` iso-force-${theme}` : "";
  return (
    <span className={`iso-mark iso-${kind}${forced}`} style={{ ...baseVars(), ...familyVars(family), width: size, height: size }} data-iso-mark={name}>
      {kind === "app" ? <AppArt markup={art[name] ?? ""} /> : <Glyph symbol={name} />}
    </span>
  );
}

const KIND_SAMPLES: Record<Kind, { name: string; family: string }> = {
  folder: { name: "app-sales", family: "sell" },
  element: { name: "quotes", family: "sell" },
  app: { name: "work-orders", family: "run" },
  add: { name: "add", family: "assist" },
};

function Kinds() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {ISOTYPES.backgrounds.map((background) => {
        const sample = KIND_SAMPLES[background.id as Kind];
        return (
          <li key={background.id} className="flex gap-4 rounded-xl border border-line p-4">
            <Mark kind={background.id as Kind} name={sample.name} family={sample.family} size={64} />
            <span className="min-w-0 text-sm text-ink">
              <strong className="block font-display text-lg font-extrabold">{background.name}</strong>
              <span className="block">{background.when}.</span>
              <span className="block text-slate">
                {background.look}. {background.action}.
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Anatomy() {
  const { canvas, liveArea, opticalAllowance, stroke, dot } = ISOTYPES.construction;
  const limit = { min: liveArea.min - opticalAllowance, max: liveArea.max + opticalAllowance };
  const sample = ISOTYPES.apps.find((app) => app.key === "work-orders") ?? ISOTYPES.apps[0];
  const legend = [
    ["iso-key-live", `Área viva: ${liveArea.min} a ${liveArea.max}`],
    ["iso-key-limit", `Ajuste óptico: ${limit.min} a ${limit.max}`],
    ["iso-key-line", `Línea de familia: ${sample.line.toLowerCase()}`],
    ["iso-key-dot", `Punto de radio ${dot.radius}: ${sample.point.toLowerCase()}`],
    ["iso-key-glyph", `Glifo blanco, trazo ${stroke}`],
  ];
  return (
    <figure className="grid gap-4 sm:grid-cols-[18rem_1fr] sm:items-center" style={{ ...baseVars(), ...familyVars(sample.family) }}>
      <svg viewBox={`0 0 ${canvas} ${canvas}`} role="img" aria-label={`Anatomía del isotipo de ${sample.name} sobre el lienzo de ${canvas}`} className="iso-night w-full max-w-72 rounded-[25%]">
        <rect width={canvas} height={canvas} fill="var(--iso-night)" />
        <g dangerouslySetInnerHTML={{ __html: (art[sample.key] ?? "").replace(/<rect width="512"[^>]*\/>/, "") }} />
        <rect x={liveArea.min} y={liveArea.min} width={liveArea.max - liveArea.min} height={liveArea.max - liveArea.min} fill="none" stroke="#22f5b8" strokeWidth="4" strokeDasharray="16 10" />
        <rect x={limit.min} y={limit.min} width={limit.max - limit.min} height={limit.max - limit.min} fill="none" stroke="#f3eef9" strokeOpacity="0.55" strokeWidth="3" strokeDasharray="4 8" />
      </svg>
      <figcaption>
        <ul className="space-y-2 text-sm text-ink">
          {legend.map(([key, text]) => (
            <li key={key} className="flex items-center gap-3">
              <span className={`iso-key ${key}`} aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

function Palette() {
  const { families, steps } = ISOTYPES.colors;
  return (
    <div>
      <div className="grid grid-cols-[2.5rem_repeat(3,minmax(0,1fr))] gap-2 text-xs sm:grid-cols-[4rem_repeat(3,minmax(0,1fr))]">
        <span />
        {families.map((family) => (
          <span key={family.id} className="font-display text-sm font-extrabold text-ink">
            {family.label}
          </span>
        ))}
        {steps.map((step) => (
          <div key={step.step} className="contents">
            <span className="self-center font-mono text-ink">{step.step}</span>
            {families.map((family) => (
              <span key={family.id} id={`color-${family.id}-${step.step}`} className="min-w-0">
                <span className="block h-14 rounded-lg border border-line" style={{ background: hex(`${family.id}-${step.step}`) }} aria-hidden="true" />
                <span className="mt-1 block font-mono text-[11px] text-ink">{hex(`${family.id}-${step.step}`)}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
      <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
        {steps.map((step) => (
          <div key={step.step} className="grid grid-cols-[2.5rem_1fr] gap-2 py-2 sm:grid-cols-[4rem_1fr]">
            <dt className="font-mono text-ink">{step.step}</dt>
            <dd className="text-ink">
              {step.use}
              <span className="block font-mono text-xs text-slate">
                L {String(step.lightness).replace(".", ",")} · C {String(step.chroma).replace(".", ",")}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function broken(key: string, variant: Variant): string {
  let markup = art[key] ?? "";
  const app = ISOTYPES.apps.find((entry) => entry.key === key);
  const line = hex(`${app?.family}-300`);
  if (variant.line) markup = markup.replaceAll(line, hex(variant.line));
  if (variant.stroke) markup = markup.replaceAll('stroke-width="28"', `stroke-width="${variant.stroke}"`);
  if (variant.dot) markup = markup.replace(/<circle cx="\d+" cy="\d+" r="28" fill="#FFD80A"\/>/, `<circle cx="${variant.dot[0]}" cy="${variant.dot[1]}" r="28" fill="${hex(ISOTYPES.colors.dot)}"/>`);
  if (variant.secondLine) {
    const glyphGroup = markup.match(new RegExp(`<g[^>]*stroke="${hex(ISOTYPES.colors.glyph)}">([\\s\\S]*?)</g>`))?.[1] ?? "";
    const moved = glyphGroup.match(/<path[^>]*\/>/g)?.at(-1) ?? "";
    markup = markup.replace(moved, "").replace(new RegExp(`(<g[^>]*stroke="${line}">)`), `$1${moved}`);
  }
  return markup;
}

function Sample({ markup }: { markup: string }) {
  return (
    <span className="iso-mark iso-app" style={{ ...baseVars(), width: 112, height: 112 }}>
      <AppArt markup={markup} />
    </span>
  );
}

function Pairs() {
  return (
    <ul className="space-y-3">
      {ISOTYPES.pairs.map((pair) => (
        <li key={pair.rule} className="rounded-xl border border-line p-4">
          <p className="font-display font-extrabold text-ink">{pair.rule}</p>
          <div className="mt-3 flex gap-6">
            <figure data-iso-pair="yes">
              <Sample markup={art[pair.app] ?? ""} />
              <figcaption className="mt-1 text-sm font-bold text-human-ink">Sí</figcaption>
            </figure>
            <figure data-iso-pair="no">
              <Sample markup={broken(pair.app, pair.bad as Variant)} />
              <figcaption className="mt-1 text-sm font-bold text-slate">No</figcaption>
            </figure>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ThemeRow({ theme, gray }: { theme: Theme; gray?: boolean }) {
  return (
    <div className={`iso-stage iso-stage-${theme}${gray ? " grayscale" : ""}`}>
      <Mark kind="folder" name="app-sales" family="sell" size={48} theme={theme} />
      <Mark kind="element" name="quotes" family="sell" size={48} theme={theme} />
      <Mark kind="app" name="work-orders" family="run" size={48} theme={theme} />
      <Mark kind="element" name="builder" family="publish" size={48} theme={theme} />
      <Mark kind="app" name="studio" family="publish" size={48} theme={theme} />
    </div>
  );
}

function Themes() {
  return (
    <div className="space-y-3">
      {[
        ["Claro", <ThemeRow key="light" theme="light" />],
        ["Oscuro", <ThemeRow key="dark" theme="dark" />],
        ["Gris", <ThemeRow key="gray" theme="light" gray />],
      ].map(([label, row]) => (
        <figure key={label as string}>
          <figcaption className="mb-1 text-sm text-slate">{label}</figcaption>
          {row}
        </figure>
      ))}
    </div>
  );
}

function Sizes() {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {[64, 32, 24].map((size) => (
        <li key={size} className="flex flex-wrap items-center gap-2 py-3 sm:gap-4">
          <span className="w-8 font-mono text-xs text-ink">{size}</span>
          <Mark kind="app" name="work-orders" family="run" size={size} />
          <Mark kind="app" name="studio" family="publish" size={size} />
          <Mark kind="element" name="projects" family="run" size={size} />
          <Mark kind="element" name="quotes" family="sell" size={size} />
        </li>
      ))}
    </ul>
  );
}

function Contrast() {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-paper-soft text-xs text-slate">
          <tr>
            <th className="px-3 py-2 font-bold">Par</th>
            <th className="px-3 py-2 font-bold">Dónde</th>
            <th className="px-3 py-2 font-bold">Contraste</th>
          </tr>
        </thead>
        <tbody>
          {[...contrastRows(), ...markColorsRows()].map((row) => (
            <tr key={row[0]} className="border-t border-line">
              <td className="px-3 py-2 text-ink">{row[0]}</td>
              <td className="px-3 py-2 text-slate">{row[1]}</td>
              <td className="px-3 py-2 font-mono text-xs text-ink">{row[2]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CatalogGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="pt-2 font-display text-lg font-extrabold text-ink">{title}</h4>
      {children}
    </section>
  );
}

function Tiles({ type, kind }: { type: string; kind: Kind }) {
  return (
    <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
      {ISOTYPES.modules
        .filter((entry) => entry.type === type)
        .map((entry) => (
          <li key={entry.key} id={`isotype-${entry.key}`} className="flex scroll-mt-20 flex-col items-center gap-1 text-center">
            <Mark kind={kind} name={entry.key} family={entry.family} size={56} />
            <span className="text-xs leading-tight text-ink">{entry.name}</span>
            {type !== "add" && <span className="text-[11px] leading-tight text-slate">{familyLabel(entry.family)}</span>}
          </li>
        ))}
    </ul>
  );
}

function Catalog() {
  return (
    <div className="space-y-6">
      <CatalogGroup title="Apps">
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {ISOTYPES.apps.map((app) => (
            <li key={app.key} id={`isotype-app-${app.key}`} className="flex scroll-mt-20 gap-3 rounded-xl border border-line p-3">
              <Mark kind="app" name={app.key} family={app.family} size={64} />
              <span className="min-w-0 text-sm text-ink">
                <strong className="block font-display text-base font-extrabold">{app.name}</strong>
                <span className="block text-xs text-slate">{familyLabel(app.family)}</span>
                <span className="block text-xs">{app.object}</span>
                <span className="block text-xs text-slate">Línea: {app.line.toLowerCase()}</span>
                <span className="block text-xs text-slate">Punto: {app.point.toLowerCase()}</span>
                <a href={`${FILES_BASE}/${app.key}.svg`} className="link-text" download>
                  Descargar SVG
                </a>
              </span>
            </li>
          ))}
          {ISOTYPES.web.map((app) => (
            <li key={app.key} id={`isotype-app-${app.key}`} className="flex gap-3 rounded-xl border border-line p-3">
              <img src={`${FILES_BASE}/${app.key}.png`} alt="" width={64} height={64} loading="lazy" style={baseVars()} className="iso-night h-16 w-16 shrink-0 rounded-[25%]" />
              <span className="min-w-0 text-sm text-ink">
                <strong className="block font-display text-base font-extrabold">{app.name}</strong>
                <span className="block text-xs text-slate">{app.object}</span>
              </span>
            </li>
          ))}
        </ul>
      </CatalogGroup>
      <CatalogGroup title="Carpetas">
        <Tiles type="folder" kind="folder" />
      </CatalogGroup>
      <CatalogGroup title="Elementos">
        <Tiles type="element" kind="element" />
      </CatalogGroup>
      <CatalogGroup title="Añadir">
        <Tiles type="add" kind="add" />
      </CatalogGroup>
      <a href={`${FILES_BASE}/sprite.svg`} className="link-text" download>
        Descargar los dibujos de una tinta
      </a>
    </div>
  );
}

const nameOf = (key: string) => [...ISOTYPES.apps, ...ISOTYPES.web, ...ISOTYPES.modules].find((entry) => entry.key === key)?.name ?? key;

function Exceptions() {
  return (
    <ul className="divide-y divide-line border-y border-line text-sm">
      {ISOTYPES.exceptions.map((exception) => (
        <li key={exception.key} className="py-2 text-ink">
          <strong className="block">{nameOf(exception.key)}</strong>
          {exception.reason}
        </li>
      ))}
    </ul>
  );
}

const PARTS: Record<IsotypePart, () => React.ReactNode> = {
  kinds: Kinds,
  anatomy: Anatomy,
  palette: Palette,
  pairs: Pairs,
  themes: Themes,
  sizes: Sizes,
  contrast: Contrast,
  catalog: Catalog,
  exceptions: Exceptions,
};

export default function DsIsotypes({ part }: { part: IsotypePart }) {
  const Part = PARTS[part];
  return <Part />;
}
