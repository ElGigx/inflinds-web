import type { Metadata } from "next";
import LoginGate from "@/components/account/LoginGate";
import { POPUP_FIT } from "@/lib/account-popup";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entra con tu Cuenta Inflinds: una sola cuenta para tus servicios.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const HIDE_CHROME = "[data-site-chrome]{display:none!important}main{min-height:100dvh}";

export default function LoginPage() {
  return (
    <>
      <style>{HIDE_CHROME + POPUP_FIT}</style>
      <LoginGate />
    </>
  );
}
