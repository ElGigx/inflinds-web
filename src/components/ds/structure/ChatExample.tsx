"use client";

import { useState } from "react";
import { Glyph } from "./pieces";

type Message = { who: "other" | "me" | "team" | "ai" | "note"; name: string; text: string; voice?: string; long?: boolean };

const LONG = "Necesito la cotización de tres galones de pintura blanca, dos rodillos y una lija. Si hay descuento por llevar más, cuéntame desde cuántos. La entrega es en el local, de lunes a viernes antes de las cinco, y la factura va a nombre del negocio. Si algo no hay, dime con qué se reemplaza antes de enviarlo.";

const START: Message[] = [
  { who: "other", name: "Cliente", text: LONG, long: true },
  { who: "me", name: "Yo", text: "Claro, ya la preparo", voice: "0:07" },
  { who: "me", name: "Yo", text: "Te la envío en un momento" },
  { who: "team", name: "Laura, compañera", text: "Yo reviso las existencias" },
  { who: "note", name: "Nota · solo tu equipo", text: "Factura a nombre del local" },
  { who: "ai", name: "IA", text: "Hay blanco y blanco hueso. ¿Cuál pongo en la cotización?" },
];

const SUGGESTIONS = ["Blanco", "Las dos"];

export default function ChatExample() {
  const [messages, setMessages] = useState(START);
  const [full, setFull] = useState(false);
  const last = messages[messages.length - 1];

  return (
    <div className="ds-stage rounded-2xl p-4">
      <ol className="space-y-1" role="log" aria-label="Conversación de ejemplo">
        {messages.map((message, index) => {
          const mine = message.who !== "other";
          const repeated = messages[index - 1]?.who === message.who;
          return (
            <li key={index} className={repeated ? "" : "pt-2"}>
              <span className={repeated ? "sr-only" : `block text-xs font-bold text-ink ${mine ? "text-right" : ""}`}>{message.name}</span>
              <div className={`ds-say ds-say-${message.who} ${mine ? "ml-auto" : ""}`} data-say={message.who}>
                {message.voice && (
                  <span className="flex items-center gap-1 text-xs font-bold">
                    <Glyph kind="mic" />
                    <span className="sr-only">Dictado, </span>
                    {message.voice}
                  </span>
                )}
                <p id={`message-${index}`} className={message.long && !full ? "line-clamp-3" : ""}>
                  {message.text}
                </p>
                {message.long && (
                  <button type="button" className="min-h-11 text-sm font-bold underline" aria-expanded={full} aria-controls={`message-${index}`} onClick={() => setFull(!full)}>
                    {full ? "Ver menos" : "Ver todo"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {last.who === "ai" ? (
        <ul aria-label="Respuestas sugeridas" className="mt-2 flex flex-wrap justify-end gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <li key={suggestion}>
              <button type="button" className="flex min-h-11 items-center" onClick={() => setMessages([...messages, { who: "me", name: "Yo", text: suggestion }])}>
                <span className="rounded-full border-2 border-human-line px-3 py-1 text-sm text-ink" data-suggestion="">
                  {suggestion}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-center">
          <button type="button" className="min-h-11 rounded-xl bg-paper px-4 text-sm font-bold text-ink" onClick={() => setMessages(START)}>
            Repetir el ejemplo
          </button>
        </p>
      )}
    </div>
  );
}
