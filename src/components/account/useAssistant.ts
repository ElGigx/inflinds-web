"use client";

import { useEffect, useRef, useState } from "react";
import { assistantError, assistantMode, reachedServer, readAssistant, readHistory, readProposal, readTurn, type Assistant, type AssistantMode, type History, type Proposal, type Turn } from "@/lib/client/assistant";
import { ApiError } from "@/lib/client/session";
import type { Document } from "@/lib/client/assistant";
import type { Viewing } from "./DocumentView";
import type { PanelAccess } from "./parts";

const MAX_SECONDS = 600;

export interface Said {
  key: number;
  mine: boolean;
  text: string;
  seconds: number | null;
  turn: Turn | null;
}

export interface Talk {
  assistant: Assistant | null;
  mode: AssistantMode;
  said: Said[];
  busy: boolean;
  error: string;
  recording: boolean;
  seconds: number;
  send: (text: string) => Promise<boolean>;
  unsent: boolean;
  retry: () => void;
  discard: () => void;
  record: () => void;
  stop: () => void;
  cancel: () => void;
  decide: (proposal: Proposal, apply: boolean) => void;
  viewing: Viewing | null;
  open: (document: Document, opener: HTMLElement) => void;
  seeAll?: (kind: string, state: string) => void;
  close: () => void;
  check: () => void;
}

export interface Screen {
  key: string;
  id?: number;
}

const turnOf = (proposals: Proposal[]): Turn => ({ reply: "", conversation: null, balance: null, has: null, transcript: "", seconds: null, documents: [], proposals, options: [] });

function restored(history: History, next: () => number): Said[] {
  const rows: Said[] = history.messages.map(({ mine, text, seconds, documents = [], proposals = [], options = [] }) => ({
    key: next(),
    mine,
    text,
    seconds,
    turn: documents.length || proposals.length || options.length ? { ...turnOf(proposals), documents, options } : null,
  }));
  const placed = new Set(history.messages.flatMap((message) => (message.proposals ?? []).map((proposal) => proposal.id)));
  const loose = history.proposals.filter((proposal) => !placed.has(proposal.id));
  return loose.length > 0 ? [...rows, { key: next(), mine: false, text: "", seconds: null, turn: turnOf(loose) }] : rows;
}

