"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";

const HOVER_GRACE_MS = 220;
const CARD_WIDTH = 336;
const CARD_MAX_HEIGHT = 320;
const EDGE = 12;
const DESKTOP = "(min-width: 768px)";

type Box = { left: number; top: number; width: number; maxHeight: number };

/*
 * Explicación de una página, como en el resto del ecosistema: en escritorio el
 * disparador es el propio título (subrayado punteado al pasar o enfocar, sin
 * ícono) y la tarjeta repite el título; en teléfono el disparador es el ⓘ de
 * 44 px, que abre la hoja inferior. Nunca se muestran los dos a la vez.
 */
export default function InfoPeek({
  variant = "icon",
  title,
  label,
  className = "",
  children,
}: {
  variant?: "icon" | "title";
  title: string;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const [desktop, setDesktop] = useState(false);
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const root = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const pinned = useRef(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP);
    const sync = () => {
      setDesktop(media.matches);
      if (!media.matches) setOpen(false);
      else setSheet(false);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (variant !== "icon") return;
    const node = sheetRef.current;
    if (!node) return;
    if (sheet && !node.open) node.showModal();
    else if (!sheet && node.open) node.close();
  }, [sheet, variant]);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const close = useCallback(() => {
    clearTimer();
    pinned.current = false;
    setOpen(false);
  }, [clearTimer]);

  const scheduleClose = useCallback(() => {
    if (pinned.current) return;
    clearTimer();
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setOpen(false);
    }, HOVER_GRACE_MS);
  }, [clearTimer]);

  const openByHover = useCallback(() => {
    clearTimer();
    setOpen(true);
  }, [clearTimer]);

  // La tarjeta se monta fuera del título (portal): nunca hereda su texto.
  const place = useCallback(() => {
    const node = trigger.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const width = Math.min(CARD_WIDTH, window.innerWidth - EDGE * 2);
    const height = Math.min(card.current?.offsetHeight ?? 160, CARD_MAX_HEIGHT);
    const below = window.innerHeight - rect.bottom - EDGE;
    const above = rect.top - EDGE;
    const flip = below < Math.min(height, 220) && above > below;
    const maxHeight = Math.max(120, Math.min(flip ? above : below, CARD_MAX_HEIGHT));
    const left = Math.max(EDGE, Math.min(rect.left, window.innerWidth - width - EDGE));
    setBox({ left, top: flip ? rect.top - Math.min(height, maxHeight) - 8 : rect.bottom + 8, width, maxHeight });
  }, []);

  useLayoutEffect(() => {
    if (!open || !desktop || variant !== "title") return;
    place();
    const onViewport = () => place();
    window.addEventListener("resize", onViewport);
    window.addEventListener("scroll", onViewport, true);
    return () => {
      window.removeEventListener("resize", onViewport);
      window.removeEventListener("scroll", onViewport, true);
    };
  }, [open, desktop, variant, place]);

  useEffect(() => {
    if (!open || !desktop || variant !== "title") return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (root.current?.contains(target) || card.current?.contains(target)) return;
      close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, desktop, variant, close]);

  useEffect(() => clearTimer, [clearTimer]);

  const cardContent = (
    <>
      <p className="font-display text-sm font-extrabold text-ink">{title}</p>
      <div className="mt-2 text-sm leading-relaxed text-slate">{children}</div>
    </>
  );

  const overlay =
    variant === "title" && desktop && open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={card}
            role="dialog"
            aria-label={title}
            onMouseEnter={clearTimer}
            onMouseLeave={scheduleClose}
            style={{
              position: "fixed",
              left: box?.left ?? 0,
              top: box?.top ?? 0,
              width: box?.width ?? CARD_WIDTH,
              maxHeight: box?.maxHeight ?? CARD_MAX_HEIGHT,
              visibility: box ? "visible" : "hidden",
            }}
            className="z-40 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-paper p-4 text-left shadow-layer"
          >
            {cardContent}
          </div>,
          document.body,
        )
      : null;

  if (variant === "title") {
    if (!desktop) return <>{title}</>;
    return (
      <span
        ref={root}
        className={`relative ${className}`}
        onMouseEnter={openByHover}
        onMouseLeave={scheduleClose}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) scheduleClose();
        }}
      >
        <button
          ref={trigger}
          type="button"
          aria-expanded={open}
          onClick={() => {
            if (open && !pinned.current) {
              pinned.current = true;
              clearTimer();
              return;
            }
            if (open) {
              close();
              return;
            }
            pinned.current = true;
            setOpen(true);
          }}
          onFocus={openByHover}
          className="page-head-trigger"
        >
          {title}
        </button>
        {overlay}
      </span>
    );
  }

  if (desktop) return null;

  return (
    <span className={`relative inline-flex flex-none ${className}`}>
      <button
        type="button"
        aria-label={label ?? title}
        aria-expanded={sheet}
        onClick={() => setSheet(true)}
        className="flex h-11 w-11 items-center justify-center rounded-full text-slate transition-colors hover:bg-paper-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
      >
        <Icon name="info" className="h-4 w-4" />
      </button>
      <dialog
        ref={sheetRef}
        className="ds-sheet"
        aria-label={title}
        onClose={() => setSheet(false)}
        onClick={(event) => {
          if (event.target === sheetRef.current) setSheet(false);
        }}
      >
        <div className="p-5">
          <p className="font-display text-lg font-extrabold text-ink">{title}</p>
          <div className="mt-2 text-sm leading-relaxed text-slate">{children}</div>
          <button
            type="button"
            onClick={() => setSheet(false)}
            className="mt-5 min-h-11 w-full rounded-xl border-2 border-action font-bold text-action"
          >
            Cerrar
          </button>
        </div>
      </dialog>
    </span>
  );
}
