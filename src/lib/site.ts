// Fuente única de datos de contenido del sitio de Inflinds.
// Precios reales tomados de gigxOS/BRANDS/Inflinds/Pricing.md (v1.0.0, COP).

import { tools } from "./tools";

export const site = {
  name: "Inflinds",
  legalName: "INFLINDS S.A.S.",
  nit: "901.494.116-3",
  tagline: "Digital Product Studio",
  // Nota: el sitio en vivo actual es inflinds.com. Los canales de contacto
  // directo (correo/teléfono) no están confirmados en gigxOS todavía; el
  // formulario de /contacto es el canal funcional. Ver reporte de brechas.
  website: "https://inflinds.com",
  servicesPortal: "https://services.inflinds.com",
  country: "Colombia",
};

// Clientes reales del portafolio de Inflinds (fuente: /portafolio del sitio
// actual en vivo). Se muestran como marcas de texto hasta tener logos.
export const clients = [
  "Fusion Pipe Tools",
  "WonderSchool",
  "Acertar",
  "Amatu",
  "Capitalex",
  "Alternatura",
];

export const nav = [
  { href: "/tools/", label: "Herramientas" },
  { href: "/apps/", label: "Aplicaciones" },
  { href: "/services/", label: "Servicios" },
  { href: "/pricing/", label: "Precios" },
  { href: "/blog/", label: "Blog" },
  { href: "/contact/", label: "Contacto" },
  { href: "/login/", label: "Clientes" },
];

// Los tres frentes del catálogo: las herramientas (se abren, se usan y se
// cierran) y las aplicaciones (tienen estado y se quedan abiertas). Los
// servicios viven aparte en `services`.
export const apps = tools.filter((tool) => tool.kind === "app");
export const toolbox = tools.filter((tool) => tool.kind !== "app");

// Las 5 líneas de servicio (Services.md).
export const services = [
  {
    slug: "diseno",
    tag: "Diseño",
    title: "Diseño de producto y experiencia",
    summary:
      "UX/UI, design systems y arquitectura de información. Diseñamos sistemas coherentes que escalan, no pantallas sueltas.",
    points: [
      "Investigación UX y arquitectura de información",
      "Wireframes, prototipos y validación con usuarios",
      "Interfaces UI accesibles y responsive (mobile first)",
      "Design systems y librerías de componentes reutilizables",
    ],
    accent: "brand" as const,
  },
  {
    slug: "desarrollo",
    tag: "Desarrollo",
    title: "Desarrollo web y de plataformas",
    summary:
      "Sitios web, landing pages, tiendas en línea, sistemas web a la medida, APIs y plataformas administrativas.",
    points: [
      "Landing pages y sitios corporativos optimizados",
      "Tiendas en línea y catálogos digitales, sobre Merez o a la medida",
      "Sistemas web a medida, paneles administrativos y APIs",
      "Rendimiento, SEO técnico y buenas prácticas de accesibilidad",
    ],
    accent: "magenta" as const,
  },
  {
    slug: "automatizacion",
    tag: "Automatización",
    title: "Automatización de procesos",
    summary:
      "Conectamos tus herramientas, eliminamos el trabajo manual repetitivo y montamos flujos digitales que trabajan solos.",
    points: [
      "Integraciones entre plataformas y servicios",
      "Formularios inteligentes conectados a tu operación",
      "Flujos de trabajo y notificaciones automáticas",
      "Sincronización de datos entre CRM, correo y facturación",
    ],
    accent: "orange" as const,
  },
  {
    slug: "inteligencia-artificial",
    tag: "Inteligencia Artificial",
    title: "Inteligencia artificial aplicada",
    summary:
      "Consultoría, automatizaciones con IA, asistentes conversacionales e integración de modelos generativos en tu negocio.",
    points: [
      "Consultoría de IA orientada a resultados de negocio",
      "Agente de ventas para el chat de tu sitio y asistentes a la medida",
      "Automatizaciones potenciadas por modelos generativos",
      "Integración de modelos e IA en productos y procesos existentes",
    ],
    accent: "brand" as const,
  },
  {
    slug: "consultoria",
    tag: "Consultoría",
    title: "Consultoría y transformación digital",
    summary:
      "Estrategia, optimización de procesos y arquitectura tecnológica para tomar decisiones con criterio, no por moda.",
    points: [
      "Estrategia y hoja de ruta de transformación digital",
      "Optimización de procesos y arquitectura tecnológica",
      "Acompañamiento en decisiones de stack y producto",
      "Diagnóstico y priorización de iniciativas digitales",
    ],
    accent: "magenta" as const,
  },
  {
    slug: "seo-geo",
    tag: "Visibilidad",
    title: "SEO técnico y GEO: Google y los asistentes",
    summary:
      "Que te encuentren cuando buscan lo que vendes y cuando preguntan a una IA. Rastreo, contenido con intención, datos estructurados y medición.",
    points: [
      "Auditoría técnica: indexación, canónicos, sitemap, robots y rendimiento",
      "Datos estructurados y archivo llms.txt para motores generativos",
      "Contenido con fuente y fecha, pensado para responder y ser citado",
      "Medición en Search Console, analítica y menciones en asistentes",
    ],
    accent: "brand" as const,
  },
];

