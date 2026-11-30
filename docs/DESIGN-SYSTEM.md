# Sistema de diseño de Inflinds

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
| Títulos | Raleway 900 en frase («Sentence case»), con palabras resaltadas en degradado | Raleway 900 en MAYÚSCULAS, una palabra resaltada en color de marca |
| Fondo | Blanco y `paper-soft`, alternados con secciones noche | Crema cálido con superficies blancas; tema oscuro sobre noche |
| Profundidad | Orbes difuminados y mallas radiales | Reglas finas; un solo brillo contenido en la zona de entrada |
| Acción principal | CTA con degradado magenta → naranja | Botón sólido púrpura |
| Radio | 6 · 8 · 16 · 24 px y píldora | 6 px (opción A, recomendada) o 12/16 px (opción B) |
| Etiquetas | Chip amarillo sobre claro; texto amarillo sobre noche | Chip amarillo para la etiqueta de pantalla; kickers en mono para datos |
| Movimiento | Elevación en hover, flechas que avanzan | Solo apertura de filas y hojas |

### Puente: lo que hace que los dos registros sean la misma marca

1. **Logo y encabezado reales.** El encabezado noche del sitio (`night` al 90 %, 64 px, logo blanco) abre también las pantallas de aplicación.
2. **Chip amarillo.** La etiqueta de pantalla usa el `Eyebrow` del sitio: fondo `yellow`, texto `ink`, Raleway 700, 12 px, mayúsculas, interletra 0,18em.
3. **Púrpura de marca en la acción principal.** `brand` #751CB4 con texto blanco; sobre noche, `brand-on-night` #B982EA con texto noche.
4. **Los acentos del sitio como color de dato.** Amarillo, magenta y naranja marcan cifras, conteos y resaltados; sobre claro se usan sus variantes de texto (§2.3).
5. **Raleway 900 y Lato.** Las mismas dos familias y los mismos pesos.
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
| `SecondaryButton` (contorno) | Sí | Sí, como acción secundaria |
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
| `magenta` / `magenta-600` | #F8049C / #D40385 | Acento de conversión: arranque de `gradient-cta`, viñetas, enlaces de prosa, casillas |
| `orange` / `orange-600` | #FF8E00 / #E07C00 | Cierre de los degradados y acento de la tercera línea de servicio |
| `yellow` / `yellow-100` / `yellow-600` | #FFD80A / #FFF6C4 / #E6C100 | Texto sobre noche (13,6), fondo de chip con texto `ink` (8,3), subrayado de enlaces, enlace activo del menú |
| `night` / `night-800` / `night-700` | #0E0A1B / #171130 / #221A40 | Encabezado, pie, hero y secciones oscuras; `night-800` para tarjetas sobre noche |

### 2.2 Neutros (vigente)

| Token | Valor | Papel |
|---|---|---|
| `ink` / `ink-900` / `ink-700` | #343A40 / #22262B / #4A525A | Texto. `ink-700` es el texto atenuado del portal |
| `slate` | #5B636B | Párrafos de apoyo. Contraste sobre blanco 6,1 |
| `muted` | #6B7280 | Marcadores de campo y notas |
| `line` | #E7E5EE | Bordes y separadores |
| `paper` / `paper-soft` | #FFFFFF / #FAF9FC | Fondo de página y fondo de sección alterna |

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

## 3. Tipografía

Raleway (500–900) para títulos y Lato (300, 400, 700) para texto, cargadas con `next/font` como `--font-raleway` y `--font-lato`. No hay familia mono en el sitio.

| Nivel | Expresivo (vigente) | Aplicativo (propuesto) |
|---|---|---|
| Titular de página | Raleway 900, 36 → 48 → 60 px, interlínea 1,05, interletra −0,025em, en frase | Raleway 900, `clamp(28px, 7.6vw, 44px)`, interlínea 1, MAYÚSCULAS |
| Título de sección | Raleway 900, 30 → 36 px, interlínea 1,25, en frase | No aplica: una pantalla, un titular |
| Título de tarjeta | Raleway 900 o 700, 18–24 px | Lato 700, 17–19 px |
| Texto de apoyo | Lato 400, 18 px, interlínea 1,625, `slate` | Lato 400, 15 px, atenuado |
| Texto base | Lato 400, 16 px | Lato 400, 17 px, interlínea 1,5 |
| Etiqueta (chip) | Raleway 700, 12 px, mayúsculas, 0,18em | Igual |
| Kicker | Lato 700, 10–11 px, mayúsculas, 0,14em | Mono del sistema, 12 px, mayúsculas, 0,08em |
| Botón | Lato 700, 14–16 px, en frase | Raleway 900, 13 px, mayúsculas, 0,06em |
| Cifras | Raleway 900 en color de acento | Mono 700, tabulares, en color de dato |

En el registro expresivo las mayúsculas quedan solo para chips y kickers.

## 4. Radio

Vigente. `@theme` redefine `--radius-xl` a 1rem y `--radius-2xl` a 1,5rem, así que las utilidades no dan el valor por defecto de Tailwind.

| Utilidad | Valor servido | Uso | Apariciones |
|---|---|---|---|
| `rounded-md` | 6 px | Chip amarillo | 6 |
| `rounded-lg` | 8 px | Enlaces del menú, CTA del encabezado, campos de herramientas | 48 |
| portal `--mzp-radius − 4px` | 12 px | Campos y botones del portal de clientes | — |
| `rounded-xl` | 16 px | Botones, campos de contacto, iconos en recuadro, tarjeta del portal | 103 |
| `rounded-2xl` · `rounded-3xl` | 24 px | Tarjetas, paneles del menú, banner | 60 · 25 |
| `rounded-full` | píldora | Chips de acento, orbes, insignias | 56 |

