import patternsFile from "@/content/design-system/patterns.json";
import type { Block, DsPage } from "@/lib/ds/model";

type Spec = Omit<DsPage, "section">;

const MEASURES: Block = {
  type: "table",
  head: ["Pieza", "Medida"],
  rows: [
    ["Riel contraído", "64 px"],
    ["Riel expandido", "264 px; 216 en paneles de clientes"],
    ["Barra de arriba", "64 px"],
    ["Borde de la ventana", "12 px abajo y a los lados"],
    ["Entre bloques", "8 px"],
    ["Lados", "25 % de la ventana, entre 256 y 380 px, iguales"],
    ["Centro con dos lados", "600 px o más"],
    ["Contenido del centro", "896 px como máximo; compositor contraído, 672"],
    ["Aire del centro", "24 px como mínimo; 48 si cabe"],
    ["Cabecera de un bloque", "56 px; nombre a 20 px, contenido a 12 y texto a 20"],
    ["Esquinas de bloque", "24 px, iguales en los dos lados"],
  ],
};

const WINDOWS: Block = {
  type: "table",
  head: ["Ventana", "Lados", "Centro", "Qué se ve"],
  rows: [
    ["1024", "256, uno solo", "676", "Se turnan"],
    ["1280", "320, uno solo", "868", "Se turnan"],
    ["1280 con pin", "256 y 256", "668", "Los tres"],
    ["1440", "360 y 360", "620", "Los tres"],
    ["1920", "380 y 380", "1060", "Los tres; el contenido, 896"],
  ],
};

const FORMULA: Block = {
  type: "p",
  text: "riel 64 · 8 · izquierda · 8 · centro · 8 · derecha · 12",
};

export const AUTHORS_TABLE: Block = {
  type: "table",
  head: ["Color", "Quién", "Se nota también por"],
  rows: [
    ["Neutro", "La otra persona, el cliente", "Va a la izquierda y lleva su nombre"],
    ["Azul suave", "Yo, solo en lo que escribo en una conversación", "Va a la derecha y dice «Yo»"],
    ["Amarillo", "Un compañero del equipo", "Lleva su nombre"],
    ["Amarillo con borde discontinuo", "Una nota interna, también la mía", "Lleva el rótulo «Nota»"],
    ["Verde", "La IA", "Lleva el rótulo «IA»"],
  ],
};

