"use client";

import { usePathname } from "next/navigation";
import ConsentBanner from "@/components/ConsentBanner";
import { composerAllowed } from "@/lib/composer-presence";

export default function ConsentSlot() {
  return composerAllowed(usePathname()) ? null : <ConsentBanner />;
}
