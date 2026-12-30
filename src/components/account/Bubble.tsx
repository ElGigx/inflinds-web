"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

const FOLD_PX = 220;

export default function Bubble({ className, id, note, children }: { className: string; id: number; note: ReactNode; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => {
    const node = body.current;
    if (!node) return;
    const measure = () => setLong(node.scrollHeight > FOLD_PX + 48);
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    measure();
    return () => watch.disconnect();
  }, []);

  return (
    <li className={className} data-message={id}>
      <div ref={body} id={`message-${id}`} className={long && !open ? "said-text folded" : "said-text"}>
        {children}
      </div>
      {long ? (
        <button type="button" className="link unfold" aria-expanded={open} aria-controls={`message-${id}`} onClick={() => setOpen(!open)}>
          {open ? "Ver menos" : "Ver todo"}
        </button>
      ) : null}
      <span>{note}</span>
    </li>
  );
}
