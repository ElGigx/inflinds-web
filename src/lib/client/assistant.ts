export interface Assistant {
  name: string;
  voice: boolean;
  balance: number;
  topup: string | null;
}

export type AssistantMode = "off" | "talk" | "empty";

export interface Document {
  id: number;
  title: string;
  kind: string;
}

export interface Proposal {
  id: number;
  title: string;
  summary: string;
  status: "pending" | "applied" | "dismissed";
}

export interface Turn {
  reply: string;
  conversation: string | null;
  balance: number | null;
  transcript: string;
  seconds: number | null;
  documents: Document[];
  proposals: Proposal[];
}

const NAME = "Merez";

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const words = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
const id = (value: unknown): number | null => (typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null);
const amount = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(record) : []);

export function readAssistant(value: unknown): Assistant | null {
  const data = record(value);
  const balance = amount(data.balance);
  if (data.available !== true || balance === null) return null;
  const name = words(data.name);
  const topup = words(data.topup_url);
  return { name: name === "" || /castor/i.test(name) ? NAME : name, voice: data.voice === true, balance, topup: /^https:\/\/[^\s@]+$/.test(topup) ? topup : null };
}

export function assistantMode(assistant: Assistant | null): AssistantMode {
  if (!assistant) return "off";
  return assistant.balance > 0 ? "talk" : "empty";
}

export function readTurn(value: unknown): Turn | null {
  const data = record(value);
  const reply = words(data.reply);
  if (reply === "") return null;
  return {
    reply,
    conversation: words(data.conversation_id) || null,
    balance: amount(data.balance),
    transcript: words(data.transcript),
    seconds: amount(record(data.voice).seconds),
    documents: list(data.documents).flatMap((row) => {
      const key = id(row.id);
      return key && words(row.title) ? [{ id: key, title: words(row.title), kind: words(row.kind) }] : [];
    }),
    proposals: list(data.proposals).flatMap((row) => {
      const key = id(row.id);
      const status = row.status === "applied" || row.status === "dismissed" ? row.status : "pending";
      return key && words(row.title) ? [{ id: key, title: words(row.title), summary: words(row.summary), status }] : [];
    }),
  };
}

export function assistantError(status: number, data: Record<string, unknown>): string {
  if (status === 402 || data.code === "no_credits") return "Se acabó el saldo. Recarga para seguir hablando.";
  if (data.code === "speech_daily_cap") return "Llegaste al límite de notas de voz de hoy. Escribe tu mensaje.";
  if (data.code === "empty_transcript") return "No se entendió la nota de voz. Inténtalo de nuevo, más cerca del micrófono.";
  if (data.code === "too_long" || data.code === "upload_refused") return "No pudimos recibir esa nota de voz. Graba una más corta.";
  if (status === 409) return "Esa nota ya se está procesando.";
  if (status === 429) return "Demasiados intentos. Espera un momento.";
  if (status === 503) return "El asistente no está disponible ahora. Inténtalo en un momento.";
  return status === 0 ? "No pudimos conectar. Revisa tu conexión." : "No pudimos responderte. Inténtalo de nuevo.";
}

export function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
