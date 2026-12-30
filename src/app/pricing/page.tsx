import type { Metadata } from "next";
import Link from "next/link";
import { customQuoted, extraPages, futureServices, planIncludes, pricingPoints, pricingReasons } from "@/lib/site";
import { RATE_SKUS, RENEWALS } from "@/lib/service-rates";
import CatalogPrice from "@/components/CatalogPrice";
import CustomQuote from "@/components/CustomQuote";
import BuilderEntries from "@/components/BuilderEntries";
import { plansForPricing } from "@/lib/plans";
import Icon from "@/components/Icon";
import {
  Container,
  Eyebrow,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui";

export const metadata: Metadata = {
  title: "Precios",
  description:
    "Planes y precios de Inflinds en pesos colombianos: landing page, sitio informativo, tienda en línea y proyectos a la medida.",
};

export default async function PricingPage() {
  const pricingPlans = await plansForPricing();

  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <Container className="relative py-12 sm:py-16 short-desktop:py-8">
          <Eyebrow tone="dark">Precios transparentes</Eyebrow>
          <h1 className="mt-4 max-w-3xl font-display font-extrabold text-4xl sm:text-5xl short-desktop:text-4xl leading-[1.08] tracking-tight">
            Soluciones a la medida de <span className="text-magenta">tu negocio</span> y tu etapa de{" "}
            <span className="text-orange">crecimiento</span>.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-fog-300">
            Planes flexibles pensados para emprendedores, pymes y empresas que quieren resultados
            reales con tecnología, diseño e IA.
          </p>
        </Container>
      </section>

      <section className="py-12 sm:py-16 short-desktop:pt-4">
        <Container>
          <Eyebrow>Elige tu plan</Eyebrow>
          <h2 className="mt-2 font-display text-xl font-extrabold leading-tight text-ink">
            Planes diseñados para cada etapa de tu negocio
          </h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate">
            Precios en pesos colombianos. Los dos primeros son de precio fijo. La tienda en línea se cotiza según tu
            catálogo; los sistemas e integraciones, según su alcance.
          </p>
          <div className="mt-8 short-desktop:mt-5 grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-4">
            {pricingPlans.map((plan) =>
              plan.popular ? (
                /* Tarjeta destacada (oscura) */
                <div
                  key={plan.slug}
                  className="flex flex-col overflow-hidden rounded-3xl bg-night text-white shadow-[0_30px_70px_-20px_rgba(117,28,180,0.55)] xl:-my-5"
                >
                  <p className="bg-gradient-cta py-2.5 text-center font-display text-xs font-bold uppercase tracking-[0.18em] text-white">
                    {plan.badge}
                  </p>
                  <div className="flex flex-1 flex-col p-8">
                    <h3 className="font-display font-extrabold text-2xl">{plan.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-fog-300">{plan.desc}</p>
                    <p className="mt-6 font-display font-extrabold text-[1.75rem] leading-tight text-magenta whitespace-nowrap">
                      {plan.catalogSlug ? (
                        <CatalogPrice slug={plan.catalogSlug} after={<span className="ml-2 text-sm font-bold text-orange">COP</span>} />
                      ) : (
                        "Se cotiza"
                      )}
                    </p>
                  {plan.customSlug && (
                    <p className="mt-2 text-xs text-fog-300">
                      <CustomQuote slug={plan.customSlug} />
                    </p>
                  )}
                    <hr className="my-5 border-white/10" />
                    {plan.featuresIntro && (
                      <p className="text-sm font-bold text-white">{plan.featuresIntro}</p>
                    )}
                    <ul className="mt-3 flex-1 space-y-2.5">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm text-fog-300">
                          <span className="mt-0.5 text-magenta">
                            <Icon name="tick" className="h-4 w-4" />
                          </span>
                          {f}
                        </li>
                      ))}
                    </ul>
                    <PrimaryButton href="/contact/" className="mt-7 w-full">
                      {plan.cta} <span aria-hidden="true" className="ml-2">→</span>
                    </PrimaryButton>
                  </div>
                </div>
              ) : (
                /* Tarjeta regular (clara) */
                <div
                  key={plan.slug}
                  className="flex flex-col rounded-3xl border border-line bg-white p-7"
                >
                  <h3 className="font-display font-extrabold text-2xl text-ink">{plan.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate">{plan.desc}</p>
                  {plan.catalogSlug ? (
                    <p className="mt-6 font-display font-extrabold text-[1.75rem] leading-tight text-magenta whitespace-nowrap">
                      <CatalogPrice slug={plan.catalogSlug} after={<span className="ml-2 text-sm font-bold text-muted">COP</span>} />
                    </p>
                  ) : (
                    <p className="mt-6 font-display font-extrabold text-xl leading-snug text-brand-600">
                      {plan.priceNote}
                    </p>
                  )}
                  {plan.customSlug && (
                    <p className="mt-2 text-xs text-muted">
                      <CustomQuote slug={plan.customSlug} />
                    </p>
                  )}
                  <hr className="my-5 border-line" />
                  {plan.featuresIntro && (
                    <p className="text-sm font-bold text-ink">{plan.featuresIntro}</p>
                  )}
                  <ul className="mt-3 flex-1 space-y-2.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-sm text-slate">
                        <span className="mt-0.5 text-magenta-text">
                          <Icon name="tick" className="h-4 w-4" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  {plan.startNote && <p className="mt-6 text-sm leading-relaxed text-slate">{plan.startNote}</p>}
                  <SecondaryButton href="/contact/" className="mt-7 w-full">
                    {plan.cta} <span aria-hidden="true" className="ml-2">→</span>
                  </SecondaryButton>
                  {plan.selfServe && (
                    <div className="mt-5 border-t border-line pt-4">
                      <p className="text-sm font-bold text-ink">{plan.selfServe.question}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate">{plan.selfServe.detail}</p>
                      <a href={plan.selfServe.href} className="link-text mt-1">
                        {plan.selfServe.label} <span aria-hidden="true" className="ml-2">→</span>
                      </a>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
          <p className="mx-auto mt-8 flex max-w-xl items-start gap-2 text-sm text-muted">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
            {planIncludes}
          </p>
          <h2 className="mt-12 border-t border-line pt-10 font-display text-xl font-extrabold text-ink">
            ¿Por qué nuestros precios son una inversión inteligente?
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {pricingReasons.map((reason) => (
              <li key={reason.icon} className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-paper text-magenta-text">
                  <Icon name={reason.icon} className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-bold leading-snug text-ink">{reason.title}</p>
                  <p className="mt-1 text-sm leading-snug text-slate">{reason.desc}</p>
                </div>
              </li>
            ))}
          </ul>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
            {pricingPoints.map((point) => (
              <li key={point.k} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line text-human-ink">
                  <Icon name="tick" className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm leading-snug">
                  <strong className="block font-bold text-ink">{point.k}</strong>
                  <span className="text-slate">{point.v}</span>
                </span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="pb-12">
        <Container>
          <h2 className="font-display font-extrabold text-2xl text-ink">Arma tu solución</h2>
          <p className="mt-2 max-w-2xl text-slate">
            Niveles mensuales y piezas sueltas, con el total a la vista. La evaluación de tu sitio es gratis y lo que no tenga precio se cotiza.
          </p>
          <BuilderEntries />
        </Container>
      </section>

      <section className="pb-4">
        <Container>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-line bg-white p-7">
              <h2 className="font-display font-extrabold text-xl text-ink">Desde el segundo año</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate">
                El primer año de dominio .com, alojamiento y correo ya va en el precio de la landing page y del sitio informativo. Desde el segundo año, lo de esta lista se renueva cada año. En un nivel con todo incluido, el alojamiento, el dominio y un buzón ya vienen dentro y no se pagan dos veces.
              </p>
              <ul className="mt-5 divide-y divide-line">
                {RENEWALS.map((r) => (
                  <li key={r.key} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                    <span className="text-ink">{r.name}</span>
                    <span className="whitespace-nowrap font-bold text-ink">
                      <CatalogPrice reference={RATE_SKUS[r.key]} after={<span className="font-normal text-muted"> al año</span>} />
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/pricing/hosting/" className="link-text mt-3">
                Ver tarifas anuales y calcular tu año <span aria-hidden="true" className="ml-2">→</span>
              </Link>
            </div>
            <div className="rounded-3xl border border-line bg-white p-7">
              <h2 className="font-display font-extrabold text-xl text-ink">Si necesitas más páginas</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate">
                Cada página adicional se suma al plan según su complejidad. El certificado de seguridad va incluido, sin cobro aparte.
              </p>
              <ul className="mt-5 divide-y divide-line">
                {extraPages.map((p) => (
                  <li key={p.name} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                    <span className="text-ink">{p.name}</span>
                    <span className="whitespace-nowrap font-bold text-ink">
                      <CatalogPrice slug={p.catalogSlug} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------- COTIZADOS A MEDIDA + FUTUROS ---------- */}
      <section className="bg-night py-16 text-white">
        <Container>
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow tone="dark">Se cotizan aparte</Eyebrow>
              <h2 className="mt-3 font-display font-extrabold text-3xl leading-tight">
                Proyectos sin tarifa fija
              </h2>
              <p className="mt-3 text-fog-300">
                Los proyectos con alcance particular se cotizan de forma independiente. El precio se
                construye alrededor del valor entregado, no del tiempo invertido.
              </p>
              <ul className="mt-6 space-y-4">
                {customQuoted.map((item) => (
                  <li key={item.name} className="rounded-3xl border border-white/10 bg-white/5 p-5">
                    <h3 className="font-display font-bold text-white">{item.name}</h3>
                    <p className="mt-1 text-sm text-fog-300 leading-relaxed">{item.desc}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <Eyebrow tone="dark">En desarrollo</Eyebrow>
              <h2 className="mt-3 font-display font-extrabold text-3xl leading-tight">
                Servicios que estamos preparando
              </h2>
              <p className="mt-3 text-fog-300">
                Líneas que estamos formalizando. Su precio se define cuando cada servicio alcance
                estado de producción; hoy están disponibles bajo cotización.
              </p>
              <ul className="mt-6 grid gap-x-6 gap-y-2 text-sm text-fog-200 sm:grid-cols-2">
                {futureServices.map((f) => (
                  <li key={f} className="border-b border-white/15 py-2">
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <PrimaryButton href="/contact/">Solicitar cotización</PrimaryButton>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------- NOTAS / POLÍTICAS ---------- */}
      <section className="py-12">
        <Container>
          <div className="rounded-3xl border border-line bg-paper-soft p-6 text-sm text-slate leading-relaxed">
            <h2 className="font-display font-bold text-ink">Notas comerciales</h2>
            <ul className="mt-3 space-y-2 list-disc pl-5">
                <li>Todos los precios están en pesos colombianos (COP). El precio publicado es el total que pagas. Pasa el cursor o toca una cifra abreviada para ver su valor completo.</li>
              <li>Los valores pueden ajustarse según alcance, complejidad y necesidades de cada cliente, y pueden cambiar sin previo aviso.</li>
              <li>Toda propuesta comercial firmada tiene prioridad sobre esta lista cuando existan acuerdos específicos.</li>
              <li>La tienda en línea y los proyectos a la medida requieren cotización independiente.</li>
            </ul>
          </div>
        </Container>
      </section>
    </>
  );
}
