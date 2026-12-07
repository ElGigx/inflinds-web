import type { Metadata } from "next";
import ToolsHub from "@/components/tools/ToolsHub";

export const metadata: Metadata = {
  title: "Herramientas gratis",
  description:
    "Calculadoras, conversores y generadores gratis para el día a día de tu negocio. Se abren, se usan y se cierran, sin cuenta.",
  alternates: { canonical: "https://inflinds.com/tools/free/" },
};

export default function FreeToolsPage() {
  return <ToolsHub scope="free" />;
}
