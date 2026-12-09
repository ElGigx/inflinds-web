"use client";

import { useEffect, useState, type ReactNode } from "react";

export type DsTab = { key: string; label: string; content: ReactNode };

export default function DsTabs({ tabs }: { tabs: DsTab[] }) {
  const [current, setCurrent] = useState(tabs[0]?.key ?? "");

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.replace("#", "");
      const direct = tabs.find((tab) => tab.key === hash);
      if (direct) {
        setCurrent(direct.key);
        return;
      }
      if (hash) {
        const holder = document.getElementById(hash)?.closest<HTMLElement>("[data-tab]");
        if (holder?.dataset.tab) setCurrent(holder.dataset.tab);
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [tabs]);

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash && !tabs.some((tab) => tab.key === hash)) {
      window.setTimeout(() => document.getElementById(hash)?.scrollIntoView(), 30);
    }
  }, [current, tabs]);

  if (tabs.length === 0) return null;

  return (
    <div>
      <div role="tablist" aria-label="Secciones de la página" className="underline-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            id={`tab-${tab.key}`}
            type="button"
            aria-selected={current === tab.key}
            aria-controls={`panel-${tab.key}`}
            aria-current={current === tab.key ? "page" : undefined}
            className="underline-tab"
            onClick={() => {
              setCurrent(tab.key);
              window.history.replaceState(null, "", `#${tab.key}`);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.key}
          role="tabpanel"
          id={`panel-${tab.key}`}
          data-tab={tab.key}
          aria-labelledby={`tab-${tab.key}`}
          hidden={current !== tab.key}
          className="pt-6"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
