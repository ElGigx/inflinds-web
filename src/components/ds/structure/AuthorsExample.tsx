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
