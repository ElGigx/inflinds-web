const HEADING_FONT = "900 44px Raleway";
const WAIT_MS = 1500;

export function awaitHeadingFont() {
  let settled = false;
  const settle = () => {
    settled = true;
  };
  const timeout = window.setTimeout(settle, WAIT_MS);
  document.fonts.load(HEADING_FONT).then(settle, settle);
  return { ready: () => settled, cancel: () => window.clearTimeout(timeout) };
}
