const MESSAGES = [
  { kind: "other", who: "Cliente", text: "¿Me cotizas 3 galones?", end: false },
  { kind: "me", who: "Yo", text: "Claro, ya te la envío", end: true },
  { kind: "team", who: "Laura, compañera", text: "Yo reviso si hay existencias", end: true },
  { kind: "note", who: "Nota · solo el equipo", text: "Pide la factura a nombre del local", end: true },
  { kind: "ai", who: "IA", text: "Dejé la cotización lista para revisar", end: true },
];

export default function AuthorsExample() {
  return (
    <ol className="ds-stage space-y-3 rounded-2xl p-4" aria-label="Conversación de ejemplo">
      {MESSAGES.map((message) => (
        <li key={message.kind}>
          <span className={`block text-xs font-bold text-ink ${message.end ? "text-right" : ""}`}>{message.who}</span>
          <p className={`ds-say ds-say-${message.kind} ${message.end ? "ml-auto" : ""}`} data-say={message.kind}>
            {message.text}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function QuickViewsExample() {
  return (
    <ul className="ds-stage flex justify-center gap-5 rounded-2xl p-4">
      {["Hoy", "Inicio", "Chat"].map((view) => (
        <li key={view}>
          <span aria-current={view === "Inicio" ? "page" : undefined} className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-bold ${view === "Inicio" ? "bg-action px-6 text-on-action" : "text-ink"}`}>
            {view}
          </span>
        </li>
      ))}
    </ul>
  );
}
