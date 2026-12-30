"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { money } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { refusalText } from "@/lib/client/work-parts";
import { actionError, Icon, Problem, type PanelAccess } from "./parts";

export function failureLine(access: PanelAccess, failure: unknown): string {
  const text = actionError(access, failure);
  return failure instanceof ApiError ? refusalText(failure.status, text) : text;
}

export function Failed({ error, retry }: { error: ApiError; retry: () => void }) {
  return <Problem message={refusalText(error.status, error.message)} retry={error.status === 403 || error.status === 404 ? undefined : retry} />;
}

export function amount(value: number | string | null | undefined): string {
  return money(Number(value ?? 0));
}

export function useSettled(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), 300);
    return () => window.clearTimeout(timer);
  }, [value]);
  return settled;
}

export function useWide(): [(node: HTMLElement | null) => void, boolean] {
  const [wide, setWide] = useState(false);
  const watch = useRef<ResizeObserver | null>(null);
  const measure = useCallback((node: HTMLElement | null) => {
    watch.current?.disconnect();
    if (!node) return;
    watch.current = new ResizeObserver(() => setWide(getComputedStyle(node).gridTemplateColumns.split(" ").length > 1));
    watch.current.observe(node);
  }, []);
  return [measure, wide];
}

export function Split({ open, list, detail, empty, measure }: { open: boolean; list: ReactNode; detail: ReactNode; empty?: string; measure?: (node: HTMLElement | null) => void }) {
  return (
    <div ref={measure} className={open ? "split open" : "split"}>
      <div className="split-list">{list}</div>
      <div className="split-detail">{detail ?? (empty ? <p className="mute split-empty">{empty}</p> : null)}</div>
    </div>
  );
}

export function Back({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="back split-back" onClick={onClick}>
      <Icon name="back" className="to-back" />
      <Icon name="close" className="to-close" />
      <span>{label}</span>
    </button>
  );
}
