"use client";

import { foreignHost } from "@/lib/client/brand-inflinds";
import { ACCOUNT_HOME } from "@/lib/merez";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useConsentGranted } from "@/lib/consent";

// Google Analytics 4: propiedad "Inflinds - GA4" (flujo inflinds.com) de la cuenta Inflinds.
// Solo carga con consentimiento, igual que el píxel de Meta. Los cambios de ruta los
// mide GA4 con la medición mejorada (historial del navegador), así que no se envía
// page_view a mano.
const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "G-SBMLTVSB9G";
const SAFE_ID = /^G-[A-Z0-9]+$/;

const SNIPPET = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA4_ID}');`;

export default function GoogleAnalytics() {
  const pathname = usePathname();
  const granted = useConsentGranted();

  if (
    !granted ||
    foreignHost(ACCOUNT_HOME) ||
    !SAFE_ID.test(GA4_ID) ||
    pathname.startsWith("/design-system/examples/") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/account")
  ) {
    return null;
  }

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {SNIPPET}
      </Script>
    </>
  );
}
