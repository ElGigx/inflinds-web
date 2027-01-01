"use client";

import type { ReactNode } from "react";
import { dueRows, shortDay, type CertificatePage, type Dues } from "@/lib/client/certificates";
import { levelView, type StockPage } from "@/lib/client/inventory";
import { providerLine, type Lead } from "@/lib/client/panel-mode";
import type { HomeEntry } from "@/lib/client/panel-bar";
import type { PanelTab } from "@/lib/client/panel";
import { formatDay } from "@/lib/client/rules";
import { customerName, quoteName, statusView, type CustomerPage, type Quote, type QuotePage } from "@/lib/client/work-parts";
import HomeApps from "./HomeApps";
import { Icon, Loading, useResource, type PanelAccess } from "./parts";
import { amount, Failed } from "./work-shared";
import { Block } from "./WorkHome";

type Found<T> = ReturnType<typeof useResource<T>>;
type Record_ = "customers" | "quotes" | "certificates" | "inventory";

const SHOWN = 5;

function Action({ label, onRun }: { label: string; onRun: (() => void) | null }) {
  return onRun ? (
    <button type="button" className="act lead-act" onClick={onRun}>
      {label}
    </button>
  ) : null;
}

const quoteRow = (row: Quote) => {
  const state = statusView(row);
  return { id: row.id, title: quoteName(row), detail: `${row.number ?? "Sin número"} · ${state.label}`, value: amount(row.total), late: state.late };
};

const customerRow = (row: CustomerPage["data"][number]) => ({ id: row.id, title: customerName(row), detail: row.created_at ? `Llegó el ${formatDay(row.created_at)}` : (row.phone ?? "") });

const stockRows = (page: StockPage) => page.data.filter((row) => row.low).map((row) => ({ id: row.id, title: row.name, detail: [levelView(row).text, row.reference].filter(Boolean).join(" · ") }));

function Empty({ children }: { children: ReactNode }) {
  return <p className="mute">{children}</p>;
}

function OpenQuotes({ access, base, onOpen, onView }: { access: PanelAccess; base: string; onOpen: (id: number) => void; onView: (view: string) => void }) {
  const drafts = useResource<QuotePage>(access, `${base}/quotes?status=draft&per_page=${SHOWN}`);
  const confirmed = useResource<QuotePage>(access, `${base}/quotes?status=confirmed&per_page=${SHOWN}`);
  const failed = [drafts, confirmed].find((found) => found.error);
  if (failed?.error) return <Failed error={failed.error} retry={failed.reload} />;
  if (!drafts.data || !confirmed.data) return <Loading />;
  const rows = [...drafts.data.data, ...confirmed.data.data].slice(0, SHOWN).map(quoteRow);
  const count = (drafts.data.counts.draft ?? 0) + (confirmed.data.counts.confirmed ?? 0);
  if (count === 0) return <Empty>No hay cotizaciones por enviar.</Empty>;
  return <Block title="Por enviar" icon="money" count={count} rows={rows} onOpen={onOpen} onAll={() => onView(drafts.data?.counts.draft ? "draft" : "confirmed")} />;
}

export interface LeadData {
  certificates: Found<CertificatePage>;
  dues: Dues | null;
  customers: Found<CustomerPage>;
  stock: Found<StockPage>;
}

interface HomeProps extends LeadData {
  access: PanelAccess;
  base: string;
  apps: HomeEntry[];
  pair: string[];
  lead: Lead | null;
  area: string;
  onApp: (key: PanelTab) => void;
  onNew: ((kind: "certificate" | "quote" | "customer") => void) | null;
  may: { certificate: boolean; quote: boolean; customer: boolean };
  onSearch: () => void;
  onOpen: (tab: Record_, id: number) => void;
  onView: (tab: "customers" | "quotes", view: string) => void;
  onList: (tab: Record_) => void;
}

