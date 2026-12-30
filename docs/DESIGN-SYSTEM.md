> Fuente de la apariencia común: `npm run sync:ui` copia fuentes, movimiento, tokens y patrones desde el paquete compartido; la página pública es `/design-system/`. Los enlaces de prosa van en tinta con subrayado mostaza y el magenta no es color de enlace.

# Sistema de diseño de Inflinds

> La identidad de marca vigente (color de marca y de rol, logo, fondos, luz, movimiento y panel) está en `/design-system/identity/visual/`, con sus datos en `src/content/design-system/identity.json`. Si choca con este documento, gana la más reciente.

Una marca, dos registros. Este documento se extrajo del código real (`src/app/globals.css`, `src/components/ui.tsx`, `Header.tsx`, `ContactForm.tsx`, `tools/ui.tsx`, `src/app/page.tsx`, `src/app/login/page.tsx`) y se verificó contra `inflinds.com` y `inflinds.com/login` en el navegador el 29-nov-2026 (estilos computados, `document.fonts.ready`).

| Estado | Qué significa |
|---|---|
| **Vigente** | Está en el código de `main` y se sirve en producción |
| **Propuesto** | Aprobado por Miguel el 29-nov-2026 como dirección; todavía no existe como token en este repositorio |

Tailwind 4 sin archivo de configuración: los tokens viven en `@theme` dentro de `globals.css`. `:root` solo declara `--background` (#ffffff) y `--foreground` (#343a40). El sitio no tiene tema oscuro: `color-scheme` es `normal` y no hay reglas `prefers-color-scheme`; lo oscuro son secciones, no un tema.

## 1. Dos registros

| | **Expresivo** | **Aplicativo** |
|---|---|---|
| Dónde | El sitio: inicio, servicios, herramientas, blog, contacto, precios | Las pantallas donde la persona trabaja: cuenta, portal de clientes, academia (`learn.inflinds.com`), entrar y vincular |
| Para qué | Convencer. Profundidad, color y titulares grandes | Operar. Calma, densidad y lectura rápida |
| Estado | Vigente | Propuesto (base: maqueta `cuenta-inflinds.v1.html`) |
| Títulos | Raleway 800 en frase («Sentence case»), con palabras resaltadas en degradado | Raleway 800 en MAYÚSCULAS, una palabra resaltada en color de marca |
| Fondo | Blanco y `paper-soft`, alternados con secciones noche | Crema cálido con superficies blancas; tema oscuro sobre noche |
| Profundidad | Orbes difuminados y mallas radiales | Reglas finas; un solo brillo contenido en la zona de entrada |
| Acción principal | CTA con degradado magenta → naranja | Botón sólido púrpura |
| Radio | 6 · 8 · 12 · 16 · 24 px y píldora | 6 px (opción A, recomendada) o 12/16 px (opción B) |
| Etiquetas | Chip amarillo sobre claro; texto amarillo sobre noche | Chip amarillo para la etiqueta de pantalla; kickers en mono para datos |
| Movimiento | Elevación en hover, flechas que avanzan | Solo apertura de filas y hojas |

### Puente: lo que hace que los dos registros sean la misma marca

1. **Logo y encabezado reales.** El encabezado noche del sitio (`night` al 90 %, 64 px, logo blanco) abre también las pantallas de aplicación.
2. **Chip amarillo.** La etiqueta de pantalla usa el `Eyebrow` del sitio: fondo `yellow`, texto `ink`, Raleway 700, 12 px, mayúsculas, interletra 0,18em.
3. **Púrpura de marca en la acción principal.** `brand` #751CB4 con texto blanco; sobre noche, `brand-on-night` #B982EA con texto noche.
4. **Los acentos del sitio como color de dato.** Amarillo, magenta y naranja marcan cifras, conteos y resaltados; sobre claro se usan sus variantes de texto (§2.3).
5. **Raleway 800 y Lato.** Las mismas dos familias y los mismos pesos.
6. **Un brillo contenido.** La malla `hero-glow` aparece solo en la zona de título de entrar y vincular, a la mitad de su opacidad; nunca dentro de una pantalla de trabajo.
7. **Subrayado amarillo.** El enlace de texto principal lleva el subrayado amarillo de 3 px del sitio.
8. **Noche.** #0E0A1B es el mismo fondo oscuro en las secciones del sitio y en el tema oscuro de la aplicación.

### Qué aplica en cada registro

| Componente o token | Expresivo | Aplicativo |
|---|---|---|
| `brand` #751CB4 | Sí | Sí |
| `brand-on-night` #B982EA | No (sobre noche usa amarillo y blanco) | Sí: marca sobre superficies oscuras |
| `yellow` #FFD80A | Chip, texto sobre noche, subrayado, botón sobre noche | Chip, subrayado, cifras en tema oscuro |
| `magenta`, `orange` | Degradados, CTA, acentos | Solo como color de dato, en variante de texto |
| Degradados (`gradient-cta`, `gradient-brand`, `gradient-banner`, `text-gradient`) | Sí | No |
| Orbes (`blur-3xl`) | Sí | No |
| Malla `hero-glow` | Sí | Solo entrar y vincular, contenida |
| Encabezado noche con logo | Sí, con navegación y CTA | Sí, con logo y «Salir» |
| `Eyebrow` (chip amarillo) | Sí | Sí |
| `PrimaryButton` (degradado) | Sí | No |
| Botón sólido púrpura | Portal de clientes | Sí: la acción principal |
| Texto subrayado (`.link-text`): acción secundaria | Sí | Sí |
| Enlace con subrayado amarillo | Sí | Sí |
| Tarjetas noche con cifras de color | Sí | No |
| Ritmo de secciones claras y oscuras | Sí | No: una superficie continua |
| Pestañas con subrayado, fila plegable, ⓘ, fila deslizable (§10) | No | Sí |
| Kicker en mono, cifras tabulares | No | Sí |
| Tema oscuro | No existe | Sí |

## 2. Color

### 2.1 Marca y acentos (vigente)

| Token | Valor | Papel |
|---|---|---|
| `brand-600` / `brand` | #751CB4 | Color base de la marca. Botón sólido, contorno y texto de `SecondaryButton`, arranque del degradado completo. Contraste sobre blanco 8,1 |
| `brand-50` · `100` · `200` · `300` · `400` · `500` | #F6EFFB · #EAD7F5 · #D6B3EC · #BD88E0 · #9E52D0 · #8A2FC4 | Fondos suaves (`50`), anillo de foco (`100`), bordes (`200`), borde de foco (`400`) |
| `brand-700` · `800` · `900` | #5F1793 · #491271 · #330C50 | Reserva; sin uso frecuente |
| `magenta` / `magenta-600` | #F8049C / #D40385 | Acento de conversión: arranque de `gradient-cta`, viñetas, casillas, texto grande y texto sobre noche |
| `magenta-text` | #C4037B | Magenta para texto pequeño sobre claro: kickers, chips, asteriscos. Contraste 5,8 sobre blanco y 4,9 sobre `magenta/10` |
| `magenta-50` · `300` · `400` | #FDF2F8 · #F9A8D4 · #EC4899 | Fondo de chip, cifra sobre noche, chip translúcido sobre noche |
| `orange` / `orange-600` | #FF8E00 / #E07C00 | Cierre de los degradados y acento gráfico de la tercera línea de servicio |
| `orange-text` | #A85F00 | Naranja para texto pequeño sobre claro. Contraste 4,9 sobre blanco y 4,6 sobre `orange-50` |
| `orange-50` · `300` · `500` | #FFF7ED · #FDBA74 · #F97316 | Fondo de chip, cifra sobre noche, chip translúcido sobre noche |
| `yellow` / `yellow-100` / `yellow-600` | #FFD80A / #FFF6C4 / #E6C100 | Texto sobre noche (13,6), fondo de chip con texto `ink` (8,3), subrayado de enlaces, enlace activo del menú |
| `night` / `night-800` / `night-700` | #0E0A1B / #171130 / #221A40 | Encabezado, pie, hero y secciones oscuras; `night-800` para tarjetas sobre noche |
| `fog-100` … `fog-600` | #F1F5F9 · #E2E8F0 · #CBD5E1 · #94A3B8 · #64748B · #475569 | Escala de grises para texto sobre noche (antes `slate-NNN` de Tailwind). Sobre noche, `fog-300` da 13,1 y `fog-400` 6,9 |

### 2.2 Neutros (vigente)

| Token | Valor | Papel |
|---|---|---|
| `ink` / `ink-900` / `ink-700` | #343A40 / #22262B / #4A525A | Texto. `ink-700` es el texto atenuado del portal |
| `slate` | #5B636B | Párrafos de apoyo. Contraste sobre blanco 6,1 |
| `muted` | #6B7280 | Marcadores de campo y notas |
| `line` | #E7E5EE | Separadores y bordes de tarjeta |
| `field-border` | #8A8696 | Borde de todos los campos. Contraste 3,5 sobre blanco y 3,4 sobre `paper-soft` (WCAG 1.4.11) |
| `paper` / `paper-soft` | #FFFFFF / #FAF9FC | Fondo de página y fondo de sección alterna |
| `paper-cream` / `paper-cream-deep` | #FAF6F0 / #F4EEE4 | Fondo crema de la plataforma, opcional por página: `data-surface="cream"` en la raíz o la clase `.surface-cream` cambian el fondo claro, `paper-soft`, `muted`, `magenta-text`, `orange-text`, `line` y `field-border` a sus valores sobre crema. Aún no se aplica a ninguna página |

### 2.3 Registro aplicativo (propuesto)

| Papel | Claro | Oscuro | De dónde sale |
|---|---|---|---|
| Fondo | #FAF6F0 | #0E0A1B | Oscuro = `night` |
| Superficie | #FFFFFF | #171029 | |
| Tinta | #1B1426 | #F3EEF9 | |
| Atenuado | #665D73 | #A9A0BB | |
| Regla / regla fuerte | tinta al 16 % / 55 % | tinta al 16 % / 60 % | |
| Marca | #751CB4 (`brand`) | **#B982EA** (`brand-on-night`) | El púrpura no contrasta sobre noche; #B982EA da 6,8 |
| Sobre marca | #FFFFFF | #0E0A1B | |
| Dato cálido | #A85F00 | #FFD80A (`yellow`) | `orange` oscurecido hasta ser legible como texto |
| Resaltado | #C4037B | #FF5DBB | `magenta` oscurecido hasta ser legible como texto |
| Correcto / error / aviso | #1B7443 / #B4213F / #8A5A00 | #63D694 / #FF8098 / #FFB84D | |

`#B982EA` sobre blanco da 2,8: es solo para superficies oscuras.

### 2.4 Degradados y cuándo se usa cada uno (expresivo, vigente)

| Clase | Definición | Uso |
|---|---|---|
| `bg-gradient-cta` | 100deg, magenta 0 % → naranja 130 % | La acción de conversión: «Hablemos», «Cuéntanos tu proyecto» |
| `text-gradient-warm` | 100deg, magenta → naranja | Palabras resaltadas de un titular sobre noche |
| `text-gradient` | 100deg, púrpura → magenta 55 % → naranja | Palabras resaltadas sobre claro |
| `bg-gradient-brand` | 120deg, púrpura → magenta 60 % → naranja 120 % | Insignias y sellos (confirmación del formulario) |
| `bg-gradient-banner` | 105deg, naranja −20 % → magenta 30 % → púrpura | El banner de cierre, uno por página |

Un degradado por bloque. El CTA con degradado es uno por vista; las demás acciones van en contorno.

**Excepción de marca decidida por Miguel el 29-nov-2026.** El texto blanco sobre `gradient-cta` mide 3,8 en el extremo magenta y 2,3 en el naranja, por debajo de 4,5. Se conserva el degradado tal cual como firma de la marca; no se oscurece ni se cambia el texto.

Todos los degradados, mallas y colores del sitio se leen de las variables `--color-*`; no hay hex escritos a mano fuera de `@theme`.

## 3. Tipografía

Raleway (600–800, y 800 itálica para nombres de marca), Lato (400, 700) y JetBrains Mono, servidas desde `/fonts/` con la hoja sincronizada por `npm run sync:ui`. En texto Lato no se pide 500 ni 600 (no se cargan): se usan 400 y 700. No hay familia mono en el sitio.

| Nivel | Expresivo (vigente) | Aplicativo (propuesto) |
|---|---|---|
| Titular de página | Raleway 800, 36 → 48 → 60 px, interlínea 1,05, interletra −0,025em, en frase | Raleway 800, `clamp(28px, 7.6vw, 44px)`, interlínea 1, MAYÚSCULAS |
| Título de sección | Raleway 800, 30 → 36 px, interlínea 1,25, en frase | No aplica: una pantalla, un titular |
| Título de tarjeta | Raleway 800 o 700, 18–24 px | Lato 700, 17–19 px |
| Texto de apoyo | Lato 400, 18 px, interlínea 1,625, `slate` | Lato 400, 15 px, atenuado |
| Texto base | Lato 400, 16 px | Lato 400, 17 px, interlínea 1,5 |
| Etiqueta (chip) | Raleway 700, 12 px, mayúsculas, 0,18em | Igual |
| Kicker | Lato 700, 10–11 px, mayúsculas, 0,14em | Mono del sistema, 12 px, mayúsculas, 0,08em |
| Botón | Lato 700, 14–16 px, en frase | Raleway 800, 13 px, mayúsculas, 0,06em |
| Cifras | Raleway 800 en color de acento | Mono 700, tabulares, en color de dato |

En el registro expresivo las mayúsculas quedan solo para chips y kickers.

## 4. Radio

Vigente. Escala estándar de Tailwind: `@theme` no redefine ningún radio.

| Utilidad | Valor | Uso |
|---|---|---|
| `rounded-md` | 6 px | Chip amarillo |
| `rounded-lg` | 8 px | Enlaces del menú |
| `rounded-xl` | 12 px | Campos de formulario y botón de formulario (portal y contacto) |
| `rounded-2xl` | 16 px | CTA con degradado (todos los tamaños), botones de contorno, iconos en recuadro, tarjeta del portal |
| `rounded-3xl` | 24 px | Tarjetas, paneles del menú, banner |
| `rounded-full` | píldora | Chips de acento, orbes, insignias |

Aplicativo (propuesto), a elegir en la maqueta:

| Opción | Controles | Tarjetas y hojas | Lectura |
|---|---|---|---|
| **A (recomendada)** | 6 px | 6 px; hoja inferior 16 px arriba | Conserva la calma de la v1 y coincide con el chip del sitio |
| B | 12 px | 16 px | Los valores que hoy sirve el portal de clientes; más cerca del sitio, menos sobria |

## 5. Botones y enlaces

| Variante | Anatomía (vigente) | Registro |
|---|---|---|
| CTA con degradado (`PrimaryButton`) | `bg-gradient-cta`, texto blanco 700, 12 × 24 px, 16 px de radio, sombra suave; hover sube 2 px y aclara. Un solo componente para cuerpo, encabezado, menú móvil y pie | Expresivo |
| CTA pequeño (`PrimaryButton size="sm"`) | Igual en 14 px y 8 × 16 px, también a 16 px de radio; encabezado y pie, con flecha | Expresivo |
| Botón de formulario | Fondo `brand`, texto blanco 700, alto mínimo 44 px, 12 px de radio: «Enviar mensaje» en contacto y el botón del portal | Sitio y portal |
| Contorno (`SecondaryButton`) | Borde 2 px `brand-200`, texto `brand-600`, fondo blanco; sobre noche, borde blanco al 25 % y texto blanco | Ambos |
| Amarillo sobre noche | Fondo `yellow`, texto `ink`, 16 px de radio | Expresivo |
| Enlace de texto | `ink` 700, 14 px, subrayado `yellow` de 3 px a 4 px del texto; en hover la flecha se separa | Ambos |
| Enlace de prosa | `magenta-text`, 700, subrayado | Expresivo (blog, legales) |

En el registro aplicativo hay un solo botón relleno por pantalla. Desde el 14-dic-2026 la acción secundaria es texto subrayado (`.link-text`): `SecondaryButton` con contorno sigue en páginas ya publicadas y no se usa en pantallas nuevas.

## 6. Chips

| Chip | Anatomía | Uso |
|---|---|---|
| `Eyebrow` claro | Fondo `yellow`, texto `ink`, 6 px de radio, 4 × 10 px | Etiqueta de sección o de pantalla sobre fondo claro |
| `Eyebrow` oscuro | Solo texto `yellow`, sin fondo | Etiqueta sobre noche |
| `AccentTag` | Píldora, 12 px 700 mayúsculas; `brand-50`/`brand-600`, `magenta-50`/`magenta-text`, `orange-50`/`orange-text` | Línea de servicio |
| Chip de estado (aplicativo) | Borde de regla fuerte, mono 11 px mayúsculas, sin relleno | Estado de una fila: «Verificado», «Definida» |

El amarillo nunca es texto sobre fondo claro.

## 7. Superficies

**Tarjetas sobre claro.** Fondo blanco o `paper-soft`, borde 1 px `line`, 24 px de radio, 20 px de relleno. Sin sombra en reposo.

**Tarjetas sobre noche.** Fondo `night-800` al 90 % o blanco al 5 %, borde blanco al 10 %, 16–24 px de radio. Título en blanco, apoyo en gris claro, cifras en amarillo, magenta o naranja, una por tarjeta.

**Orbes.** Círculos de 320–384 px con `blur(64px)`, en `brand-600` al 20–30 % o `magenta` al 15–20 %, anclados fuera de las esquinas de una sección noche con `overflow: hidden`. Máximo dos por sección, uno púrpura y uno magenta.

**Mallas.** `hero-glow` (sobre claro): tres radiales, púrpura 16 % arriba a la izquierda, magenta 12 % arriba a la derecha, naranja 12 % abajo. `hero-glow-night` (sobre noche): púrpura 45 % a la derecha y dos toques.

**Ritmo de secciones (inicio, medido).** noche (hero) → noche → blanco → `paper-soft` → noche → blanco → noche → `paper-soft` → blanco con banner. Cada sección con 80 px de relleno vertical; nunca dos secciones noche con orbes seguidas sin una clara entre ellas después del hero.

**Encabezado y pie.** Encabezado fijo de 64 px, `night` al 90 % con desenfoque de 12 px y borde inferior blanco al 10 %; enlaces 14 px 600 en gris claro, el activo en `yellow` sobre blanco al 5 %. Pie en `night` con un orbe púrpura.

## 8. Campos

Una sola anatomía, la clase `.field`, en contacto, herramientas y portal: radio 12 px, fondo `paper`, borde 1 px `field-border`, relleno 10 × 14 px, texto de 16 px, marcador `muted`; foco con borde `brand-400` y anillo `brand-100` de 2 px. Etiqueta encima en Lato 700. El asterisco de obligatorio va en `magenta-text`.

La variante compacta `.field-sm` (herramientas) solo reduce el relleno a 6 × 10 px y el texto a 14 px; el radio, el borde y el foco son los mismos. Los campos del portal los pinta el SDK y `globals.css` les aplica el mismo borde, radio y foco con `.client-portal.mzp :is(input, select, textarea)`.

Aplicativo (propuesto): alto mínimo 48 px, borde de regla fuerte, fondo de superficie, texto de 17 px, etiqueta 15 px 700 encima; foco con contorno de 2 px separado 2 px.

## 9. Espaciado y movimiento

**Espaciado y grillas.** Escala en base 4 (4, 8, 12, 16, 20, 24, 32, 48, 64, 80), cuatro tramos (hasta 767, 768, 1024 y 1280) y cuatro grillas: página (12 columnas en 1152), trabajo (bloques), contenido y lectura (65 a 75 letras). Las tablas y el ejemplo vivo están en [Grillas y espaciado](https://inflinds.com/design-system/foundations/grid/).

**Movimiento.** Transiciones de color y transformación de 150 ms. Botones que suben 2 px en hover, flechas que se desplazan 4 px, chevrones que giran. Entradas de 300–500 ms solo en la galería del portafolio. Desplazamiento suave en `html`. El registro aplicativo se limita a abrir filas y hojas, y respeta `prefers-reduced-motion`.

## 10. Patrones base de Merez con la piel de Inflinds

La base es de Merez y la marca es del sitio (ADR-016). Estos patrones pertenecen al registro aplicativo.

| Patrón | Nombre de mercado | Con la piel de Inflinds |
|---|---|---|
| Navegación de cuarto nivel | Pestañas con subrayado (*underline tabs*) | En la misma línea del titular. Inactiva: Lato 400 16 px atenuada. Activa: 700 en tinta con barra de 3 px en tinta. Conteo en mono 700 en color de dato. Alto táctil 46 px; se desliza en horizontal en teléfono |
| ⓘ `DetailPeek` | *Popover* en escritorio, hoja inferior (*bottom sheet*) en teléfono | Botón de 44 px (24 px con puntero fino). Tarjeta de 320 px, superficie, borde de regla fuerte, radio de la opción elegida. Hoja con 16 px de radio arriba, agarre, cierre con Escape y devolución del foco |
| Cockpit | Lista de ajustes con filas plegables (*accordion*) y guardado por bloque | Fila: icono de 40 px en recuadro, nombre 700, chip de estado, resumen en mono atenuado, chevrón que gira 90°. Una fila abierta a la vez. Cada bloque guarda lo suyo con un botón sólido púrpura. Lo irreversible («Quitar») pide confirmación dentro de la fila |
| `option-row` | Fila de opciones deslizable (*scrollable chip row*) | Una sola línea con desplazamiento horizontal y `scroll-snap` en teléfono; se envuelve desde 1024 px con puntero fino. Nunca apilada |
| Interruptor | *Switch* | 44 × 24 px; encendido en tinta |
| Entrar | Formulario de acceso | Correo y contraseña primero, separador «o», «Continuar con Google» debajo (ADR-102) |

Cómo llega la marca a una pieza que pinta Merez: las variables `--mzp-accent`, `--mzp-accent-text`, `--mzp-surface`, `--mzp-text`, `--mzp-line`, `--mzp-soft`, `--mzp-muted` y `--mzp-radius` que `globals.css` fija sobre `.client-portal.mzp` y `.mzc`.

### 10.1 Cabecera de una página del sistema de diseño (10-dic-2026)

Las páginas interiores de `/design-system/` son páginas públicas: la cabecera lleva **miga de pan**, no chip de sección. Miguel: «ese chip acá como que no funciona, acá en este tipo de páginas necesitamos es la miga de pan porque son sitios públicos».

- **Miga** (`Breadcrumbs`): `Sistema de diseño / Fundamentos / Tipografía`; el último tramo es el actual, en texto y con `aria-current="page"`; los anteriores son enlaces con su ruta real. Lato 12 px atenuada (`slate`), una sola línea; en teléfono se recorta el tramo intermedio (puntos suspensivos) y el último queda entero. `aria-label="Miga de pan"`.
- **Título** sin chip al lado. En escritorio **el título es el disparador** de la explicación (subrayado punteado al pasar el puntero o al enfocar con teclado, sin ícono); la tarjeta anclada de 336 px repite el título dentro, encima del párrafo.
- **En teléfono** el disparador es el **ⓘ de 44 px** al lado del título, siempre visible, y abre hoja inferior. No se muestran los dos disparadores a la vez (`InfoPeek` variantes `title` e `icon`; el panel de Merez ya lo hacía así).

### 10.2 ¿Qué pieza uso? (24-dic-2026)

Ejemplo vivo en `/design-system/components/which-piece/`.

| Necesidad | Pieza | Accesibilidad | No |
|---|---|---|---|
| Cambiar la información que se lee | Pestañas con línea | Enlaces: `nav` y `aria-current`. Paneles: `tablist` con flechas | Pastillas, pestañas dentro de pestañas |
| Escoger un valor | Bloque de elección (`Choice`), la elegida en azul noche | `radiogroup` con flechas; opciones de 44 px | Óvalos con borde, opciones apiladas |
| Escoger un plazo | Línea de tiempo con la fecha en que vence | `radiogroup`; fechas con año | Calendario, óvalos |
| Acción principal | Un solo botón lleno (`.btn-ink`, o el degradado si es la de empezar) | Verbo y objeto; foco visible | Dos botones llenos juntos |
| Acción secundaria | `.link-text` | Zona de 44 px | Botón ovalado con borde |
| Informar | Texto o lista simple | Lista real (`ul`) | Algo que parezca botón |

El contenido de `/design-system/` sale de `packages/ui` con `npm run sync:ui`; `npm run check:ui-sync` falla si lo publicado quedó atrás. El texto completo para una IA es `/design-system/llms-full.txt` y `npm run check:llms` comprueba que no le falte ningún patrón ni regla.

## 11. Lo que sigue abierto

Corregido el 29-nov-2026 en la rama `feat/design-system-page`: radio del CTA, escala de radios, anatomía de campo, peso 600 de Lato, título de la tarjeta del portal, contraste del magenta y del naranja en texto pequeño, borde de campo, hex y colores fuera de los tokens. El texto blanco sobre el degradado del CTA es una excepción de marca decidida por Miguel (§2.4).

| # | Hallazgo | Medido |
|---|---|---|
| 1 | La rama `feat/design-system` (sin fusionar) publica reglas que el sitio no cumple: «títulos en mayúscula», «amarillo nunca como fondo», «naranja solo dentro del logo» | En vivo: títulos en frase, chip amarillo, naranja en todos los degradados |
| 2 | Las pestañas del portal (`.mzp-tab`: 2 px en color de acento con raya bajo toda la fila) no siguen el patrón de pestañas del §10 | Estilos del SDK |

**Segunda parte de la estructura (hecha en la rama, sin publicar; 2026-12-30).**

| Tema | Dónde quedó |
|---|---|
| Compositor contraído y abierto | `panel-patterns/composer` |
| Conversación: dictado, mensajes largos, sugerencias | `panel-patterns/chat` |
| Documentos dentro del chat | `panel-patterns/chat-documents` |
| Accesos agrupados por color | `panel-patterns/launcher` |
| Gris azulado: estado y servicio | `panel-patterns/status-chips` y `foundations/color` |
| Panel con la marca del cliente | `panel-patterns/client-brand` |
| Una franja de avisos y salir con cambios | `panel-patterns/notifications` y `confirmations` |

Pendiente: los tokens `mine` y `category-service-*` viven en la rama del panel y todavía no en el paquete; los ejemplos usan sus mismos valores en `globals.css`.
