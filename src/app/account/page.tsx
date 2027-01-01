import type { Metadata } from "next";
import ClientPanel from "@/components/account/ClientPanel";
import { POPUP_FIT } from "@/lib/account-popup";
import { BRAND_FONTS } from "@/lib/client/brand-fonts";
import { panelHost } from "@/lib/client/panel-host";
import { ACCOUNT_HOME } from "@/lib/merez";

export async function generateMetadata(): Promise<Metadata> {
  const { theme, client } = await panelHost();
  const robots = { index: false, follow: false };
  if (!client) return { title: "Tu cuenta", description: "Tu Cuenta Inflinds: servicios, pagos, solicitudes y chat.", robots };
  return { title: { absolute: `Tu cuenta · ${theme.name}` }, description: `Área de clientes de ${theme.name}.`, robots, icons: { icon: theme.logo ?? "data:," }, manifest: null, openGraph: null, twitter: null };
}

export const dynamic = "force-dynamic";

const HIDE_CHROME = "[data-site-chrome]{display:none!important}main{min-height:100dvh}";

export default async function AccountPage() {
  const { theme, client } = await panelHost();
  return (
    <>
      <style>{HIDE_CHROME + POPUP_FIT}</style>
      <ClientPanel theme={theme} fonts={BRAND_FONTS} address={client} accountHome={ACCOUNT_HOME} />
    </>
  );
}
