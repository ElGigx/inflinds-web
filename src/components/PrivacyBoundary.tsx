"use client";

import { useEffect } from "react";
import { crossesPrivacy } from "@/lib/private-path";

export default function PrivacyBoundary() {
  useEffect(() => {
    const leave = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download") || (link.target !== "" && link.target !== "_self")) return;
      if (!crossesPrivacy(window.location.href, link.href)) return;
      event.preventDefault();
      window.location.assign(link.href);
    };
    window.addEventListener("click", leave, true);
    return () => window.removeEventListener("click", leave, true);
  }, []);

  return null;
}
