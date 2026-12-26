import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { Container, Eyebrow } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Cuéntanos sobre tu proyecto: diseño, desarrollo, automatización o IA. Te respondemos para diseñar la solución correcta.",
};

export default function ContactPage() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 hero-glow" aria-hidden="true" />
      <Container className="relative py-16 short-phone:py-4 sm:py-20 short-desktop:py-3">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] items-start">
          {/* Columna informativa */}
          <div>
            <Eyebrow>Contacto</Eyebrow>
            <h1 className="mt-3 font-display font-extrabold text-4xl short-phone:mt-2 short-phone:text-[1.75rem] sm:text-5xl leading-tight tracking-tight text-ink">
              Cuéntanos tu <span className="text-human-ink">proyecto</span>
            </h1>
            <p className="mt-5 text-lg short-phone:mt-2 short-phone:text-sm text-slate leading-relaxed max-w-md">
              Escríbenos qué necesitas y en qué punto estás. Te respondemos para entender el objetivo
              y proponerte el camino — sin compromiso.
            </p>

            <div className="mt-6 rounded-3xl border border-line bg-white p-5 short-phone:mt-3 short-phone:p-4">
              <p className="font-display text-sm font-extrabold text-ink">¿Eres reclutador?</p>
              <p className="mt-1 text-sm leading-relaxed text-slate">
                Este formulario es para proyectos del estudio. Para roles, escríbeme por LinkedIn o
                descarga el CV.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold">
                <a
                  href="https://www.linkedin.com/in/gigx"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center text-brand-600 hover:underline"
                >
                  LinkedIn ↗
                </a>
                <a
                  href="/gigx/miguel-yanez-cv.pdf"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center text-brand-600 hover:underline"
                >
                  Descargar CV ↗
                </a>
              </div>
            </div>

            <dl className="mt-10 space-y-6">
              <div>
                <dt className="font-display font-bold text-ink">Cómo trabajamos</dt>
                <dd className="mt-1 text-sm text-slate leading-relaxed max-w-sm">
                  Empezamos por comprender tu negocio. Diseñamos antes de programar y documentamos
                  cada decisión. Un lanzamiento es el inicio de la evolución, no el final.
                </dd>
              </div>
              <div>
                <dt className="font-display font-bold text-ink">Estudio</dt>
                <dd className="mt-1 text-sm text-slate leading-relaxed">
                  {site.legalName} · NIT {site.nit}
                  <br />
                  {site.country}
                  <br />
                  <a href={site.website} className="text-brand-600 font-bold hover:underline">
                    inflinds.com
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          {/* Formulario */}
          <div className="rounded-3xl border border-line bg-white p-6 sm:p-8 short-desktop:p-5">
            <ContactForm />
          </div>
        </div>
      </Container>

      <Container>
        <div className="grid gap-6 pb-16 sm:grid-cols-3">
          <div className="rounded-3xl border border-line bg-white p-5">
            <p className="font-display text-lg font-bold text-ink">1. Leemos el caso</p>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              Revisamos cómo vendes, qué herramientas usas y qué te está frenando. No mandamos un
              catálogo ni una propuesta genérica: primero entendemos la operación.
            </p>
          </div>
          <div className="rounded-3xl border border-line bg-white p-5">
            <p className="font-display text-lg font-bold text-ink">2. Hablamos 30 minutos</p>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              Una llamada corta para confirmar el problema y ver si el estudio es el indicado. Si no
              lo es, te lo decimos ahí mismo y te orientamos.
            </p>
          </div>
          <div className="rounded-3xl border border-line bg-white p-5">
            <p className="font-display text-lg font-bold text-ink">3. Decides con números</p>
            <p className="mt-2 text-sm leading-relaxed text-slate">
              Si avanza, recibes alcance, tiempos y precio en pesos. Sin rangos ambiguos ni letra
              pequeña: lo que se cotiza es lo que se entrega.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
