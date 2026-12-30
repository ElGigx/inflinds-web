"use client";

import { useEffect, useRef, useState } from "react";
import { formatDay, type Message } from "@/lib/client/rules";
import { capitalized } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { errorText, Loading, Problem, type PanelAccess } from "./parts";

const POLL_MS = 15000;

export default function Thread({ access, path, provider, version }: { access: PanelAccess; path: string; provider: string; version: number }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const last = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  const { client, authLost } = access;

  useEffect(() => {
    let alive = true;
    let busy = false;
    const load = async () => {
      if (busy || (document.hidden && last.current > 0)) return;
      busy = true;
      try {
        const reply = await client.portal<{ messages: Message[] }>(last.current ? `${path}?after=${last.current}` : path);
        if (!alive) return;
        const fresh = reply.messages.filter((message) => message.id > last.current);
        last.current = fresh.reduce((max, message) => Math.max(max, message.id), last.current);
        setError("");
        setMessages((previous) => (fresh.length === 0 && previous ? previous : [...(previous ?? []), ...fresh]));
      } catch (failure) {
        if (!alive) return;
        if (failure instanceof ApiError && failure.status === 401) return authLost();
        setError(errorText(failure));
      } finally {
        busy = false;
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [client, authLost, path, version, attempt]);

  const count = messages?.length ?? 0;
  useEffect(() => {
    if (count > 0) end.current?.scrollIntoView({ block: "end" });
  }, [count]);

  if (messages === null) return error ? <Problem message={error} retry={() => setAttempt((value) => value + 1)} /> : <Loading />;

  return (
    <>
      {messages.length === 0 ? <p className="mute">Escribe abajo y te responde una persona de {provider}.</p> : null}
      <ul className="thread" aria-live="polite">
        {messages.map((message) => (
          <li key={message.id} className={message.system ? "bubble system" : message.mine ? "bubble mine" : "bubble"}>
            {message.body}
            <span>
              {message.system ? "Aviso" : message.mine ? "Tú" : capitalized(provider)}
              {message.created_at ? ` · ${formatDay(message.created_at)}` : ""}
            </span>
          </li>
        ))}
      </ul>
      {error ? <Problem message={error} /> : null}
      <div ref={end} className="thread-end" />
    </>
  );
}
