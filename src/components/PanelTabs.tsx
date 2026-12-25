"use client";

import type { KeyboardEvent } from "react";

export default function PanelTabs({
  label,
  tabs,
  active,
  onPick,
  idPrefix,
  panelId,
  className = "",
}: {
  label: string;
  tabs: { key: string; label: string }[];
  active: string;
  onPick: (key: string) => void;
  idPrefix?: string;
  panelId?: (key: string) => string;
  className?: string;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const at = tabs.findIndex((tab) => tab.key === active);
    const next =
      event.key === "ArrowRight"
        ? (at + 1) % tabs.length
        : event.key === "ArrowLeft"
          ? (at - 1 + tabs.length) % tabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? tabs.length - 1
              : -1;
    if (next < 0) return;
    event.preventDefault();
    onPick(tabs[next].key);
    const button = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
    button?.focus();
    button?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  return (
    <div role="tablist" aria-label={label} className={`underline-tabs ${className}`} onKeyDown={onKeyDown}>
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          id={idPrefix ? `${idPrefix}-${tab.key}` : undefined}
          aria-selected={tab.key === active}
          aria-controls={panelId?.(tab.key)}
          tabIndex={tab.key === active ? 0 : -1}
          className="underline-tab"
          onClick={() => onPick(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