export const PATTERN_LEADS: Record<string, Block[]> = {
  composer: [{ type: "example", id: "composer-states", title: "Contraído y abierto", height: 460 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Herramientas, campo y + en reposo", "48 px de alto; contraído, 672 px como máximo"], ["Botones de adentro", "44 px"], ["Abierto", "Comparte bordes con el contenido, 896 px como máximo"], ["Modo", "Fila propia debajo del texto"]] }],
  chat: [{ type: "example", id: "chat-thread", title: "Conversación", height: 760 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Mensaje", "Hasta 85 % del ancho"], ["Mensaje largo", "Se recoge a 3 líneas y abre con «Ver todo»"], ["Sugerencia", "Burbuja pequeña con borde amarillo; zona táctil de 44 px"], ["Entre mensajes seguidos", "4 px; 12 al cambiar de persona"]] }],
  "chat-documents": [{ type: "example", id: "chat-document", title: "Leer un documento en el chat", height: 700 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Documento", "360 px de ancho o más"], ["Al lado", "Si la conversación conserva su espacio"], ["Encima", "Si no cabe; con X en computador y Volver en teléfono"], ["1280 px con la lista fija", "Encima; el pin no se apaga"], ["1440 px con la lista fija", "Al lado"]] }],
  launcher: [{ type: "example", id: "launcher-groups", title: "Accesos agrupados por color", height: 260 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Uno solo de un color", "Ficha suelta"], ["Dos o más", "Carpeta"], ["Fila", "Una sola línea; se desliza"], ["Teléfono", "4 o 5 a la vista"], ["Computador", "6 en la fila"]] }],
  "status-chips": [{ type: "example", id: "state-and-service", title: "Estado y servicio", height: 420 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Estado", "Forma de 14 px: anillo, medio, lleno o con marca"], ["Servicio", "Ficha de 56 px con dibujo y nombre"]] }],
  "client-brand": [{ type: "example", id: "client-brand-demo", title: "Dos marcas inventadas, un mismo panel", height: 560 }, { type: "table", head: ["Del cliente", "Igual para todos"], rows: [["Logo", "Estructura y navegación"], ["Tipografía", "Nombres y dibujos"], ["Colores de acción y selección, fondo", "Colores con significado: área, estado, error, persona e IA"], ["Bordes y esquinas", "Compositor y estados"]] }],
  notifications: [{ type: "example", id: "notice-strip", title: "Una sola franja", height: 240 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Franja", "Una línea"], ["Orden", "Bloqueo, configuración pendiente, notificaciones"], ["Los demás", "«+N»"]] }],
  confirmations: [{ type: "example", id: "leave-unsaved", title: "Salir con cambios", height: 340 }, { type: "table", head: ["Pieza", "Medida"], rows: [["Botones", "44 px; «Seguir editando» recibe el foco"], ["Computador", "Diálogo centrado"], ["Teléfono", "Hoja inferior"]] }],
  "side-menu": [{ type: "example", id: "shell-menu", title: "Menú lateral y segundo riel", height: 780 }, MEASURES],
  "work-blocks": [{ type: "example", id: "shell-app", title: "Cambiar, hacer y trabajar", height: 780 }, FORMULA, MEASURES, WINDOWS],
  "internal-app": [{ type: "example", id: "shell-app", title: "Aplicación interna", height: 780 }, MEASURES],
  "quick-views": [{ type: "example", id: "quick-views", title: "Hoy, Inicio y Chat", height: 110 }],
  "view-switcher": [{ type: "example", id: "list-header", title: "Cabecera de una línea", height: 290 }],
  "human-vs-ai": [{ type: "example", id: "chat-authors", title: "Quién habla en una conversación", height: 420 }, AUTHORS_TABLE],
};

const workBlocks = patternsFile.patterns.find((pattern) => pattern.id === "work-blocks")!;

export const GRID_SPEC: Spec = {
  id: "grid",
  title: "Grillas y espaciado",
  summary: "Una escala de espacio en base 4, cuatro tramos de ancho y cuatro grillas: lo que va junto está más cerca que lo que no.",
  status: "building",
  statusNote: "La grilla de página documenta lo que ya está publicado; la de trabajo todavía no está en una pantalla en producción.",
  updatedOn: "2026-12-30",
  tabs: {
    use: [
      { type: "example", id: "grids", title: "Las cuatro grillas", height: 900 },
      { type: "p", text: "Lo que va junto está más cerca que lo que no. Si dos distancias son iguales, el ojo no sabe agrupar." },
      { type: "h", text: "Escala de espacio", id: "space" },
      {
        type: "table",
        head: ["Token", "px", "Para qué"],
        rows: [
          ["space-1", "4", "Ícono y su texto"],
          ["space-2", "8", "Entre bloques de trabajo; botones y fichas hermanas"],
          ["space-3", "12", "Borde de la ventana; contenido dentro de un bloque"],
          ["space-4", "16", "Borde del teléfono; entre campos"],
          ["space-5", "20", "Texto dentro de un bloque; borde del sitio en teléfono"],
          ["space-6", "24", "Mínimo entre el texto del centro y un bloque; entre grupos"],
          ["space-8", "32", "Entre secciones de una pantalla"],
          ["space-12", "48", "Aire preferido del centro"],
          ["space-16", "64", "Alto de la barra; secciones internas del sitio"],
          ["space-20", "80", "Secciones del sitio"],
        ],
      },
      { type: "list", items: [`Entre bloques de trabajo, 8 px (space-2). ${workBlocks.summary}`, "Entre secciones de una pantalla, 32 px (space-8)."] },
      { type: "links", items: [{ label: workBlocks.name, href: `/design-system/panel-patterns/${workBlocks.id}/`, text: "Qué va en cada bloque de trabajo." }] },
      { type: "h", text: "Tramos", id: "breakpoints" },
      {
        type: "table",
        head: ["Tramo", "Ancho", "Columnas", "Borde", "Canal"],
        rows: [
          ["Teléfono", "hasta 767", "4", "16 (sitio 20)", "8"],
          ["Tableta", "768 a 1023", "8", "24", "16"],
          ["Computador", "1024 a 1279", "12", "24", "24"],
          ["Ancho", "1280 o más", "12", "24", "24"],
        ],
      },
      { type: "p", text: "De 768 a 1023 px el menú queda como un riel de 72 px, con la sección marcada, y se ve una sola lista a la vez." },
      { type: "h", text: "Página: el sitio", id: "page" },
      { type: "list", items: ["12 columnas en un contenedor de 1152 px, centrado.", "Texto corrido de 6 a 8 columnas, máximo 65 letras por línea.", "Dos partes: 7 y 5. Tres tarjetas: 4 cada una.", "En teléfono, una columna; las tarjetas hermanas se deslizan con la siguiente asomando."] },
      { type: "h", text: "Trabajo: paneles y aplicaciones", id: "work" },
      { type: "p", text: "No son columnas: son bloques. Cambiar a la izquierda, hacer al centro y trabajar a la derecha." },
      FORMULA,
      WINDOWS,
      { type: "list", items: ["Los dos lados miden lo mismo.", "Los bloques se distinguen por superficie y separación, sin líneas ni sombras.", "Un espacio de trabajo, como un estudio, un tablero o una agenda, usa todo el ancho libre."] },
      { type: "h", text: "Contenido: dentro del centro o de un bloque", id: "content" },
      {
        type: "table",
        head: ["Pieza", "Regla"],
        rows: [
          ["Accesos", "4 columnas en teléfono y 6 o 7 en computador, iguales. Lo que no cabe se desliza o se agrupa; nunca queda un acceso solo en otra línea."],
          ["Fichas", "Tantas columnas como quepan de 240 px o más, canal 12, mismo alto por fila."],
          ["Formulario", "Una columna. Dos solo para datos cortos que van juntos."],
          ["Filas de lista", "44 px como mínimo, 56 con segunda línea. Nombre a la izquierda y cifra a la derecha."],
          ["Datos de una ficha", "Nombre y valor en dos columnas; en un bloque angosto, el nombre encima."],
        ],
      },
      { type: "h", text: "Lectura: artículos y documentos", id: "reading" },
      { type: "p", text: "Una columna de 65 a 75 letras. Entre párrafos 16, antes de un título 32 y después 12." },
      { type: "yesno", yes: "Pasos de la escala y superficies para separar.", no: "Un valor a mano o una línea para separar dos zonas." },
      { type: "h", text: "Cómo se comprueba", id: "check" },
      { type: "list", ordered: true, items: ["Medir en el navegador: borde de la ventana, entre bloques y del texto del centro al bloque.", "El contenido y el compositor abierto comparten bordes, con 1 px de tolerancia.", "Los dos lados miden lo mismo.", "Ningún valor fuera de la escala en lo nuevo; lo anterior se corrige al tocarlo.", "A 320, 375, 768, 1024, 1280, 1440 y 1920, sin desplazamiento horizontal. También con poco alto y la lista llena."] },
    ],
    code: [{ type: "code", text: "gap: 0.5rem; /* space-2 */\npadding: 0 0.75rem 0.75rem; /* space-3 */\nborder-radius: 1.5rem; /* radio 3xl */\nwidth: clamp(16rem, 25vw, 23.75rem); /* lado */" }],
    a11y: [{ type: "list", items: ["Toda zona táctil mide 44 px o más.", "Separar por superficie no basta solo: cada bloque tiene nombre.", "A 320 px de ancho no hay desplazamiento horizontal."] }],
  },
};
