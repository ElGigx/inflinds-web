import type { Metadata } from "next";
import CreamPage from "@/components/CreamPage";
import Link from "next/link";
import { apps, toolbox } from "@/lib/site";
import { familyOf } from "@/lib/tool-taxonomy";
import { Container, Eyebrow, PrimaryButton } from "@/components/ui";
import Icon from "@/components/Icon";
import ToolsExplorer from "@/components/tools/ToolsExplorer";

export const metadata: Metadata = {
  title: "Herramientas",
  description:
    "41 herramientas —muchas de ellas calculadoras— y 2 aplicaciones para el día a día: IVA, nómina, retenciones, inventario, plazos, precios, cobro por tiempo y cuentas claras. Sin cuenta.",
  alternates: { canonical: "https://inflinds.com/tools/" },
};

export default function ToolsPage() {
  const explorerTools = toolbox.map((tool) => ({
    slug: tool.slug,
    title: tool.title,
    eyebrow: tool.eyebrow,
    promise: tool.promise,
    description: tool.description,
    minutes: tool.minutes,
    family: familyOf(tool.slug),
  }));

  return (
    <>
      <CreamPage />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 hero-glow" aria-hidden="true" />
        <Container className="relative py-14 sm:py-16">
          <Eyebrow>Herramientas</Eyebrow>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
            Busca la herramienta que necesitas. Sin crear cuenta.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate">
            {toolbox.length} herramientas —muchas de ellas calculadoras— que abres, usas y cierras, y{" "}
            {apps.length} aplicaciones que se quedan abiertas todo el día. Todas funcionan en tu
            navegador: no piden cuenta y no se guardan nada en nuestros servidores.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <PrimaryButton href="/contact/">Necesito ayuda con esto</PrimaryButton>
            <Link
              href="/apps/"
              className="inline-flex items-center justify-center rounded-2xl border border-line bg-white px-6 py-3 font-bold text-ink transition hover:border-magenta"
            >
              Ver las {apps.length} aplicaciones
              <span aria-hidden="true" className="ml-2">
                →
              </span>
            </Link>
            <a
              href="https://www.merez.co/pricing/"
              className="inline-flex items-center justify-center rounded-2xl border border-line bg-white px-6 py-3 font-bold text-ink transition hover:border-magenta"
            >
              Ver la plataforma
            </a>
          </div>
        </Container>
      </section>

      <section className="pb-16">
        <Container>
          <a
            href="https://www.merez.co/"
            className="mb-4 flex items-center gap-4 rounded-3xl bg-night p-4 text-white transition hover:bg-night-800"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-yellow font-display text-xl font-extrabold text-ink">
              M
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-yellow">Destacado</span>
              <span className="block font-display text-lg font-extrabold leading-tight">Merez · la plataforma</span>
              <span className="block truncate text-xs text-fog-300/80">
                Catálogo, cotizaciones, pedidos y agentes: lo que la calculadora no guarda.
              </span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-yellow">
              ↗
            </span>
          </a>

          <Link
            href="/apps/accounts-receivable/"
            className="mb-4 flex items-center gap-4 rounded-3xl border border-magenta/30 bg-white p-4 transition hover:border-magenta"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-magenta/10 text-magenta-text">
              <Icon name="receivables" className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-magenta-text">Nueva</span>
              <span className="block font-display text-lg font-extrabold leading-tight text-ink">
                Cuentas claras
              </span>
              <span className="block truncate text-xs text-slate">
                Quién te debe, cuánto y desde cuándo. Sin cuaderno.
              </span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-magenta-text">
              →
            </span>
          </Link>

          <ToolsExplorer tools={explorerTools} />

          <div className="mt-12 rounded-3xl bg-night p-6 text-white sm:p-8">
            <p className="font-display text-xl font-extrabold">¿Y si necesitas guardar el resultado?</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-fog-300/80">
              Las herramientas no piden cuenta a propósito. Cuando el número tiene que vivir con el
              cliente, el producto o el histórico de meses, eso ya es Merez: ahí se guarda, se cruza
              y se repite.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="https://www.merez.co/"
                className="inline-flex items-center rounded-2xl bg-yellow px-5 py-3 text-sm font-bold text-ink transition hover:brightness-95"
              >
                Conocer Merez
              </a>
              <a
                href="https://app.merez.co"
                className="inline-flex items-center rounded-2xl border border-white/25 px-5 py-3 text-sm font-bold text-white transition hover:border-yellow/70"
              >
                Entrar al panel
              </a>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
