type Widget = {
  render(host: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
};

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const ACTION = "chat_start";
const PATIENCE_MS = 20000;

let loading: Promise<Widget | null> | null = null;

function widget(): Widget | null {
  return (window as unknown as { turnstile?: Widget }).turnstile ?? null;
}

function load(): Promise<Widget | null> {
  if (widget()) return Promise.resolve(widget());
  if (!loading) {
    loading = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => resolve(widget());
      script.onerror = () => {
        loading = null;
        script.remove();
        resolve(null);
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

export async function solveChallenge(siteKey: string, host: HTMLElement): Promise<string | null> {
  const api = await load();
  if (!api) return null;
  return new Promise((resolve) => {
    let id = "";
    const finish = (token: string | null) => {
      window.clearTimeout(timer);
      host.hidden = true;
      if (id) api.remove(id);
      resolve(token);
    };
    const timer = window.setTimeout(() => finish(null), PATIENCE_MS);
    host.hidden = false;
    id = api.render(host, {
      sitekey: siteKey,
      action: ACTION,
      appearance: "interaction-only",
      callback: (token: string) => finish(token),
      "error-callback": () => finish(null),
    });
  });
}
