import type { Metadata } from "next";

export const SITE_NAME = "Inflinds";
export const TITLE_SUFFIX = " · Inflinds";
export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 110;
export const DESCRIPTION_MAX = 165;

export type ShareImage = { url: string; width?: number; height?: number; alt?: string };

export const SHARE_IMAGE: ShareImage = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Inflinds, Digital Product Studio: diseño, desarrollo, automatización e IA",
};

const BRAND_TAILS = [
  "Inflinds, Digital Product Studio en Colombia: diseño, desarrollo, automatización e IA.",
  "Inflinds, Digital Product Studio en Colombia.",
  "Por Inflinds.",
];

const size = (text: string) => [...text].length;

function sentence(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  return /[.!?…]$/.test(clean) ? clean : `${clean}.`;
}

function clip(text: string, max: number): string {
  if (size(text) <= max) return text;
  const room = [...text].slice(0, max - 1).join("");
  const cut = room.lastIndexOf(" ");
  const head = (cut > max / 2 ? room.slice(0, cut) : room).replace(/[\s,;:.\-–—]+$/, "");
  return `${head}…`;
}

function plain(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function repeats(text: string, piece: string): boolean {
  const known = plain(text);
  const candidate = plain(piece);
  return candidate.length === 0 || known.includes(candidate) || candidate.includes(known);
}

export function fitDescription(base: string, extras: string[] = []): string {
  const length = size(base);
  if (length >= DESCRIPTION_MIN && length <= DESCRIPTION_MAX) return base;
  let text = sentence(base);
  if (size(text) > DESCRIPTION_MAX) return clip(text, DESCRIPTION_MAX);
  for (const piece of [...extras, ...BRAND_TAILS]) {
    if (size(text) >= DESCRIPTION_MIN) break;
    if (repeats(text, piece)) continue;
    const next = `${text} ${sentence(piece)}`;
    if (size(next) <= DESCRIPTION_MAX) text = next;
  }
  return text;
}

export function fitTitle(title: string): NonNullable<Metadata["title"]> {
  if (size(title) + size(TITLE_SUFFIX) <= TITLE_MAX) return title;
  return { absolute: clip(title, TITLE_MAX) };
}

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article" | "profile";
  image?: ShareImage;
  descriptionExtras?: string[];
  publishedTime?: string;
  modifiedTime?: string;
  robots?: Metadata["robots"];
};

export function pageMetadata(input: PageMetadataInput): Metadata {
  const description = fitDescription(input.description, input.descriptionExtras);
  const image = input.image ?? SHARE_IMAGE;
  const openGraph: NonNullable<Metadata["openGraph"]> = {
    type: input.type ?? "website",
    title: input.title,
    description,
    url: input.path,
    siteName: SITE_NAME,
    locale: "es_CO",
    images: [image],
  };
  const extra = input.type === "article" ? { publishedTime: input.publishedTime, modifiedTime: input.modifiedTime } : {};
  return {
    title: fitTitle(input.title),
    description,
    alternates: { canonical: input.path },
    openGraph: { ...openGraph, ...extra } as Metadata["openGraph"],
    twitter: { card: "summary_large_image", title: input.title, description, images: [image.url] },
    ...(input.robots ? { robots: input.robots } : {}),
  };
}
