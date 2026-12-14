import type { NextConfig } from "next";

function originOf(value: string | undefined, fallback: string): string {
  try {
    return new URL(value ?? fallback).origin;
  } catch {
    return new URL(fallback).origin;
  }
}

const formTargets = Array.from(
  new Set([
    "'self'",
    originOf(process.env.NEXT_PUBLIC_MEREZ_API_URL, "https://api.merez.co"),
    originOf(process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_HOME, "https://inflinds.com"),
  ]),
);

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  trailingSlash: true,
  async headers() {
    const policy = (ancestors: string) =>
      `object-src 'none'; base-uri 'self'; frame-ancestors ${ancestors}; form-action ${formTargets.join(" ")}`;
    const hardened = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    const frame = [
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
    ];
    return [
      {
        source: "/((?!login/|account/|design-system/examples/).*)",
        headers: [{ key: "Content-Security-Policy", value: policy("'none'") }, ...hardened],
      },
      {
        source: "/design-system/examples/:path*",
        headers: [{ key: "Content-Security-Policy", value: policy("'self'") }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, ...hardened],
      },
      { source: "/login/:path*", headers: frame },
      { source: "/account/:path*", headers: frame },
    ];
  },
  async redirects() {
    return [
    { source: "/herramientas/cobro-por-tiempo/", destination: "/apps/time-billing/", statusCode: 301 },
    { source: "/herramientas/time-billing/", destination: "/apps/time-billing/", statusCode: 301 },
    { source: "/tools/time-billing/", destination: "/apps/time-billing/", statusCode: 301 },
    { source: "/herramientas/accounts-receivable/", destination: "/apps/accounts-receivable/", statusCode: 301 },
    { source: "/tools/accounts-receivable/", destination: "/apps/accounts-receivable/", statusCode: 301 },
    { source: "/tools/cobro-por-tiempo/", destination: "/apps/time-billing/", statusCode: 301 },
    { source: "/herramientas/iva-y-totales/", destination: "/tools/vat-and-totals/", permanent: true },
    { source: "/tools/iva-y-totales/", destination: "/tools/vat-and-totals/", permanent: true },
    { source: "/herramientas/porcentajes/", destination: "/tools/percentages/", permanent: true },
    { source: "/tools/porcentajes/", destination: "/tools/percentages/", permanent: true },
    { source: "/herramientas/divisas/", destination: "/tools/currency/", permanent: true },
    { source: "/tools/divisas/", destination: "/tools/currency/", permanent: true },
    { source: "/herramientas/dias-habiles/", destination: "/tools/business-days/", permanent: true },
    { source: "/tools/dias-habiles/", destination: "/tools/business-days/", permanent: true },
    { source: "/herramientas/punto-de-reorden/", destination: "/tools/reorder-point/", permanent: true },
    { source: "/tools/punto-de-reorden/", destination: "/tools/reorder-point/", permanent: true },
    { source: "/herramientas/precio-por-unidad/", destination: "/tools/unit-price/", permanent: true },
    { source: "/tools/precio-por-unidad/", destination: "/tools/unit-price/", permanent: true },
    { source: "/herramientas/cuotas-de-credito/", destination: "/tools/credit-installments/", permanent: true },
    { source: "/tools/cuotas-de-credito/", destination: "/tools/credit-installments/", permanent: true },
    { source: "/herramientas/descuentos-en-cascada/", destination: "/tools/stacked-discounts/", permanent: true },
    { source: "/tools/descuentos-en-cascada/", destination: "/tools/stacked-discounts/", permanent: true },
    { source: "/herramientas/propina-y-cuenta/", destination: "/tools/tip-and-bill/", permanent: true },
    { source: "/tools/propina-y-cuenta/", destination: "/tools/tip-and-bill/", permanent: true },
    { source: "/herramientas/costo-por-viaje/", destination: "/tools/cost-per-trip/", permanent: true },
    { source: "/tools/costo-por-viaje/", destination: "/tools/cost-per-trip/", permanent: true },
    { source: "/herramientas/redondeo-de-precios/", destination: "/tools/price-rounding/", permanent: true },
    { source: "/tools/redondeo-de-precios/", destination: "/tools/price-rounding/", permanent: true },
    { source: "/herramientas/conversion-de-medidas/", destination: "/tools/unit-conversion/", permanent: true },
    { source: "/tools/conversion-de-medidas/", destination: "/tools/unit-conversion/", permanent: true },
    { source: "/herramientas/enlace-de-whatsapp/", destination: "/tools/whatsapp-link/", permanent: true },
    { source: "/tools/enlace-de-whatsapp/", destination: "/tools/whatsapp-link/", permanent: true },
    { source: "/herramientas/normalizar-telefonos/", destination: "/tools/phone-normalizer/", permanent: true },
    { source: "/tools/normalizar-telefonos/", destination: "/tools/phone-normalizer/", permanent: true },
    { source: "/herramientas/caracteres-para-redes/", destination: "/tools/social-character-count/", permanent: true },
    { source: "/tools/caracteres-para-redes/", destination: "/tools/social-character-count/", permanent: true },
    { source: "/herramientas/digito-de-verificacion-nit/", destination: "/tools/nit-check-digit/", permanent: true },
    { source: "/tools/digito-de-verificacion-nit/", destination: "/tools/nit-check-digit/", permanent: true },
    { source: "/herramientas/firma-de-correo/", destination: "/tools/email-signature/", permanent: true },
    { source: "/tools/firma-de-correo/", destination: "/tools/email-signature/", permanent: true },
    { source: "/herramientas/comisiones-de-venta/", destination: "/tools/sales-commissions/", permanent: true },
    { source: "/tools/comisiones-de-venta/", destination: "/tools/sales-commissions/", permanent: true },
    { source: "/herramientas/dias-entre-fechas/", destination: "/tools/days-between-dates/", permanent: true },
    { source: "/tools/dias-entre-fechas/", destination: "/tools/days-between-dates/", permanent: true },
    { source: "/herramientas/edad-de-cartera/", destination: "/tools/receivables-age/", permanent: true },
    { source: "/tools/edad-de-cartera/", destination: "/tools/receivables-age/", permanent: true },
    { source: "/herramientas/costo-promedio-ponderado/", destination: "/tools/weighted-average-cost/", permanent: true },
    { source: "/tools/costo-promedio-ponderado/", destination: "/tools/weighted-average-cost/", permanent: true },
    { source: "/herramientas/margen-real/", destination: "/tools/real-margin/", permanent: true },
    { source: "/tools/margen-real/", destination: "/tools/real-margin/", permanent: true },
    { source: "/herramientas/precio-por-libra/", destination: "/tools/price-per-pound/", permanent: true },
    { source: "/tools/precio-por-libra/", destination: "/tools/price-per-pound/", permanent: true },
    { source: "/herramientas/promedio-ventas/", destination: "/tools/sales-average/", permanent: true },
    { source: "/tools/promedio-ventas/", destination: "/tools/sales-average/", permanent: true },
    { source: "/herramientas/precio-de-venta/", destination: "/tools/sale-price/", permanent: true },
    { source: "/tools/precio-de-venta/", destination: "/tools/sale-price/", permanent: true },
    { source: "/herramientas/costo-real-de-un-crm/", destination: "/tools/true-crm-cost/", permanent: true },
    { source: "/tools/costo-real-de-un-crm/", destination: "/tools/true-crm-cost/", permanent: true },
    { source: "/herramientas/pasarela-o-breb/", destination: "/tools/gateway-or-breb/", permanent: true },
    { source: "/tools/pasarela-o-breb/", destination: "/tools/gateway-or-breb/", permanent: true },
    { source: "/herramientas/horas-que-se-pierden/", destination: "/tools/lost-hours/", permanent: true },
    { source: "/tools/horas-que-se-pierden/", destination: "/tools/lost-hours/", permanent: true },
    { source: "/herramientas/punto-de-equilibrio/", destination: "/tools/break-even/", permanent: true },
    { source: "/tools/punto-de-equilibrio/", destination: "/tools/break-even/", permanent: true },
    { source: "/herramientas/costo-de-contratar/", destination: "/tools/hiring-cost/", permanent: true },
    { source: "/tools/costo-de-contratar/", destination: "/tools/hiring-cost/", permanent: true },
    { source: "/herramientas/provision-prestaciones/", destination: "/tools/benefits-provision/", permanent: true },
    { source: "/tools/provision-prestaciones/", destination: "/tools/benefits-provision/", permanent: true },
    { source: "/herramientas/liquidacion-vacaciones/", destination: "/tools/vacation-payout/", permanent: true },
    { source: "/tools/liquidacion-vacaciones/", destination: "/tools/vacation-payout/", permanent: true },
    { source: "/herramientas/prima-de-servicios/", destination: "/tools/service-bonus/", permanent: true },
    { source: "/tools/prima-de-servicios/", destination: "/tools/service-bonus/", permanent: true },
    { source: "/herramientas/cesantias-e-intereses/", destination: "/tools/severance-and-interest/", permanent: true },
    { source: "/tools/cesantias-e-intereses/", destination: "/tools/severance-and-interest/", permanent: true },
    { source: "/herramientas/horas-extra/", destination: "/tools/overtime/", permanent: true },
    { source: "/tools/horas-extra/", destination: "/tools/overtime/", permanent: true },
    { source: "/herramientas/retencion-en-la-fuente/", destination: "/tools/withholding-tax/", permanent: true },
    { source: "/tools/retencion-en-la-fuente/", destination: "/tools/withholding-tax/", permanent: true },
    { source: "/herramientas/ica-y-reteica/", destination: "/tools/ica-tax/", permanent: true },
    { source: "/tools/ica-y-reteica/", destination: "/tools/ica-tax/", permanent: true },
    { source: "/herramientas/factura-con-retenciones/", destination: "/tools/invoice-with-withholdings/", permanent: true },
    { source: "/tools/factura-con-retenciones/", destination: "/tools/invoice-with-withholdings/", permanent: true },
    { source: "/herramientas/costo-de-crear-empresa/", destination: "/tools/company-setup-cost/", permanent: true },
    { source: "/tools/costo-de-crear-empresa/", destination: "/tools/company-setup-cost/", permanent: true },
    { source: "/herramientas/aportes-seguridad-social/", destination: "/tools/social-security/", permanent: true },
    { source: "/tools/aportes-seguridad-social/", destination: "/tools/social-security/", permanent: true },
    { source: "/herramientas/costo-sgsst/", destination: "/tools/sgsst-cost/", permanent: true },
    { source: "/tools/costo-sgsst/", destination: "/tools/sgsst-cost/", permanent: true },
      { source: "/herramientas", destination: "/tools/", permanent: true },
      { source: "/herramientas/:path*", destination: "/tools/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
