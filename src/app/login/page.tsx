import type { Metadata } from "next";
import AccountLogin from "@/components/AccountLogin";
import ClientPortal from "@/components/ClientPortal";
import CreamPage from "@/components/CreamPage";
import { Container, Eyebrow } from "@/components/ui";
import { PORTAL_PARTNER } from "@/lib/merez";
import { POPUP_FIT } from "@/lib/account-popup";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entra con tu Cuenta Inflinds: una sola cuenta para tus servicios.",
  robots: { index: false, follow: false },
};

const HIDE_CHROME = "[data-site-chrome]{display:none!important}main{min-height:100dvh}";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;

  const returning = "state" in query && ("code" in query || "error" in query) && !("request" in query);

  if ("access" in query || "portal" in query || returning) {
    return (
      <section className="relative overflow-hidden">
        <CreamPage />
        <div className="absolute inset-0 hero-glow" aria-hidden="true" />
        <Container className="relative py-16 sm:py-20">
          <Eyebrow>Clientes</Eyebrow>
          <p className="mt-3 max-w-2xl text-lg text-slate leading-relaxed">
            Tus servicios con nosotros y sus vencimientos, lo que tienes por pagar, tus solicitudes y un chat directo con el
            equipo. Entras con tu Cuenta Inflinds.
          </p>
          <div className="mt-8">
            <ClientPortal partner={PORTAL_PARTNER} />
          </div>
        </Container>
      </section>
    );
  }

  return (
    <>
      <CreamPage />
      <style>{HIDE_CHROME + POPUP_FIT}</style>
      <AccountLogin />
    </>
  );
}
