"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { attachComposer, composerShell, type ComposerHandle } from "@/composer";
import { BUILD_EVENT, composerAllowed } from "@/lib/composer-presence";
import { SHELL_OPTIONS, composerConfig } from "@/lib/composer-config";

const SHELL = { __html: composerShell(SHELL_OPTIONS) };

export default function ComposerDock() {
  const pathname = usePathname();
  const active = composerAllowed(pathname);
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const handle = useRef<ComposerHandle | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const host = document.getElementById("composer-view");
    if (!active || !root || !host) return;
    const composer = attachComposer(
      root,
      host,
      composerConfig((href, replace) => (replace ? router.replace(href) : router.push(href))),
    );
    handle.current = composer;
    const leave = (event: MouseEvent) => {
      const target = event.target as Element;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link || root.contains(target) || host.contains(target)) return;
      const viewing = !!(window.history.state as { mzbView?: boolean } | null)?.mzbView;
      composer.closeView(false);
      const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !link.target;
      if (viewing && plain && link.origin === window.location.origin) {
        event.preventDefault();
        router.replace(`${link.pathname}${link.search}${link.hash}`);
      }
    };
    const build = (event: Event) => composer.build((event as CustomEvent).detail);
    document.addEventListener("click", leave, true);
    window.addEventListener(BUILD_EVENT, build);
    return () => {
      document.removeEventListener("click", leave, true);
      window.removeEventListener(BUILD_EVENT, build);
      handle.current = null;
      composer.destroy();
    };
  }, [active, router]);

  useEffect(() => {
    handle.current?.closeView(false);
  }, [pathname]);

  if (!active) return null;

  return <div ref={rootRef} className="mzb" suppressHydrationWarning dangerouslySetInnerHTML={SHELL} />;
}
