const PRIVATE = /^\/(login|account|auth\/google\/done)(\/|$)/;

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE.test(pathname);
}

export function crossesPrivacy(current: string, target: string): boolean {
  const from = new URL(current);
  const to = new URL(target, from);
  return from.origin === to.origin && isPrivatePath(from.pathname) !== isPrivatePath(to.pathname);
}
