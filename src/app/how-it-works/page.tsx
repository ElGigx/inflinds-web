import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import CreamPage from "@/components/CreamPage";
import Icon from "@/components/Icon";
import { Container, Eyebrow, PrimaryButton } from "@/components/ui";
import { contactChannels } from "@/lib/contact";
import { site } from "@/lib/site";

const title = "Cómo funciona Inflinds";
const description =
  "Quién está detrás de Inflinds, qué hacemos, cómo trabajamos en cuatro pasos, cómo se paga y cómo hablar con nosotros.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/how-it-works/" },
  openGraph: { title, description, url: "/how-it-works/", type: "website", siteName: "Inflinds", locale: "es_CO" },
};

const steps = [
  { title: "Conversación", text: "Hablamos de tu negocio. No tiene costo." },
  { title: "Informe", text: "Te entregamos la propuesta con el precio completo." },
  { title: "Montaje", text: "Armamos tu operación en Merez o migramos la que ya tienes." },
  { title: "Plan Merez", text: "Sigues con soporte, pagado por 6 meses o por un año." },
];

type Offer = {
  title: string;
  text: string;
  links: { label: string; href: string }[];
  pending?: string;
};

const offers: Offer[] = [
  {
    title: "Merez",
    text: "La plataforma que reúne tu sitio, tus clientes, tus ventas y tu equipo en un solo lugar.",
    links: [
      { label: "Ver Merez", href: "https://www.merez.co/" },
      { label: "Ver precios", href: "https://www.merez.co/pricing/" },
    ],
    pending: "[enlace a la demo por completar]",
  },
  {
    title: "A la medida",
    text: "Diseño, desarrollo, automatización e IA para lo que Merez no cubre.",
    links: [{ label: "Ver servicios", href: "/services/" }],
  },
  {
    title: "Gratis",
    text: "Calculadoras, conversores y generadores que usas sin cuenta.",
    links: [{ label: "Ver herramientas", href: "/tools/free/" }],
  },
];

const cases = [
  {
    name: "Fusion Pipe Tools",
    text: "Distribuidor de herramientas para unir tubería plástica. Su catálogo era un PDF de 41 fichas. Lo convertimos en un buscador por medida, con enlaces que se comparten por chat, un blog para que lo encuentren en Google y un CRM sencillo con cotizaciones en PDF.",
  },
  {
    name: "Acertar",
    text: "Empresa de capacitación en trabajo seguro en alturas. Hicimos su sitio en 2021 y en 2026 una app nueva con cursos en línea y certificados que cualquiera puede verificar por documento o por código. Los cursos y certificados viven en Merez.",
  },
];

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  const outside = href.startsWith("http");
  const className =
    "inline-flex min-h-11 items-center gap-1 font-bold text-brand-700 underline decoration-human-line decoration-2 underline-offset-4 hover:text-ink";
  return outside ? (
    <a href={href} className={className}>
      {children} <span aria-hidden="true">↗</span>
    </a>
  ) : (
    <Link href={href} className={className}>
      {children} <span aria-hidden="true">→</span>
    </Link>
  );
}

function Block({ id, number, title: heading, children }: { id: string; number: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-4 border-t border-line py-10 sm:py-14 md:grid-cols-[14rem_1fr] md:gap-10">
      <div>
        <p className="font-display text-sm font-extrabold text-human-ink">{number}</p>
        <h2 id={id} className="mt-1 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink">
          {heading}
        </h2>
      </div>
      <div className="min-w-0 max-w-2xl">{children}</div>
    </section>
  );
}

