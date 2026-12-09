"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export default function ExampleRoot({ id, children }: { id: string; children: ReactNode }) {
  const [theme, setTheme] = useState("light");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(new URLSearchParams(window.location.search).get("theme") === "dark" ? "dark" : "light");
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
    <div ref={root} data-ds-example data-theme={theme} className="ds-app bg-surface p-4 text-ink">
      {children}
    </div>
  );
}
