export function keyboardInset(layout: number, height: number, offsetTop: number): { top: number; bottom: number } {
  const top = Math.max(0, Math.round(offsetTop));
  return { top, bottom: Math.max(0, Math.round(layout - height - top)) };
}
