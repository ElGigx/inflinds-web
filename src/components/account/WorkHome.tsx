"use client";

import { formatDay } from "@/lib/client/rules";
import { customerName, quoteName, statusView, type CustomerPage, type QuotePage } from "@/lib/client/work-parts";
import { Icon, Loading, useResource, type PanelAccess } from "./parts";
import { amount, Failed } from "./work-shared";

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
  onOpen: (tab: "customers" | "quotes", item: number) => void;
  onView: (tab: "customers" | "quotes", view: string) => void;
}

export function Block({ title, icon, area = "sell", count, rows, empty, onOpen, onAll }: { title: string; icon: "people" | "money" | "award"; area?: string; count: number; rows: Row[]; empty: string; onOpen: (id: number) => void; onAll: () => void }) {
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
      {rows.length === 0 ? (
        <p className="mute">{empty}</p>
      ) : (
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
      )}
    </section>
  );
}

function Waiting({ access, base, onOpen, onView }: Pick<Props, "access" | "base" | "onOpen" | "onView">) {
  const found = useResource<CustomerPage>(access, `${base}/customers?attention=unattended&per_page=2`);
  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  if (!found.data) return <Loading />;
  return (
    <Block
      title="Sin atender"
      icon="people"
      count={found.data.unattended}
      rows={found.data.data.map((row) => ({ id: row.id, title: customerName(row), detail: row.created_at ? `Llegó el ${formatDay(row.created_at)}` : (row.phone ?? "") }))}
      empty="Nadie está esperando respuesta."
      onOpen={(id) => onOpen("customers", id)}
      onAll={() => onView("customers", "unattended")}
    />
  );
}

function Quoted({ access, base, status, title, empty, onOpen, onView }: Pick<Props, "access" | "base" | "onOpen" | "onView"> & { status: string; title: string; empty: string }) {
  const found = useResource<QuotePage>(access, `${base}/quotes?status=${status}&per_page=2`);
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
      empty={empty}
      onOpen={(id) => onOpen("quotes", id)}
      onAll={() => onView("quotes", status)}
    />
  );
}

export default function WorkHome({ access, base, customers, quotes, onOpen, onView }: Props) {
  return (
    <div className="list zones">
      {customers ? <Waiting access={access} base={base} onOpen={onOpen} onView={onView} /> : null}
      {quotes ? (
        <>
          <Quoted access={access} base={base} status="draft" title="En borrador" empty="No tienes borradores." onOpen={onOpen} onView={onView} />
          <Quoted access={access} base={base} status="sent" title="Sin respuesta" empty="Ninguna enviada espera respuesta." onOpen={onOpen} onView={onView} />
        </>
      ) : null}
    </div>
  );
}
