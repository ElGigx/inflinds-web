"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PanelTheme } from "@/lib/client/brand";
import { Icon } from "./parts";

export interface RailGroup {
  key: string;
  label: string;
  icon: Parameters<typeof Icon>[0]["name"];
  items: { key: string; label: string; icon: Parameters<typeof Icon>[0]["name"]; current: boolean; run: () => void }[];
}

const GRACE = 180;

export function RailHead({ theme, open, onToggle }: { theme: PanelTheme; open: boolean; onToggle: () => void }) {
  const label = open ? "Contraer menú" : "Expandir menú";
  const [broken, setBroken] = useState("");
  const logo = theme.logo === broken ? null : theme.logo;
  return (
    <div className="rail-head">
      {open ? (
        <span className={theme.wordmark ? "rail-brand" : "rail-brand own"}>
          {logo ? <img key={logo} className={theme.wordmark ? "iso" : undefined} src={logo} alt={theme.wordmark ? "" : theme.name} onError={() => setBroken(logo)} /> : null}
          {theme.wordmark || !logo ? <span className="clip">{theme.name}</span> : null}
        </span>
      ) : null}
      <button type="button" className="rail-toggle" aria-expanded={open} aria-label={label} title={label} onClick={onToggle}>
        {open ? null : <span className="rail-mark">{theme.wordmark && theme.logo ? <img src={theme.logo} alt="" /> : theme.name.trim().charAt(0).toUpperCase()}</span>}
        <span className="rail-panel">
          <Icon name="panel" />
        </span>
      </button>
    </div>
  );
}

export function Fly({ id, label, icon, current, saved, children }: { id: string; label: string; icon: ReactNode; current?: boolean; saved?: { show: () => void; hide: () => void; close: () => void } | null; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const skip = useRef(false);
  const stay = () => window.clearTimeout(timer.current);
  const show = () => {
    stay();
    setOpen(true);
  };
  const close = () => {
    stay();
    setOpen(false);
  };
  const dismiss = () => setOpen(false);
  const leave = () => {
    stay();
    timer.current = window.setTimeout(() => setOpen(false), GRACE);
  };
  const back = () => {
    close();
    skip.current = true;
    trigger.current?.focus();
    skip.current = false;
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div
      ref={root}
      className="fly"
      onMouseEnter={saved ? saved.show : show}
      onMouseLeave={() => {
        saved?.hide();
        leave();
      }}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node | null)) leave();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        saved?.close();
        if (open) back();
      }}
    >
      <button
        ref={trigger}
        type="button"
        data-group={id}
        aria-current={current ? "true" : undefined}
        aria-expanded={open}
        onFocus={() => {
          if (skip.current) return;
          if (saved) saved.show();
          else show();
        }}
        onClick={() => {
          saved?.close();
          show();
        }}
      >
        <span className="nav-icon">{icon}</span>
        <span className="nav-label">{label}</span>
      </button>
      {open ? (
        <div className="fly-panel" role="group" aria-label={label}>
          <div className="fly-head">
            <h2>{label}</h2>
            <button type="button" className="icon-btn" aria-label="Cerrar" onClick={back}>
              <Icon name="close" />
            </button>
          </div>
          {children(dismiss)}
        </div>
      ) : null}
    </div>
  );
}
