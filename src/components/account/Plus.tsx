"use client";

import { useRef, useState } from "react";
import type { CreateOption } from "@/lib/client/panel-bar";
import { FILE_ACCEPT } from "@/lib/client/request-types";
import { Icon, Modal } from "./parts";

const ICONS = { request: "file", quote: "money", customer: "people", certificate: "award", company: "building" } as const;

export default function Plus({ create, onCreate, onFile }: { create: CreateOption[]; onCreate: (key: CreateOption["key"]) => void; onFile: ((file: File) => void) | null }) {
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  if (create.length === 0 && !onFile) return null;

  return (
    <>
      <button
        type="button"
        className="plus"
        aria-label="Agregar"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Icon name="plus" />
      </button>
      {onFile ? (
        <input
          ref={picker}
          type="file"
          hidden
          data-attach
          accept={FILE_ACCEPT}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onFile(file);
          }}
        />
      ) : null}
      {open ? (
        <Modal title="Agregar" anchored onClose={() => setOpen(false)}>
          {create.length > 0 ? (
            <div className="group">
              <h3>Crear</h3>
              <ul className="choose">
                {create.map((option) => (
                  <li key={option.key}>
                    <button
                      type="button"
                      data-create={option.key}
                      onClick={() => {
                        setOpen(false);
                        onCreate(option.key);
                      }}
                    >
                      <Icon name={ICONS[option.key]} />
                      <span>{option.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {onFile ? (
            <div className="group">
              <h3>Adjuntar</h3>
              <ul className="choose">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      picker.current?.click();
                      setOpen(false);
                    }}
                  >
                    <Icon name="clip" />
                    <span>Foto o PDF</span>
                  </button>
                </li>
              </ul>
            </div>
          ) : null}
        </Modal>
      ) : null}
    </>
  );
}
