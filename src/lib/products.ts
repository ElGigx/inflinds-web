import { cases } from "@/app/gigx/_data";
import type { ProductKey } from "./routes";

function summaryOf(id: string): string {
  return cases.find((study) => study.id === id)?.summary ?? "";
}

export const PRODUCT_COPY: Record<ProductKey, { kind: string; title: string; tagline: string; summary: string; pricing: boolean }> = {
  merez: {
    kind: "Plataforma",
    title: "Merez",
    tagline: "Catálogo, cotizaciones, pedidos y agentes: lo que la calculadora no guarda.",
    summary: summaryOf("merez"),
    pricing: true,
  },
  learn: {
    kind: "Plataforma",
    title: "Inflinds Learn",
    tagline: "Una academia adaptativa: cada persona recibe una ruta propia.",
    summary: summaryOf("learn"),
    pricing: false,
  },
  llevalo: {
    kind: "Marketplace",
    title: "Llévalo",
    tagline: "Marketplace multivendedor con curaduría propia.",
    summary: summaryOf("llevalo"),
    pricing: false,
  },
};
