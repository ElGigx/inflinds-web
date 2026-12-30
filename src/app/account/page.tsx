import type { Metadata } from "next";
import ClientPanel from "@/components/account/ClientPanel";
import { POPUP_FIT } from "@/lib/account-popup";
import { panelTheme } from "@/lib/client/brand-inflinds";

export const metadata: Metadata = {
  title: "Tu cuenta",
  description: "Tu Cuenta Inflinds: servicios, pagos, solicitudes y chat.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const HIDE_CHROME = "[data-site-chrome]{display:none!important}main{min-height:100dvh}";

export default function AccountPage() {
  return (
    <>
      <style>{HIDE_CHROME + POPUP_FIT}</style>
      <ClientPanel theme={panelTheme(process.env.PANEL_BRAND)} />
    </>
  );
}
