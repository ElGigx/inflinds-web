import type { Tool } from "./tools";

export const batchG: Tool[] = [
  {
    slug: "accounts-receivable",
    title: "Cuentas claras",
    eyebrow: "Operación",
    promise: "Quién te debe, cuánto y desde cuándo. Sin cuaderno y sin cuenta.",
    description:
      "Para tiendas, comida, servicios y oficios. Fía, cobra, abona y recuerda por WhatsApp; el saldo, el día y el total se calculan solos.",
    category: "negocio",
    minutes: 1,
    kind: "app",
    inflinds: {
      title: "Tus cuentas, a tu medida",
      text: "Si manejas varias cobranzas, necesitas un reporte propio o quieres el recordatorio con tu marca, se ajusta.",
      href: "/contact/",
    },
    merez: {
      title: "El historial en Merez",
      text: "Exporta tus datos a JSON y llévalos a Merez cuando quieras: entra con tu Cuenta Inflinds, gratis, y te ayudamos a pasarlos.",
      href: "https://app.merez.co",
    },
  },
];
