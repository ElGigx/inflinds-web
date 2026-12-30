import type { ReactNode } from "react";
import Image from "next/image";
import Icon from "@/components/Icon";
import HeroRings from "@/components/HeroRings";
import { Eyebrow, PrimaryButton } from "@/components/ui";
import { cop } from "@/lib/format";
import { ActionSample, BuildSample, ChoiceSample, SwipeSample, TimelineSample, WhichPiece } from "./DsSamples";
import { AREAS, PRODUCTS } from "@/lib/routes";
import ComposerExample from "./structure/ComposerExample";
import ChatExample from "./structure/ChatExample";
import DocumentsExample from "./structure/DocumentsExample";
import LauncherExample from "./structure/LauncherExample";
import ServiceExample from "./structure/ServiceExample";
import BrandExample from "./structure/BrandExample";
import { LeaveExample, NoticeStripExample } from "./structure/NoticeExamples";
import GridsExample from "./structure/GridsExample";
import ShellExample from "./structure/ShellExample";
import AuthorsExample from "./structure/AuthorsExample";
import { ListHeaderExample, QuickViewsExample } from "./structure/HeaderExamples";
import patternsFile from "@/content/design-system/patterns.json";

function Sketch({ id }: { id: string }) {
  const pattern = patternsFile.patterns.find((item) => item.id === id);
  if (!pattern) return null;
  return (
    <div className="space-y-3">
      <p className="font-display text-lg font-extrabold text-ink">{pattern.name}</p>
      <ol className="grid gap-2 sm:grid-cols-2">
        {pattern.anatomy.map((part, index) => (
          <li key={part} className="flex gap-3 rounded-xl border border-line bg-paper p-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-action font-mono text-xs text-on-action">{index + 1}</span>
            <span className="text-sm leading-snug text-ink">{part}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-slate">Esquema generado desde la anatomía del patrón; cambia de columnas según el ancho.</p>
    </div>
  );
}

const registry: Record<string, () => ReactNode> = {
  buttons: () => (
    <div className="flex flex-wrap items-center gap-3">
      <PrimaryButton href="#buttons">Hablemos</PrimaryButton>
      <PrimaryButton href="#buttons" size="sm">
        Hablemos →
      </PrimaryButton>
      <a href="#buttons" className="link-text">
        Ver precios
      </a>
    </div>
  ),
  eyebrow: () => (
    <div className="space-y-4">
      <Eyebrow>Productos</Eyebrow>
      <div className="rounded-2xl bg-night p-4">
        <Eyebrow tone="dark">Productos</Eyebrow>
      </div>
    </div>
  ),
  links: () => (
    <div className="space-y-5">
      <p className="text-ink">
        En un párrafo, el enlace es de tinta con <a href="#links" className="font-bold text-ink-900 underline decoration-human-line decoration-2 underline-offset-4">subrayado mostaza</a>, siempre visible.
      </p>
      <a href="#links" className="link-sales">
        Enlace suelto de venta <span aria-hidden="true">→</span>
      </a>
      <div className="rounded-2xl bg-night p-4">
        <a href="#links" className="link-sales-night">
          Sobre noche <span aria-hidden="true">→</span>
        </a>
      </div>
      <a href="#links" className="text-sm font-bold text-ink hover:underline">
        En menús y tablas se subraya al apuntar
      </a>
    </div>
  ),
  cards: () => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-3xl border border-line bg-paper p-5">
        <p className="font-display font-extrabold text-ink">Plana</p>
        <p className="mt-1 text-sm text-slate">No se abre: regla fina y sin sombra.</p>
      </div>
      <a href="#cards" className="card-link block rounded-3xl border border-line bg-paper p-5">
        <p className="font-display font-extrabold text-ink">Es un enlace</p>
        <p className="mt-1 text-sm text-slate">Sube 2 px al apuntar.</p>
      </a>
      <div className="rounded-3xl border border-white/10 bg-night-800 p-5 sm:col-span-2">
        <p className="font-display font-extrabold text-white">Sobre noche</p>
        <p className="mt-1 font-display text-3xl font-extrabold text-human">42</p>
      </div>
    </div>
  ),
  fields: () => (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold text-ink">Correo</span>
        <input className="field" placeholder="tucorreo@empresa.com" readOnly />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold text-ink">Teléfono (opcional)</span>
        <input className="field field-sm tabular-nums" placeholder="300 000 0000" readOnly />
      </label>
    </div>
  ),
  price: () => (
    <ul className="space-y-2 text-ink">
      {[
        ["En una tarjeta de plan", 120000],
        ["En una tabla o en la compra", 1250000],
      ].map(([label, value]) => (
        <li key={label} className="flex items-baseline justify-between gap-4">
          <span className="text-sm text-slate">{label}</span>
          <span className="font-display text-xl font-extrabold tabular-nums">{cop(Number(value))}</span>
        </li>
      ))}
    </ul>
  ),
  tabs: () => (
    <div className="underline-tabs" role="tablist" aria-label="Ejemplo">
      {["Qué hace", "Precio", "Guía"].map((label, index) => (
        <span key={label} role="tab" aria-selected={index === 0} aria-current={index === 0 ? "page" : undefined} className="underline-tab">
          {label}
        </span>
      ))}
    </div>
  ),
  "option-row": () => (
    <ul className="flex gap-6 overflow-x-auto">
      {["Exportar", "Duplicar", "Archivar", "Compartir", "Imprimir", "Mover"].map((label) => (
        <li key={label} className="flex-none">
          <button type="button" className="link-text whitespace-nowrap">
            {label}
          </button>
        </li>
      ))}
    </ul>
  ),
  choice: () => <ChoiceSample />,
  "which-piece": () => <WhichPiece />,
  grids: () => <GridsExample />,
  "shell-menu": () => <ShellExample mode="menu" />,
  "shell-app": () => <ShellExample mode="app" />,
  "chat-authors": () => <AuthorsExample />,
  "composer-states": () => <ComposerExample />,
  "chat-thread": () => <ChatExample />,
  "chat-document": () => <DocumentsExample />,
  "launcher-groups": () => <LauncherExample />,
  "state-and-service": () => <ServiceExample />,
  "client-brand-demo": () => <BrandExample />,
  "notice-strip": () => <NoticeStripExample />,
  "leave-unsaved": () => <LeaveExample />,
  "quick-views": () => <QuickViewsExample />,
  "list-header": () => <ListHeaderExample />,
  "sketch-build-and-summarize": () => <BuildSample />,
  "sketch-value-choice": () => <ChoiceSample />,
  "sketch-term-timeline": () => <TimelineSample />,
  "sketch-sibling-swipe": () => <SwipeSample />,
  "sketch-action-hierarchy": () => <ActionSample />,
  "area-bar": () => (
    <nav aria-label="Áreas (muestra)" className="rounded-xl border border-ink/20 bg-paper">
      <ul className="grid grid-cols-5">
        {AREAS.map((area, index) => (
          <li key={area.key} className="relative flex h-[3.75rem] flex-col items-center justify-center gap-1 text-[11px] font-bold leading-none text-ink-700">
            {index === 0 && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-action" />}
            <Icon name={area.icon} className="h-5 w-5" />
            <span className={index === 0 ? "text-action" : ""}>{area.label}</span>
          </li>
        ))}
      </ul>
    </nav>
  ),
  "product-card": () => {
    const product = PRODUCTS[0];
    return (
      <div className="overflow-hidden rounded-3xl border border-line bg-paper">
        <div className="flex items-center gap-4 bg-night-800 p-5">
          <Image src={product.logo} alt={`Logo de ${product.label}`} width={64} height={64} className="h-16 w-16 rounded-2xl" />
          <div>
            <p className="brand-name text-2xl leading-none text-white">{product.label}</p>
            <p className="mt-1.5 text-xs font-bold text-human">by Inflinds</p>
          </div>
        </div>
        <div className="p-5">
          <p className="text-sm font-bold text-ink">{product.tagline}</p>
          <a href="#product-card" className="link-sales mt-4 text-sm">
            Ir a {product.host} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    );
  },
  rings: () => (
    <div className="relative min-h-64 overflow-hidden rounded-2xl bg-night text-white">
      <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
      <HeroRings className="-bottom-24 -left-24 h-72 w-72" />
      <div className="relative p-6">
        <Eyebrow tone="dark">Portada</Eyebrow>
        <p className="mt-3 max-w-sm font-display text-2xl font-extrabold leading-tight">
          Diseñamos <span className="text-human">productos digitales</span>
        </p>
      </div>
    </div>
  ),
};

export const EXAMPLE_IDS = [...new Set([...Object.keys(registry), ...patternsFile.patterns.map((pattern) => `sketch-${pattern.id}`)])];

export function renderExample(id: string): ReactNode {
  if (registry[id]) return registry[id]();
  return id.startsWith("sketch-") ? <Sketch id={id.slice(7)} /> : null;
}