export function TradeHome({ access, base, apps, pair, lead, area, certificates, dues, customers, stock, onApp, onNew, may, onSearch, onOpen, onView, onList }: HomeProps) {
  let body: ReactNode = null;
  if (lead === "certificates") {
    const held = new Set(dueRows(dues).map(({ row }) => row.id));
    const issued = (certificates.data?.data ?? []).filter((row) => !held.has(row.id)).sort((one, two) => (two.issued_at ?? "").localeCompare(one.issued_at ?? "") || two.id - one.id);
    body = (
      <>
        <Action label="Nuevo certificado" onRun={may.certificate && onNew ? () => onNew("certificate") : null} />
        <button type="button" className="soft lead-search" aria-label="Buscar certificado por documento, nombre o código" onClick={onSearch}>
          <Icon name="search" />
          Buscar certificado
        </button>
        {certificates.error ? (
          <Failed error={certificates.error} retry={certificates.reload} />
        ) : !certificates.data ? (
          <Loading />
        ) : issued.length === 0 ? (
          certificates.data.data.length === 0 ? <Empty>Todavía no hay certificados.</Empty> : null
        ) : (
          <Block title="Últimos emitidos" icon="award" area={area} count={certificates.data.data.length - held.size} rows={issued.slice(0, SHOWN).map((row) => ({ id: row.id, title: row.recipient_name, detail: [row.achievement_name, row.issued_at ? shortDay(row.issued_at) : ""].filter(Boolean).join(" · ") }))} onOpen={(id) => onOpen("certificates", id)} onAll={() => onList("certificates")} />
        )}
      </>
    );
  } else if (lead === "quotes") {
    body = (
      <>
        <Action label="Nueva cotización" onRun={may.quote && onNew ? () => onNew("quote") : null} />
        <OpenQuotes access={access} base={base} onOpen={(id) => onOpen("quotes", id)} onView={(view) => onView("quotes", view)} />
      </>
    );
  } else if (lead === "customers") {
    body = (
      <>
        <Action label="Nuevo cliente" onRun={may.customer && onNew ? () => onNew("customer") : null} />
        {customers.error ? (
          <Failed error={customers.error} retry={customers.reload} />
        ) : !customers.data ? (
          <Loading />
        ) : customers.data.unattended === 0 ? (
          <Empty>No hay clientes sin atender.</Empty>
        ) : (
          <Block title="Sin atender" icon="people" count={customers.data.unattended} rows={customers.data.data.filter((row) => !row.attended).slice(0, SHOWN).map(customerRow)} onOpen={(id) => onOpen("customers", id)} onAll={() => onView("customers", "unattended")} />
        )}
      </>
    );
  } else if (lead === "inventory") {
    const writes = stock.data?.can ? stock.data.can.create || stock.data.can.edit : false;
    body = (
      <>
        <Action label="Registrar entrada o salida" onRun={writes ? () => onList("inventory") : null} />
        {stock.error ? (
          <Failed error={stock.error} retry={stock.reload} />
        ) : !stock.data ? (
          <Loading />
        ) : stock.data.low_count === 0 ? (
          <Empty>Nada está por agotarse.</Empty>
        ) : (
          <Block title="Por agotarse" icon="box" area="run" count={stock.data.low_count} rows={stockRows(stock.data).slice(0, SHOWN)} onOpen={(id) => onOpen("inventory", id)} onAll={() => onList("inventory")} />
        )}
      </>
    );
  }
  return (
    <div className="home trade">
      <div className="first">
        <HomeApps apps={apps} pair={pair} onApp={onApp} />
      </div>
      {body ? <div className="list zones lead">{body}</div> : null}
    </div>
  );
}

interface TodayProps extends Omit<LeadData, "certificates"> {
  access: PanelAccess;
  base: string;
  lead: Lead | null;
  has: { certificates: boolean; customers: boolean; quotes: boolean; inventory: boolean };
  area: string;
  sent: Found<QuotePage>;
  expiry: Found<Dues>;
  provider: string;
  due: { overdue: number; approve: number };
  onOpen: (tab: Record_, id: number) => void;
  onView: (tab: "customers" | "quotes" | "certificates", view: string) => void;
  onList: (tab: Record_) => void;
  onService: () => void;
}

