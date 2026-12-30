"use client";

import { useEffect, useRef, useState } from "react";
import { attemptKey, levelView, movementAmount, movementBody, movementName, movementProblem, units, type Attempt, type MovementPage, type MovementType, type Stocked, type StockPage } from "@/lib/client/inventory";
import { formatDay } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { dayOf } from "@/lib/client/work-parts";
import { actionError, Icon, Loading, Modal, More, Problem, useResource, type PanelAccess } from "./parts";
import ViewHead from "./ViewHead";
import { Aside, Back, Failed, RecordHead, Split, useFrame, useSettled, useWide } from "./work-shared";

interface Props {
  access: PanelAccess;
  base: string;
  owner: boolean;
  item: number | "new" | null;
  onItem: (item: number | null) => void;
  text: string;
  onClear: () => void;
}

const PAGE = 100;

function listPath(base: string, text: string, page = 1): string {
  const query = new URLSearchParams({ per_page: String(PAGE) });
  if (text) query.set("search", text);
  if (page > 1) query.set("page", String(page));
  return `${base}/inventory?${query}`;
}

function Level({ row }: { row: Stocked }) {
  const level = levelView(row);
  return <span className={`level ${level.tone}`}>{level.text}</span>;
}

function Internal({ access, base, on, onSaved }: { access: PanelAccess; base: string; on: boolean; onSaved: () => void }) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const save = async (next: boolean) => {
    if (busy.current) return;
    busy.current = true;
    setChosen(next);
    setError("");
    try {
      await access.client.portal(`${base}/inventory/settings`, "PUT", { internal_only: next });
      onSaved();
    } catch (failure) {
      setChosen(null);
      setError(actionError(access, failure));
    } finally {
      busy.current = false;
    }
  };

  return (
    <>
      <div className="internal">
        <label>
          <span>Uso interno</span>
          <input type="checkbox" role="switch" checked={chosen ?? on} onChange={(event) => void save(event.target.checked)} />
        </label>
        <button type="button" className="icon-btn info" aria-haspopup="dialog" aria-label="Qué es Uso interno" onClick={() => setExplaining(true)}>
          <span aria-hidden="true">ⓘ</span>
        </button>
      </div>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {explaining ? (
        <Modal title="Uso interno" anchored onClose={() => setExplaining(false)}>
          <p>Encendido, las cantidades no se muestran en tu página web y ningún producto se oculta por falta de conteo.</p>
        </Modal>
      ) : null}
    </>
  );
}

