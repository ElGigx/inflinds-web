import type { Metadata } from "next";
import CreamPage from "@/components/CreamPage";
import { AccentTag, Container, Eyebrow, PrimaryButton, SecondaryButton, SectionHeading } from "@/components/ui";
import { readSwatches } from "@/lib/design-tokens";
import NavigationSection from "./NavigationSection";

export const metadata: Metadata = {
  title: "Sistema de diseño",
  description: "Los colores, la tipografía, los componentes y las reglas de uso de la marca Inflinds, leídos de los mismos tokens que usa el sitio.",
  alternates: { canonical: "./" },
};

const bridge = [
  ["Logo y encabezado reales", "El encabezado noche con el logo blanco abre también las pantallas de aplicación."],
  ["Chip amarillo", "La etiqueta de pantalla usa el mismo chip: fondo amarillo, texto oscuro, mayúsculas espaciadas."],
  ["Púrpura de marca en la acción principal", "El púrpura de marca con texto blanco; sobre noche, su variante clara."],
  ["Acentos como color de dato", "Amarillo, magenta y naranja marcan cifras, conteos y resaltados."],
  ["Raleway 900 y Lato", "Las mismas dos familias y los mismos pesos en los dos registros."],
  ["Un brillo contenido", "La malla de color aparece solo en la zona de título de entrar y vincular, a media opacidad."],
  ["Subrayado amarillo", "El enlace de texto principal lleva el subrayado amarillo de 3 px."],
  ["Noche", "El mismo fondo oscuro en las secciones del sitio y en el tema oscuro de la aplicación."],
];

const typeScale = [
  { label: "Titular de página", sample: "Productos digitales con criterio", className: "font-display font-extrabold text-4xl sm:text-5xl leading-[1.05] tracking-tight", spec: "Raleway 900 · 36 a 60 px · en frase" },
  { label: "Título de sección", sample: "Tres frentes, un mismo estudio", className: "font-display font-extrabold text-3xl sm:text-4xl leading-tight tracking-tight", spec: "Raleway 900 · 30 a 36 px" },
  { label: "Título de tarjeta", sample: "Diseño y desarrollo", className: "font-display font-extrabold text-xl", spec: "Raleway 900 o 700 · 18 a 24 px" },
  { label: "Texto de apoyo", sample: "Diseñamos, construimos y automatizamos lo que tu negocio necesita para crecer.", className: "text-lg leading-relaxed text-slate", spec: "Lato 400 · 18 px · color slate" },
  { label: "Texto base", sample: "Texto corrido de lectura en el sitio.", className: "text-base", spec: "Lato 400 · 16 px" },
  { label: "Etiqueta", sample: "Etiqueta", className: "font-display font-bold text-xs uppercase tracking-[0.18em]", spec: "Raleway 700 · 12 px · mayúsculas" },
];

const radii = [
  ["rounded-md", 6, "Chip amarillo"],
  ["rounded-lg", 8, "Enlaces del menú"],
  ["rounded-xl", 12, "Campos y botón de formulario"],
  ["rounded-2xl", 16, "CTA, botones y recuadros de icono"],
  ["rounded-3xl", 24, "Tarjetas, paneles y banner"],
] as const;

