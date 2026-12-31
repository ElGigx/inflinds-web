import { APP_TYPES } from "@/lib/routes";

export const START_TITLE = "Una base, cuatro productos";
export const START_SUMMARY = "Inflinds, Merez, Learn y Llévalo comparten los mismos fundamentos, componentes y patrones. Esta página se pinta con la misma base que explica.";
export const START_AI = "Para trabajar con una IA, dale esta dirección:";
export const BRIDGE_TITLE = "Lo que los hace la misma marca";

export const BRIDGE = [
  ["Raleway 800 y Lato", "Titulares, cifras y marcas en Raleway ExtraBold; lectura en Lato; lo técnico en mono. El 900 no existe."],
  ["Tinta para actuar", "Los botones y las pestañas activas son de tinta. El degradado es para entrar, registrarse o empezar."],
  ["Amarillo = lo humano", "Relleno amarillo; sobre claro, la línea y el texto usan su tono mostaza oscuro."],
  ["Un solo juego de íconos", "Trazo 1,5, heredan el color del texto."],
  ["Tarjetas planas", "Regla fina; si son enlace, suben 2 px con la sombra de capa."],
  ["Poco movimiento, con motivo", "Tres tiempos, una curva y un solo bloque de movimiento reducido."],
];

export const LEVELS = [
  ["N1", "Área", "Productos · Herramientas · Servicios · Blog · Cuenta. En escritorio, el megamenú del encabezado: cada área abre un panel con sus secciones y Cuenta es el botón de la derecha. En teléfono, la barra inferior. El logo es el Inicio."],
  ["N2", "Sección", "Dentro de un área. En escritorio vive dentro del panel del megamenú (Herramientas gratis, Apps, Quién está detrás, Bitácora…). En teléfono, una fila deslizable que nunca se apila; cada opción tiene su propia dirección."],
  ["N3", "Pantalla", "Una lista o una ficha: la herramienta gratis, la app, el producto, el artículo."],
  ["N4", "Pestañas arriba", "Dentro de una ficha o pantalla, en la zona de cabecera: pestañas con una línea bajo la activa, en escritorio y en teléfono. Nunca pastillas, ni pestañas dentro de pestañas."],
  ["N5", "Capa", "No es navegación: entrar con la cuenta, ver un precio completo. Hoja inferior solo en teléfono; diálogo centrado en escritorio. Una capa nunca abre otra capa."],
];

export const VOCABULARY = [
  ["Productos", "Merez, Learn y Llévalo. Cada uno vive en su propio sitio; aquí se resume y se enlaza."],
  ["Herramientas", "Lo que se usa ya para una necesidad. Incluye las herramientas gratis y las apps."],
  ["Herramientas gratis", "Las de un solo uso: se abren, se usan y se cierran. Se nombran por lo que hacen. Viven en /tools/."],
  ["Apps", `Lo pequeño que guarda estado. Siempre con tipo: ${APP_TYPES.web.toLowerCase()} o ${APP_TYPES.desktop.toLowerCase()}. Viven en /apps/.`],
  ["Servicios", "Construir a medida. Incluye «Quién está detrás» y Contacto."],
  ["Blog y Guías", "Artículos, la categoría Guías y la bitácora. Las guías no son un área aparte."],
  ["Cuenta", "La Cuenta Inflinds: entrar, ver o vincular."],
];

export const NAV_INTRO = "El menú es el mismo en todo el sitio. Lo que ves abajo se pinta con los componentes reales de la barra.";
export const NAV_AREAS = "Escritorio: megamenú. Cada área abre un panel con el estilo de tarjeta noche del encabezado: Productos (Merez, Learn, Llévalo), Herramientas (gratis y apps), Servicios (servicios, quién está detrás, contacto) y Blog (artículos, guías, bitácora, autores).";
export const TABBAR_YES = "cinco destinos, icono y nombre, mínimo 44 px de alto, margen de seguridad inferior respetado, el activo con";
export const TABBAR_CODE = "aria-current";
export const TABBAR_NO = "un sexto destino ni un menú que se abre encima.";
export const SECTION_ROW_YES = "una fila que se desliza, una opción activa, solo por debajo de 1024 px.";
export const SECTION_ROW_NO = "opciones apiladas en teléfono, ni esta fila en escritorio.";
export const UNDERLINE_YES = "una línea bajo la pestaña activa, cada una con su dirección.";
export const UNDERLINE_NO = "pastillas para cambiar de sección.";
export const WORDS_YES = "«herramienta gratis» y «app web» o «app de escritorio».";
export const WORDS_NO = "otras etiquetas para lo mismo.";
