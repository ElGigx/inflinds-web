import type { Metadata } from "next";
import LoginGate from "@/components/account/LoginGate";
import { POPUP_FIT } from "@/lib/account-popup";
import { panelHost } from "@/lib/client/panel-host";
import { ACCOUNT_HOME } from "@/lib/merez";

export async function generateMetadata(): Promise<Metadata> {
  const { theme, client } = await panelHost();
  const robots = { index: false, follow: false };
  if (!client) return { title: "Entrar", description: "Entra con tu Cuenta Inflinds: una sola cuenta para tus servicios.", robots };
  return { title: { absolute: `Entrar · ${theme.name}` }, description: `Área de clientes de ${theme.name}.`, robots, icons: { icon: theme.logo ?? "data:," }, manifest: null, openGraph: null, twitter: null };
}

export const dynamic = "force-dynamic";

const HIDE_CHROME = "[data-site-chrome]{display:none!important}main{min-height:100dvh}";

export default async function LoginPage() {
  const { theme, client, active, reached } = await panelHost();
  return (
    <>
      <style>{HIDE_CHROME + POPUP_FIT}</style>
      <LoginGate theme={theme} address={client} active={active} reached={reached} accountHome={ACCOUNT_HOME} />
    </>
  );
}
