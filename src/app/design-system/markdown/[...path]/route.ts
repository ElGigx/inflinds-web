import { markdownFiles } from "@/lib/ds/markdown";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return markdownFiles().map((file) => ({ path: file.path }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const file = markdownFiles().find((item) => item.path.join("/") === path.join("/"));
  if (!file) return new Response("Not found\n", { status: 404 });
  return new Response(file.body(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
