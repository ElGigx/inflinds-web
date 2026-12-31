import Icon from "@/components/Icon";
import { Container, SectionHeading } from "@/components/ui";
import { AREAS, TOOL_SECTIONS } from "@/lib/routes";
import { LEVELS, VOCABULARY, NAV_INTRO, NAV_AREAS, TABBAR_YES, TABBAR_CODE, TABBAR_NO, SECTION_ROW_YES, SECTION_ROW_NO, UNDERLINE_YES, UNDERLINE_NO, WORDS_YES, WORDS_NO } from "@/lib/ds/start";

export default function NavigationSection() {
  return (
    <section className="py-16 sm:py-20" aria-labelledby="navegacion">
      <Container>
        <SectionHeading
          eyebrow="Navegación"
          title={<span id="navegacion">Cinco áreas, cinco niveles</span>}
          intro={NAV_INTRO}
        />

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <article className="rounded-3xl border border-line bg-paper p-6">
            <h3 className="font-display font-extrabold text-xl text-ink">Las cinco áreas</h3>
            <p className="mt-2 text-sm text-slate">
              {NAV_AREAS}
            </p>
            <ul className="mt-4 divide-y divide-line">
              {AREAS.map((area) => (
                <li key={area.key} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-white/10 dark:text-brand-300">
                    <Icon name={area.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-display font-extrabold text-ink">{area.label}</span>
                    <span className="block text-sm leading-snug text-slate">{area.blurb}</span>
                    <span className="block text-xs tabular-nums text-slate">{area.href}</span>
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-3xl border border-line bg-paper p-6">
            <h3 className="font-display font-extrabold text-xl text-ink">Barra inferior (solo teléfono)</h3>
            <div className="mt-4 overflow-hidden rounded-2xl border border-ink/20 bg-paper dark:border-white/15 dark:bg-night-800">
              <ul className="grid grid-cols-5">
                {AREAS.map((area) => (
                  <li key={area.key} className="flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 text-[11px] font-bold leading-none text-ink-700 aria-[current=true]:text-brand-600 dark:aria-[current=true]:text-brand-300" aria-current={area.key === "tools" ? "true" : undefined}>
                    <Icon name={area.icon} className="h-5 w-5" />
                    <span>{area.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-sm text-slate">
              <strong>Sí:</strong> {TABBAR_YES} <code>{TABBAR_CODE}</code>. <strong>No:</strong> {TABBAR_NO}
            </p>
            <h3 className="mt-6 font-display font-extrabold text-xl text-ink">Fila de sección (N2, solo teléfono)</h3>
            <ul className="option-row mt-3">
              {TOOL_SECTIONS.map((item, index) => (
                <li key={item.href}>
                  <span className="option-pill" aria-current={index === 1 ? "page" : undefined}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate">
              <strong>Sí:</strong> {SECTION_ROW_YES} <strong>No:</strong> {SECTION_ROW_NO}
            </p>
            <h3 className="mt-6 font-display font-extrabold text-xl text-ink">Pestañas con línea (N4)</h3>
            <ul className="underline-tabs mt-3">
              <li><span className="underline-tab" aria-current="page">Qué hace</span></li>
              <li><span className="underline-tab">Precio</span></li>
            </ul>
            <p className="mt-3 text-sm text-slate">
              <strong>Sí:</strong> {UNDERLINE_YES} <strong>No:</strong> {UNDERLINE_NO}
            </p>
          </article>
        </div>

        <h3 className="mt-12 font-display font-extrabold text-xl text-ink">Los cinco niveles</h3>
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line bg-paper">
          {LEVELS.map(([code, name, text]) => (
            <div key={code} className="grid gap-1 p-5 md:grid-cols-[4rem_10rem_1fr] md:gap-4">
              <dt className="font-display text-2xl font-extrabold text-brand-600 dark:text-brand-300">{code}</dt>
              <dd className="font-display font-extrabold text-ink">{name}</dd>
              <dd className="text-slate leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-12 font-display font-extrabold text-xl text-ink">Vocabulario</h3>
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line bg-paper">
          {VOCABULARY.map(([term, text]) => (
            <div key={term} className="grid gap-1 p-5 md:grid-cols-[12rem_1fr] md:gap-4">
              <dt className="font-display font-extrabold text-ink">{term}</dt>
              <dd className="text-slate leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-slate">
          <strong>Sí:</strong> {WORDS_YES} <strong>No:</strong> {WORDS_NO}
        </p>
      </Container>
    </section>
  );
}
