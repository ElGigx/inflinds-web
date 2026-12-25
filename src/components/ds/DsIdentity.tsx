import { IDENTITY, anchorHex, brandColors, roleColors, type IdentityPart } from "@/lib/ds/identity";

function Chip({ fill, ink, label }: { fill: string; ink?: string; label: string }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="grid h-12 w-full place-items-center rounded-lg border border-line font-display text-sm font-extrabold" style={{ background: fill, color: ink }} aria-hidden="true">
        {ink ? "Aa" : ""}
      </span>
      <span className="text-[11px] leading-tight text-slate">
        {label}
        <span className="block font-mono text-ink">{ink ?? fill}</span>
      </span>
    </span>
  );
}

function Brand() {
  const night = anchorHex("night-900");
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {brandColors().map((brand) => (
        <li key={brand.name} className="rounded-xl border border-line p-4" data-swatch={brand.name}>
          <p className="text-ink">
            <strong className="brand-name text-xl">{brand.name}</strong> <span className="text-sm text-slate">{brand.color}</span>
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Chip fill={brand.fill} label="Relleno" />
            <Chip fill="#FFFFFF" ink={brand.onLight} label={`Sobre claro ${brand.onLightContrast}`} />
            <Chip fill={night} ink={brand.onNight} label={`Sobre noche ${brand.onNightContrast}`} />
          </div>
          <p className="mt-3 text-xs text-slate">
            <span className="font-mono">{brand.token}</span> · {brand.status}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Role() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {roleColors().map((role) => (
        <li key={role.name} className="rounded-xl border border-line p-4" data-swatch={role.name}>
          <p className="text-ink">
            <strong className="font-display text-lg font-extrabold">{role.name}</strong> <span className="text-sm text-slate">{role.color}</span>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Chip fill={role.soft.light} ink={role.ink.light} label="Claro" />
            <Chip fill={role.soft.dark} ink={role.ink.dark} label="Oscuro" />
          </div>
          <p className="mt-3 text-xs text-slate">
            <span className="font-mono">{role.token}</span> · {role.status}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Logo() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-3 rounded-2xl px-4 py-10" style={{ background: anchorHex("night-900") }} role="img" aria-label="Rayo relleno y palabra Inflinds en blanco sobre azul noche">
        <svg viewBox={IDENTITY.bolt.viewBox} className="h-14 w-auto" fill="#FFFFFF" aria-hidden="true">
          <path d={IDENTITY.bolt.path} />
        </svg>
        <span className="brand-name text-4xl text-paper">Inflinds</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left text-sm">
          <tbody>
            {IDENTITY.logo.map(([name, rule, status]) => (
              <tr key={name} className="border-t border-line align-top first:border-t-0">
                <th className="px-3 py-2 font-bold text-ink">{name}</th>
                <td className="px-3 py-2 text-ink">{rule}</td>
                <td className="px-3 py-2 text-xs text-slate">{status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Backgrounds() {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {IDENTITY.backgrounds.map((background) => (
        <li key={background.token} className="overflow-hidden rounded-xl border border-line" data-swatch={background.name}>
          <span className="block h-20" style={{ background: anchorHex(background.token) }} aria-hidden="true" />
          <span className="block p-3 text-sm text-ink">
            <strong className="block font-display font-extrabold">{background.name}</strong>
            <span className="block font-mono text-xs">
              {background.token} · {anchorHex(background.token)}
            </span>
            <span className="mt-1 block">{background.use}</span>
            <span className="mt-1 block text-xs text-slate">{background.status}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Light() {
  const night = anchorHex("night-900");
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {brandColors().map((brand) => (
        <li key={brand.name}>
          <span
            className="block h-28 rounded-xl"
            style={{ background: `radial-gradient(90% 100% at 100% 0%, color-mix(in srgb, ${brand.fill} 34%, transparent) 0%, transparent 70%), ${night}` }}
            aria-hidden="true"
          />
          <span className="mt-1 block text-xs text-slate">Luz de {brand.name}</span>
        </li>
      ))}
    </ul>
  );
}

function CtaButton() {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line p-4">
      <span className="bg-gradient-cta rounded-full px-6 py-3 font-display font-extrabold text-paper" data-swatch="cta">
        Empezar
      </span>
      <p className="min-w-0 flex-1 text-sm text-ink">{IDENTITY.button}</p>
    </div>
  );
}

export default function DsIdentity({ part }: { part: IdentityPart }) {
  switch (part) {
    case "brand":
      return <Brand />;
    case "role":
      return <Role />;
    case "logo":
      return <Logo />;
    case "backgrounds":
      return <Backgrounds />;
    case "light":
      return <Light />;
    case "button":
      return <CtaButton />;
  }
}
