"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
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

export interface Frame {
  desk: boolean;
  wide: boolean;
  list: boolean;
  right: "column" | "overlay" | "off";
  talking: boolean;
  aside: string | null;
  place: string;
  pin: { on: boolean; toggle: () => void } | null;
  setSplit: (open: boolean) => void;
  setAside: (title: string | null) => void;
  setTalking: (talking: boolean) => void;
  bringList: () => void;
  openRight: () => void;
  closeRight: () => void;
  peek: { on: boolean; show: () => void; hide: () => void; close: () => void };
}

const nothing = () => {};

export const FrameContext = createContext<Frame>({ desk: false, wide: false, list: true, right: "off", talking: false, aside: null, place: "", pin: null, setSplit: nothing, setAside: nothing, setTalking: nothing, bringList: nothing, openRight: nothing, closeRight: nothing, peek: { on: false, show: nothing, hide: nothing, close: nothing } });

export const useFrame = () => useContext(FrameContext);

export function useWide(): boolean {
  return useFrame().wide;
}

interface Head {
  reopen: string | null;
  claim: () => () => void;
}

const HeadContext = createContext<Head>({ reopen: null, claim: () => nothing });

export function RecordHead({ title, children }: { title: string; children?: ReactNode }) {
  const frame = useFrame();
  const { reopen, claim } = useContext(HeadContext);
  useLayoutEffect(() => claim(), [claim]);
  return (
    <div className="record-head">
      <h2 className="record">{title}</h2>
      {reopen ? (
        <button type="button" className="soft to-right" aria-expanded={false} onClick={frame.openRight}>
          {reopen}
        </button>
      ) : null}
      {children}
    </div>
  );
}

export function Split({ open, list, detail, empty }: { open: boolean; list: ReactNode; detail: ReactNode; empty?: string }) {
  const frame = useFrame();
  const { setSplit } = frame;
  useEffect(() => {
    setSplit(open);
    return () => setSplit(false);
  }, [open, setSplit]);
  const reopen = frame.desk && open && frame.right === "off" ? (frame.talking ? "Ver ficha" : frame.aside) : null;
  const [heads, setHeads] = useState(0);
  const claim = useCallback(() => {
    setHeads((value) => value + 1);
    return () => setHeads((value) => value - 1);
  }, []);
  return (
    <HeadContext.Provider value={{ reopen, claim }}>
    <div className={open ? "split open" : "split"}>
      <div
        className="split-list"
        id="split-list"
        onMouseEnter={frame.peek.on ? frame.peek.show : undefined}
        onMouseLeave={frame.peek.on ? frame.peek.hide : undefined}
        onFocus={frame.peek.on ? frame.peek.show : undefined}
        onKeyDown={(event) => {
          if (frame.peek.on && event.key === "Escape") frame.peek.close();
        }}
        onClick={(event) => {
          if (frame.peek.on && (event.target as HTMLElement).closest(".row-link")) frame.peek.close();
        }}
      >
        {frame.peek.on ? (
          <button type="button" className="icon-btn peek-close" aria-label="Cerrar lista" onClick={frame.peek.close}>
            <Icon name="close" />
          </button>
        ) : null}
        {list}
      </div>
      <div className="split-detail">
        {heads === 0 && reopen ? (
          <div className="record-head">
            <button type="button" className="soft to-right" aria-expanded={false} onClick={frame.openRight}>
              {reopen}
            </button>
          </div>
        ) : null}
        {detail ?? (empty ? <p className="mute split-empty">{empty}</p> : null)}
      </div>
    </div>
    </HeadContext.Provider>
  );
}

export function Aside({ title, children }: { title: string; children: ReactNode }) {
  const frame = useFrame();
  const { setAside } = frame;
  useEffect(() => {
    setAside(title);
    return () => setAside(null);
  }, [title, setAside]);
  return (
    <section className="related">
      <div className="aside-head">
        <h3>{title}</h3>
        {frame.desk ? (
          <button type="button" className="icon-btn" aria-label={`Cerrar ${title.toLowerCase()}`} onClick={frame.closeRight}>
            <Icon name="close" />
          </button>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function Back({ label, onClick }: { label: string; onClick: () => void }) {
  const frame = useFrame();
  return (
    <button type="button" className="back split-back" onClick={frame.desk && frame.talking ? frame.closeRight : frame.desk && !frame.list && frame.right !== "off" ? frame.bringList : onClick}>
      <Icon name="back" className="to-back" />
      <Icon name="close" className="to-close" />
      <span>{label}</span>
    </button>
  );
}