// Metodología / Workflow (Workflow.md — 10 fases).
export const methodology = [
  { n: 1, name: "Descubrimiento", desc: "Comprender el negocio, el problema y los objetivos reales." },
  { n: 2, name: "Investigación", desc: "Benchmark, competencia y referencias para encontrar oportunidades." },
  { n: 3, name: "Definición", desc: "Objetivos, KPIs, alcance y hoja de ruta del proyecto." },
  { n: 4, name: "Arquitectura", desc: "Arquitectura de información, flujos, sitemap y modelo de datos." },
  { n: 5, name: "UX", desc: "Wireframes, prototipos y validación de la experiencia." },
  { n: 6, name: "UI", desc: "Componentes, sistema visual, responsive y accesibilidad." },
  { n: 7, name: "Desarrollo", desc: "Frontend, backend, CMS, APIs y base de datos." },
  { n: 8, name: "Pruebas", desc: "QA, corrección de errores, optimización y validación." },
  { n: 9, name: "Implementación", desc: "Deploy, dominio, hosting, SSL y puesta en producción." },
  { n: 10, name: "Evolución", desc: "Soporte, nuevas funcionalidades, IA y mejora continua." },
];

// Módulos que Inflinds construye y opera dentro de Merez (su propio SaaS).
// Se presentan como capacidad de plataforma, NO como pricing de Merez.
export const merezModules = [
  { name: "CRM Inteligente", desc: "Pipeline de leads, seguimiento y gestión comercial centralizada." },
  { name: "Agente de ventas", desc: "Vende en el chat de tu sitio con tus precios, capta el lead y llena su ficha. WhatsApp se suma cuando conectes tu número." },
  { name: "Automatizaciones", desc: "Flujos que eliminan tareas manuales y conectan tu operación." },
  { name: "Cotizaciones PDF", desc: "Generación de cotizaciones formales con consecutivo y control." },
  { name: "Email Marketing", desc: "Campañas segmentadas y comunicación masiva medible." },
  { name: "Blog / SEO", desc: "Motor de contenido con validación SEO para tráfico orgánico." },
  { name: "Analítica", desc: "Métricas de embudo, conversión y actividad en un solo lugar." },
  { name: "Segmentación", desc: "Segmentación avanzada de contactos para acciones precisas." },
  { name: "Integraciones", desc: "Conectores con Meta, GA4 y Clarity." },
  { name: "Pagos", desc: "Cobro en línea integrado (Wompi) conciliado con tus ventas." },
];

export type Plan = {
  slug: string;
  name: string;
  desc: string;
  catalogSlug?: string;
  customSlug?: string;
  featuresIntro?: string;
  features: string[];
  cta: string;
  popular?: boolean;
  badge?: string;
  priceNote?: string;
  startNote?: string;
  selfServe?: { question: string; detail: string; label: string; href: string };
};

export const plans: Plan[] = [
  {
    slug: "landing",
    name: "Landing Page",
    desc: "Para empezar a vender sin montar un sitio entero.",
    catalogSlug: "landing-page",
    customSlug: "landing-page-a-la-medida",
    features: [
      "Una sola página, diseñada para que el visitante escriba o te llame",
      "Se ve bien en el celular, donde entra la mayoría de tus clientes",
      "Dominio .com y alojamiento por un año, incluidos",
      "Correo profesional y certificado de seguridad, incluidos",
      "Formulario y botón de chat que llegan a alguien de verdad",
      "Medición instalada: sabes de dónde llegan tus visitas y cuáles te escriben",
      "Soporte durante los 12 meses siguientes",
      "Entrega en 5 días hábiles desde el pago y tus textos y fotos completos",
    ],
    cta: "Comenzar ahora",
  },
  {
    slug: "sitio-informativo",
    name: "Sitio informativo",
    desc: "Para que tu negocio se vea tan serio como es.",
    catalogSlug: "sitio-informativo",
    customSlug: "sitio-informativo-a-la-medida",
    popular: true,
    badge: "El más completo",
    featuresIntro: "Todo lo de Landing, más:",
    features: [
      "Hasta 5 páginas: inicio, servicios, quiénes somos, contacto y blog",
      "Tu marca aplicada: colores, tipografía y logo",
      "Optimización para buscadores en la página de inicio",
      "Dos correos profesionales en lugar de uno",
      "Entrega en 10 días hábiles desde tu pago y tus materiales completos",
      "Soporte durante los 12 meses siguientes",
    ],
    cta: "Quiero este plan",
  },
  {
    slug: "ecommerce",
    name: "Tienda en línea",
    desc: "Para vender tus productos en línea: catálogo, carrito, pagos y pedidos.",
    priceNote: "Te cotizamos según tu catálogo",
    featuresIntro: "Todo lo de Sitio informativo, más:",
    features: [
      "Tienda sobre Merez, con pago por transferencia, tarjeta y débito bancario",
      "Catálogo con fichas de producto que sí se leen",
      "Carrito de compras",
      "Gestión de pedidos y del inventario en el mismo lugar",
      "SEO técnico y rendimiento",
      "Conexión de la tienda con lo que ya usas, según tu operación",
      "Entrega en 15 días hábiles desde el pago y tus materiales completos",
    ],
    startNote: "Nos cuentas qué vendes y te enviamos la propuesta con alcance y valor.",
    cta: "Cotizar mi tienda",
    selfServe: {
      question: "¿Prefieres montarla tú?",
      detail: "En Merez, el sitio con páginas y los pagos en línea vienen desde el plan Plus. El dominio y el buzón de correo van aparte.",
      label: "Empezar con Merez",
      href: "https://www.merez.co/pricing/",
    },
  },
  {
    slug: "personalizado",
    name: "A la medida",
    desc: "Para lo que no cabe en una página, un sitio o una tienda: sistemas e integraciones.",
    priceNote: "Se cotiza según el alcance",
    featuresIntro: "Según tu proyecto:",
    features: [
      "Sistemas y plataformas a medida",
      "APIs e integraciones",
      "Automatización e IA aplicada",
      "Arquitectura y stack a tu medida",
      "Acompañamiento estratégico",
    ],
    cta: "Hablemos de tu proyecto",
  },
];

