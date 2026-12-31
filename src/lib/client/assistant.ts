export interface Assistant {
  name: string;
  voice: boolean;
  balance: number;
  has: boolean;
  recharge: boolean;
  topup: string | null;
  change: number;
  dictation?: number;
}

export type AssistantMode = "off" | "talk" | "empty";

export interface Document {
  id: number;
  title: string;
  kind: string;
  key?: string;
  status?: string;
  state?: string;
  date?: string;
  customer?: string;
  total?: number;
  person?: string;
  course?: string;
  expires?: string;
}

export interface Proposal {
  id: number;
  title: string;
  summary: string;
  status: "pending" | "applied" | "dismissed" | "unconfirmed";
  credits?: number;
}

export interface Turn {
  reply: string;
  conversation: string | null;
  balance: number | null;
  has: boolean | null;
  transcript: string;
  seconds: number | null;
  documents: Document[];
  proposals: Proposal[];
  options: string[];
}

export interface History {
  conversation: string | null;
  messages: { mine: boolean; text: string; seconds: number | null; documents?: Turn["documents"]; proposals?: Proposal[]; options?: string[] }[];
  proposals: Proposal[];
}

const NAME = "Merez";
const STATES: Record<string, string> = { draft: "Borrador", confirmed: "Confirmada", sent: "Enviada", accepted: "Aceptada", rejected: "Rechazada", valid: "Vigente", expired: "Vencido" };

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
  const has = typeof data.has_balance === "boolean" ? data.has_balance : balance > 0;
  const dictation = amount(record(data.voice_dictation).credits_per_minute) ?? 0;
  return { ...(dictation > 0 ? { dictation } : {}), name: name === "" || /castor/i.test(name) ? NAME : name, voice: data.voice === true, balance, has, recharge: data.recharge_in_panel === true, topup: /^https:\/\/[^\s@]+$/.test(topup) ? topup : null, change: amount(data.change_credits) ?? 0 };
}

export const dictationNote = (credits: number): string => `Dictar gasta ${credits} ${credits === 1 ? "crédito" : "créditos"} por minuto.`;

export function assistantMode(assistant: Assistant | null): AssistantMode {
  if (!assistant) return "off";
  return assistant.has ? "talk" : "empty";
}

export function readTurn(value: unknown): Turn | null {
  const data = record(value);
  const reply = words(data.reply);
  if (reply === "") return null;
  return {
    reply,
    conversation: words(data.conversation_id) || null,
    balance: amount(data.balance),
    has: typeof data.has_balance === "boolean" ? data.has_balance : null,
    transcript: words(data.transcript),
    seconds: amount(record(data.voice).seconds),
    documents: documentsOf(data.documents),
    proposals: proposalsOf(data.proposals),
    options: optionsOf(data.options),
  };
}

function documentsOf(value: unknown): Turn["documents"] {
  return list(value).flatMap((row) => {
    const key = id(row.id);
    if (!key || !words(row.title)) return [];
    const opens = words(row.key);
    const status = STATES[words(row.status)];
    const date = words(row.date);
    const total = amount(row.total);
    const said = Object.fromEntries(["customer", "person", "course", "expires"].flatMap((name) => (words(row[name]) ? [[name, words(row[name])]] : [])));
    return [{ id: key, title: words(row.title), kind: words(row.type) || words(row.kind), ...(status ? { status, state: words(row.status) } : {}), ...(date ? { date } : {}), ...said, ...(total !== null ? { total } : {}), ...(/^[a-z]+-\d+-[a-f0-9]{32}$/.test(opens) ? { key: opens } : {}) }];
  });
}

const optionsOf = (value: unknown): string[] => (Array.isArray(value) ? value : []).map(words).filter(Boolean).slice(0, 4);

function proposalsOf(value: unknown): Proposal[] {
  return list(value).flatMap((row) => {
    const key = id(row.id);
    const status = row.status === "applied" || row.status === "dismissed" ? row.status : "pending";
    const credits = amount(row.credits);
    return key && words(row.title) ? [{ id: key, title: words(row.title), summary: words(row.summary), status, ...(credits ? { credits } : {}) }] : [];
  });
}

export function readProposal(value: unknown): Proposal | null {
  return proposalsOf([record(value).proposal])[0] ?? null;
}

export function readHistory(value: unknown): History {
  const data = record(value);
  return {
    conversation: words(data.conversation_id) || null,
    messages: list(data.messages).flatMap((row) => {
      const kept = { documents: documentsOf(row.documents), proposals: proposalsOf(row.proposals), options: optionsOf(row.options) };
      if (!words(row.text) && kept.documents.length === 0 && kept.proposals.length === 0) return [];
      return [{ mine: row.role === "user", text: words(row.text), seconds: row.dictated === true ? (amount(row.seconds) ?? 0) : null, ...Object.fromEntries(Object.entries(kept).filter(([, value]) => value.length > 0)) }];
    }),
    proposals: proposalsOf(data.proposals),
  };
}

export function reachedServer(history: History, text: string, before: number): boolean {
  return history.messages.filter((row) => row.mine && row.text === text.trim()).length > before;
}

const REFUSALS: Record<string, string> = {
  no_credits: "Se acabó el saldo. Recarga para seguir hablando.",
  assistant_daily_cap: "Llegaste al límite de mensajes de hoy. Mañana puedes seguir.",
  speech_daily_cap: "Llegaste al límite de notas de voz de hoy. Escribe tu mensaje.",
  empty_transcript: "No se entendió la nota de voz. Inténtalo de nuevo, más cerca del micrófono.",
  transcription_failed: "No pude transcribir la nota de voz. Inténtalo de nuevo.",
  too_long: "La nota de voz es muy larga. Graba una más corta.",
  upload_refused: "No pudimos recibir esa nota de voz. Grábala otra vez.",
  ai_unavailable: "El asistente no está disponible ahora. Inténtalo en un momento.",
};

export function assistantError(status: number, data: Record<string, unknown>): string {
  const code = words(data.code);
  if (code === "not_applied") {
    if (status === 403) return "Tu perfil o las reglas del negocio no permiten este cambio. No quedó hecho.";
    return status === 409 ? "Esa propuesta ya se había resuelto." : "No pudimos hacer ese cambio. No quedó hecho.";
  }
  if (code === "in_progress") return status === 409 ? "Esa nota ya se está procesando." : "No pudimos confirmar si quedó hecho. Revísalo antes de repetirlo.";
  if (Object.hasOwn(REFUSALS, code)) return REFUSALS[code];
  if (status === 402) return REFUSALS.no_credits;
  if (status === 403) return "Tu perfil no permite esto. Pídeselo al dueño del negocio.";
  if (status === 429) return "Demasiados intentos. Espera un momento.";
  if (status === 503) return REFUSALS.ai_unavailable;
  return status === 0 ? "No pudimos conectar. Revisa tu conexión." : "No pudimos responderte. Inténtalo de nuevo.";
}

export function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