Aplicativo (propuesto), a elegir en la maqueta:

| Opción | Controles | Tarjetas y hojas | Lectura |
|---|---|---|---|
| **A (recomendada)** | 6 px | 6 px; hoja inferior 16 px arriba | Conserva la calma de la v1 y coincide con el chip del sitio |
| B | 12 px | 16 px | Los valores que hoy sirve el portal de clientes; más cerca del sitio, menos sobria |

## 5. Botones y enlaces

| Variante | Anatomía (vigente) | Registro |
|---|---|---|
| CTA con degradado (`PrimaryButton`) | `bg-gradient-cta`, texto blanco 700, 12 × 24 px, 16 px de radio, sombra suave; hover sube 2 px y aclara | Expresivo |
| CTA del encabezado | Igual en 14 px, 8 × 16 px, 8 px de radio, con flecha | Expresivo |
| Contorno (`SecondaryButton`) | Borde 2 px `brand-200`, texto `brand-600`, fondo blanco; sobre noche, borde blanco al 25 % y texto blanco | Ambos |
| Amarillo sobre noche | Fondo `yellow`, texto `ink`, 16 px de radio | Expresivo |
| Sólido púrpura | Fondo `brand`, texto blanco, alto mínimo 44 px | Aplicativo; hoy solo en el portal |
| Enlace de texto | `ink` 700, 14 px, subrayado `yellow` de 3 px a 4 px del texto; en hover la flecha se separa | Ambos |
| Enlace de prosa | `magenta` 600, subrayado | Expresivo (blog, legales) |

En el registro aplicativo hay un solo botón relleno por pantalla; lo que se repite por fila va en contorno.

## 6. Chips

| Chip | Anatomía | Uso |
|---|---|---|
| `Eyebrow` claro | Fondo `yellow`, texto `ink`, 6 px de radio, 4 × 10 px | Etiqueta de sección o de pantalla sobre fondo claro |
| `Eyebrow` oscuro | Solo texto `yellow`, sin fondo | Etiqueta sobre noche |
| `AccentTag` | Píldora, 12 px 700 mayúsculas; `brand-50`/`brand-600`, rosa claro/`magenta`, naranja claro/`orange-600` | Línea de servicio |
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

| Contexto | Anatomía (vigente) |
|---|---|
| Contacto | Radio 16 px, borde `line`, fondo `paper-soft`, 12 × 16 px; foco con borde `brand-400` y anillo `brand-100` de 2 px. Etiqueta 14 px 600 encima; asterisco en `magenta` |
| Herramientas | Radio 8 px, fondo blanco, 14 px tabular; foco con borde `magenta` y anillo `magenta` al 20 %; sufijo de unidad dentro del campo |
| Portal de clientes | Radio 12 px, borde `line`, fondo blanco, 16 px; etiqueta 13,6 px 600 |

Aplicativo (propuesto): alto mínimo 48 px, borde de regla fuerte, fondo de superficie, texto de 17 px, etiqueta 15 px 700 encima; foco con contorno de 2 px separado 2 px.

## 9. Espaciado y movimiento

**Espaciado.** Contenedor de 1152 px (`max-w-6xl`) con 20 px de margen lateral. Secciones a 80 px en vertical (64 px en páginas interiores). Separaciones más usadas: 12, 16 y 24 px; 40–64 px entre columnas. Texto corrido limitado a 672 px.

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

## 11. Lo que el sitio en vivo contradice de su propio código

| # | Hallazgo | Medido |
|---|---|---|
| 1 | El CTA con degradado tiene dos radios: 8 px en el encabezado y 16 px en el cuerpo. Ninguno es píldora | `Header.tsx` usa `rounded-lg`; `PrimaryButton` usa `rounded-xl` |
| 2 | `rounded-2xl` y `rounded-3xl` dan lo mismo (24 px): el paso superior de la escala no existe | `@theme` sube `2xl` a 1,5rem, que es el valor de `3xl` |
| 3 | Tres anatomías de campo: 16 px con foco púrpura, 8 px con foco magenta, 12 px sin estilo de foco propio | `ContactForm.tsx`, `tools/ui.tsx`, portal |
| 4 | Se pide peso 600 en Lato (enlaces del menú, etiquetas, botón del portal) y Lato solo carga 300, 400 y 700 | `layout.tsx` |
| 5 | El título de la tarjeta del portal («Entra con tu correo») sale en Lato 400 de 16,8 px: se lee como texto, no como título | El reinicio de Tailwind quita el peso del `h3` y el portal no lo repone |
| 6 | `magenta` como texto pequeño sobre blanco da 4,0: no llega a 4,5 | Kickers de 10–11 px `text-magenta`, enlaces de prosa |
| 7 | El borde de los campos (`line` sobre blanco) da 1,25: no llega al 3 de un límite de control | Contacto y portal |
| 8 | Los degradados y las mallas llevan hex escritos a mano en vez de las variables `--color-*` | `globals.css` |
| 9 | Se usan colores de la paleta por defecto de Tailwind fuera de los tokens (`slate-300`, `slate-400`, `pink-50`, `orange-50`), y el token propio `slate` comparte nombre con esa escala | `ui.tsx`, `Header.tsx`, `page.tsx` |
| 10 | La rama `feat/design-system` (sin fusionar) publica reglas que el sitio no cumple: «títulos en mayúscula», «amarillo nunca como fondo», «naranja solo dentro del logo» | En vivo: títulos en frase, chip amarillo, naranja en todos los degradados |
| 11 | Las pestañas del portal (`.mzp-tab`: 2 px en color de acento con raya bajo toda la fila) no siguen el patrón de pestañas del §10 | Estilos del SDK |
