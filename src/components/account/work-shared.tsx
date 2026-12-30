"use client";

import { useEffect, useState, type ReactNode } from "react";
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

export function Split({ open, list, detail, empty }: { open: boolean; list: ReactNode; detail: ReactNode; empty: string }) {
  return (
    <div className={open ? "split open" : "split"}>
      <div className="split-list">{list}</div>
      <div className="split-detail">{open ? detail : <p className="mute split-empty">{empty}</p>}</div>
    </div>
  );
}

export function Back({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="back split-back" onClick={onClick}>
      <Icon name="back" />
      {label}
    </button>
  );
}

export function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <search className="list-search">
      <Icon name="search" />
      <input type="search" aria-label={label} placeholder={label} autoComplete="off" enterKeyHint="search" value={value} onChange={(event) => onChange(event.target.value)} />
    </search>
  );
}
