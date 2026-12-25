"use client";

import PanelTabs from "@/components/PanelTabs";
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
      <PanelTabs
        label="Secciones de la página"
        tabs={tabs}
        active={current}
        onPick={(key) => {
          setCurrent(key);
          window.history.replaceState(null, "", `#${key}`);
        }}
        idPrefix="tab"
        panelId={(key) => `panel-${key}`}
      />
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
