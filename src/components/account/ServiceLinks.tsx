"use client";

import { Icon } from "./parts";

interface Props {
  provider: string;
  credits: boolean;
  work: boolean;
  onRequests: () => void;
  onPayments: () => void;
  onChat: () => void;
  onCredits: () => void;
  onWork: () => void;
}

export default function ServiceLinks({ provider, credits, work, onRequests, onPayments, onChat, onCredits, onWork }: Props) {
  const rows = [
    { key: "requests", label: "Solicitudes", icon: "file" as const, run: onRequests },
    { key: "payments", label: "Pagos", icon: "card" as const, run: onPayments },
    { key: "chat", label: `Chat con ${provider}`, icon: "chat" as const, run: onChat },
    ...(credits ? [{ key: "credits", label: "Créditos", icon: "money" as const, run: onCredits }] : []),
    ...(work ? [{ key: "work", label: "Trabajos contratados", icon: "work" as const, run: onWork }] : []),
  ];
  return (
    <ul className="cards service-links">
      {rows.map((row) => (
        <li key={row.key}>
          <button type="button" className="row-link" data-service-link={row.key} onClick={row.run}>
            <Icon name={row.icon} />
            <span className="body">
              <b>{row.label}</b>
            </span>
            <Icon name="next" />
          </button>
        </li>
      ))}
    </ul>
  );
}
