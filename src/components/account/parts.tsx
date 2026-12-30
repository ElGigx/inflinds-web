"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, type Client } from "@/lib/client/session";

export interface PanelAccess {
  client: Client;
  authLost: () => void;
}

const PATHS = {
  award: <path d="M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12M8.5 14l-1.5 7 5-2.5 5 2.5-1.5-7M9.8 9l1.6 1.6 3-3" />,
  building: <path d="M5 21V4h10v17M15 9h4v12M3 21h18M8 8h4M8 12h4M8 16h4" />,
  sun: <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />,
  clip: <path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7L9.5 17a1.7 1.7 0 0 1-2.4-2.4L15 7" />,
  box: <path d="M2.125 2.875V21.375M21.625 2.875V21.375M2.125 11.875H21.625M2.125 19.625H21.625M5.125 11.875V6.875H10.125V11.875M13.125 19.625V14.625H18.625V19.625" />,
  panel: <path d="M4 5h16v14H4zM10 5v14" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  pin: <path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  send: <path d="M12 19V5M6 11l6-6 6 6" />,
  tick: <polyline points="20 6 9 17 4 12" />,
  home: <path d="M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5" />,
  file: <path d="M6 2h8l5 5v15H6zM14 2v5h5M9 13h6M9 17h6" />,
  card: <path d="M3 5h18v14H3zM3 10h18M7 15h3" />,
  chat: <path d="M3 4h12v9H8l-5 4zM18 9h3v11l-4-3h-7v-1" />,
  bell: <path d="M18 9a6 6 0 0 0-12 0c0 6-2 8-2 8h16s-2-2-2-8M10 21h4" />,
  search: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5" />,
  filter: <path d="M3 4h18l-7 8v7l-4 2v-9z" />,
  next: <path d="M9 6l6 6-6 6" />,
  globe: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />,
  mail: <path d="M3 5h18v14H3zM3 7l9 7 9-7" />,
  shield: <path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5" />,
  service: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </>
  ),
  people: <path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20c.5-3.6 3-5.5 6.5-5.5s6 1.9 6.5 5.5M16 4.5a3.3 3.3 0 0 1 0 6.3M17.5 14.8c2.3.6 3.6 2.4 4 5.2" />,
  money: <path d="M2 7h20v11H2zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M5.5 12.5h.01M18.5 12.5h.01" />,
  phone: <path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2" />,
  plus: <path d="M12 5v14M5 12h14" />,
  sliders: <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4" />,
  dots: <path d="M5 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2M19 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2" />,
  mic: <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11v1a7 7 0 0 0 14 0v-1M12 19v3" />,
  stop: <path d="M7 7h10v10H7z" />,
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

export function Modal({ title, onClose, anchored = false, children }: { title: string; onClose: () => void; anchored?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const leave = () => close.current();
    window.addEventListener("popstate", leave);
    return () => window.removeEventListener("popstate", leave);
  }, []);

  useLayoutEffect(() => {
    const node = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    if (node && !node.open) node.showModal();
    if (node && anchored && opener && window.matchMedia("(min-width: 768px)").matches) {
      const box = opener.getBoundingClientRect();
      node.style.margin = "0";
      const below = box.bottom + 8;
      const fits = below + node.offsetHeight <= window.innerHeight - 8;
      node.style.top = `${Math.max(8, fits ? below : box.top - node.offsetHeight - 8)}px`;
      node.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - node.offsetWidth - 8))}px`;
    }
    heading.current?.focus();
    return () => {
      node?.close();
      opener?.focus();
    };
  }, [anchored]);

  return (
    <dialog
      ref={dialog}
      className={anchored ? "modal pop" : "modal"}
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

export function More({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="icon-btn overflow-menu"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Icon name="dots" />
      </button>
      {open ? (
        <Modal title={label} anchored onClose={() => setOpen(false)}>
          {children(() => setOpen(false))}
        </Modal>
      ) : null}
    </>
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
