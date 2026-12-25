const OWN_SCREENS = ["/login", "/account", "/design-system", "/apps/time-billing", "/apps/accounts-receivable", "/auth"];

export const BUILD_EVENT = "composer:build";

export function composerAllowed(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return !OWN_SCREENS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
