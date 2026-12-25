"use client";

import { BUILD_EVENT } from "@/lib/composer-presence";

const ENTRIES = [
  { key: "custom", label: "Armar pieza por pieza", preset: { plan: "custom" }, className: "btn-ink" },
  { key: "bundle", label: "Partir de un nivel", preset: { plan: "base" }, className: "link-text" },
  { key: "adjusted", label: "Ajustar cantidades de un nivel", preset: { plan: "grow", quantities: { social: 12 } }, className: "link-text" },
];

export default function BuilderEntries() {
  return (
    <div className="mt-6 flex flex-col items-start gap-x-6 gap-y-2 sm:flex-row sm:flex-wrap sm:items-center">
      {ENTRIES.map((entry) => (
        <button
          key={entry.key}
          type="button"
          className={entry.className}
          onClick={() => window.dispatchEvent(new CustomEvent(BUILD_EVENT, { detail: entry.preset }))}
        >
          {entry.label}
        </button>
      ))}
    </div>
  );
}