// Cotizados a medida (sin tarifa fija).
export const renewals: { name: string; catalogSlug: string; note: string }[] = [
  { name: "Dominio .com", catalogSlug: "renovacion-dominio-com", note: "por año" },
  { name: "Dominio .co", catalogSlug: "renovacion-dominio-co", note: "por año" },
  { name: "Alojamiento común", catalogSlug: "renovacion-alojamiento", note: "por año" },
  { name: "Buzón de correo de 5 GB", catalogSlug: "renovacion-buzon-5-gb", note: "por año" },
  { name: "Buzón de correo de 20 GB", catalogSlug: "renovacion-buzon-20-gb", note: "por año" },
  { name: "Buzón de correo de 50 GB", catalogSlug: "renovacion-buzon-50-gb", note: "por año" },
];

export const extraPages: { name: string; catalogSlug: string }[] = [
  { name: "Página simple", catalogSlug: "pagina-adicional-simple" },
  { name: "Página normal", catalogSlug: "pagina-adicional-normal" },
  { name: "Página especial", catalogSlug: "pagina-adicional-especial" },
];

export const customQuoted = [
  {
    name: "Desarrollo personalizado",
    desc: "Según alcance, complejidad, tiempo, tecnologías, integraciones, automatizaciones y uso de IA.",
  },
  {
    name: "Consultoría (tecnológica, UX, IA)",
    desc: "Según objetivos, duración, nivel de especialización y alcance del proyecto.",
  },
  {
    name: "Mantenimiento",
    desc: "Actualizaciones, backups, optimización, seguridad, soporte y evolución funcional; cada plan se cotiza aparte.",
  },
];

// Servicios en desarrollo (sin precio aún).
export const futureServices = [
  "Consultoría en IA",
  "Agente de ventas en WhatsApp",
  "Automatización empresarial",
  "Arquitectura digital",
  "Diseño de productos SaaS",
  "Auditorías UX",
  "Optimización de conversión",
  "Integraciones API",
];

export const projectTypes = [
  "Landing page",
  "Sitio web corporativo",
  "E-commerce / tienda en línea",
  "Sistema o plataforma web a medida",
  "Automatización de procesos",
  "Proyecto con IA / agentes",
  "Consultoría / estrategia digital",
  "Otro",
];

export const planIncludes = "Todos los planes incluyen: acompañamiento, seguridad y respaldo, y mejora continua.";

export const pricingReasons: { icon: string; title: string; desc: string }[] = [
  { icon: "trending", title: "Más que un producto: crecimiento.", desc: "Estrategia, tecnología y diseño para tus objetivos." },
  { icon: "zap", title: "Automatizamos para que ahorres tiempo.", desc: "Menos procesos manuales, más productividad." },
  { icon: "sparkles", title: "IA y datos para decidir mejor.", desc: "Tu información, a tu favor." },
  { icon: "users", title: "Te acompañamos en cada etapa.", desc: "No te dejamos solo tras el lanzamiento." },
];

export const pricingPoints: { k: string; v: string }[] = [
  { k: "Precios claros", v: "sin letras pequeñas" },
  { k: "Acompañamiento", v: "cercano y continuo" },
  { k: "Enfoque en resultados", v: "y crecimiento" },
];