function Movements({ found }: { found: ReturnType<typeof useResource<MovementPage>> }) {
  return (
    <Aside title="Movimientos">
      {found.error ? <Failed error={found.error} retry={found.reload} /> : null}
      {!found.data ? (
        found.error ? null : <Loading />
      ) : found.data.data.length === 0 ? (
        <p className="mute">Todavía no hay movimientos.</p>
      ) : (
        <ul className="cards">
          {found.data.data.map((row) => (
            <li className="row" key={row.id}>
              <div className="body">
                <b>{movementName(row.type)}</b>
                <div className="mute small">{[row.who, row.at ? formatDay(dayOf(row.at)) : null, row.reason].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="value">{movementAmount(row)}</div>
            </li>
          ))}
        </ul>
      )}
    </Aside>
  );
}

function Sheet({ access, base, row, canEdit, onBack, onMoved }: { access: PanelAccess; base: string; row: Stocked; canEdit: boolean; onBack: () => void; onMoved: (level: Partial<Stocked>) => void }) {
  const moves = useResource<MovementPage>(access, `${base}/inventory/movements?product_id=${row.id}`);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [correcting, setCorrecting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const lock = useRef(false);
  const attempt = useRef<Attempt | null>(null);

  const { desk, talking } = useFrame();
  const tucked = desk && talking;

  const record = async (type: MovementType) => {
    if (lock.current) return;
    const made = movementBody(type, quantity, reason);
    if (made.error !== undefined) return setResult({ ok: false, text: made.error });
    lock.current = true;
    setBusy(true);
    setResult(null);
    attempt.current = attemptKey(attempt.current, JSON.stringify(made.body), () => crypto.randomUUID());
    try {
      const level = await access.client.portal<Partial<Stocked>>(`${base}/inventory/${row.id}/movements`, "POST", made.body, { "Idempotency-Key": attempt.current.key });
      attempt.current = null;
      setQuantity("");
      setReason("");
      setCorrecting(false);
      setResult({ ok: true, text: `Quedó registrado. Hay ${units(level.stock ?? 0)}.` });
      onMoved(level);
      moves.reload();
    } catch (failure) {
      const text = actionError(access, failure);
      setResult({ ok: false, text: failure instanceof ApiError ? movementProblem(failure.status, text, failure.data) : text });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const form = canEdit ? (
        <div className="stock-form">
          <label>
            {correcting ? "Cuánto hay en realidad" : "Cantidad"}
            <input inputMode="numeric" autoComplete="off" value={quantity} onChange={(event) => {
              setQuantity(event.target.value.replace(/\D/g, "").slice(0, 7));
              setResult(null);
            }} />
          </label>
          {correcting ? (
            <label>
              Motivo
              <input autoComplete="off" maxLength={255} value={reason} onChange={(event) => {
                setReason(event.target.value);
                setResult(null);
              }} />
            </label>
          ) : null}
          {result ? (
            <p className={result.ok ? "ok" : "error"} role={result.ok ? "status" : "alert"}>
              {result.text}
            </p>
          ) : null}
          <div className="links">
            {correcting ? (
              <button type="button" className="act" disabled={busy} onClick={() => void record("adjust")}>
                Guardar corrección
              </button>
            ) : (
              <>
                <button type="button" className="act" disabled={busy} onClick={() => void record("out")}>
                  Salió
                </button>
                <button type="button" className="soft" disabled={busy} onClick={() => void record("in")}>
                  Entró
                </button>
              </>
            )}
            <button
              type="button"
              className="link"
              onClick={() => {
                setCorrecting(!correcting);
                setQuantity("");
                setReason("");
                setResult(null);
              }}
            >
              {correcting ? "Cancelar" : "Corregir"}
            </button>
          </div>
        </div>
  ) : null;

  return (
    <>
      <Back label="Inventario" onClick={onBack} />
      <RecordHead title={row.name}>{tucked && canEdit ? <More label="Registrar">{() => form}</More> : null}</RecordHead>
      {row.reference ? <p className="mute">Ref. {row.reference}</p> : null}
      <p className="on-hand">
        <b className={`num level ${levelView(row).tone}`}>{row.stock === null ? "Sin contar" : row.stock <= 0 ? "Agotado" : units(row.stock)}</b>
        {row.stock !== null && row.stock > 0 ? <span className="mute">{row.low ? "Queda poco" : "disponibles"}</span> : null}
      </p>
      {tucked ? null : form}
      <Movements found={moves} />
    </>
  );
}

function useOpened(access: PanelAccess, base: string, id: number | null, listed: Stocked[] | null, pages: number): { row: Stocked | null; missing: boolean; failed: boolean; retry: () => void } {
  const [far, setFar] = useState<{ id: number; row: Stocked | null; failed?: boolean; turn: number } | null>(null);
  const [turn, setTurn] = useState(0);
  const [kept, setKept] = useState<Stocked | null>(null);
  const here = listed?.find((row) => row.id === id) ?? null;
  if (here && JSON.stringify(kept) !== JSON.stringify(here)) setKept(here);
  const known = here ?? (kept?.id === id ? kept : null);
  const searching = id !== null && !known && listed !== null;
  const { client } = access;

  useEffect(() => {
    if (!searching || id === null) return;
    let alive = true;
    void (async () => {
      for (let page = 1; page <= pages; page += 1) {
        const reply = await client.portal<StockPage>(listPath(base, "", page)).catch(() => null);
        const row = reply?.data.find((entry) => entry.id === id) ?? null;
        if (!alive) return;
        if (row || !reply) return setFar({ id, row, failed: !reply, turn });
      }
      if (alive) setFar({ id, row: null, turn });
    })();
    return () => {
      alive = false;
    };
  }, [client, base, id, pages, searching, turn]);

  const done = far?.id === id && far.turn === turn ? far : null;
  return { row: known ?? done?.row ?? null, missing: searching && Boolean(done) && !done?.row && !done?.failed, failed: searching && Boolean(done?.failed), retry: () => setTurn((value) => value + 1) };
}

export default function Inventory({ access, base, owner, item, onItem, text, onClear }: Props) {
  const wide = useWide();
  const wanted = useSettled(text.trim());
  const all = useResource<StockPage>(access, listPath(base, ""));
  const some = useResource<StockPage>(access, wanted ? listPath(base, wanted) : null);
  const shown = wanted ? some : all;
  const [seen, setSeen] = useState<StockPage | null>(null);
  if (all.data && all.data !== seen) setSeen(all.data);
  const [moved, setMoved] = useState<Record<number, Partial<Stocked>>>({});
  const page = all.data ?? seen;
  const rows = shown.data?.data.map((row) => ({ ...row, ...moved[row.id] })) ?? null;
  const picked = typeof item === "number" ? item : wide ? (rows?.[0]?.id ?? null) : null;
  const opened = useOpened(access, base, picked, rows, page?.last_page ?? 1);
  const row = opened.row ? { ...opened.row, ...moved[opened.row.id] } : null;

  if (all.error && !page) return <Failed error={all.error} retry={all.reload} />;
  if (!page) return <Loading />;

  const reload = () => {
    all.reload();
    some.reload();
  };
  const onMoved = (id: number, level: Partial<Stocked>) => {
    setMoved((previous) => ({ ...previous, [id]: level }));
    reload();
  };

  return (
    <>
      {page.reason ? <p className="band">{page.reason}</p> : null}
      <Split
        open={typeof item === "number"}
        list={
          <>
            <ViewHead title="Inventario" />
            {owner ? <Internal access={access} base={base} on={page.internal_only} onSaved={reload} /> : null}
            {page.low_count > 0 ? <p className="low-note">{page.low_count === 1 ? "1 con poco inventario" : `${units(page.low_count)} con poco inventario`}</p> : null}
            {text.trim() ? (
              <button type="button" className="chip-off" onClick={onClear}>
                «{text.trim()}»
                <Icon name="close" />
                <span className="sr">Quitar búsqueda</span>
              </button>
            ) : null}
            {shown.error ? <Failed error={shown.error} retry={shown.reload} /> : null}
            {!rows ? (
              shown.error ? null : <Loading />
            ) : rows.length === 0 ? (
              <p className="mute">{wanted ? "No hay productos con esa búsqueda." : "Todavía no hay productos para contar. Pide que agreguen los tuyos desde Chat."}</p>
            ) : (
              <ul className="cards">
                {rows.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" className="row-link stocked" aria-current={picked === entry.id ? "true" : undefined} onClick={() => onItem(entry.id)}>
                      <span className="body">
                        <b>{entry.name}</b>
                        {entry.reference ? <span className="mute small">{entry.reference}</span> : null}
                      </span>
                      <Level row={entry} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {rows && (shown.data?.total ?? 0) > rows.length ? <p className="mute small">Se muestran {rows.length} de {shown.data?.total}. Busca para encontrar los demás.</p> : null}
          </>
        }
        detail={
          row ? (
            <Sheet key={row.id} access={access} base={base} row={row} canEdit={Boolean(page.can?.edit)} onBack={() => onItem(null)} onMoved={(level) => onMoved(row.id, level)} />
          ) : picked !== null ? (
            <>
              <Back label="Inventario" onClick={() => onItem(null)} />
              {opened.failed ? <Problem message="No pudimos abrir este producto." retry={opened.retry} /> : opened.missing ? <p className="mute">No encontramos este producto. Puede que ya no exista.</p> : <Loading />}
            </>
          ) : null
        }
      />
    </>
  );
}
