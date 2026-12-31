import rulesFile from "@/content/design-system/rules.json";
import patternsFile from "@/content/design-system/patterns.json";
import type { Block, DsPage } from "@/lib/ds/model";

type Spec = Omit<DsPage, "section">;

export const FOUNDATION_SPECS: Spec[] = [
  {
    id: "color",
    title: "Color y sus roles",
    summary: "Cada color dice quién hace qué: tinta para las acciones, amarillo para lo humano, verde hoja para la IA, azul gris para el estado, rojo óxido para lo roto y naranja para pagar.",
    tabs: {
      use: [
        { type: "p", text: "Los colores no decoran: significan. La lista completa de roles va abajo, con su valor en claro y en oscuro." },
        { type: "list", items: [
          "Tinta = acciones.",
          "Amarillo = lo humano del equipo y las acciones humanas. Relleno en #FFD80A; sobre claro, la línea y el texto usan human-line y human-ink.",
          "En una conversación, azul suave es lo que escribo yo y neutro lo que escribe la otra persona. Ese azul no va en botones, estados ni accesos. El azul está aprobado y en construcción.",
          "Verde hoja = lo que hace la IA.",
          "Azul gris = estado. Se lee por la forma y nunca es color de marca.",
          "El gris azulado tiene dos papeles: estado, una forma pequeña; servicio, una ficha con dibujo y nombre para lo que presta quien te atiende. La ficha de servicio está aprobada y en construcción.",
          "Rojo óxido = lo roto.",
          "Naranja = pagar. Es una señal en el botón, el resumen y el paso del cobro; no rellena el botón.",
          "Azul noche con letra blanca = el valor escogido en un bloque de opciones (selected y on-selected). En oscuro, claro con tinta.",
          "Las cifras destacadas usan figure: mostaza en claro y tinta en oscuro.",
          "Dentro de los ejercicios de aprendizaje, y solo ahí, el acierto es verde y el error rojizo, siempre con su signo.",
        ] },
        { type: "h", text: "Fondo según la página", id: "background" },
        { type: "list", items: [
          "Páginas comerciales: fondo frío.",
          "Páginas de texto (términos, privacidad) y aplicaciones: fondo crema.",
          "Estado: aprobado, en construcción.",
        ] },
        { type: "h", text: "Significado", id: "meaning" },
        { type: "tokens", group: "meaning" },
        { type: "h", text: "Estado", id: "status" },
        { type: "tokens", group: "status" },
        { type: "h", text: "Categorías", id: "category" },
        { type: "tokens", group: "category" },
      ],
      behavior: [
        { type: "ruleList", scope: "foundation" },
        { type: "h", text: "Lo que no se hace" },
        { type: "ruleList", scope: "antiPatterns" },
      ],
      code: [
        { type: "p", text: "Los roles son variables CSS con el mismo nombre que en la tabla. En código se usan los roles, nunca el hexadecimal." },
        { type: "code", text: "background: var(--color-action);\ncolor: var(--color-on-action);\ncolor: var(--color-human-ink);\nborder-color: var(--color-human-line);" },
        { type: "h", text: "Roles medidos" },
        { type: "tokens", group: "roles" },
        { type: "h", text: "Anclas de la paleta" },
        { type: "tokens", group: "anchors" },
      ],
      a11y: [
        { type: "list", items: [
          "La razón de contraste de cada rol va en la tabla de roles: texto normal 4,5:1, texto grande y cifras destacadas 3:1, líneas y bordes 3:1.",
          "El amarillo nunca es texto ni línea sobre fondo claro; sobre noche o carbón sí.",
          "El naranja de pago nunca lleva texto blanco en su paso claro ni es texto pequeño sobre oscuro.",
          "Un estado nunca se distingue solo por color: lleva forma, texto o signo.",
        ] },
      ],
    },
  },
  {
    id: "typography",
    title: "Tipografía",
    summary: "Raleway para titulares, cifras grandes y nombres de marca; Lato para leer; JetBrains Mono para lo técnico.",
    tabs: {
      use: [
        { type: "type" },
        { type: "list", items: [
          "Titulares y cifras grandes: Raleway ExtraBold (800). El peso 900 no existe en la escala.",
          "Nombres de marca: Raleway ExtraBold itálica.",
          "Texto de lectura y botones en paneles: Lato 400 y 700.",
          "Conteos, códigos y etiquetas técnicas: JetBrains Mono.",
          "Los títulos de pantalla van en frase, no en mayúsculas.",
        ] },
      ],
      behavior: [
        { type: "p", text: "Las fuentes se sirven desde el propio dominio, con su licencia OFL al lado. Si fallara la propia, queda un respaldo del sistema." },
      ],
      code: [
        { type: "code", text: "font-family: var(--font-display); /* Raleway */\nfont-family: var(--font-sans); /* Lato */\nfont-family: var(--font-mono); /* JetBrains Mono */" },
        { type: "p", text: "Las tres familias están en /fonts/ como woff2 y se declaran en una sola hoja de estilos sincronizada desde el paquete compartido." },
      ],
      a11y: [
        { type: "list", items: [
          "Texto de cuerpo desde 16 px; nada de lectura por debajo de 12 px.",
          "Interlínea relajada en texto corrido.",
          "Los nombres de marca en itálica no se usan en párrafos largos.",
        ] },
      ],
    },
  },
  {
    id: "shape",
    title: "Forma",
    summary: "Radios, alto de control y espaciado: una escala corta que no se redefine por pantalla.",
    tabs: {
      use: [
        { type: "shape" },
        { type: "list", items: [
          "Control de 8 px y tarjeta de 12 px en paneles.",
          "En sitios de venta, botón de 16 px, campo de 12 px y tarjeta de 24 px.",
          "Los bloques de trabajo de un panel usan el radio de 24 px (3xl).",
          "Todo control táctil mide 44 px como mínimo.",
        ] },
      ],
      behavior: [
        { type: "p", text: "Una tarjeta plana lleva regla fina. Si es un enlace, sube 2 px con la sombra de capa al apuntar, y no se mueve si la persona pide menos movimiento." },
      ],
      code: [{ type: "code", text: "border-radius: 0.5rem; /* control */\nmin-height: 2.75rem; /* 44 px */" }],
      a11y: [{ type: "list", items: ["Zona táctil mínima de 44 por 44 px, aunque el ícono sea más pequeño."] }],
    },
  },
  {
    id: "motion",
    title: "Movimiento",
    summary: "Tres tiempos, una curva que entra frenando y un solo bloque de movimiento reducido.",
    tabs: {
      use: [
        { type: "p", text: "El movimiento enseña algo o no existe. Las capas nacen con un fundido y 8 px desde donde vienen; los sitios no animan secciones al desplazar." },
        { type: "motion" },
      ],
      behavior: [
        { type: "list", items: [
          "Capas: entrada de 180 ms y salida de 130 ms.",
          "Listas: resalte suave al agregar y pliegue al quitar; nada se anima por un refresco automático.",
          "Botones: tono al pasar con ratón y hundido al pulsar.",
          "Portada de venta: profundidad fija y un solo movimiento lento, anillos que respiran fuera del centro. Se detienen en táctil, fuera de pantalla y con menos movimiento.",
        ] },
        { type: "example", id: "rings", title: "Anillos de portada", height: 300 },
      ],
      code: [
        { type: "code", text: "transition: transform var(--motion-normal) var(--ease-decelerate);\n\n@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after {\n    animation-duration: 0.01ms !important;\n    transition-duration: 0.01ms !important;\n  }\n}" },
      ],
      a11y: [
        { type: "list", items: [
          "Con prefers-reduced-motion: reduce no hay elevación, desplazamiento suave ni animaciones.",
          "Solo se animan transform y opacity.",
          "Nada parpadea más de tres veces por segundo.",
        ] },
      ],
    },
  },
  {
    id: "icons",
    title: "Íconos",
    summary: "Un solo juego de trazo 1,5, en currentColor, decorativo por defecto.",
    tabs: {
      use: [
        { type: "icons" },
        { type: "list", items: [
          "Trazo 1,5, terminaciones y uniones redondeadas, cuadrícula de 24.",
          "Heredan el color del texto; tienen color propio solo si significan.",
          "Un botón de solo ícono lleva nombre accesible y zona táctil de 44 px.",
          "Estos íconos son de las acciones de la interfaz. La identidad de una app, carpeta o destino está en Isotipos.",
        ] },
      ],
      behavior: [{ type: "p", text: "El nombre de un ícono se muestra con una etiqueta propia al apuntar o enfocar." }],
      code: [{ type: "code", text: "<Icon name=\"check\" className=\"h-5 w-5\" />" }],
      a11y: [{ type: "list", items: ["Decorativos con aria-hidden; los que significan algo, con nombre accesible."] }],
    },
  },
  {
    id: "rules",
    title: "Reglas",
    summary: "Todas las reglas de comportamiento de la base, cada una con su enlace directo.",
    tabs: {
      use: [{ type: "ruleList", scope: "all" }],
    },
  },
];

