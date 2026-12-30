"use client";

import { useCallback, useState } from "react";
import { Modal } from "./parts";

export interface Notice {
  key: string;
  title: string;
  body?: string;
  failed?: boolean;
  actions?: { label: string; run: () => void }[];
}

function Line({ notice, done }: { notice: Notice; done?: () => void }) {
  return (
    <>
      <span className="notice-text">
        <b>{notice.title}</b>
        {notice.body ? <span> {notice.body}</span> : null}
      </span>
      {(notice.actions ?? []).map((action) => (
        <button
          type="button"
          className="link"
          key={action.label}
          onClick={() => {
            done?.();
            action.run();
          }}
        >
          {action.label}
        </button>
      ))}
    </>
  );
}

export default function Notices({ items }: { items: Notice[] }) {
  const [open, setOpen] = useState(false);
  const measure = useCallback((node: HTMLDivElement | null) => {
    const page = node?.closest<HTMLElement>(".cp");
    if (!node || !page) return;
    const watch = new ResizeObserver(() => page.style.setProperty("--noticeh", `${node.offsetHeight + 8}px`));
    watch.observe(node);
    return () => {
      watch.disconnect();
      page.style.removeProperty("--noticeh");
    };
  }, []);
  const [first, ...rest] = items;
  if (!first) return null;

  return (
    <div ref={measure} className={first.failed ? "notices failed" : "notices"} role={first.failed ? "alert" : "status"} data-notice={first.key}>
      <Line notice={first} />
      {rest.length > 0 ? (
        <button type="button" className="notices-more" aria-haspopup="dialog" aria-label={`Ver ${rest.length} ${rest.length === 1 ? "aviso más" : "avisos más"}`} onClick={() => setOpen(true)}>
          +{rest.length}
        </button>
      ) : null}
      {open && rest.length > 0 ? (
        <Modal title="Avisos" anchored onClose={() => setOpen(false)}>
          <ul className="notices-list">
            {items.map((notice) => (
              <li key={notice.key} className={notice.failed ? "failed" : undefined}>
                <Line notice={notice} done={() => setOpen(false)} />
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}
    </div>
  );
}
