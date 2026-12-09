"use client";

import { useEffect, useRef } from "react";

export default function HeroRings({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = host.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle("rings-paused", !entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={host} aria-hidden="true" className={`rings ${className}`}>
      <svg viewBox="0 0 400 400" fill="none" className="rings-breathe h-full w-full">
        <circle cx="200" cy="200" r="64" stroke="var(--color-human)" strokeWidth="2" strokeOpacity="0.5" />
        <circle cx="200" cy="200" r="116" stroke="var(--color-human)" strokeWidth="2" strokeOpacity="0.35" />
        <circle cx="200" cy="200" r="168" stroke="var(--color-human)" strokeWidth="2" strokeOpacity="0.22" />
      </svg>
    </div>
  );
}
