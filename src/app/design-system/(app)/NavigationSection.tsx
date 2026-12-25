import Icon from "@/components/Icon";
import { Container, SectionHeading } from "@/components/ui";
import { APP_TYPES, AREAS, TOOL_SECTIONS } from "@/lib/routes";

const levels = [
  ["N1", "Área", "Productos · Herramientas · Servicios · Blog · Cuenta. En escritorio, el megamenú del encabezado: cada área abre un panel con sus secciones y Cuenta es el botón de la derecha. En teléfono, la barra inferior. El logo es el Inicio."],
  ["N2", "Sección", "Dentro de un área. En escritorio vive dentro del panel del megamenú (Herramientas gratis, Apps, Quién está detrás, Bitácora…). En teléfono, una fila deslizable que nunca se apila; cada opción tiene su propia dirección."],
  ["N3", "Pantalla", "Una lista o una ficha: la herramienta gratis, la app, el producto, el artículo."],
  ["N4", "Pestañas arriba", "Dentro de una ficha o pantalla, en la zona de cabecera: pestañas con una línea bajo la activa, en escritorio y en teléfono. Nunca pastillas, ni pestañas dentro de pestañas."],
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
          <article className="rounded-3xl border border-line bg-paper p-6">
            <h3 className="font-display font-extrabold text-xl text-ink">Las cinco áreas</h3>
            <p className="mt-2 text-sm text-slate">
              Escritorio: megamenú. Cada área abre un panel con el estilo de tarjeta noche del encabezado: Productos (Merez, Learn, Llévalo), Herramientas (gratis y apps), Servicios (servicios, quién está detrás, contacto) y Blog (artículos, guías, bitácora, autores).
            </p>
            <ul className="mt-4 divide-y divide-line">
              {AREAS.map((area) => (
                <li key={area.key} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-white/10 dark:text-brand-300">
                    <Icon name={area.icon} className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-display font-extrabold text-ink">{area.label}</span>
                    <span className="block text-sm leading-snug text-slate">{area.blurb}</span>
                    <span className="block text-xs tabular-nums text-slate">{area.href}</span>
                  </span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-3xl border border-line bg-paper p-6">
            <h3 className="font-display font-extrabold text-xl text-ink">Barra de abajo (compositor)</h3>
            <div className="mt-4 overflow-hidden rounded-2xl border border-ink/20 bg-paper dark:border-white/15 dark:bg-night-800">
              <ul className="grid grid-cols-5">
                {AREAS.map((area) => (
                  <li key={area.key} className="flex h-[var(--tabbar-h)] flex-col items-center justify-center gap-1 text-[11px] font-bold leading-none text-ink-700 aria-[current=true]:text-brand-600 dark:aria-[current=true]:text-brand-300" aria-current={area.key === "tools" ? "true" : undefined}>
                    <Icon name={area.icon} className="h-5 w-5" />
                    <span>{area.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-sm text-slate">
              <strong>Sí:</strong> una sola barra fija con buscar, los accesos, armar y ver el total; en el teléfono el menú se abre desde la hamburguesa. <strong>No:</strong> dos barras ni nada que tape el contenido o el botón de pagar.
            </p>
            <h3 className="mt-6 font-display font-extrabold text-xl text-ink">Fila de sección (N2, solo teléfono)</h3>
            <ul className="underline-tabs mt-3">
              {TOOL_SECTIONS.map((item, index) => (
                <li key={item.href}>
                  <span className="underline-tab" aria-current={index === 1 ? "page" : undefined}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-slate">
              <strong>Sí:</strong> una sola línea que se desliza, con línea bajo la activa, solo por debajo de 1024 px. <strong>No:</strong> pastillas con contorno ni opciones apiladas.
            </p>
            <h3 className="mt-6 font-display font-extrabold text-xl text-ink">Pestañas con línea (N4)</h3>
            <ul className="underline-tabs mt-3">
              <li><span className="underline-tab" aria-current="page">Qué hace</span></li>
              <li><span className="underline-tab">Precio</span></li>
            </ul>
            <p className="mt-3 text-sm text-slate">
              <strong>Sí:</strong> una línea bajo la pestaña activa, cada una con su dirección. <strong>No:</strong> pastillas para cambiar de sección.
            </p>
          </article>
        </div>

        <h3 className="mt-12 font-display font-extrabold text-xl text-ink">Los cinco niveles</h3>
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line bg-paper">
          {levels.map(([code, name, text]) => (
            <div key={code} className="grid gap-1 p-5 md:grid-cols-[4rem_10rem_1fr] md:gap-4">
              <dt className="font-display text-2xl font-extrabold text-brand-600 dark:text-brand-300">{code}</dt>
              <dd className="font-display font-extrabold text-ink">{name}</dd>
              <dd className="text-slate leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-12 font-display font-extrabold text-xl text-ink">Vocabulario</h3>
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line bg-paper">
          {vocabulary.map(([term, text]) => (
            <div key={term} className="grid gap-1 p-5 md:grid-cols-[12rem_1fr] md:gap-4">
              <dt className="font-display font-extrabold text-ink">{term}</dt>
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
