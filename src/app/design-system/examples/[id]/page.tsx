import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ExampleRoot from "@/components/ds/ExampleRoot";
import { EXAMPLE_IDS, renderExample } from "@/components/ds/examples";

export const metadata: Metadata = {
  title: "Ejemplo del sistema de diseño",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return EXAMPLE_IDS.map((id) => ({ id }));
}

export default async function ExamplePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const content = renderExample(id);
  if (!content) notFound();
  return <ExampleRoot id={id}>{content}</ExampleRoot>;
}
