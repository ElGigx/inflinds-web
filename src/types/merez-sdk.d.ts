// Tipos del SDK de navegador de Merez (merez.js), cargado desde cdn.merez.co.
// Solo lo que inflinds-web consume de `window.Merez`; el contrato completo vive en
// el repo merez-js.

interface MerezLeadFields {
  type?: "contact" | "quote" | "maintenance" | "newsletter" | "email" | "order" | "whatsapp";
  name?: string;
  company?: string | null;
  email?: string;
  phone?: string;
  [extra: string]: unknown;
}

interface MerezSdk {
  /** Fija la clave de ingest y la base de la API; mide la primera vista. */
  init(cfg: {
    key: string;
    api?: string;
    chat?: { partner?: string; title?: string; greeting?: string; policyUrl?: string; policyVersion?: string };
  }): void;
  /** Latido de la vista actual. No reintenta. */
  track(): void;
  /** Envía un lead. Devuelve la respuesta del backend (200 al crear). */
  lead(fields?: MerezLeadFields): Promise<Response>;
  mountPortal?(target: string | HTMLElement, cfg: { partner: string; api?: string; accountHome?: string; returnQuery?: string }): void;
}

interface Window {
  Merez?: MerezSdk;
  fbq?: (command: "track" | "trackCustom" | "init", name: string, params?: Record<string, unknown>) => void;
}
