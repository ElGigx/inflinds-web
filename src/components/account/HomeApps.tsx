"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PanelTab } from "@/lib/client/panel";
import { FOLDER_MARKS, ISOTYPES, PART_ISOTYPES, type Isotype } from "@/lib/client/isotypes";
import { areaOf, homeLayout, sixFit, type HomeEntry, type HomeGroup } from "@/lib/client/panel-bar";

function Mark({ name }: { name: Isotype }) {
  return <svg viewBox="66 62 384 384" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ISOTYPES[name] }} />;
}

function Count({ value, late }: { value: number; late: boolean }) {
  if (!value) return null;
  return (
    <span className={late ? "app-count late" : "app-count"}>
      {value > 99 ? "99+" : value}
      {late ? <span className="sr">, hay vencidos</span> : null}
    </span>
  );
}

function Access({ entry, onPick }: { entry: HomeEntry; onPick: (key: PanelTab) => void }) {
  return (
    <button type="button" data-app={entry.key} data-category={areaOf(entry)} onClick={() => onPick(entry.key)}>
      <span className="app-mark">
        <Mark name={PART_ISOTYPES[entry.key] ?? FOLDER_MARKS[areaOf(entry)]} />
        <Count value={entry.count ?? 0} late={entry.late === true} />
      </span>
      <span className="app-name">{entry.label}</span>
    </button>
  );
}

function Bubble({ group, anchor, onClose, onPick }: { group: HomeGroup; anchor: HTMLElement; onClose: () => void; onPick: (key: PanelTab) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (!node.open) node.showModal();
    const place = () => {
      if (window.matchMedia("(max-width: 767px)").matches) {
        node.removeAttribute("style");
        return;
      }
      const page = anchor.closest(".cp");
      const ceiling = (page?.querySelector(".top")?.getBoundingClientRect().bottom ?? 0) + 8;
      const floor = (page?.querySelector(".dock")?.getBoundingClientRect().top ?? window.innerHeight) - 8;
      const wrap = anchor.closest(".wrap")?.getBoundingClientRect();
      const box = anchor.getBoundingClientRect();
      node.style.margin = "0";
      node.style.maxHeight = `${floor - ceiling}px`;
      const height = node.offsetHeight;
      const top = box.bottom + 8 + height <= floor ? box.bottom + 8 : Math.max(ceiling, Math.min(box.top - height - 8, floor - height));
      node.style.top = `${top}px`;
      node.style.left = `${Math.max(wrap?.left ?? 8, Math.min(box.left + box.width / 2 - node.offsetWidth / 2, (wrap?.right ?? window.innerWidth - 8) - node.offsetWidth))}px`;
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [anchor]);

  return (
    <dialog
      ref={dialog}
      className="bubble-apps"
      data-columns={Math.min(4, group.items.length)}
      aria-label={group.label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div>
        <h2>{group.label}</h2>
        <ul className="apps">
          {group.items.map((entry) => (
            <li key={entry.key}>
              <Access entry={entry} onPick={onPick} />
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

export default function HomeApps({ apps, pair, onApp }: { apps: HomeEntry[]; pair: string[]; onApp: (key: PanelTab) => void }) {
  const [open, setOpen] = useState<{ key: string; anchor: HTMLElement } | null>(null);
  const [wide, setWide] = useState(false);
  const watch = useRef<ResizeObserver | null>(null);
  const after = useRef<(() => void) | null>(null);
  const measure = useCallback((node: HTMLUListElement | null) => {
    watch.current?.disconnect();
    if (!node) return;
    watch.current = new ResizeObserver(() => setWide(sixFit(node.parentElement?.clientWidth ?? 0)));
    watch.current.observe(node.parentElement ?? node);
  }, []);
  const slots = homeLayout(apps, wide, pair);
  const group = slots.find((slot) => slot.group && slot.group.key === open?.key)?.group;

  useEffect(() => {
    if (!open) return;
    const back = () => {
      setOpen(null);
      open.anchor.focus();
      const next = after.current;
      after.current = null;
      if (next) window.setTimeout(next, 0);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [open]);

  if (slots.length === 0) return null;

  return (
    <>
      <ul ref={measure} className={wide ? "apps row-places six" : "apps row-places"} aria-label="Accesos">
        {slots.map((slot) =>
          slot.entry ? (
            <li key={slot.entry.key}>
              <Access entry={slot.entry} onPick={onApp} />
            </li>
          ) : (
            <li key={`folder-${slot.group.key}`}>
              <button
                type="button"
                data-folder={slot.group.key}
                data-category={slot.group.key}
                aria-haspopup="dialog"
                aria-expanded={open?.key === slot.group.key}
                onClick={(event) => {
                  event.currentTarget.focus();
                  window.history.pushState(window.history.state, "");
                  setOpen({ key: slot.group.key, anchor: event.currentTarget });
                }}
              >
                <span className="app-mark folder">
                  <Mark name={FOLDER_MARKS[slot.group.key]} />
                  <Count value={slot.group.count} late={slot.group.late} />
                </span>
                <span className="app-name">{slot.group.label}</span>
              </button>
            </li>
          ),
        )}
      </ul>
      {open && group ? (
        <Bubble
          group={group}
          anchor={open.anchor}
          onClose={() => window.history.back()}
          onPick={(key) => {
            after.current = () => onApp(key);
            window.history.back();
          }}
        />
      ) : null}
    </>
  );
}
