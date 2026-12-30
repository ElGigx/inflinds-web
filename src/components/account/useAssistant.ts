"use client";

import { useEffect, useRef, useState } from "react";
import { assistantError, assistantMode, readAssistant, readTurn, type Assistant, type AssistantMode, type Proposal, type Turn } from "@/lib/client/assistant";
import { ApiError } from "@/lib/client/session";
import { openFile, type PanelAccess } from "./parts";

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
  open: (id: number) => void;
}

export function useAssistant(access: PanelAccess, base: string | null, value: unknown, changed: () => void): Talk {
  const [said, setSaid] = useState<Said[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [spent, setSpent] = useState<{ value: unknown; balance: number } | null>(null);
  const [unsent, setUnsent] = useState<FormData | null>(null);
  const attempt = useRef(0);
  const latest = useRef(value);
  const [owner, setOwner] = useState(base);
  const conversation = useRef<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const keep = useRef(false);
  const count = useRef(0);
  const working = useRef(false);
  const current = useRef(base);

  if (owner !== base) {
    setOwner(base);
    setSaid([]);
    setError("");
    setUnsent(null);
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
  const assistant = read && spent && spent.value === value ? { ...read, balance: spent.balance } : read;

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
    const mine = typed ? add({ mine: true, text: typed, seconds: null, turn: null }) : null;
    try {
      const turn = readTurn(await access.client.portal(`${from}${path}`, "POST", body));
      if (current.current !== from) return false;
      if (!turn) throw new ApiError(502, "");
      conversation.current = turn.conversation ?? conversation.current;
      if (turn.balance !== null) setSpent({ value: latest.current, balance: turn.balance });
      if (!typed) add({ mine: true, text: turn.transcript, seconds: turn.seconds ?? 0, turn: null });
      add({ mine: false, text: turn.reply, seconds: null, turn });
      changed();
      return true;
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) access.authLost();
      else if (current.current === from) {
        drop(mine);
        if (body instanceof FormData) setUnsent(body);
        if (failure instanceof ApiError && (failure.status === 402 || failure.data.code === "no_credits")) setSpent({ value: latest.current, balance: 0 });
        setError(assistantError(failure instanceof ApiError ? failure.status : 0, failure instanceof ApiError ? failure.data : {}));
      }
      return false;
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const thread = () => (conversation.current ? { conversation_id: conversation.current } : {});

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
      await access.client.portal(`${base}/assistant/proposals/${proposal.id}/${apply ? "apply" : "dismiss"}`, "POST");
      const status = apply ? "applied" : "dismissed";
      setSaid((previous) => previous.map((entry) => (entry.turn ? { ...entry, turn: { ...entry.turn, proposals: entry.turn.proposals.map((row) => (row.id === proposal.id ? { ...row, status } : row)) } } : entry)));
      changed();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      if (status === 401) access.authLost();
      else setError(status === 0 || status >= 500 ? "No pudimos confirmar si quedó hecho. Revísalo antes de repetirlo." : "No pudimos hacer ese cambio. No quedó hecho.");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function open(id: number) {
    setError("");
    try {
      await openFile(await access.client.portalFile(`${base}/assistant/documents/${id}`), "documento.pdf");
    } catch {
      setError("No pudimos abrir el documento.");
    }
  }

  return {
    assistant,
    mode: assistantMode(assistant),
    said,
    busy,
    error,
    recording,
    seconds,
    send: (text) => ask("/assistant/chat", { message: text, ...thread() }, text),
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
    open: (id) => void open(id),
  };
}
