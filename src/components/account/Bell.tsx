"use client";

import { useState } from "react";
import type { Attention, AttentionTarget } from "@/lib/client/panel";
import { Icon, Modal } from "./parts";

export default function Bell({ items, unchecked, onOpen }: { items: Attention[]; unchecked: string | null; onOpen: (target: AttentionTarget) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="icon-btn bell" aria-haspopup="dialog" aria-label={items.length ? `Notificaciones: ${items.length} por atender` : "Notificaciones"} onClick={() => setOpen(true)}>
        <Icon name="bell" />
        {items.length ? (
          <span className="count" aria-hidden="true">
            {items.length}
          </span>
        ) : null}
      </button>
      {open ? (
        <Modal title="Por atender" anchored onClose={() => setOpen(false)}>
          {unchecked ? <p className="mute">{unchecked}</p> : items.length === 0 ? <p className="mute">Nada pendiente de tu parte.</p> : null}
          <ul className="notes">
            {items.map((item) => (
              <li key={item.key}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpen(item.target);
                  }}
                >
                  <b>{item.title}</b>
                  <span className={item.late ? "late small" : "mute small"}>{item.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}
    </>
  );
}
