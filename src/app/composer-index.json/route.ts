import type { IndexEntry } from "@/composer/types";
import { PRODUCTS, toolHref } from "@/lib/routes";
import { services, toolbox } from "@/lib/site";

export const dynamic = "force-static";

type Seed = [url: string, title: string, summary: string, keys: string];

const PAGES: Seed[] = [
  ["/", "Inicio", "Qué es Inflinds y para quién.", "inflinds estudio"],
  ["/pricing/", "Precios", "Planes en pesos y qué incluye cada uno.", "precio plan costo mensualidad cotizacion sitio tienda renovacion dominio alojamiento buzon correo"],
  ["/pricing/hosting/", "Alojamiento, dominios y buzones", "Tarifas de renovación anual.", "tarifa renovacion dominio com co alojamiento hosting buzon buzones correo"],
  ["/services/", "Servicios", "Lo que construimos a tu medida.", "diseno desarrollo automatizacion ia sitio web tienda"],
  ["/products/", "Productos", "Merez, Learn y Llévalo.", "plataformas tienda academia marketplace"],
  ["/tools/", "Herramientas", "Calculadoras y apps gratis.", "calculadora iva nomina gratis"],
  ["/blog/", "Blog", "Artículos y guías.", "articulos guias"],
  ["/log/", "Bitácora", "Lo que construimos y aprendimos.", "cambios"],
  ["/gigx/", "Quién está detrás", "La persona que construye Inflinds.", "equipo nosotros portafolio"],
  ["/contact/", "Contacto", "Habla con una persona.", "ayuda soporte asesor persona whatsapp correo cotizar"],
  ["/terms/", "Términos", "Condiciones del servicio.", "legal contrato"],
  ["/privacy/", "Privacidad", "Política de datos y cookies.", "datos cookies legal"],
];

export function buildIndex(): IndexEntry[] {
  return [
    ...PAGES.map(([url, title, summary, keys]): IndexEntry => ({ id: `page:${url}`, kind: "page", title, summary, url, keys })),
    ...PRODUCTS.map((product): IndexEntry => ({
      id: `product:${product.key}`,
      kind: "module",
      title: product.label,
      summary: product.tagline,
      url: product.href,
    })),
    ...services.map((service): IndexEntry => ({
      id: `service:${service.slug}`,
      kind: "page",
      title: service.title,
      summary: service.summary,
      url: `/services/${service.slug}/`,
    })),
    ...toolbox.map((tool): IndexEntry => ({
      id: `tool:${tool.slug}`,
      kind: "tool",
      title: tool.title,
      summary: tool.promise,
      url: toolHref(tool.slug),
      keys: tool.eyebrow,
    })),
  ];
}

export function GET() {
  return Response.json(buildIndex());
}
