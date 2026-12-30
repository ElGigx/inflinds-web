"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatDay, type Message } from "@/lib/client/rules";
import { capitalized } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import Bubble from "./Bubble";
import { errorText, Icon, Loading, openFile, Problem, type PanelAccess } from "./parts";

const POLL_MS = 15000;

export default function Thread({ access, path, provider, version, chat = false, onRead }: { access: PanelAccess; path: string; provider: string; version: number; chat?: boolean; onRead?: () => void }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const last = useRef(0);
  const end = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const anchored = useRef<number | null>(null);
  const pinned = useRef(0);
  const sent = useRef(version);
  const waiting = useRef(false);
  const atEnd = useRef(false);
  const read = useRef(onRead);
  useEffect(() => {
    read.current = onRead;
  });

  useEffect(() => {
    if (!chat) return;
    const track = () => {
      atEnd.current = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 80;
    };
    window.addEventListener("scroll", track, { passive: true });
    return () => window.removeEventListener("scroll", track);
  }, [chat]);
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
        if (fresh.some((message) => !message.mine)) {
          void client
            .portal(`${path}/read`, "POST", {})
            .then(() => read.current?.())
            .catch(() => undefined);
        }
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

  useLayoutEffect(() => {
    if (sent.current !== version) {
      sent.current = version;
      waiting.current = true;
    }
    if (!messages) return;
    const mine = messages.reduce((max, message) => (message.mine && !message.system ? Math.max(max, message.id) : max), 0);
    const first = anchored.current === null;
    if (first) anchored.current = mine;
    const own = waiting.current && mine > (anchored.current ?? 0);
    if (own) {
      anchored.current = mine;
      pinned.current = mine;
      waiting.current = false;
    }
    const frame = requestAnimationFrame(() => {
      const node = pinned.current ? list.current?.querySelector<HTMLElement>(`[data-message="${pinned.current}"]`) : null;
      if (node && room.current && end.current) {
        room.current.style.height = "0px";
        const below = end.current.getBoundingClientRect().top - node.getBoundingClientRect().top;
        const bar = document.querySelector(".cp .top")?.getBoundingClientRect().height ?? 0;
        const foot = [...document.querySelectorAll(".cp .dock, .cp .main-nav")].reduce((low, part) => {
          const box = part.getBoundingClientRect();
          return box.height < window.innerHeight / 2 || part.classList.contains("dock") ? Math.min(low, box.top) : low;
        }, window.innerHeight);
        room.current.style.height = `${Math.max(0, foot - bar - below - 16)}px`;
      }
      if (own && node) node.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      else if (chat && messages.length > 0 && (first || (!pinned.current && atEnd.current))) {
        end.current?.scrollIntoView({ block: "end" });
        atEnd.current = true;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, version, chat]);

  const download = async (file: { id: number; name: string }) => {
    try {
      await openFile(await client.portalFile(`${path.endsWith("/messages") && !chat ? path.slice(0, -"/messages".length) : path}/attachments/${file.id}`), file.name);
    } catch (failure) {
      setError(errorText(failure));
    }
  };

  if (messages === null) return error ? <Problem message={error} retry={() => setAttempt((value) => value + 1)} /> : <Loading />;

  return (
    <>
      {messages.length === 0 ? <p className="mute">Escribe abajo y te responde una persona de {provider}.</p> : null}
      <ul ref={list} className="thread" aria-live="polite">
        {messages.map((message) => (
          <Bubble
            key={message.id}
            id={message.id}
            className={message.system ? "bubble system" : message.mine ? "bubble mine" : "bubble"}
            note={`${message.system ? "Aviso" : message.mine ? "Tú" : capitalized(provider)}${message.created_at ? ` · ${formatDay(message.created_at)}` : ""}`}
          >
            {message.body}
            {message.attachment ? (
              <button type="button" className="card-doc" onClick={() => void download(message.attachment!)}>
                <Icon name="file" />
                <b>{message.attachment.name}</b>
                <span>Ver archivo</span>
              </button>
            ) : null}
          </Bubble>
        ))}
      </ul>
      {error ? <Problem message={error} /> : null}
      <div ref={end} className="thread-end" />
      <div ref={room} aria-hidden="true" />
    </>
  );
}