function Count({ label, onRun }: { label: string; onRun: () => void }) {
  return (
    <ul className="cards">
      <li>
        <button type="button" className="row-link" onClick={onRun}>
          <span className="body">
            <b>{label}</b>
          </span>
          <Icon name="next" />
        </button>
      </li>
    </ul>
  );
}

export function TradeToday({ lead, has, area, dues, expiry, customers, sent, stock, provider, due, onOpen, onView, onList, onService }: TodayProps) {
  const expiring = has.certificates ? dueRows(dues) : [];
  const waiting = has.customers ? (customers.data?.unattended ?? 0) : 0;
  const quiet = has.quotes ? (sent.data?.counts.sent ?? 0) : 0;
  const low = has.inventory ? (stock.data?.low_count ?? 0) : 0;
  const line = providerLine(due);
  const reads = [has.certificates ? expiry : null, has.customers ? customers : null, has.quotes ? sent : null, has.inventory ? stock : null];
  const failed = reads.find((found) => found?.error);
  const pending = reads.some((found) => found && !found.data && !found.error);
  const clear = !pending && !failed && expiring.length + waiting + quiet + low === 0;
  return (
    <div className="today-view">
      <h2 className="today">Hoy</h2>
      <div className="list zones">
        {expiring.length > 0 ? (
          <Block
            title="Certificados"
            icon="award"
            area={area}
            count={expiring.length}
            rows={expiring.slice(0, 3).map(({ row, late }) => ({ id: row.id, title: row.recipient_name, detail: `${late ? "Venció" : "Vence"} ${shortDay(row.expires_at)} · ${row.achievement_name}`, late }))}
            onOpen={(id) => onOpen("certificates", id)}
            onAll={() => onView("certificates", dues && dues.expired.length > 0 ? "expired" : "expiring")}
          />
        ) : null}
        {waiting === 0 ? null : lead === "customers" ? (
          <Count label={waiting === 1 ? "1 cliente sin atender" : `${waiting} clientes sin atender`} onRun={() => onView("customers", "unattended")} />
        ) : (
          <Block title="Sin atender" icon="people" count={waiting} rows={(customers.data?.data ?? []).filter((row) => !row.attended).slice(0, 3).map(customerRow)} onOpen={(id) => onOpen("customers", id)} onAll={() => onView("customers", "unattended")} />
        )}
        {quiet > 0 ? <Block title="Sin respuesta" icon="money" count={quiet} rows={(sent.data?.data ?? []).map(quoteRow)} onOpen={(id) => onOpen("quotes", id)} onAll={() => onView("quotes", "sent")} /> : null}
        {low === 0 || !stock.data ? null : lead === "inventory" ? (
          <Count label={low === 1 ? "1 producto por agotarse" : `${low} productos por agotarse`} onRun={() => onList("inventory")} />
        ) : (
          <Block title="Por agotarse" icon="box" area="run" count={low} rows={stockRows(stock.data).slice(0, 3)} onOpen={(id) => onOpen("inventory", id)} onAll={() => onList("inventory")} />
        )}
      </div>
      {failed?.error ? <Failed error={failed.error} retry={failed.reload} /> : null}
      {pending ? <Loading /> : null}
      {clear ? (
        <section className="first done">
          <span className="tile area-none">
            <Icon name="tick" />
          </span>
          <div>
            <h2>Todo al día</h2>
            <div className="mute">Nada pendiente de tu parte</div>
          </div>
        </section>
      ) : null}
      {line ? (
        <button type="button" className="link more provider-line" onClick={onService}>
          {`Con ${provider}: ${line}`}
        </button>
      ) : null}
    </div>
  );
}
