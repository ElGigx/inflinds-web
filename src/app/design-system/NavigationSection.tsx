import Icon from "@/components/Icon";
import { Container, SectionHeading } from "@/components/ui";
import { APP_TYPES, AREAS, TOOL_SECTIONS } from "@/lib/routes";

const levels = [
  ["N1", "Área", "Productos · Herramientas · Servicios · Blog · Cuenta. En teléfono, la barra inferior; en escritorio, la barra superior. El logo es el Inicio."],
  ["N2", "Sección", "Dentro de un área: en Herramientas, Todas · Gratis · Apps. Fila deslizable que nunca se apila; cada opción tiene su propia dirección."],
  ["N3", "Pantalla", "Una lista o una ficha: la herramienta gratis, la app, el producto, el artículo."],
  ["N4", "Pestañas arriba", "Dentro de una ficha, en la cabecera de la pantalla. Cada pestaña con su dirección. Nunca pestañas dentro de pestañas."],
  ["N5", "Capa", "No es navegación: entrar con la cuenta, ver un precio completo. Hoja inferior solo en teléfono; diálogo centrado en escritorio. Una capa nunca abre otra capa."],
];

const vocabulary = [
  ["Productos", "Merez, Learn y Llévalo. Cada uno vive en su propio sitio; aquí se resume y se enlaza."],
  ["Herramientas", "Lo que se usa ya para una necesidad. Incluye las herramientas gratis y las apps."],
  ["Herramientas gratis", "Las de un solo uso: se abren, se usan y se cierran. Se nombran por lo que hacen. Viven en /tools/."],
  ["Apps", `Lo pequeño que guarda estado. Siempre con tipo: ${APP_TYPES.web.toLowerCase()} o ${APP_TYPES.desktop.toLowerCase()}. Viven en /apps/.`],
  ["Servicios", "Construir a medida. Incluye «Quién está detrás» y Contacto."],
  ["Blog y Guías", "Artículos, la categoría Guías y la bitácora. Las guías no son un área aparte."],
  ["Cuenta", "La Cuenta Inflinds: entrar, ver o vincular."],
];

export default function NavigationSection() {
  return (
    <section className="py-16 sm:py-20" aria-labelledby="navegacion">
      <Container>
        <SectionHeading
          eyebrow="Navegación"
          title={<span id="navegacion">Cinco áreas, cinco niveles</span>}
          intro="El menú es el mismo en todo el sitio. Lo que ves abajo se pinta con los componentes reales de la barra."
        />

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <article className="rounded-3xl border border-line bg-white p-6">
            <h3 className="font-display font-black text-xl text-ink">Las cinco áreas</h3>
            <ul className="mt-4 divide-y divide-line">
              {AREAS.map((area) => (
                <li key={area.key} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon name={area.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-display font-black text-ink">{area.label}</span>
                    <span className="block text-sm leading-snug text-slate">{area.blurb}</span>
                    <span className="block text-xs tabular-nums text-slate">{area.href}</span>
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-3xl border border-line bg-white p-6">
            <h3 className="font-display font-black text-xl text-ink">Barra inferior (teléfono)</h3>
            <div className="mt-4 overflow-hidden rounded-2xl border border-ink/20 bg-paper dark:border-white/15 dark:bg-night-800">
              <ul className="grid grid-cols-5">
                {AREAS.map((area) => (
                  <li key={area.key} className="flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 text-[11px] font-bold leading-none text-ink-700 aria-[current=true]:text-brand-600" aria-current={area.key === "tools" ? "true" : undefined}>
                    <Icon name={area.icon} className="h-5 w-5" />
                    <span>{area.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-sm text-slate">
              <strong>Sí:</strong> cinco destinos, icono y nombre, mínimo 44 px de alto, margen de seguridad inferior respetado, el activo con <code>aria-current</code>. <strong>No:</strong> un sexto destino ni un menú que se abre encima.
            </p>
            <h3 className="mt-6 font-display font-black text-xl text-ink">Fila de sección (N2)</h3>
            <ul className="option-row mt-3">
              {TOOL_SECTIONS.map((item, index) => (
                <li key={item.href}>
                  <span className="option-pill" aria-current={index === 1 ? "page" : undefined}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate">
              <strong>Sí:</strong> una fila que se desliza, una opción activa. <strong>No:</strong> opciones apiladas en teléfono.
            </p>
          </article>
        </div>

        <h3 className="mt-12 font-display font-black text-xl text-ink">Los cinco niveles</h3>
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line bg-white">
          {levels.map(([code, name, text]) => (
            <div key={code} className="grid gap-1 p-5 md:grid-cols-[4rem_10rem_1fr] md:gap-4">
              <dt className="font-display text-2xl font-black text-brand-600">{code}</dt>
              <dd className="font-display font-black text-ink">{name}</dd>
              <dd className="text-slate leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-12 font-display font-black text-xl text-ink">Vocabulario</h3>
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line bg-white">
          {vocabulary.map(([term, text]) => (
            <div key={term} className="grid gap-1 p-5 md:grid-cols-[12rem_1fr] md:gap-4">
              <dt className="font-display font-black text-ink">{term}</dt>
              <dd className="text-slate leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-slate">
          <strong>Sí:</strong> «herramienta gratis» y «app web» o «app de escritorio». <strong>No:</strong> otras etiquetas para lo mismo.
        </p>
      </Container>
    </section>
  );
}
