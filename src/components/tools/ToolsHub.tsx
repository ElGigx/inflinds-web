import Link from "next/link";
import CreamPage from "@/components/CreamPage";
import { Container, Eyebrow, PrimaryButton } from "@/components/ui";
import ToolMark from "./ToolMark";
import ToolsExplorer from "./ToolsExplorer";
import { apps, toolbox } from "@/lib/site";
import { tools } from "@/lib/tools";
import { familyOf } from "@/lib/tool-taxonomy";
import { FEATURED_SLUGS, toolHref, toolKindLabel } from "@/lib/routes";

type Scope = "all" | "free";

function explorerItem(tool: (typeof tools)[number]) {
  return {
    slug: tool.slug,
    title: tool.title,
    eyebrow: tool.eyebrow,
    promise: tool.promise,
    description: tool.description,
    minutes: tool.minutes,
    family: familyOf(tool.slug),
  };
}

export default function ToolsHub({ scope }: { scope: Scope }) {
  const pool = scope === "all" ? [...apps, ...toolbox] : toolbox;
  const featured = scope === "all" ? FEATURED_SLUGS.map((slug) => tools.find((tool) => tool.slug === slug)).filter((tool): tool is (typeof tools)[number] => Boolean(tool)) : [];

  return (
    <>
      <CreamPage />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 hero-glow" aria-hidden="true" />
        <Container className="relative py-10 sm:py-14">
          <Eyebrow>{scope === "all" ? "Herramientas" : "Herramientas gratis"}</Eyebrow>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-black leading-tight tracking-tight text-ink sm:text-5xl">
            {scope === "all" ? "Lo que usas hoy para tu negocio." : "Se abren, se usan y se cierran."}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate">
            {scope === "all"
              ? `${toolbox.length} herramientas gratis y ${apps.length} apps que se quedan abiertas todo el día. Todas funcionan en tu navegador y no piden cuenta.`
              : `${toolbox.length} herramientas gratis, muchas de ellas calculadoras. Funcionan en tu navegador: no piden cuenta y no guardan nada en nuestros servidores.`}
          </p>
        </Container>
      </section>

      <section className="pb-16">
        <Container>
          {featured.length > 0 && (
            <div className="mb-10">
              <h2 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-magenta-text">Destacadas</h2>
              <ul className="mt-4 grid gap-4 md:grid-cols-3">
                {featured.map((tool) => (
                  <li key={tool.slug}>
                    <Link
                      href={toolHref(tool.slug)}
                      className="group flex h-full flex-col rounded-3xl border border-line bg-white p-5 transition hover:border-magenta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      <span className="flex items-center justify-between gap-3">
                        <ToolMark slug={tool.slug} className="h-12 w-12" />
                        <span className="rounded-full bg-night px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                          {toolKindLabel(tool.slug)}
                        </span>
                      </span>
                      <span className="mt-4 block font-display text-xl font-black leading-tight text-ink group-hover:text-magenta-text">
                        {tool.title}
                      </span>
                      <span className="mt-2 block text-sm leading-relaxed text-slate">{tool.promise}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <h2 className="mt-10 font-display text-xs font-bold uppercase tracking-[0.18em] text-magenta-text">Explora el resto</h2>
            </div>
          )}

          <ToolsExplorer tools={pool.map(explorerItem)} featured={featured.map((tool) => tool.slug)} />

          <div className="mt-12 rounded-3xl bg-night p-6 text-white sm:p-8">
            <p className="font-display text-xl font-black">¿Y si necesitas guardar el resultado?</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fog-300/80">
              Las herramientas no piden cuenta a propósito. Cuando el número tiene que vivir con el cliente, el producto o el
              histórico de meses, eso ya es Merez: ahí se guarda, se cruza y se repite.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <PrimaryButton href="/products/merez/" size="sm">
                Conocer Merez
              </PrimaryButton>
              <Link
                href="/pricing/"
                className="inline-flex min-h-11 items-center rounded-2xl border border-white/25 px-5 text-sm font-bold text-white transition hover:border-yellow/70"
              >
                Ver precios
              </Link>
              <Link
                href="/contact/"
                className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-fog-300 underline decoration-yellow decoration-2 underline-offset-4 hover:text-white"
              >
                Necesito ayuda con esto
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
