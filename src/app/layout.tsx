import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MerezAnalytics from "@/components/MerezAnalytics";
import MerezSdk from "@/components/MerezSdk";
import MetaPixel from "@/components/MetaPixel";
import ConsentBanner from "@/components/ConsentBanner";
import SectionNav from "@/components/SectionNav";
import TabBar from "@/components/TabBar";
import { SHARE_IMAGE } from "@/lib/page-metadata";
import { CONTACT, SOCIALS } from "@/lib/contact";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL("https://inflinds.com"),
  manifest: "/manifest.webmanifest",
  title: {
    default: "Inflinds — Digital Product Studio",
    template: "%s · Inflinds",
  },
  description:
    "Inflinds es un Digital Product Studio: diseño, desarrollo, automatización e IA para acelerar la transformación digital de empresas y emprendedores.",
  alternates: { canonical: "./", types: { "application/rss+xml": "/feed.xml" } },
  keywords: [
    "digital product studio",
    "diseño UX/UI",
    "desarrollo web",
    "automatización",
    "inteligencia artificial",
    "Colombia",
  ],
  openGraph: {
    title: "Inflinds — Digital Product Studio",
    description:
      "Diseño, desarrollo, automatización e IA. Construimos productos digitales, no solo páginas web.",
    url: "https://inflinds.com",
    siteName: "Inflinds",
    type: "website",
    locale: "es_CO",
    images: [SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Inflinds — Digital Product Studio",
    description:
      "Diseño, desarrollo, automatización e IA. Construimos productos digitales, no solo páginas web.",
    images: [SHARE_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://inflinds.com/#organization",
      name: "Inflinds",
      legalName: site.legalName,
      taxID: site.nit,
      url: "https://inflinds.com",
      logo: "https://inflinds.com/icon.svg",
      email: CONTACT.email,
      sameAs: SOCIALS.map((network) => network.href),
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACT.email,
        availableLanguage: "es",
        areaServed: "CO",
      },
      description:
        "Digital Product Studio: diseño, desarrollo, automatización e IA para la transformación digital de empresas y emprendedores.",
      areaServed: "CO",
    },
    {
      "@type": "WebSite",
      "@id": "https://inflinds.com/#website",
      url: "https://inflinds.com",
      name: "Inflinds",
      inLanguage: "es-CO",
      publisher: { "@id": "https://inflinds.com/#organization" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-CO"
      className="h-full"
    >
      <body className="min-h-full flex flex-col bg-surface text-ink">
        <a href="#content" className="skip-link">
          Saltar al contenido
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <MerezSdk />
        <MerezAnalytics />
        <MetaPixel />
        <div data-site-chrome data-site-frame className="contents">
          <Header />
          <SectionNav />
        </div>
        <main id="content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <div data-site-chrome data-site-frame className="contents">
          <Footer />
          <TabBar />
        </div>
        <div data-site-chrome className="contents">
          <ConsentBanner />
        </div>
      </body>
    </html>
  );
}