export function useAssistant(access: PanelAccess, base: string | null, value: unknown, changed: () => void, screen: Screen | null = null): Talk {
  const [said, setSaid] = useState<Said[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [spent, setSpent] = useState<{ value: unknown; balance: number; has: boolean } | null>(null);
  const [unsent, setUnsent] = useState<FormData | null>(null);
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const attempt = useRef(0);
  const latest = useRef(value);
  const [owner, setOwner] = useState(base);
  const conversation = useRef<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const keep = useRef(false);
  const count = useRef(0);
  const working = useRef(false);
  const current = useRef(base);
  const seen = useRef(screen);

  if (owner !== base) {
    setOwner(base);
    setSaid([]);
    setError("");
    setUnsent(null);
    setViewing(null);
  }

  const stop = () => {
    keep.current = true;
    if (recorder.current?.state === "recording") recorder.current.stop();
  };
  const cancel = () => {
    attempt.current += 1;
    keep.current = false;
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  useEffect(() => {
    latest.current = value;
    seen.current = screen;
  });

  useEffect(() => {
    current.current = base;
    conversation.current = null;
    return cancel;
  }, [base]);

  useEffect(() => {
    if (!recording) return;
    const from = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - from) / 1000);
      setSeconds(elapsed);
      if (elapsed >= MAX_SECONDS) stop();
    }, 500);
    return () => window.clearInterval(timer);
  }, [recording]);

  const read = readAssistant(value);
  const assistant = read && spent && spent.value === value ? { ...read, balance: spent.balance, has: spent.has } : read;
  const readable = assistant !== null;
  const { client } = access;

  useEffect(() => {
    if (!base || !readable) return;
    let alive = true;
    client
      .portal(`${base}/assistant/conversation`)
      .then((reply) => {
        if (!alive) return;
        const history = readHistory(reply);
        conversation.current = history.conversation;
        setSaid((previous) => (previous.length > 0 ? previous : restored(history, () => (count.current += 1))));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [client, base, readable]);

  const add = (entry: Omit<Said, "key">) => {
    const key = (count.current += 1);
    setSaid((previous) => [...previous, { ...entry, key }]);
    return key;
  };
  const drop = (key: number | null) => setSaid((previous) => previous.filter((entry) => entry.key !== key));

  async function ask(path: string, body: Record<string, unknown> | FormData, typed: string): Promise<boolean> {
    if (working.current || !base) return false;
    working.current = true;
    const from = base;
    setBusy(true);
    setError("");
    setUnsent(null);
    const before = said.filter((entry) => entry.mine && entry.text === typed.trim()).length;
    const mine = typed ? add({ mine: true, text: typed, seconds: null, turn: null }) : null;
    try {
      const turn = readTurn(await access.client.portal(`${from}${path}`, "POST", body));
      if (current.current !== from) return false;
      if (!turn) throw new ApiError(502, "");
      conversation.current = turn.conversation ?? conversation.current;
      if (turn.balance !== null) setSpent({ value: latest.current, balance: turn.balance, has: turn.has ?? turn.balance > 0 });
      if (!typed) add({ mine: true, text: turn.transcript, seconds: turn.seconds ?? 0, turn: null });
      add({ mine: false, text: turn.reply, seconds: null, turn });
      changed();
      return true;
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) access.authLost();
      else if (current.current === from) {
        const status = failure instanceof ApiError ? failure.status : 0;
        const data = failure instanceof ApiError ? failure.data : {};
        if (typed && (status === 0 || status >= 500) && data.code !== "ai_unavailable") {
          const history = await reread(from);
          if (history && reachedServer(history, typed, before)) {
            conversation.current = history.conversation;
            setSaid(restored(history, () => (count.current += 1)));
            changed();
            return true;
          }
        }
        drop(mine);
        if (body instanceof FormData) setUnsent(body);
        if (failure instanceof ApiError && (failure.status === 402 || failure.data.code === "no_credits")) setSpent({ value: latest.current, balance: 0, has: false });
        setError(assistantError(status, data));
      }
      return false;
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const thread = () => (conversation.current ? { conversation_id: conversation.current } : {});

  async function reread(from: string): Promise<History | null> {
    try {
      return readHistory(await access.client.portal(`${from}/assistant/conversation`));
    } catch {
      return null;
    }
  }

  const settle = (id: number, status: Proposal["status"]) =>
    setSaid((previous) => previous.map((entry) => (entry.turn ? { ...entry, turn: { ...entry.turn, proposals: entry.turn.proposals.map((row) => (row.id === id ? { ...row, status } : row)) } } : entry)));

  async function check() {
    if (working.current || !base) return;
    working.current = true;
    setBusy(true);
    const history = await reread(base);
    if (history) {
      conversation.current = history.conversation;
      setError("");
      setSaid(restored(history, () => (count.current += 1)));
      changed();
    } else setError("No pudimos revisar. Inténtalo de nuevo.");
    working.current = false;
    setBusy(false);
  }

  async function record() {
    if (recorder.current?.state === "recording" || working.current) return;
    setError("");
    setUnsent(null);
    const from = current.current;
    const mine = (attempt.current += 1);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: true, echoCancellation: true, autoGainControl: true } });
      if (current.current !== from || attempt.current !== mine) return stream.getTracks().forEach((track) => track.stop());
      const media = new MediaRecorder(stream);
      const parts: Blob[] = [];
      const started = Date.now();
      media.ondataavailable = (event) => parts.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        if (!keep.current) return;
        const note = new Blob(parts, { type: media.mimeType });
        const body = new FormData();
        body.append("audio", note, media.mimeType.includes("mp4") ? "nota.mp4" : "nota.webm");
        body.append("duration_seconds", String(Math.max(1, Math.round((Date.now() - started) / 1000))));
        body.append("client_note_id", crypto.randomUUID());
        if (conversation.current) body.append("conversation_id", conversation.current);
        if (seen.current) body.append("screen", JSON.stringify(seen.current));
        void ask("/assistant/voice", body, "");
      };
      keep.current = false;
      recorder.current = media;
      media.start();
      setSeconds(0);
      setRecording(true);
    } catch {
      setError("No pudimos usar el micrófono. Revisa el permiso del navegador o escribe tu mensaje.");
    }
  }

  async function decide(proposal: Proposal, apply: boolean) {
    if (working.current || !base) return;
    working.current = true;
    setBusy(true);
    setError("");
    try {
      const reply = await access.client.portal(`${base}/assistant/proposals/${proposal.id}/${apply ? "apply" : "dismiss"}`, "POST");
      settle(proposal.id, readProposal(reply)?.status ?? (apply ? "applied" : "dismissed"));
      changed();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      const data = failure instanceof ApiError ? failure.data : {};
      if (status === 401) access.authLost();
      else if (status === 0 || status >= 500) {
        settle(proposal.id, "unconfirmed");
        setError(assistantError(503, { code: "in_progress" }));
      } else {
        if (status === 402) setSpent({ value: latest.current, balance: 0, has: false });
        setError(assistantError(status, data));
      }
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function open(document: Document, opener: HTMLElement) {
    if (!document.key) return;
    const talk = opener.closest(".talk")?.getBoundingClientRect();
    const left = talk ? Math.ceil(talk.right) + 12 : 0;
    const side = talk && window.matchMedia("(min-width: 768px)").matches && window.innerWidth - left - 8 >= 360 ? left : null;
    setViewing({ document, opener, side });
  }

  return {
    assistant,
    mode: assistantMode(assistant),
    said,
    busy,
    error,
    recording,
    seconds,
    send: (text) => ask("/assistant/chat", { message: text, ...thread(), ...(screen ? { screen } : {}) }, text),
    unsent: unsent !== null,
    retry: () => {
      if (unsent) void ask("/assistant/voice", unsent, "");
    },
    discard: () => {
      setUnsent(null);
      setError("");
    },
    record: () => void record(),
    stop,
    cancel,
    decide: (proposal, apply) => void decide(proposal, apply),
    viewing,
    open,
    close: () => setViewing(null),
    check: () => void check(),
  };
}
