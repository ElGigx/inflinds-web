"use client";

import { useEffect, useRef, useState } from "react";
import { Icon, type PanelAccess } from "./parts";

export interface Photo {
  id: number;
  name: string;
}

function usePhotoUrls(access: PanelAccess, base: string, photos: Photo[]): Record<number, string> {
  const [urls, setUrls] = useState<Record<number, string>>({});
  const wanted = photos.map((photo) => photo.id).join(",");
  const client = access.client;

  useEffect(() => {
    let gone = false;
    const made: string[] = [];
    void (async () => {
      for (const id of wanted.split(",").filter(Boolean)) {
        try {
          const response = await client.portalFile(`${base}/photos/${id}`);
          const type = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
          if (!["image/jpeg", "image/png", "image/webp"].includes(type)) continue;
          const url = URL.createObjectURL(new Blob([await response.blob()], { type }));
          if (gone) return URL.revokeObjectURL(url);
          made.push(url);
          setUrls((held) => ({ ...held, [Number(id)]: url }));
        } catch {}
      }
    })();
    return () => {
      gone = true;
      made.forEach((url) => URL.revokeObjectURL(url));
      setUrls({});
    };
  }, [client, base, wanted]);

  return urls;
}

function Viewer({ photos, urls, start, onClose }: { photos: Photo[]; urls: Record<number, string>; start: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(start);
  const photo = photos[at];
  const step = (by: number) => setAt((value) => (value + by + photos.length) % photos.length);

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    return () => node?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label={`Foto ${at + 1} de ${photos.length}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") step(-1);
        if (event.key === "ArrowRight") step(1);
      }}
    >
      <div className="viewer-head">
        <p aria-live="polite">
          {at + 1} de {photos.length}
        </p>
        <button type="button" className="icon-btn" aria-label="Cerrar" autoFocus onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {urls[photo.id] ? <img src={urls[photo.id]} alt={`Foto ${at + 1} enviada con el formulario`} /> : <p>Cargando la foto…</p>}
      {photos.length > 1 ? (
        <div className="viewer-steps">
          <button type="button" className="icon-btn to-before" aria-label="Foto anterior" onClick={() => step(-1)}>
            <Icon name="back" />
          </button>
          <button type="button" className="icon-btn to-after" aria-label="Foto siguiente" onClick={() => step(1)}>
            <Icon name="next" />
          </button>
        </div>
      ) : null}
    </dialog>
  );
}

export default function Photos({ access, base, photos }: { access: PanelAccess; base: string; photos: Photo[] }) {
  const urls = usePhotoUrls(access, base, photos);
  const [open, setOpen] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const show = (at: number, button: HTMLButtonElement) => {
    opener.current = button;
    setOpen(at);
  };
  const close = () => {
    setOpen(null);
    window.requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <section className="form-photos" aria-label="Fotos del formulario">
      <ul>
        {photos.map((photo, at) => (
          <li key={photo.id}>
            <button type="button" aria-label={`Ver foto ${at + 1} de ${photos.length}`} onClick={(event) => show(at, event.currentTarget)}>
              <span className="thumb">{urls[photo.id] ? <img src={urls[photo.id]} alt="" /> : null}</span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null ? <Viewer photos={photos} urls={urls} start={open} onClose={close} /> : null}
    </section>
  );
}
