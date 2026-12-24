import type { Metadata } from "next";
import AccountPageMount from "@/components/AccountPageMount";
import CreamPage from "@/components/CreamPage";
import { POPUP_FIT } from "@/lib/account-popup";

export const metadata: Metadata = {
  title: "Tu cuenta",
  description: "Tu Cuenta Inflinds: perfil, seguridad y los servicios vinculados.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const HIDE_CHROME = "[data-site-chrome]{display:none!important}main{min-height:100dvh}";

export default function AccountPage() {
  return (
    <>
      <CreamPage />
      <style>{HIDE_CHROME + POPUP_FIT}</style>
      <AccountPageMount />
    </>
  );
}
