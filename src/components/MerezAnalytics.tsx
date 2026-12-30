"use client";

import { foreignHost } from "@/lib/client/brand-inflinds";
import { ACCOUNT_HOME } from "@/lib/merez";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { hasConsent } from "@/lib/consent";
import { captureAttribution } from "@/lib/lead";
import { isPrivatePath } from "@/lib/private-path";

export default function MerezAnalytics() {
  const pathname = usePathname();
  const isFirst = useRef(true);

  useEffect(() => {
    if (foreignHost(ACCOUNT_HOME) || isPrivatePath(pathname) || pathname.startsWith("/design-system/examples/")) return;
    captureAttribution();
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    if (hasConsent()) window.Merez?.track();
  }, [pathname]);

  return null;
}
