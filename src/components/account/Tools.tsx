"use client";

import { useState } from "react";
import type { Tool, ToolSection } from "@/lib/client/composer";
import { Icon, Modal } from "./parts";

export default function Tools({ sections, onPick }: { sections: ToolSection[]; onPick: (tool: Tool) => void }) {
  const [open, setOpen] = useState(false);
  if (sections.length === 0) return null;

  return (
    <>
      <button
        type="button"
        className="tools"
        aria-label="Herramientas"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Icon name="sliders" />
      </button>
      {open ? (
        <Modal title="Herramientas" anchored onClose={() => setOpen(false)}>
          {sections.map((section) => (
            <div className="group" key={section.title}>
              <h3>{section.title}</h3>
              <ul className="choose">
                {section.tools.map((tool) => (
                  <li key={`${tool.part}-${tool.kind}-${tool.view}`}>
                    <button
                      type="button"
                      data-tool={`${tool.part}:${tool.view || tool.kind}`}
                      onClick={() => {
                        setOpen(false);
                        onPick(tool);
                      }}
                    >
                      <Icon name={tool.icon} />
                      <span>{tool.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Modal>
      ) : null}
    </>
  );
}
