import type { Metadata } from "next";
import GoogleReturnForward from "@/components/GoogleReturnForward";

export const metadata: Metadata = {
  title: "Entrando",
  robots: { index: false, follow: false },
};

export default function GoogleDonePage() {
  return <GoogleReturnForward />;
}