export default function HowItWorksPage() {
  const channels = contactChannels();
  const hasWhatsapp = channels.some((channel) => channel.key === "whatsapp");
  const hasPhone = channels.some((channel) => channel.key === "phone");

  return (
    <>
      <CreamPage />
      <Container className="py-14 sm:py-20">
        <div className="max-w-3xl">
          <Eyebrow>Inflinds</Eyebrow>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Cómo funciona Inflinds
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate">
            Lo que te preguntas antes de pagar: quién está detrás, qué hacemos, cómo trabajamos y con quién hablas.
          </p>
        </div>

        <div className="mt-12">
          <Block id="who" number="1" title="Quiénes somos">
            <p className="text-lg leading-relaxed text-slate">
              Somos <strong className="text-ink">{site.legalName}</strong>, una empresa de {site.country}. Nuestro NIT es{" "}
              {site.nit}. La fundó y la dirige Miguel Yañez. Inflinds respalda a Merez, la plataforma para operar tu negocio.
            </p>
          </Block>

          <Block id="what" number="2" title="Qué hacemos">
            <ul className="divide-y divide-line">
              {offers.map((offer) => (
                <li key={offer.title} className="py-5 first:pt-0 last:pb-0">
                  <h3 className="font-display text-xl font-extrabold text-ink">{offer.title}</h3>
                  <p className="mt-1 leading-relaxed text-slate">{offer.text}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-6">
                    {offer.links.map((link) => (
                      <TextLink key={link.href} href={link.href}>
                        {link.label}
                      </TextLink>
                    ))}
                    {offer.pending && <span className="text-sm font-bold text-orange-text">{offer.pending}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="steps" number="3" title="Cómo trabajamos">
            <ol className="space-y-6">
              {steps.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[2.75rem_1fr] items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="grid h-11 w-11 place-items-center rounded-full border border-human-line bg-human font-display text-lg font-extrabold text-on-human"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-extrabold text-ink">{step.title}</h3>
                    <p className="mt-1 leading-relaxed text-slate">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Block>

          <Block id="pay" number="4" title="Cómo se paga">
            <p className="text-lg leading-relaxed text-slate">
              Lo que pagas por trabajo de una persona, como reuniones, planeación, integración y montaje, te vuelve como{" "}
              <strong className="text-ink">saldo</strong> para usar en servicios de Inflinds.
            </p>
            <p className="mt-4 leading-relaxed text-slate">Los planes de Merez no generan saldo.</p>
          </Block>

          <Block id="cases" number="5" title="Casos">
            <ul className="divide-y divide-line">
              {cases.map((item) => (
                <li key={item.name} className="py-6 first:pt-0 last:pb-0">
                  <h3 className="font-display text-xl font-extrabold text-ink">{item.name}</h3>
                  <p className="mt-2 leading-relaxed text-slate">{item.text}</p>
                  <p className="mt-2 text-sm font-bold text-orange-text">[resultado por completar]</p>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <TextLink href="/gigx/portfolio/">Ver el portafolio</TextLink>
            </div>
          </Block>

          <Block id="contact" number="6" title="Contacto directo">
            <ul className="divide-y divide-line border-y border-line">
              {channels.map((channel) => (
                <li key={channel.key}>
                  <a
                    href={channel.href}
                    target={channel.key === "whatsapp" ? "_blank" : undefined}
                    rel={channel.key === "whatsapp" ? "noopener noreferrer" : undefined}
                    className="flex min-h-14 items-center gap-4 py-3 hover:text-brand-700"
                  >
                    <Icon name={channel.icon} className="h-6 w-6 shrink-0 text-human-ink" />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-muted">{channel.label}</span>
                      <span className="block break-words font-display text-lg font-extrabold text-ink">{channel.value}</span>
                    </span>
                  </a>
                </li>
              ))}
              {!hasWhatsapp && (
                <li className="flex min-h-14 items-center gap-4 py-3">
                  <Icon name="chat" className="h-6 w-6 shrink-0 text-muted" />
                  <span className="text-sm font-bold text-orange-text">WhatsApp: [número por completar]</span>
                </li>
              )}
              {!hasPhone && (
                <li className="flex min-h-14 items-center gap-4 py-3">
                  <Icon name="phone" className="h-6 w-6 shrink-0 text-muted" />
                  <span className="text-sm font-bold text-orange-text">Teléfono: [número por completar]</span>
                </li>
              )}
            </ul>
            <div className="mt-6">
              <PrimaryButton href="/contact/">Escríbenos por el formulario</PrimaryButton>
            </div>
          </Block>
        </div>
      </Container>
    </>
  );
}