function aiButtonBlocks(): Block[] {
  const cost = rulesFile.foundation.find((rule) => rule.startsWith("Un botón verde"));
  const pattern = patternsFile.patterns.find((item) => item.id === "human-vs-ai");
  if (!cost || !pattern) throw new Error("The rule of the AI button is missing");
  return [
    { type: "h", text: "Botón de la IA", id: "ai-button" },
    { type: "p", text: cost },
    { type: "rules", ids: ["actor-colors", "leaf-only-ai", "one-fill-per-kind"] },
    { type: "links", items: [{ label: pattern.name, href: `/design-system/panel-patterns/${pattern.id}/`, text: pattern.summary }] },
  ];
}

export const COMPONENT_SPECS: Spec[] = [
  {
    id: "buttons",
    title: "Botones",
    summary: "Una acción principal llena, con degradado si es la de empezar; la secundaria es texto subrayado.",
    tabs: {
      use: [
        { type: "example", id: "buttons", title: "Botones", height: 180 },
        { type: "yesno", yes: "El degradado es la acción de empezar (entrar, registrarse, empezar), también en el encabezado. La principal que no es de empezar va en tinta y la secundaria como texto subrayado.", no: "Dos botones llenos juntos, un botón ovalado con borde o un botón de pagar relleno de naranja." },
        { type: "p", text: "Estado: aprobado. Algunos sitios todavía muestran la secundaria como botón con borde." },
        ...aiButtonBlocks(),
      ],
      behavior: [{ type: "list", items: ["Al pasar con ratón cambia el tono; al pulsar se hunde un poco.", "El botón de la cabecera pinta el degradado de la casa y no se apaga cuando el contenido trae otro."] }],
      code: [{ type: "code", text: "<PrimaryButton href=\"/contact/\">Hablemos</PrimaryButton>\n<a className=\"link-text\" href=\"/pricing/\">Ver precios</a>" }, { type: "p", text: "El degradado va de cta-from (#D40385) a cta-to (#C2410C) y el texto es blanco." }],
      a11y: [{ type: "list", items: ["Altura mínima de 44 px también en tamaño pequeño.", "Foco visible con contorno de 2 px.", "Contraste del texto blanco sobre el degradado: 4,6:1 o más."] }],
    },
  },
  {
    id: "eyebrow",
    title: "Etiqueta de sección",
    summary: "El chip amarillo que abre una sección: Raleway 800, mayúsculas espaciadas, borde human-line sobre claro.",
    tabs: {
      use: [
        { type: "example", id: "eyebrow", title: "Etiqueta de sección", height: 160 },
        { type: "yesno", yes: "Amarillo como fondo con texto de tinta sobre claro; amarillo como texto solo sobre noche.", no: "Amarillo como texto sobre un fondo claro." },
      ],
      code: [{ type: "code", text: "<Eyebrow>Productos</Eyebrow>\n<Eyebrow tone=\"dark\">Productos</Eyebrow>" }],
      a11y: [{ type: "list", items: ["El texto mide más de 14:1 sobre el amarillo."] }],
    },
  },
  {
    id: "links",
    title: "Enlaces",
    summary: "Una regla para tres lugares: en un párrafo, suelto en una venta, y en menús y tablas.",
    tabs: {
      use: [
        { type: "example", id: "links", title: "Los tres enlaces", height: 260 },
        { type: "table", head: ["Dónde", "Cómo se ve"], rows: [
          ["Dentro de un párrafo", "Tinta con subrayado mostaza, siempre visible."],
          ["Enlace suelto de venta", "Mostaza oscuro en negrita con flecha; amarillo sobre noche."],
          ["Menús, tablas y paneles", "Tinta que se subraya al apuntar."],
        ] },
        { type: "yesno", yes: "Todo enlace dentro de un párrafo lleva subrayado.", no: "Magenta como color de enlace." },
      ],
      code: [{ type: "code", text: "<a className=\"link-sales\">Ver servicios →</a>\n<a className=\"link-sales-night\">Ver servicios →</a>" }],
      a11y: [{ type: "list", items: ["El subrayado no depende solo del color (WCAG 1.4.1).", "El enlace suelto mide 6,3:1 sobre claro."] }],
    },
  },
  {
    id: "cards",
    title: "Tarjetas",
    summary: "Planas en reposo; si son enlace suben 2 px con la sombra de capa.",
    tabs: {
      use: [
        { type: "example", id: "cards", title: "Tarjetas", height: 240 },
        { type: "yesno", yes: "Regla fina, sin sombra en reposo, una cifra de color por tarjeta sobre noche.", no: "Franja lateral de acento, sombra difusa o elevación en una tarjeta que no se abre." },
      ],
      behavior: [{ type: "list", items: ["Con puntero fino, el enlace sube 2 px y gana la sombra de capa.", "Sin elevación si la persona pide menos movimiento.", "Sobre noche no hay sombra: el borde se aclara."] }],
      code: [{ type: "code", text: "<a className=\"card-link rounded-3xl border border-line\">…</a>" }],
      a11y: [{ type: "list", items: ["Toda la tarjeta enlace es un solo destino con un solo nombre accesible."] }],
    },
  },
  {
    id: "fields",
    title: "Campos",
    summary: "Borde de 3:1, foco con anillo de 2 px y etiqueta encima.",
    tabs: {
      use: [
        { type: "example", id: "fields", title: "Campos", height: 240 },
        { type: "list", items: ["Se marca lo opcional con «(opcional)».", "El error va bajo el campo y el foco pasa al primero."] },
      ],
      code: [{ type: "code", text: "<input className=\"field\" />\n<input className=\"field field-sm\" />" }],
      a11y: [{ type: "list", items: ["Etiqueta visible siempre; el marcador de posición no la reemplaza.", "Borde de 3:1 como mínimo contra el fondo."] }],
    },
  },
  {
    id: "price",
    title: "Precio",
    summary: "El valor va completo en precios, tablas y compra; la K queda solo para cifras que resumen.",
    tabs: {
      use: [
        { type: "example", id: "price", title: "Precio", height: 160 },
        { type: "list", items: ["Símbolo con espacio y sin código de moneda.", "Valor completo en tarjetas de plan, tablas, compra, cotizaciones, detalle y documentos.", "K y M solo en cifras sueltas que resumen, como el encabezado de una analítica.", "El código COP solo en pago, factura, lo legal y cuando hay dos monedas."] },
      ],
      code: [{ type: "code", text: "<span className=\"tabular-nums\">{cop(value)}</span>" }],
      a11y: [{ type: "list", items: ["Donde un resumen abrevie, el valor completo es el nombre accesible."] }],
    },
  },
  {
    id: "tabs",
    title: "Pestañas",
    summary: "Para cambiar la información que se lee: pestañas arriba con línea de tinta; nunca pastillas ni pestañas dentro de pestañas.",
    tabs: {
      use: [
        { type: "example", id: "tabs", title: "Pestañas", height: 160 },
        { type: "yesno", yes: "Cada pestaña es una vista con su propia dirección.", no: "Pestañas dentro de pestañas." },
      ],
      code: [{ type: "code", text: "<UnderlineTabs items={items} />" }],
      a11y: [{ type: "list", items: ["La activa lleva aria-current=\"page\" y un subrayado de 2,5 px.", "Zona táctil de 44 px de alto."] }],
    },
  },
  {
    id: "option-row",
    title: "Fila de opciones",
    summary: "Filtros y acciones en una fila que se desliza. No sirve para escoger un valor y no autoriza óvalos con borde.",
    tabs: {
      use: [
        { type: "example", id: "option-row", title: "Fila de opciones", height: 160 },
        { type: "p", text: "Aprobado, en construcción: hoy algunas pantallas todavía muestran opciones con contorno." },
      ],
      code: [{ type: "code", text: "<ul className=\"option-row\"><li><button className=\"link-text\">Exportar</button></li></ul>" }],
      a11y: [{ type: "list", items: ["Cada elemento mide 44 px de alto.", "La fila se puede recorrer con el teclado."] }],
    },
  },
  {
    id: "which-piece",
    title: "¿Qué pieza uso?",
    summary: "Cambiar información, escoger un valor, escoger un plazo, actuar o informar: cada cosa tiene su pieza.",
    tabs: {
      use: [
        { type: "example", id: "which-piece", title: "Las cinco piezas", height: 720 },
        { type: "table", head: ["Necesidad", "Pieza", "No"], rows: [
          ["Cambiar la información que se lee", "Pestañas con línea", "Pastillas ni pestañas dentro de pestañas"],
          ["Escoger un valor", "Bloque de opciones con la elegida en azul noche", "Óvalos con borde ni opciones apiladas"],
          ["Escoger un plazo", "Línea de tiempo con la fecha en que vence", "Calendario ni fechas sin año"],
          ["Actuar", "Un botón lleno y, si hace falta, texto subrayado", "Dos botones llenos juntos"],
          ["Informar", "Texto o lista simple", "Algo que parezca botón"],
        ] },
      ],
      a11y: [{ type: "list", items: ["Toda zona táctil mide 44 px o más.", "Pestañas, bloque y línea de tiempo se recorren con las flechas.", "El foco siempre se ve."] }],
    },
  },
  {
    id: "choice",
    title: "Bloque de opciones",
    summary: "Escoger un valor entre pocos: un bloque, la elegida en azul noche.",
    tabs: {
      use: [
        { type: "example", id: "choice", title: "Bloque de opciones", height: 160 },
        { type: "p", text: "Publicado en merez.co. En los demás productos, aprobado y en construcción." },
        { type: "yesno", yes: "Una línea; si no cabe, se desliza.", no: "Opciones apiladas u óvalos con borde." },
      ],
      code: [{ type: "code", text: "<Choice label=\"Cuántas marcas\" value={value} options={options} onChange={setValue} />" }],
      a11y: [{ type: "list", items: ["Es un radiogroup con nombre.", "Las flechas, Inicio y Fin cambian la opción y el foco.", "Cada opción mide 44 px o más."] }],
    },
  },
  {
    id: "skip-link",
    title: "Saltar al contenido",
    summary: "El primer elemento enfocable de cada página lleva al contenido principal.",
    tabs: {
      use: [{ type: "p", text: "Aparece al recibir el foco con el teclado y lleva al contenido principal, sin pasar por la navegación." }],
      code: [{ type: "code", text: "<a href=\"#content\" className=\"skip-link\">Saltar al contenido</a>\n<main id=\"content\" tabIndex={-1}>" }],
      a11y: [{ type: "list", items: ["Es el primer enfocable del documento.", "El destino recibe el foco al activarlo."] }],
    },
  },
];

