import CatalogPrice from "@/components/CatalogPrice";
import Link from "next/link";
import Image from "next/image";
import { apps, clients, merezModules, services, toolbox } from "@/lib/site";
import { FAMILIES, FAMILY_ORDER, familyOf } from "@/lib/tool-taxonomy";
import Icon from "@/components/Icon";
import HeroRings from "@/components/HeroRings";
import {
  Container,
  SectionHeading,
  Eyebrow,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui";

const merezIcons: Record<string, string> = {
  "CRM Inteligente": "users",
  "Agente de ventas": "chat",
  Automatizaciones: "zap",
  "Cotizaciones PDF": "file",
  "Email Marketing": "mail",
  "Blog / SEO": "edit",
  Analítica: "bars",
  Segmentación: "pie",
  Integraciones: "grid",
  Pagos: "card",
};

const merezShort: Record<string, string> = {
  "CRM Inteligente": "Pipeline y seguimiento",
  "Agente de ventas": "Vende en el chat",
  Automatizaciones: "Flujos que trabajan solos",
  "Cotizaciones PDF": "Cotiza con consecutivo",
  "Email Marketing": "Campañas medibles",
  "Blog / SEO": "Contenido que posiciona",
  Analítica: "Embudo y conversión",
  Segmentación: "Contactos por perfil",
  Integraciones: "Tus anuncios y tu analítica",
  Pagos: "Cobros conciliados",
};

/* ---------- Mockup decorativo del hero (datos reales del catálogo) ---------- */

function HeroMockup() {
  const familyCounts = FAMILY_ORDER.map((key) => ({
    key,
    meta: FAMILIES[key],
    count: toolbox.filter((tool) => familyOf(tool.slug) === key).length,
  }));
  const maxFamily = Math.max(...familyCounts.map((family) => family.count));

  return (
    <div className="relative hidden lg:block select-none" aria-hidden="true">
      <div className="absolute -inset-10 rounded-full bg-brand-600/30 blur-3xl" />
      <div className="relative flex items-start gap-3">
        {/* Barra lateral */}
        <div className="flex flex-col items-center gap-2 rounded-3xl border border-white/10 bg-night-800/90 p-2">
          {["users", "chat", "zap", "file", "bars", "grid"].map((n, i) => (
            <span
              key={n}
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                i === 0 ? "bg-magenta text-white" : "text-fog-400"
              }`}
            >
              <Icon name={n} className="h-4 w-4" />
            </span>
          ))}
        </div>

        {/* Tarjeta principal: los fuertes reales */}
        <div className="flex-1 rounded-3xl border border-white/10 bg-night-800/90 p-4">
          <p className="text-sm font-bold text-white">Nuestros fuertes</p>
          <p className="text-[10px] text-fog-400">Lo que ya tenemos montado</p>
          <div className="mt-3 space-y-1.5">
            {familyCounts.map(({ key, meta, count }) => (
              <div key={key} className="flex items-center gap-2">
                <Icon name={meta.icon} className={`h-3.5 w-3.5 shrink-0 ${meta.darkIconClass}`} />
                <span className="w-[70px] shrink-0 text-[10px] font-bold text-fog-300">
                  {meta.label}
                </span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-brand-400 via-magenta to-orange"
                    style={{ width: `${Math.max(8, (count / maxFamily) * 100)}%` }}
                  />
                </span>
                <span className="w-4 text-right text-[10px] font-bold text-white">{count}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-night/70 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-cta text-white">
              <Icon name="sparkles" className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs text-fog-400">Merez · operación</p>
              <p className="text-sm font-bold text-white">{merezModules.length} módulos</p>
            </div>
          </div>
        </div>

        {/* Columna de datos reales */}
        <div className="w-44 shrink-0 space-y-3">
          <div className="rounded-3xl border border-white/10 bg-night-800/90 p-4">
            <p className="text-xs text-fog-400">Herramientas</p>
            <p className="mt-1 font-display text-lg font-extrabold text-white">{toolbox.length}</p>
            <p className="mt-1 text-[11px] font-bold text-yellow">
              {FAMILY_ORDER.length} familias
            </p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-night-800/90 p-4">
            <p className="text-xs text-fog-400">Aplicaciones</p>
            <p className="mt-1 font-display text-lg font-extrabold text-white">{apps.length}</p>
            <p className="mt-1 text-[11px] font-bold text-magenta-text">con estado</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-night-800/90 p-4">
            <p className="text-xs text-fog-400">Servicios</p>
            <p className="mt-1 font-display text-lg font-extrabold text-white">{services.length}</p>
            <p className="mt-1 text-[11px] font-bold text-orange">a la medida</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const processSteps = [
  {
    title: "Entendemos el negocio",
    desc: "Qué te cuesta hoy, qué quieres mover y qué no vale la pena tocar.",
  },
  {
    title: "Diseñamos la solución",
    desc: "Alcance, arquitectura y pantallas antes de escribir una línea de código.",
  },
  {
    title: "Construimos y probamos",
    desc: "Entregas revisables, QA y puesta en producción sin sorpresas.",
  },
  {
    title: "Evolucionamos",
    desc: "Medición, soporte y nuevas funciones cuando el negocio cambia.",
  },
];

const works = [
  {
    id: "fusion-pipe-tools",
    name: "Fusion Pipe Tools",
    line: "Un catálogo en PDF convertido en un buscador por medida, con cotización.",
    src: "/gigx/shots/fusion-home.webp",
    alt: "Página de inicio de Fusion Pipe Tools con su catálogo de herramientas de termofusión",
    w: 1440,
    h: 900,
    fit: "object-cover object-top",
  },
  {
    id: "amatu",
    name: "Amatu",
    line: "Una calculadora de ración para que el cliente no compre mal.",
    src: "/gigx/amatu/calculadora.webp",
    alt: "Calculadora de ración de Amatu en el sitio",
    w: 1440,
    h: 1000,
    fit: "object-cover object-top",
  },
  {
    id: "colibri",
    name: "Colibri",
    line: "La campaña de un jabón líquido en sachet: portada, perfil y piezas.",
    src: "/gigx/colibri/portada-facebook.webp",
    alt: "Portada de Facebook de la campaña de Colibri, con la marca y el producto",
    w: 1600,
    h: 835,
    fit: "object-contain bg-white",
  },
];

export default function Home() {

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <HeroRings className="-bottom-40 -left-44 h-[30rem] w-[30rem] sm:-left-32 lg:-bottom-56 lg:-left-52 lg:h-[40rem] lg:w-[40rem]" />
        <Container className="relative py-12 short-phone:py-5 sm:py-24 short-desktop:py-8">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <Eyebrow tone="dark">Digital Product Studio</Eyebrow>
              <h1 className="mt-4 font-display font-extrabold text-4xl short-phone:mt-2 short-phone:text-[1.75rem] sm:text-5xl xl:text-6xl short-desktop:text-5xl leading-[1.05] tracking-tight">
                Diseñamos y construimos{" "}
                <span className="text-human">productos digitales</span>, no solo páginas
                web.
              </h1>
              <p className="mt-6 max-w-xl text-lg short-phone:mt-3 short-phone:text-sm sm:text-xl leading-relaxed text-fog-300">
                Negocio, diseño, tecnología e inteligencia artificial para que tu empresa venda y opere
                mejor. Un lanzamiento nunca es el final: es donde empieza la evolución.
              </p>
              <div className="mt-8 flex flex-wrap gap-4 short-phone:mt-4 short-phone:gap-2">
                <PrimaryButton href="/contact/">
                  Cuéntanos tu proyecto
                  <span aria-hidden="true" className="ml-2">
                    →
                  </span>
                </PrimaryButton>
                <SecondaryButton href="/services/" tone="dark">
                  Ver servicios
                  <span aria-hidden="true" className="ml-2">
                    →
                  </span>
                </SecondaryButton>
              </div>
              <p className="mt-6 text-sm text-fog-300">
                <CatalogPrice slug="landing-page" before="Sitios desde " className="font-bold text-white" after="." missing="Te cotizamos tu sitio." />{" "}
                <Link href="/pricing/" className="font-bold text-white underline decoration-human decoration-2 underline-offset-4">
                  Ver precios
                </Link>
              </p>
            </div>

            <HeroMockup />

          </div>
        </Container>
      </section>

      {/* ---------- CLIENTES ---------- */}
      <section className="border-t border-white/10 bg-night text-white">
        <Container className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:gap-12">
          <p className="max-w-[230px] shrink-0 text-sm leading-snug text-fog-400">
            Con la confianza de empresas y emprendedores que evolucionan cada día.
          </p>
          <ul className="flex flex-wrap items-center gap-x-10 gap-y-4">
            {clients.map((c) => (
              <li key={c} className="font-display font-bold tracking-wide text-white/55">
                {c}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-paper-soft py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Trabajos</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                Lo que ya construimos.
              </h2>
            </div>
            <Link href="/gigx/portfolio/" className="text-sm link-sales">
              Ver todos los trabajos <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {works.map((work) => (
              <li key={work.id}>
                <Link href={`/gigx/#${work.id}`} className="group block">
                  <Image
                    src={work.src}
                    alt={work.alt}
                    width={work.w}
                    height={work.h}
                    className={`aspect-[16/10] w-full rounded-lg border border-line ${work.fit}`}
                  />
                  <span className="mt-4 block font-display text-xl font-extrabold text-ink group-hover:underline">
                    {work.name}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate">{work.line}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ---------- TRES FRENTES ---------- */}
      <section className="py-20">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div className="min-w-0 lg:self-center">
              <Eyebrow>Tres frentes</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                Empieza por donde más te duele.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-slate">
                Una calculadora para hoy, una app para tu operación, un proyecto para crecer. No
                todo se resuelve igual: por eso hay tres formas de entrar.
              </p>
              <Link
                href="/pricing/"
                className="mt-5 text-sm link-sales hover:gap-2"
              >
                Ver precios <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className="min-w-0 border-t border-line">
              <Link
                href="/tools/"
                className="group flex items-center gap-3 border-b border-line py-6 sm:gap-5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 bg-yellow/30 text-ink">
                  <Icon name="calculator" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-extrabold leading-tight text-ink min-[375px]:text-2xl sm:text-3xl">
                    Herramientas
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate">
                    Resuelve hoy lo que te quita la tarde. {toolbox.length} herramientas
                    —calculadoras, conversores y generadores—, sin cuenta.
                  </span>
                </span>
                <span className="font-display text-3xl font-extrabold leading-none text-ink/55 min-[360px]:text-4xl transition-colors group-hover:text-yellow sm:text-5xl">
                  {toolbox.length}
                </span>
                <span
                  aria-hidden="true"
                  className="text-xl text-fog-400 transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>

              <Link
                href="/apps/"
                className="group flex items-center gap-3 border-b border-line py-6 sm:gap-5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 bg-magenta/10 text-magenta-text">
                  <Icon name="receivables" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-extrabold leading-tight text-ink min-[375px]:text-2xl sm:text-3xl">
                    Aplicaciones
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate">
                    Tu operación, fuera de la hoja de cálculo. Cobra por tiempo y sabe quién te
                    debe, sin instalar nada.
                  </span>
                </span>
                <span className="font-display text-3xl font-extrabold leading-none text-ink/55 min-[360px]:text-4xl transition-colors group-hover:underline sm:text-5xl">
                  {apps.length}
                </span>
                <span
                  aria-hidden="true"
                  className="text-xl text-fog-400 transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>

              <Link
                href="/services/"
                className="group flex items-center gap-3 border-b border-line py-6 sm:gap-5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 bg-orange/10 text-orange">
                  <Icon name="code" className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl font-extrabold leading-tight text-ink min-[375px]:text-2xl sm:text-3xl">
                    Servicios
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate">
                    Cuando el problema es del negocio: diseño, desarrollo, automatización, IA y
                    visibilidad.
                  </span>
                </span>
                <span className="font-display text-3xl font-extrabold leading-none text-ink/55 min-[360px]:text-4xl transition-colors group-hover:text-orange sm:text-5xl">
                  {services.length}
                </span>
                <span
                  aria-hidden="true"
                  className="text-xl text-fog-400 transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------- APLICACIONES ---------- */}
      <section id="aplicaciones" className="bg-paper-soft py-20">
        <Container>
          <SectionHeading
            eyebrow="Aplicaciones"
            title="Dos apps que no se cierran: se quedan con tu operación"
            intro="Cobra por hora y sabe quién te debe. Sin cuenta, sin instalar y con los datos en tu navegador: abre al día siguiente y sigue todo."
          />
          <div className="mt-12 grid gap-8 lg:grid-cols-2">
            {apps.map((app) => (
              <article
                key={app.slug}
                className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white card-link sm:flex-row"
              >
                <div className="relative flex shrink-0 items-center justify-center overflow-hidden bg-night-800 p-6 sm:w-[200px]">
                  <div className="absolute inset-0 hero-glow-night opacity-70" aria-hidden="true" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/tools/${app.slug}/icons/icon-512.png`}
                    alt={`Logo de ${app.title}`}
                    width={512}
                    height={512}
                    className="relative h-28 w-28 rounded-[26px] shadow-layer ring-1 ring-white/20"
                  />
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-magenta-text">
                      {app.eyebrow} · app
                    </p>
                    <span className="rounded-full bg-magenta/10 px-2.5 py-1 text-[10px] font-bold text-magenta-text">
                      PWA
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-extrabold leading-tight text-ink">
                    {app.title}
                  </h3>
                  <p className="mt-2 text-sm font-bold leading-snug text-ink">{app.promise}</p>
                  <p className="mt-2 text-sm leading-relaxed text-slate">{app.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-paper-soft px-2.5 py-1 text-[11px] font-bold text-slate">
                      Sin cuenta
                    </span>
                    <span className="rounded-full bg-paper-soft px-2.5 py-1 text-[11px] font-bold text-slate">
                      Datos en tu teléfono
                    </span>
                    <span className="rounded-full bg-paper-soft px-2.5 py-1 text-[11px] font-bold text-slate">
                      Export
                    </span>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-5">
                    <Link
                      href={`/apps/${app.slug}/`}
                      className="text-sm link-sales"
                    >
                      Abrir la app <span aria-hidden="true">→</span>
                    </Link>
                    <Link href="/apps/" className="inline-flex min-h-11 items-center text-sm font-bold text-slate hover:text-ink">
                      Cómo funciona
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              href="/apps/"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-ink underline decoration-magenta decoration-[3px] underline-offset-4"
            >
              Ver las {apps.length} aplicaciones <span aria-hidden="true">→</span>
            </Link>
          </div>
        </Container>
      </section>

      {/* ---------- HERRAMIENTAS ---------- */}
      <section id="herramientas" className="relative overflow-hidden bg-night py-20 text-white">
        <div
          className="absolute -left-40 top-10 h-96 w-96 rounded-full bg-magenta/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-brand-600/25 blur-3xl"
          aria-hidden="true"
        />
        <Container className="relative grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div className="min-w-0">
            <Eyebrow tone="dark">Herramientas</Eyebrow>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              Lo que hoy te quita la tarde, resuelto en minutos.
            </h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-fog-300">
              {toolbox.length} herramientas para las cuentas, los plazos y las decisiones del día a
              día. Muchas son calculadoras; otras generan lo que necesitas. Se abren, resuelven y
              se cierran.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <PrimaryButton href="/tools/">Explorar las {toolbox.length} herramientas</PrimaryButton>
              <Link
                href="/tools/"
                className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-fog-300 transition-colors hover:text-white"
              >
                Ver por familia <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <div className="grid min-w-0 gap-2 sm:grid-cols-2">
            {FAMILY_ORDER.map((key) => {
              const meta = FAMILIES[key];
              const count = toolbox.filter((tool) => familyOf(tool.slug) === key).length;
              return (
                <Link
                  key={key}
                  href={`/tools/#familia-${key}`}
                  className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition-colors hover:bg-white/10"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${meta.darkTile}`}
                  >
                    <Icon name={meta.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-white">{meta.label}</span>
                    <span className="block text-[11px] leading-snug text-fog-300">
                      {meta.blurb}
                    </span>
                  </span>
                  <span className="font-display text-lg font-extrabold text-white">{count}</span>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {/* ---------- SERVICIOS ---------- */}
      <section id="servicios" className="py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Eyebrow>Servicios</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                Cuando la herramienta no alcanza, construimos.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-slate">
                Diseño, desarrollo, automatización, IA, consultoría y visibilidad. Se combinan
                según lo que tu negocio necesita, no según un paquete.
              </p>

              <div className="mt-6 rounded-3xl border border-line bg-white p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-magenta-text">
                  Destacado
                </p>
                <p className="mt-2 font-display text-xl font-extrabold text-ink">
                  Merez · la plataforma
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  La operación completa, sin cobro por usuario.
                </p>
                <a
                  href="https://www.merez.co/"
                  className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-magenta-text hover:underline"
                >
                  Conocer Merez <span aria-hidden="true">→</span>
                </a>
                <PrimaryButton href="/contact/" className="mt-4 w-full justify-center">
                  Cuéntanos tu proyecto
                </PrimaryButton>
              </div>

                <div className="mt-4 rounded-3xl border border-line bg-paper-soft p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-magenta-text">
                    Para empezar
                  </p>
                  <p className="mt-2 font-display text-xl font-extrabold text-ink">
                    <CatalogPrice slug="landing-page" before="Landing page por " missing="Landing page: se cotiza" />
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate">
                    Entrega en 5 días hábiles desde el pago y tus materiales completos. Dominio, hosting y correo incluidos.
                  </p>
                  <Link
                    href="/pricing/"
                    className="mt-3 text-sm link-sales"
                  >
                    Ver planes y precios <span aria-hidden="true">→</span>
                  </Link>
                </div>
            </div>

            <ol className="divide-y divide-line border-y border-line">
              {services.map((service, index) => (
                <li key={service.slug}>
                  <Link
                    href={`/services/#${service.slug}`}
                    className="group flex items-start gap-5 py-5"
                  >
                    <span className="mt-1 font-display text-sm font-extrabold text-magenta-text">
                      0{index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg font-extrabold leading-snug text-ink transition-colors group-hover:underline">
                        {service.title}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-slate">
                        {service.summary}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-1 text-fog-400 transition-transform group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      {/* ---------- MEREZ ---------- */}
      <section className="relative overflow-hidden bg-night py-20 text-white">
        <div
          className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -left-40 bottom-0 h-96 w-96 rounded-full bg-magenta/15 blur-3xl"
          aria-hidden="true"
        />
        <Container className="relative grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <Eyebrow tone="dark">Construimos plataforma</Eyebrow>
            <h2 className="mt-3 font-display font-extrabold text-3xl leading-tight tracking-tight sm:text-4xl">
              Lo que construimos con <span className="text-human">Merez</span>
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-fog-300">
              Inflinds no solo integra y configura: diseñamos, desarrollamos y operamos nuestra
              propia plataforma SaaS, <strong className="text-white">Merez</strong>. Eso significa
              que dominamos de punta a punta cada uno de estos módulos y podemos construirlos o
              adaptarlos a la medida de cada proyecto.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://www.merez.co/"
                className="inline-flex items-center rounded-2xl bg-yellow px-5 py-3 text-sm font-bold text-ink transition hover:brightness-95"
              >
                Conocer Merez <span aria-hidden="true" className="ml-2">→</span>
              </a>
              <a
                href="https://app.merez.co"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-2xl border border-white/25 px-5 py-3 text-sm font-bold text-white transition hover:border-yellow/70"
              >
                Entrar al panel
              </a>
            </div>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-fog-400">
              Los {merezModules.length} módulos se activan por separado o se conectan entre sí. Es
              la misma plataforma que usamos y adaptamos en cada proyecto.
            </p>
          </div>

          <div className="grid gap-x-6 sm:grid-cols-2">
            {merezModules.map((module) => (
              <div
                key={module.name}
                className="flex items-center gap-3 border-b border-white/10 py-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-magenta-300">
                  <Icon name={merezIcons[module.name]} className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-white">{module.name}</span>
                  <span className="block truncate text-[11px] text-fog-300">
                    {merezShort[module.name]}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- DETRÁS DEL ESTUDIO + CÓMO TRABAJAMOS ---------- */}
      <section className="bg-paper-soft py-20">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div>
              <Eyebrow>Detrás del estudio</Eyebrow>
              <div className="mt-5 flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/gigx/miguel.jpg"
                  alt="Miguel Yañez, fundador de Inflinds"
                  width={160}
                  height={160}
                  loading="lazy"
                  className="h-16 w-16 rounded-3xl object-cover ring-1 ring-line"
                />
                <div>
                  <p className="font-display text-lg font-extrabold text-ink">Miguel Yañez</p>
                  <p className="text-sm text-slate">Fundador y CTO · fundador de Merez</p>
                </div>
              </div>
              <p className="mt-4 text-lg leading-relaxed text-slate">
                La misma persona que entiende el negocio escribe el brief, decide la arquitectura y
                responde cuando algo falla. Orquesto modelos de IA como equipo de ingeniería —con
                verificación y costo medido—: la IA potencia el criterio, no lo reemplaza.
              </p>
              <Link
                href="/gigx/"
                className="mt-4 text-sm link-sales"
              >
                Ver el perfil completo <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div>
              <Eyebrow>Cómo trabajamos</Eyebrow>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">
                Cuatro pasos. Cero sorpresas.
              </h2>
              <ol className="mt-6 space-y-4">
                {processSteps.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-night font-display text-xs font-extrabold text-yellow">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-display font-extrabold text-ink">{step.title}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href="/services/"
                className="mt-5 text-sm link-sales"
              >
                Ver el proceso completo de 10 fases <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------- CTA FINAL ---------- */}
      <section className="pb-20">
        <Container>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-banner px-8 py-10 sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">
                Siguiente paso
              </p>
              <h2 className="mt-2 font-display font-extrabold text-2xl leading-tight text-white sm:text-3xl">
                ¿Qué te está costando dinero hoy?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/85 sm:text-base">
                Una calculadora, una app o un proyecto a la medida. Cuéntanos el problema y te
                decimos por dónde empezar —sin compromiso.
              </p>
            </div>
            <div className="mt-8 flex shrink-0 flex-wrap gap-4 lg:mt-0">
              <Link
                href="/contact/"
                className="inline-flex items-center rounded-2xl bg-white px-7 py-3 font-bold text-brand-700 transition-colors hover:bg-fog-100"
              >
                Cuéntanos tu proyecto <span aria-hidden="true" className="ml-2">→</span>
              </Link>
              <Link
                href="/pricing/"
                className="inline-flex items-center rounded-2xl border-2 border-white/70 px-7 py-3 font-bold text-white transition-colors hover:bg-white/10"
              >
                Ver precios <span aria-hidden="true" className="ml-2">→</span>
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
