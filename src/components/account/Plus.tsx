"use client";

import { useRef, useState } from "react";
import type { Tool, ToolSection } from "@/lib/client/composer";
import type { CreateOption } from "@/lib/client/panel-bar";
import { FILE_ACCEPT } from "@/lib/client/request-types";
import { Icon, Modal } from "./parts";
import { ToolList } from "./Tools";

const ICONS = { request: "file", quote: "money", customer: "people", certificate: "award", company: "building" } as const;

export default function Plus({ create, onCreate, onFile, tools = [], onTool }: { create: CreateOption[]; onCreate: (key: CreateOption["key"]) => void; onFile: ((file: File) => void) | null; tools?: ToolSection[]; onTool?: (tool: Tool) => void }) {
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  if (create.length === 0 && !onFile && tools.length === 0) return null;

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
          setPicking(false);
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
        <Modal title={picking ? "Herramientas" : "Agregar"} anchored onClose={() => setOpen(false)}>
          {picking && onTool ? (
            <ToolList
              sections={tools}
              onPick={(tool) => {
                setOpen(false);
                onTool(tool);
              }}
            />
          ) : null}
          {!picking && tools.length > 0 ? (
            <ul className="choose">
              <li>
                <button type="button" data-tools onClick={() => setPicking(true)}>
                  <Icon name="sliders" />
                  <span>Herramientas</span>
                </button>
              </li>
            </ul>
          ) : null}
          {!picking && create.length > 0 ? (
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
          {!picking && onFile ? (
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