export const SITE_PATTERN_SPECS: Spec[] = [
  {
    id: "navigation",
    title: "Navegación del sitio",
    summary: "Megamenú en escritorio y, en teléfono, el menú a la izquierda del isotipo; el logo lleva al inicio.",
    tabs: {
      use: [
                { type: "list", items: [
          "Productos, Herramientas, Servicios, Blog y Cuenta.",
          "En escritorio, el megamenú: cada área abre un panel con sus secciones.",
          "En teléfono, el icono de menú va a la izquierda del isotipo y abre el menú. La barra inferior de cinco destinos queda para las aplicaciones.",
          "Estado: aprobado, en construcción. Hoy inflinds.com todavía usa barra inferior en teléfono.",
          "La pestaña de cabecera de una pantalla lleva subrayado de tinta.",
        ] },
      ],
      behavior: [{ type: "list", items: ["El megamenú se abre al pasar el cursor con 120 ms de espera, y también con clic y teclado.", "Una capa nunca abre otra capa; en teléfono es hoja inferior."] }],
      code: [{ type: "p", text: "El mapa de áreas vive en un solo manifiesto de rutas que alimenta la cabecera, la barra inferior y el mapa del sitio." }],
      a11y: [{ type: "list", items: ["El botón de menú tiene nombre accesible y la sección activa se marca con aria-current.", "No cambia de tema por la preferencia del sistema operativo: el sitio es de un solo tema."] }],
    },
  },
  {
    id: "hero",
    title: "Portada de venta",
    summary: "Fondo noche con brillo, titular en frase y anillos que respiran lejos del centro.",
    tabs: {
      use: [
        { type: "example", id: "rings", title: "Portada", height: 320 },
        { type: "list", items: ["La palabra resaltada sobre noche va en amarillo; sobre claro, en tinta humana.", "Un solo movimiento lento y sin parallax."] },
      ],
      behavior: [{ type: "list", items: ["Los anillos se detienen en pantallas táctiles, fuera de pantalla y con menos movimiento."] }],
      code: [{ type: "code", text: "<HeroRings className=\"-bottom-40 -left-44 h-[30rem] w-[30rem]\" />" }],
      a11y: [{ type: "list", items: ["Los anillos son decorativos y no reciben foco."] }],
    },
  },
  {
    id: "product-card",
    title: "Tarjeta de producto",
    summary: "Logo, nombre en itálica, una línea, «by Inflinds» y el enlace al dominio propio.",
    tabs: {
      use: [
        { type: "example", id: "product-card", title: "Tarjeta de producto", height: 260 },
        { type: "list", items: ["Plataformas por un lado y marketplace por otro.", "El respaldo es texto, nunca parte del logo del producto."] },
      ],
      code: [{ type: "p", text: "Los productos salen de una lista con clase, logo y dominio." }],
      a11y: [{ type: "list", items: ["El logo lleva texto alternativo con el nombre del producto."] }],
    },
  },
  {
    id: "endorsement",
    title: "Respaldo de marca",
    summary: "La misma línea «by Inflinds» en todos los productos y «Cuenta Inflinds» siempre con mayúscula.",
    tabs: {
      use: [
        { type: "list", items: [
          "Cada producto lleva su nombre y la misma línea de respaldo.",
          "Se escribe «Cuenta Inflinds» y nunca «tu cuenta» de un producto.",
          "El selector de productos vive en el menú de cuenta de cada panel; los sitios de venta solo llevan el respaldo y la lista del pie.",
        ] },
      ],
    },
  },
  {
    id: "lead-capture",
    title: "Captación y consentimiento",
    summary: "Los formularios envían el lead; la medición solo ocurre con consentimiento.",
    tabs: {
      use: [
        { type: "list", items: [
          "Aceptar y Rechazar pesan lo mismo en el aviso.",
          "Sin consentimiento, el lead viaja sin seguimiento.",
          "Con consentimiento, el formulario añade los parámetros de campaña y la página de aterrizaje.",
        ] },
      ],
      a11y: [{ type: "list", items: ["Las preferencias se pueden cambiar desde el pie."] }],
    },
  },
];
