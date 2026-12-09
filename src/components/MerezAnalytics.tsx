"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { hasConsent } from "@/lib/consent";
import { captureAttribution } from "@/lib/lead";

export default function MerezAnalytics() {
  const pathname = usePathname();
  const isFirst = useRef(true);

  useEffect(() => {
    captureAttribution();
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    if (hasConsent()) window.Merez?.track();
  }, [pathname]);

  return null;
}
