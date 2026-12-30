"use client";

import { useEffect, useRef, useState } from "react";

export default function ExampleFrame({ id, title, height = 240 }: { id: string; title: string; height?: number }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [view, setView] = useState<"desktop" | "phone">("desktop");
  const [size, setSize] = useState(height);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow) return;
      const data = event.data as { ds?: string; height?: number };
      if (data && data.ds === id && typeof data.height === "number") setSize(Math.min(Math.max(data.height, 80), height >= 900 ? 1600 : 900));
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id, height]);

  const button = (active: boolean) =>
    `min-h-9 rounded-lg px-3 text-xs font-bold ${active ? "bg-action text-on-action" : "text-slate hover:text-ink hover:underline"}`;

  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-line">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper-soft px-3 py-2">
        <span className="font-mono text-[11px] uppercase text-slate">{title}</span>
        <span className="flex flex-wrap gap-1">
          <span role="group" aria-label="Tema del ejemplo" className="flex">
            <button type="button" className={button(theme === "light")} aria-pressed={theme === "light"} onClick={() => setTheme("light")}>
              Claro
            </button>
            <button type="button" className={button(theme === "dark")} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
              Oscuro
            </button>
          </span>
          <span role="group" aria-label="Vista del ejemplo" className="flex">
            <button type="button" className={button(view === "desktop")} aria-pressed={view === "desktop"} onClick={() => setView("desktop")}>
              Escritorio
            </button>
            <button type="button" className={button(view === "phone")} aria-pressed={view === "phone"} onClick={() => setView("phone")}>
              Teléfono
            </button>
          </span>
        </span>
      </figcaption>
      <div className="flex justify-center bg-surface p-3">
        <iframe
          ref={frame}
          title={title}
          loading="lazy"
          src={`/design-system/examples/${id}/?theme=${theme}`}
          style={{ height: size, width: view === "phone" ? 375 : "100%", maxWidth: "100%" }}
          className="rounded-lg border border-line bg-surface"
        />
      </div>
    </figure>
  );
}
