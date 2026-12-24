export type AreaKey = "products" | "tools" | "services" | "resources" | "account";

export type Area = {
  key: AreaKey;
  label: string;
  href: string;
  icon: string;
  match: string[];
  blurb: string;
};

export const AREAS: Area[] = [
  {
    key: "products",
    label: "Productos",
    href: "/products/",
    icon: "grid",
    match: ["/products/"],
    blurb: "Merez, Learn y Llévalo: las plataformas de Inflinds.",
  },
  {
    key: "tools",
    label: "Herramientas",
    href: "/tools/",
    icon: "calculator",
    match: ["/tools/", "/apps/"],
    blurb: "Lo que usas hoy: herramientas gratis y apps.",
  },
  {
    key: "services",
    label: "Servicios",
    href: "/services/",
    icon: "briefcase",
    match: ["/services/", "/pricing/", "/gigx/", "/contact/"],
    blurb: "Construimos a medida: diseño, desarrollo, automatización e IA.",
  },
  {
    key: "resources",
    label: "Recursos",
    href: "/blog/",
    icon: "edit",
    match: ["/blog/", "/log/", "/authors/", "/design-system/"],
    blurb: "Blog, guías, bitácora y design system.",
  },
  {
    key: "account",
    label: "Cuenta",
    href: "/login/",
    icon: "user",
    match: ["/login/", "/account/"],
    blurb: "Tu Cuenta Inflinds.",
  },
];

export function areaOf(pathname: string): AreaKey | null {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const found = AREAS.find((area) => area.match.some((prefix) => path.startsWith(prefix)));
  return found ? found.key : null;
}

export type ToolSection = { label: string; href: string };

export const TOOL_SECTIONS: ToolSection[] = [
  { label: "Todas", href: "/tools/" },
  { label: "Gratis", href: "/tools/free/" },
  { label: "Apps", href: "/apps/" },
];

export const BLOG_SECTIONS: ToolSection[] = [
  { label: "Artículos", href: "/blog/" },
  { label: "Bitácora", href: "/log/" },
  { label: "Design system", href: "/design-system/" },
];

export const SERVICE_SECTIONS: ToolSection[] = [
  { label: "Servicios", href: "/services/" },
  { label: "Precios", href: "/pricing/" },
  { label: "Quién está detrás", href: "/gigx/" },
  { label: "Contacto", href: "/contact/" },
];

export type ProductKey = "merez" | "learn" | "llevalo";

export type ProductKind = "platform" | "marketplace";

export const PRODUCTS: { key: ProductKey; kind: ProductKind; label: string; href: string; external: string; host: string; tagline: string; icon: string; logo: string }[] = [
  { key: "merez", kind: "platform", label: "Merez", href: "/products/merez/", external: "https://www.merez.co/", host: "merez.co", tagline: "Catálogo, cotizaciones, pedidos y agentes: lo que la calculadora no guarda.", icon: "layers", logo: "/brand/products/merez.svg" },
  { key: "learn", kind: "platform", label: "Learn", href: "/products/learn/", external: "https://learn.inflinds.com/", host: "learn.inflinds.com", tagline: "Una academia adaptativa: cada persona recibe una ruta propia.", icon: "target", logo: "/brand/products/learn.svg" },
  { key: "llevalo", kind: "marketplace", label: "Llévalo", href: "/products/llevalo/", external: "https://llevalo.shop/", host: "llevalo.shop", tagline: "Marketplace multivendedor con curaduría propia.", icon: "truck", logo: "/brand/products/llevalo.svg" },
];

const APP_SLUGS = ["time-billing", "accounts-receivable"] as const;

export type AppType = "web" | "desktop";

export const APP_TYPES: Record<AppType, string> = {
  web: "App web",
  desktop: "App de escritorio",
};

export const APP_TYPE_OF: Record<string, AppType> = {
  "time-billing": "web",
  "accounts-receivable": "web",
};

export function isAppSlug(slug: string): boolean {
  return (APP_SLUGS as readonly string[]).includes(slug);
}

export function toolHref(slug: string): string {
  return isAppSlug(slug) ? `/apps/${slug}/` : `/tools/${slug}/`;
}

export function toolKindLabel(slug: string): string {
  return isAppSlug(slug) ? APP_TYPES[APP_TYPE_OF[slug] ?? "web"] : "Gratis";
}

export const FEATURED_SLUGS = ["time-billing", "accounts-receivable", "vat-and-totals"];
