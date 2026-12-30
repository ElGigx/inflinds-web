import Icon from "@/components/Icon";

const STATES = [
  ["ring", "Propuesta"],
  ["half", "Tomado"],
  ["full", "En marcha"],
  ["done", "Listo"],
];

const SERVICES = [
  ["Plan", "card"],
  ["Facturas", "receipt"],
  ["Ayuda", "info"],
];

export default function ServiceExample() {
  return (
    <div className="ds-stage space-y-4 rounded-2xl p-4">
      <div>
        <p className="mb-2 text-sm font-bold text-ink">Estado: cómo va algo. Forma pequeña y texto.</p>
        <ul className="space-y-1 rounded-2xl bg-paper px-4 py-2">
          {STATES.map(([shape, label]) => (
            <li key={shape} className="flex min-h-9 items-center gap-3 text-sm text-ink">
              <span aria-hidden="true" className={`ds-state ds-state-${shape}`}>
                {shape === "done" ? "✓" : ""}
              </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="mb-2 text-sm font-bold text-ink">Servicio: lo que te presta quien te atiende. Ficha con dibujo y nombre.</p>
        <ul className="flex gap-3">
          {SERVICES.map(([name, icon]) => (
            <li key={name} className="text-center text-sm text-ink">
              <span aria-hidden="true" className="ds-tile ds-soft ds-cat-service mx-auto mb-1">
                <Icon name={icon} />
              </span>
              {name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
