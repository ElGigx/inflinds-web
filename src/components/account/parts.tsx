"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, type Client } from "@/lib/client/session";

export interface PanelAccess {
  client: Client;
  authLost: () => void;
}

const PATHS = {
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  send: <path d="M12 19V5M6 11l6-6 6 6" />,
  tick: <polyline points="20 6 9 17 4 12" />,
  home: (
    <>
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </>
  ),
  service: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  work: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
    </>
  ),
};

export function Icon({ name, className = "" }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg className={`i ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function errorText(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "No pudimos completar la acción. Inténtalo de nuevo.";
}

export function actionError(access: PanelAccess, error: unknown): string {
  if (error instanceof ApiError && error.status === 401) access.authLost();
  return errorText(error);
}

export function useResource<T>(access: PanelAccess, path: string | null) {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: ApiError | null }>({ path: null, data: null, error: null });
  const [version, setVersion] = useState(0);
  const { client, authLost } = access;

  useEffect(() => {
    if (path === null) return;
    let alive = true;
    client
      .portal<T>(path)
      .then((data) => {
        if (alive) setState({ path, data, error: null });
      })
      .catch((error: unknown) => {
        if (!alive) return;
        const failure = error instanceof ApiError ? error : new ApiError(0, errorText(error));
        if (failure.status === 401) return authLost();
        setState((previous) => ({ path, data: previous.path === path ? previous.data : null, error: failure }));
      });
    return () => {
      alive = false;
    };
  }, [client, authLost, path, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const current = state.path === path;
  return { data: current ? state.data : null, error: current ? state.error : null, loading: path !== null && !current, reload };
}

export function Loading() {
  return (
    <div className="skeleton" role="status">
      <span className="sr">Cargando</span>
      <i />
      <i />
      <i />
    </div>
  );
}

export function Problem({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="problem" role="alert">
      <p>{message}</p>
      {retry ? (
        <button type="button" className="soft" onClick={retry}>
          Intentar de nuevo
        </button>
      ) : null}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    if (node && !node.open) node.showModal();
    heading.current?.focus();
    return () => {
      node?.close();
      opener?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="modal-body">
        <div className="modal-head">
          <h2 ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export async function openFile(response: Response, name: string): Promise<void> {
  const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const inline = type === "application/pdf" || type === "image/png" || type === "image/jpeg";
  const url = URL.createObjectURL(new Blob([await response.blob()], { type: inline ? type : "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
