# Llamadas a Merez

Lo que el sitio le pide hoy a Merez. Todo sale de `src/lib/content.ts` y `src/components/MerezSdk.tsx`.

## Lectura pública del blog

Sin credencial. Base: `${NEXT_PUBLIC_MEREZ_API_URL}` (o `MEREZ_CONTENT_API_URL` si está definida), por defecto `https://api.merez.co/api/v1`, más `/public/sites/{slug}`. El slug es `MEREZ_SITE_SLUG`, por defecto `inflinds`.

| Qué | Llamada |
|---|---|
| Lista de artículos indexables | `GET /blog/posts?indexable=1&per_page=100&page=N` |
| Un artículo por su ruta | `GET /blog/resolve?path={categoria}/{slug}` |
| Autores | `GET /blog/authors` |
| Un autor | `GET /blog/authors/{slug}` |

Las respuestas se guardan 300 segundos (`REVALIDATE_SECONDS`). Si Merez no responde, la función devuelve `null` o una lista vacía y el sitio muestra su página de «sin publicaciones» en vez de romperse.

## Tarifas anuales

Precios, `/pricing/hosting/` y el armador leen las renovaciones de una sola fuente: el catálogo público del sitio (`GET /catalog/products` con `site_key`, todas las páginas, `src/lib/catalog.ts`) y el mapa de referencias de `src/lib/service-rates.ts`.

Cada servicio es un producto activo, sin plan asociado y con una categoría asignada que no sea `planes` ni `creditos` (sin categoría queda excluido cuando el sitio tiene esas dos), con su valor anual en `price` y su SKU en `reference`: `INF-REN-HOST`, `INF-REN-COM`, `INF-REN-CO`, `INF-REN-MAIL15` (de 1 a 4 buzones, valor por buzón) e `INF-REN-MAIL15-5` (desde 5, valor por buzón). La clave de sitio debe permitir `portfolio` desde el origen del sitio.

Sin el SKU o sin respuesta en 6 segundos se muestra «Se cotiza». `npm run check:catalog` avisa lo que falte.

## SDK de Merez

`MerezSdk` carga `NEXT_PUBLIC_MEREZ_SDK_URL` solo si existe `NEXT_PUBLIC_MEREZ_INGEST_KEY`, y lo inicia con la API, el nombre del socio del chat (`NEXT_PUBLIC_MEREZ_PORTAL_PARTNER`) y la versión de la política de privacidad. Ahí vive la analítica, los formularios y el chat.

## Credenciales

La llave de ingest del SDK es pública por diseño (va en el navegador). Cualquier credencial de servidor es otra cosa y no se pone en el código ni en `NEXT_PUBLIC_*`.
