"use client";

import { useRef, useState } from "react";

const NOTICES = [
  { text: "Sin saldo para el asistente", action: "Recargar" },
  { text: "Falta conectar el correo", action: "Conectar" },
  { text: "3 cosas te esperan", action: "Ver" },
];

export function NoticeStripExample() {
  const [all, setAll] = useState(false);
  const shown = all ? NOTICES : NOTICES.slice(0, 1);
  return (
    <div className="ds-stage rounded-2xl p-3">
      <ul className="space-y-2" aria-label="Avisos">
        {shown.map((notice, index) => (
          <li key={notice.action} className="flex items-center gap-2 rounded-xl bg-paper py-1 pl-4 pr-1 text-sm text-ink" data-notice="">
            <span className="min-w-0 flex-1 truncate">{notice.text}</span>
            <button type="button" className="min-h-11 min-w-11 rounded-lg px-2 font-bold underline">
              {notice.action}
            </button>
            {index === 0 && (
              <button type="button" className="min-h-11 min-w-11 rounded-lg bg-action/10 font-mono font-bold" aria-expanded={all} aria-label={all ? "Ocultar los demás avisos" : "Ver 2 avisos más"} onClick={() => setAll(!all)}>
                {all ? "−" : "+2"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LeaveExample() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState("Galón de pintura blanca");
  const [saved, setSaved] = useState("Galón de pintura blanca");
  const [status, setStatus] = useState("");
  const leave = () => {
    if (value !== saved) dialog.current?.showModal();
    else setStatus("Sin cambios: sale sin preguntar.");
  };
  return (
    <div className="ds-stage h-72 rounded-2xl p-4">
      <label className="block text-sm font-bold text-ink">
        Nombre del producto
        <input className="mt-1 h-12 w-full rounded-xl bg-paper px-4 text-base font-normal text-ink" value={value} onChange={(event) => { setValue(event.target.value); setStatus(""); }} />
      </label>
      <div className="mt-3 flex gap-2">
        <button type="button" className="min-h-11 rounded-xl bg-action px-5 text-sm font-bold text-on-action" onClick={() => { setSaved(value); setStatus("Guardado."); }}>
          Guardar
        </button>
        <button type="button" className="min-h-11 rounded-xl border border-line px-4 text-sm font-bold text-ink" onClick={leave}>
          Salir
        </button>
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-ink">
        {status || "Cambia el nombre y toca Salir."}
      </p>
      <dialog ref={dialog} aria-labelledby="leave-title" className="ds-ask">
        <p id="leave-title" className="font-display text-lg font-extrabold text-ink">
          ¿Salir sin guardar?
        </p>
        <p className="mt-1 text-sm text-ink">Se pierde el cambio del nombre.</p>
        <form method="dialog" className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
          <button type="submit" autoFocus className="min-h-11 rounded-xl bg-action px-5 text-sm font-bold text-on-action">
            Seguir editando
          </button>
          <button type="submit" className="min-h-11 rounded-xl border border-line px-4 text-sm font-bold text-ink" onClick={() => { setValue(saved); setStatus("Saliste sin guardar."); }}>
            Salir sin guardar
          </button>
        </form>
      </dialog>
    </div>
  );
}
