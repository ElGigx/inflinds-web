import type { ChatProgress, ChatSelection, ChatSolution, SelectionInput } from "./offer";

export type ChatMessage = {
  id: number;
  mine: boolean;
  system: boolean;
  author?: string;
  author_name?: string | null;
  body: string;
  created_at: string | null;
};

export type ChatReply = {
  token: string;
  messages: ChatMessage[];
  ask_contact?: boolean;
  intake?: { state: string; ask: string | null } | null;
  typing_ms?: number;
  progress?: ChatProgress;
  solution?: ChatSolution | null;
  selection?: ChatSelection | null;
  not_understood?: boolean;
};

export type ChatState = Pick<ChatReply, "progress" | "solution" | "selection">;

export type ChatSessionOptions = {
  key: string;
  api: string;
  fields(): Record<string, unknown>;
  failure(cause: Error): Error;
};

export type ChatSession = ReturnType<typeof createChatSession>;

export const CHAT_LIMIT = 2000;
export const POLL_MS = 5000;
export const WAITING_NOTE = "Recibimos tu mensaje. Alguien del equipo te responde por aquí.";
const TOO_FAST = "Vas muy rápido. Espera un momento y vuelve a intentarlo.";

export function splitContact(value: string): { email?: string; phone?: string } {
  const v = value.trim();
  if (v.includes("@")) return { email: v };
  return v ? { phone: v } : {};
}

export function authorLabel(m: ChatMessage, assistant = "Asistente"): string {
  if (m.mine || m.system) return "";
  if (m.author === "human") return m.author_name || "Equipo";
  return assistant;
}

export function unanswered(messages: ChatMessage[]): boolean {
  return !messages.some((m) => !m.mine && !m.system);
}

export function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function statusOf(error: unknown): number {
  return (error as { status?: number } | null)?.status ?? 0;
}

export function createChatSession(options: ChatSessionOptions) {
  const storageKey = `merez.chat.${options.key.slice(0, 16)}`;
  const failure = options.failure;
  let timer: number | null = null;
  let last = 0;

  let token = readStored(storageKey);

  const keep = (value: string | null): void => {
    token = value;
    try {
      if (value) localStorage.setItem(storageKey, value);
      else localStorage.removeItem(storageKey);
    } catch {
      return;
    }
  };

  const post = async <T>(path: string, body: Record<string, unknown>): Promise<T> => {
    let res: Response;
    try {
      res = await fetch(`${options.api}${path}`, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8", Accept: "application/json" },
        body: JSON.stringify({ site_key: options.key, ...(path === "/site-chat/poll" ? {} : options.fields()), ...body }),
      });
    } catch (e) {
      throw failure(e as Error);
    }
    const data = (await res.json().catch(() => ({}))) as T & { message?: string; errors?: Record<string, string[]> };
    if (!res.ok) {
      const first = data.errors ? Object.values(data.errors)[0]?.[0] : undefined;
      const readable = res.status === 429 ? TOO_FAST : res.status === 422 ? first : undefined;
      const error = readable ? new Error(readable) : failure(new Error(`${res.status} ${data.message ?? ""}`.trim()));
      throw Object.assign(error, { status: res.status, readable: !!readable });
    }
    return data;
  };

  const stop = (): void => {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  return {
    get token() {
      return token;
    },
    keep,
    rewind(): void {
      last = 0;
    },
    accept(message: ChatMessage): boolean {
      if (message.id && message.id <= last) return false;
      if (message.id) last = message.id;
      return true;
    },
    history: (value: string | null = token) => post<{ messages: ChatMessage[] } & ChatState>("/site-chat/poll", { token: value }),
    async send(message: string, extra: Record<string, unknown> = {}): Promise<ChatReply> {
      const reply = await post<ChatReply>("/site-chat/messages", token ? { token, message, after: last, ...extra } : { message, ...extra });
      if (!token) keep(reply.token);
      return reply;
    },
    correct: (correct: { key: string; value: string }, extra: { selection?: SelectionInput } = {}) => post<ChatReply>("/site-chat/messages", { token, correct, after: last, ...extra }),
    contact: (data: Record<string, unknown>) => post<{ messages: ChatMessage[] }>("/site-chat/contact", { token, ...data, after: last }),
    listen(deliver: (messages: ChatMessage[], state: ChatState) => void): void {
      stop();
      if (!token) return;
      timer = window.setInterval(() => {
        void post<{ messages: ChatMessage[] } & ChatState>("/site-chat/poll", { token, after: last })
          .then((r) => deliver(r.messages, r))
          .catch(() => undefined);
      }, POLL_MS);
    },
    stop,
  };
}