export default function DesignSystemPage() {
  const swatches = readSwatches();
  return (
    <>
      <CreamPage />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 hero-glow" aria-hidden="true" />
        <Container className="relative py-16 sm:py-24">
          <Eyebrow>Sistema de diseño</Eyebrow>
          <h1 className="mt-4 max-w-3xl font-display font-extrabold text-4xl sm:text-5xl leading-[1.05] tracking-tight text-ink">
            Una marca, <span className="text-human-ink">dos registros</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate">
            Esta página se pinta con los mismos tokens y los mismos componentes que el sitio. Lo que ves aquí es lo que se sirve en cada página.
          </p>
        </Container>
      </section>

      <section className="py-16 sm:py-20" aria-labelledby="registros">
        <Container>
          <SectionHeading eyebrow="Registros" title={<span id="registros">Expresivo para convencer, aplicativo para operar</span>} />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <article className="rounded-3xl border border-line bg-white p-6">
              <AccentTag accent="magenta">Vigente</AccentTag>
              <h3 className="mt-4 font-display font-extrabold text-2xl text-ink">Expresivo</h3>
              <p className="mt-2 text-slate leading-relaxed">
                El sitio: inicio, servicios, herramientas, blog, contacto y precios. Profundidad, color y titulares grandes; secciones claras y oscuras alternadas, degradados y orbes.
              </p>
            </article>
            <article className="rounded-3xl border border-line bg-paper-soft p-6">
              <AccentTag accent="brand">Propuesto</AccentTag>
              <h3 className="mt-4 font-display font-extrabold text-2xl text-ink">Aplicativo</h3>
              <p className="mt-2 text-slate leading-relaxed">
                Las pantallas donde la persona trabaja: cuenta, portal de clientes, academia, entrar y vincular. Calma, densidad y lectura rápida; reglas finas y un solo botón relleno por pantalla.
              </p>
            </article>
          </div>
        </Container>
      </section>

      <section className="bg-paper-soft py-16 sm:py-20" aria-labelledby="puente">
        <Container>
          <SectionHeading eyebrow="Puente" title={<span id="puente">Lo que hace que los dos sean la misma marca</span>} />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2">
            {bridge.map(([title, text], index) => (
              <li key={title} className="flex gap-4 rounded-3xl border border-line bg-white p-5">
                <span className="font-display text-3xl font-extrabold leading-none text-ink/15">{index + 1}</span>
                <span>
                  <span className="block font-display font-extrabold text-lg text-ink">{title}</span>
                  <span className="mt-1 block text-slate leading-relaxed">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-16 sm:py-20" aria-labelledby="color">
        <Container>
          <SectionHeading eyebrow="Color" title={<span id="color">Paleta con su nombre de token</span>} intro="Los valores se leen del archivo de tokens del sitio." />
          <div className="mt-10 space-y-10">
            {swatches.map(({ group, items }) => (
              <div key={group}>
                <h3 className="font-display font-extrabold text-xl text-ink">{group}</h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <li key={item.name} className="flex items-center gap-3 rounded-3xl border border-line bg-white p-3">
                      <span aria-hidden="true" className="h-14 w-14 shrink-0 rounded-2xl border border-line" style={{ background: item.hex }} />
                      <span className="min-w-0">
                        <span className="block font-display font-extrabold text-ink">{item.name}</span>
                        <span className="block text-sm tabular-nums text-slate">{item.hex}</span>
                        <span className="block text-xs leading-snug text-slate">{item.role}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-paper-soft py-16 sm:py-20" aria-labelledby="tipografia">
        <Container>
          <SectionHeading eyebrow="Tipografía" title={<span id="tipografia">Raleway para titular, Lato para leer</span>} />
          <dl className="mt-10 divide-y divide-line rounded-3xl border border-line bg-white">
            {typeScale.map((row) => (
              <div key={row.label} className="grid gap-2 p-5 md:grid-cols-[12rem_1fr] md:gap-6">
                <dt>
                  <span className="block font-display font-extrabold text-ink">{row.label}</span>
                  <span className="block text-xs text-slate">{row.spec}</span>
                </dt>
                <dd className={row.className}>{row.sample}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>


      <section className="py-16 sm:py-20" aria-labelledby="radio">
        <Container>
          <SectionHeading eyebrow="Radio" title={<span id="radio">Una escala, sin redefiniciones</span>} intro="Los valores son los de la escala estándar; ningún token los cambia." />
          <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-5">
            {radii.map(([name, px, use]) => (
              <li key={name} className="text-center">
                <span className={`mx-auto grid h-20 w-full place-items-center border border-brand-200 bg-brand-50 font-display font-extrabold text-brand-600 ${name}`}>{px} px</span>
                <span className="mt-2 block font-display font-extrabold text-ink">{name.replace("rounded-", "")}</span>
                <span className="block text-xs leading-snug text-slate">{use}</span>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-paper-soft py-16 sm:py-20" aria-labelledby="componentes">
        <Container>
          <SectionHeading eyebrow="Componentes" title={<span id="componentes">En vivo, con los componentes reales</span>} />
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <article className="rounded-3xl border border-line bg-white p-6">
              <h3 className="font-display font-extrabold text-xl text-ink">Botones</h3>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <PrimaryButton href="/contact/">Hablemos</PrimaryButton>
                <PrimaryButton href="/contact/" size="sm">Hablemos →</PrimaryButton>
                <SecondaryButton href="/pricing/">Ver precios</SecondaryButton>
                <span className="inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-6 py-3 font-bold text-white">Enviar mensaje</span>
              </div>
              <p className="mt-4 text-sm text-slate"><strong>Sí:</strong> un solo CTA con degradado por vista, siempre a 16 px. Los formularios cierran con el botón sólido púrpura de 12 px. <strong>No:</strong> dos CTA con degradado juntos.</p>
              <p className="mt-3 rounded-2xl bg-yellow-100 p-3 text-sm text-ink"><strong>Excepción de marca:</strong> el texto blanco sobre el degradado del CTA mide entre 3,8 y 2,3 contra 4,5. Se conserva a propósito: lo decidió Miguel el 29-nov-2026.</p>
            </article>
            <article className="rounded-3xl border border-line bg-white p-6">
              <h3 className="font-display font-extrabold text-xl text-ink">Campos</h3>
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-bold text-ink">Correo</span>
                  <input className="field" placeholder="tucorreo@empresa.com" readOnly />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-ink">Precio base (compacto)</span>
                  <input className="field field-sm tabular-nums" placeholder="1.500.000" readOnly />
                </label>
              </div>
              <p className="mt-4 text-sm text-slate"><strong>Sí:</strong> 12 px de radio, fondo blanco y borde de 3,5 a 1 en todos los formularios; la versión compacta solo reduce el relleno. <strong>No:</strong> bordes claros que no se distinguen del fondo.</p>
            </article>
            <article className="rounded-3xl border border-line bg-white p-6">
              <h3 className="font-display font-extrabold text-xl text-ink">Chips</h3>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Eyebrow>Etiqueta</Eyebrow>
                <AccentTag accent="brand">Marca</AccentTag>
                <AccentTag accent="magenta">Magenta</AccentTag>
                <AccentTag accent="orange">Naranja</AccentTag>
              </div>
              <p className="mt-4 text-sm text-slate"><strong>Sí:</strong> amarillo como fondo con texto oscuro. <strong>No:</strong> amarillo como texto sobre claro.</p>
            </article>
            <article className="rounded-3xl border border-line bg-white p-6">
              <h3 className="font-display font-extrabold text-xl text-ink">Tarjetas</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-3xl border border-line bg-white p-5">
                  <p className="font-display font-extrabold text-ink">Sobre claro</p>
                  <p className="mt-1 text-sm text-slate">Fondo blanco, borde fino.</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-night-800 p-5">
                  <p className="font-display font-extrabold text-white">Sobre noche</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-yellow">42</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate"><strong>Sí:</strong> una cifra de color por tarjeta sobre noche. <strong>No:</strong> sombras pesadas en reposo.</p>
            </article>
            <article className="relative overflow-hidden rounded-3xl bg-night p-6 text-white">
              <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-magenta/20 blur-3xl" aria-hidden="true" />
              <h3 className="relative font-display font-extrabold text-xl">Orbes</h3>
              <p className="relative mt-3 text-fog-300 leading-relaxed">
                Círculos difuminados anclados fuera de las esquinas de una sección noche. Máximo dos, uno púrpura y uno magenta.
              </p>
              <p className="relative mt-4 text-sm text-fog-300"><strong className="text-white">Sí:</strong> en secciones oscuras con recorte. <strong className="text-white">No:</strong> dentro de una pantalla de trabajo.</p>
            </article>
          </div>
        </Container>
      </section>

      <NavigationSection />
    </>
  );
}
