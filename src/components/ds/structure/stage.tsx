"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export function sideWidth(width: number) {
  return Math.min(Math.max(Math.round(width * 0.25), 256), 380);
}

export function blockLayout(width: number, left: boolean, right: boolean) {
  const count = Number(left) + Number(right);
  const centre = (blocks: number, side: number) => width - 64 - blocks * side - 8 * (blocks + 1) - 12;
  let side = sideWidth(width);
  let over = false;
  let blocks = count;
  if (count === 2 && centre(2, side) < 600) side = 256;
  if (count === 2 && centre(2, side) < 600) {
    over = true;
    blocks = 1;
    side = sideWidth(width);
  }
  return { side, over, centre: centre(blocks, side) };
}

export function showsList(width: number, pin: boolean, right: boolean) {
  return pin || !right || width - 64 - 2 * sideWidth(width) - 36 >= 600;
}

export function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export function Stage({ width, height, available, children }: { width: number; height: number; available: number; children: ReactNode }) {
  const scale = available ? Math.min(1, available / width) : 1;
  return (
    <div className="relative mx-auto overflow-hidden rounded-2xl" style={{ height: height * scale, width: width * scale }}>
      <div className="ds-stage absolute left-0 top-0" style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left", "--measure": `${Math.round(Math.max(14, 11 / scale))}px` } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

export function Segment<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-xl bg-paper-soft p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 min-w-11 rounded-lg px-3 text-sm font-bold ${value === option.value ? "bg-action text-on-action" : "text-ink hover:underline"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex min-h-11 items-center gap-2 text-sm font-bold text-ink">
      <span aria-hidden="true" className={`relative h-6 w-10 rounded-full ${on ? "bg-action" : "bg-slate"}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-paper ${on ? "left-5" : "left-1"}`} />
      </span>
      {label}
    </button>
  );
}

const PLACES = {
  top: "left-1/2 top-1 -translate-x-1/2",
  rail: "bottom-1 left-1",
  foot: "bottom-1 left-1/2 -translate-x-1/2",
  end: "right-0 top-1/2 -translate-y-1/2",
};

export function Measure({ children, place = "top" }: { children: ReactNode; place?: keyof typeof PLACES }) {
  return (
    <span aria-hidden="true" data-tag="" className={`pointer-events-none absolute z-30 whitespace-nowrap rounded-md bg-action px-1.5 font-mono font-bold leading-snug text-on-action ${PLACES[place]}`} style={{ fontSize: "var(--measure, 14px)" }}>
      {children}
    </span>
  );
}
