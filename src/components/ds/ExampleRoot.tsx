"use client";

import { useEffect, useRef, type ReactNode } from "react";

export default function ExampleRoot({ id, children }: { id: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (node) node.dataset.theme = new URLSearchParams(window.location.search).get("theme") === "dark" ? "dark" : "light";
  }, []);

  useEffect(() => {
    const node = root.current;
    if (!node || window.parent === window) return;
    const post = () => window.parent.postMessage({ ds: id, height: Math.ceil(node.getBoundingClientRect().height) + 2 }, window.location.origin);
    const observer = new ResizeObserver(post);
    observer.observe(node);
    post();
    return () => observer.disconnect();
  }, [id]);

  return (
    <div ref={root} data-ds-example data-theme="light" className="ds-app bg-surface p-4 text-ink">
      {children}
    </div>
  );
}
