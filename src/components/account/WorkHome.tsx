"use client";

import type { ReactNode } from "react";
import { formatDay } from "@/lib/client/rules";
import { customerName, quoteName, statusView, type CustomerPage, type QuotePage } from "@/lib/client/work-parts";
import { Icon, Loading, useResource, type PanelAccess } from "./parts";
import { amount, Failed } from "./work-shared";

type Found<T> = ReturnType<typeof useResource<T>>;

interface Row {
  id: number;
  title: string;
  detail: string;
  value?: string;
  late?: boolean;
}

interface Props {
  access: PanelAccess;
  base: string;
  customers: boolean;
  quotes: boolean;
  clear: ReactNode;
  onOpen: (tab: "customers" | "quotes", item: number) => void;
  onView: (tab: "customers" | "quotes", view: string) => void;
}

export function Block({ title, icon, area = "sell", count, rows, onOpen, onAll }: { title: string; icon: "people" | "money" | "award" | "box"; area?: string; count: number; rows: Row[]; onOpen: (id: number) => void; onAll: () => void }) {
  if (count === 0) return null;
  return (
    <section>
      <div className="section-head">
        <h2>
          <span className={`mark area-${area}`}>
            <Icon name={icon} />
          </span>
          {title} <small>{count}</small>
        </h2>
        {count > rows.length ? (
          <button type="button" className="link" onClick={onAll}>
            Ver todos {count}
          </button>
        ) : null}
      </div>
      <ul className="cards">
        {rows.map((row) => (
          <li key={row.id}>
            <button type="button" className="row-link" onClick={() => onOpen(row.id)}>
              <span className="body">
                <b>{row.title}</b>
                <span className={row.late ? "late small" : "mute small"}>{row.detail}</span>
              </span>
              {row.value ? <span className="value">{row.value}</span> : null}
              <Icon name="next" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Waiting({ found, onOpen, onView }: Pick<Props, "onOpen" | "onView"> & { found: Found<CustomerPage> }) {
  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  if (!found.data) return <Loading />;
  return (
    <Block
      title="Sin atender"
      icon="people"
      count={found.data.unattended}
      rows={found.data.data.map((row) => ({ id: row.id, title: customerName(row), detail: row.created_at ? `Llegó el ${formatDay(row.created_at)}` : (row.phone ?? "") }))}
      onOpen={(id) => onOpen("customers", id)}
      onAll={() => onView("customers", "unattended")}
    />
  );
}

function Quoted({ found, status, title, onOpen, onView }: Pick<Props, "onOpen" | "onView"> & { found: Found<QuotePage>; status: string; title: string }) {
  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  if (!found.data) return <Loading />;
  return (
    <Block
      title={title}
      icon="money"
      count={found.data.counts[status] ?? 0}
      rows={found.data.data.map((row) => {
        const state = statusView(row);
        const number = row.number ?? "Sin número";
        return { id: row.id, title: quoteName(row), detail: state.late ? `${number} · ${state.label}` : number, value: amount(row.total), late: state.late };
      })}
      onOpen={(id) => onOpen("quotes", id)}
      onAll={() => onView("quotes", status)}
    />
  );
}

export default function WorkHome({ access, base, customers, quotes, clear, onOpen, onView }: Props) {
  const waiting = useResource<CustomerPage>(access, customers ? `${base}/customers?attention=unattended&per_page=2` : null);
  const drafts = useResource<QuotePage>(access, quotes ? `${base}/quotes?status=draft&per_page=2` : null);
  const sent = useResource<QuotePage>(access, quotes ? `${base}/quotes?status=sent&per_page=2` : null);
  const empty = (!customers || waiting.data?.unattended === 0) && (!quotes || (drafts.data !== null && (drafts.data.counts.draft ?? 0) === 0 && sent.data !== null && (sent.data.counts.sent ?? 0) === 0));
  if (empty) return clear;
  return (
    <div className="list zones">
      {customers ? <Waiting found={waiting} onOpen={onOpen} onView={onView} /> : null}
      {quotes ? (
        <>
          <Quoted found={drafts} status="draft" title="En borrador" onOpen={onOpen} onView={onView} />
          <Quoted found={sent} status="sent" title="Sin respuesta" onOpen={onOpen} onView={onView} />
        </>
      ) : null}
    </div>
  );
}
