"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Document } from "@/lib/client/assistant";
import { businessDay, cardLines, fileSize, LARGE_FILE } from "@/lib/client/documents";
import { ApiError } from "@/lib/client/session";
import { pdfLabel, pdfNote, type Quote } from "@/lib/client/work-parts";
import { Icon, type PanelAccess } from "./parts";

export interface Viewing {
  document: Document;
  opener: HTMLElement;
  side: number | null;
}

type Stage =
  | { at: "loading" }
  | { at: "refused" }
  | { at: "failed" }
  | { at: "empty" }
  | { at: "priced"; note: string; label: string }
  | { at: "large"; file: File; url: string }
  | { at: "ready"; file: File; url: string };

export default function DocumentView({ viewing, access, base, onClose }: { viewing: Viewing; access: PanelAccess; base: string; onClose: () => void }) {
  const { document: card, opener, side } = viewing;
  const [stage, setStage] = useState<Stage>({ at: "loading" });
  const [phone] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const made = useRef("");
  const run = useRef(0);
  const close = useRef(onClose);
  const lost = useRef(access.authLost);
  useEffect(() => {
    close.current = onClose;
    lost.current = access.authLost;
  });
  const { client } = access;

  const load = useCallback(
    async (accepted: boolean) => {
      const turn = (run.current += 1);
      const show = (next: Stage) => {
        if (run.current === turn) setStage(next);
      };
      show({ at: "loading" });
      try {
        const found = (await client.portal(`${base}/assistant/documents/${card.key}`)) as { record?: string };
        const path = `${base}/${found.record}`;
        let blob: Blob;
        let name: string;
        if (card.kind === "quote") {
          const quote = (await client.portal(path)) as unknown as Quote & { pdf_short?: boolean };
          const note = pdfNote(quote.pdf, quote.pdf_short);
          if (note && !accepted) return show({ at: "priced", note, label: pdfLabel(quote.pdf) });
          if (run.current !== turn) return;
          blob = await (await client.portalFile(`${path}/pdf`)).blob();
          name = `cotizacion-${card.title}.pdf`;
        } else {
          const certificate = (await client.portal(path)) as { file_url?: string | null; document_number?: string };
          if (!certificate.file_url) return show({ at: "empty" });
          const response = await fetch(certificate.file_url, { credentials: "omit" });
          if (!response.ok) throw new ApiError(response.status, "");
          blob = await response.blob();
          name = `certificado-${certificate.document_number ?? card.id}.pdf`;
        }
        if (run.current !== turn) return;
        const type = ["application/pdf", "image/png", "image/jpeg"].includes(blob.type) ? blob.type : "application/octet-stream";
        const file = new File([blob], name.replace(/[^\p{L}\p{N}._-]+/gu, "-"), { type });
        if (made.current) URL.revokeObjectURL(made.current);
        made.current = URL.createObjectURL(file);
        show({ at: file.size > LARGE_FILE ? "large" : "ready", file, url: made.current });
      } catch (failure) {
        const status = failure instanceof ApiError ? failure.status : 0;
        if (status === 401) lost.current();
        else show({ at: status === 403 || status === 404 ? "refused" : "failed" });
      }
    },
    [client, base, card],
  );

  useEffect(() => {
    const start = window.setTimeout(() => void load(false), 0);
    return () => {
      window.clearTimeout(start);
      run.current += 1;
    };
  }, [load]);

  useEffect(() => () => {
    if (made.current) URL.revokeObjectURL(made.current);
    made.current = "";
  }, []);

  const shut = useCallback(() => {
    if (window.history.state?.documentLayer === card.key) window.history.back();
    else close.current();
  }, [card.key]);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (node && !node.open) {
      if (side === null) node.showModal();
      else node.show();
    }
    heading.current?.focus();
    if (window.history.state?.documentLayer !== card.key) window.history.pushState({ ...window.history.state, documentLayer: card.key }, "");
    const leave = (event: PopStateEvent) => {
      if (window.history.state?.documentLayer === card.key) return;
      event.stopImmediatePropagation();
      close.current();
    };
    let reclaiming = 0;
    const reclaim = () => {
      reclaiming = window.setTimeout(() => {
        if (document.activeElement === frame.current) heading.current?.focus();
      }, 0);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      shut();
    };
    window.addEventListener("popstate", leave, true);
    window.addEventListener("keydown", escape, true);
    window.addEventListener("blur", reclaim);
    return () => {
      window.clearTimeout(reclaiming);
      window.removeEventListener("blur", reclaim);
      window.removeEventListener("popstate", leave, true);
      window.removeEventListener("keydown", escape, true);
      node?.close();
      if (opener.isConnected) opener.focus();
    };
  }, [side, opener, card.key, shut]);

  const said = cardLines(card, { kind: true, status: true }, businessDay());
  const file = stage.at === "ready" || stage.at === "large" ? stage : null;
  const shareable = file !== null && typeof navigator.canShare === "function" && navigator.canShare({ files: [file.file] });
  const inline = stage.at === "ready" && stage.file.type.startsWith("image/");
  const framed = stage.at === "ready" && stage.file.type === "application/pdf" && navigator.pdfViewerEnabled;

  return (
    <dialog
      ref={dialog}
      className={side === null ? "doc-view" : "doc-view side"}
      style={side === null ? undefined : ({ "--doc-left": `${side}px` } as CSSProperties)}
      aria-labelledby="doc-title"
      onCancel={(event) => {
        event.preventDefault();
        shut();
      }}
    >
      <div className="doc-head">
        {phone ? (
          <button type="button" className="back" onClick={shut}>
            <Icon name="back" />
            Volver
          </button>
        ) : null}
        <div>
          <h2 id="doc-title" ref={heading} tabIndex={-1}>
            {said.title}
          </h2>
          {phone ? null : <p className="mute small">{said.lines.join(" · ")}</p>}
        </div>
        {phone ? null : (
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={shut}>
            <Icon name="close" />
          </button>
        )}
      </div>
      <div className={inline || framed ? "doc-body shown" : "doc-body"}>
        {stage.at === "loading" ? <p role="status">Abriendo el documento…</p> : null}
        {stage.at === "refused" ? <p role="alert">No tienes acceso a este documento o ya no está disponible. Pídeselo al dueño del negocio.</p> : null}
        {stage.at === "failed" ? (
          <>
            <p role="alert">No pudimos abrir el documento.</p>
            <button type="button" className="soft" onClick={() => void load(false)}>
              Reintentar
            </button>
          </>
        ) : null}
        {stage.at === "empty" ? <p>Este certificado todavía no tiene documento.</p> : null}
        {stage.at === "priced" ? (
          <>
            <p data-cost="pdf">{stage.note}</p>
            <button type="button" className="act" onClick={() => void load(true)}>
              Ver {stage.label}
            </button>
          </>
        ) : null}
        {stage.at === "large" ? (
          <>
            <p>Es un archivo grande ({fileSize(stage.file.size)}). Puedes descargarlo o verlo aquí.</p>
            <button type="button" className="soft" onClick={() => setStage({ ...stage, at: "ready" })}>
              Ver aquí
            </button>
          </>
        ) : null}
        {framed ? <iframe ref={frame} tabIndex={-1} src={`${stage.url}#toolbar=0&navpanes=0&view=FitH`} title={said.title} /> : null}
        {inline ? <img src={stage.url} alt={card.title} /> : null}
        {stage.at === "ready" && !framed && !inline ? <p>Este navegador no muestra el archivo aquí. Descárgalo para verlo.</p> : null}
      </div>
      {file ? (
        <div className="doc-foot">
          {shareable ? (
            <button type="button" className="soft" onClick={() => void navigator.share({ files: [file.file] }).catch(() => undefined)}>
              Compartir
            </button>
          ) : null}
          {framed ? (
            <button type="button" className="soft" onClick={() => frame.current?.contentWindow?.print()}>
              Imprimir
            </button>
          ) : null}
          <a className="act" href={file.url} download={file.file.name}>
            Descargar
          </a>
        </div>
      ) : null}
    </dialog>
  );
}
