"use client";

import type { Found } from "@/lib/client/panel";
import { Icon } from "./parts";

export default function SearchBar({ value, found, askLabel, onChange, onOpen, onAsk }: { value: string; found: Found[]; askLabel: string | null; onChange: (value: string) => void; onOpen: (target: Found["target"]) => void; onAsk: (text: string) => void }) {
  const text = value.trim();

  return (
    <search
      className="finder"
      onKeyDown={(event) => {
        if (event.key === "Escape" && value) {
          event.preventDefault();
          onChange("");
          document.getElementById("find")?.focus();
        }
      }}
    >
      {text ? (
        <ul className="found" aria-label="Resultados">
          {found.map((row) => (
            <li key={row.key}>
              <button type="button" onClick={() => onOpen(row.target)}>
                <b>{row.title}</b>
                <span className="mute small">{row.where}</span>
              </button>
            </li>
          ))}
          {found.length === 0 ? <li className="mute small none">Sin resultados.</li> : null}
          {askLabel ? (
            <li>
              <button type="button" onClick={() => onAsk(text)}>
                <b>Pedir «{text}»</b>
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
      <form
        className="seek"
        onSubmit={(event) => {
          event.preventDefault();
          if (text && found.length === 0 && askLabel) onAsk(text);
        }}
      >
        <label className="find">
          <Icon name="search" />
          <span className="sr">Buscar o pedir algo</span>
          <input id="find" type="search" enterKeyHint="search" autoComplete="off" maxLength={4000} placeholder={askLabel ? "Buscar o pedir algo" : "Buscar"} value={value} onChange={(event) => onChange(event.target.value)} />
        </label>
        {askLabel ? (
          <button type="button" className="ask-new" onClick={() => onAsk(text)}>
            <Icon name="plus" />
            {askLabel}
          </button>
        ) : null}
      </form>
    </search>
  );
}
