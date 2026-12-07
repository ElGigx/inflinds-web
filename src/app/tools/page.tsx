import type { Metadata } from "next";
import ToolsHub from "@/components/tools/ToolsHub";

export const metadata: Metadata = {
  title: "Herramientas",
  description:
    "Herramientas gratis y apps para el día a día: IVA, nómina, retenciones, inventario, plazos, precios, cobro por tiempo y cuentas claras. Sin cuenta.",
  alternates: { canonical: "https://inflinds.com/tools/" },
};

export default function ToolsPage() {
  return <ToolsHub scope="all" />;
}
