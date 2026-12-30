"use client";

import { useEffect, useRef, useState } from "react";
import type { Found } from "@/lib/client/panel";
import { Icon } from "./parts";
import { useSheet } from "./useSheet";

interface Props {
  value: string;
  found: Found[];
  askLabel: string | null;
  provider: string;
  onChange: (value: string) => void;
  onOpen: (target: Found["target"]) => void;
  onAsk: (text: string) => void;
  onChat: (text: string) => void;
}

export default function Composer({ value, found, askLabel, provider, onChange, onOpen, onAsk, onChat }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const text = value.trim();
  const title = askLabel ? "Buscar o pedir algo" : "Buscar";

  const close = (back: boolean) => {
    restore.current = back;
    setOpen(false);
  };

  useEffect(() => {
    if (open) {
      const node = field.current;
      node?.focus();
      node?.setSelectionRange(node.value.length, node.value.length);
    } else if (restore.current) {
      restore.current = false;
      trigger.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const back = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("popstate", back);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("popstate", back);
    };
  }, [open]);

  useSheet(root, open);

  const ask = () => {
    close(false);
    onAsk(text);
  };

  if (!open) {
    return (
      <search className="finder">
        <div className="seek">
          <button ref={trigger} id="find-open" type="button" className="find" aria-expanded={false} onClick={() => setOpen(true)}>
            <Icon name="search" />
            {text ? (
              <span className="clip draft">{text}</span>
            ) : askLabel ? (
              <span className="clip">
                <span className="wide">{title}</span>
                <span className="narrow">Buscar o pedir</span>
              </span>
            ) : (
              <span className="clip">{title}</span>
            )}
          </button>
          {askLabel ? (
            <button type="button" className="ask-new" onClick={ask}>
              <Icon name="plus" />
              {askLabel}
            </button>
          ) : null}
        </div>
      </search>
    );
  }

  return (
    <search
      ref={root}
      className="finder open"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        close(true);
      }}
    >
      <div className="veil" aria-hidden="true" onClick={() => close(true)} />
      <div className="sheet">
        <div className="sheet-head">
          <label htmlFor="find">{title}</label>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => close(true)}>
            <Icon name="close" />
          </button>
        </div>
        {text && (found.length > 0 || !value.includes("\n")) ? (
          <ul className="found" aria-label="Resultados">
            {found.map((row) => (
              <li key={row.key}>
                <button
                  type="button"
                  onClick={() => {
                    close(false);
                    onOpen(row.target);
                  }}
                >
                  <b>{row.title}</b>
                  <span className="mute small">{row.where}</span>
                </button>
              </li>
            ))}
            {found.length === 0 ? <li className="mute small none">Sin resultados.</li> : null}
          </ul>
        ) : null}
        <div className="opts">
          {text ? (
            <button
              type="button"
              className="link"
              onClick={() => {
                onChange("");
                field.current?.focus();
              }}
            >
              Borrar
            </button>
          ) : null}
          {askLabel ? (
            <>
              <button
                type="button"
                className="link"
                onClick={() => {
                  close(false);
                  onChat(text);
                }}
              >
                Ir al chat
              </button>
            </>
          ) : null}
        </div>
        <div className="write">
          <textarea
            ref={field}
            id="find"
            rows={2}
            maxLength={4000}
            autoComplete="off"
            aria-describedby={askLabel ? "find-to" : undefined}
            placeholder={askLabel ? "Escribe tu pedido" : "Escribe lo que buscas"}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (!text || found.length > 0 || !askLabel || value.includes("\n")) return;
              event.preventDefault();
              ask();
            }}
          />
          {askLabel ? (
            <button type="button" className="ask-new" onClick={ask}>
              <Icon name="plus" />
              {askLabel}
            </button>
          ) : null}
        </div>
        {askLabel ? (
          <p id="find-to" className="to mute small">
            Lo que pidas le llega a {provider}.
          </p>
        ) : null}
      </div>
    </search>
  );
}
