# Client panel capability map

Where every capability of the previous panel (3c2d752) lives now.

| Today | New place | Checked |
|---|---|---|
| Bottom bar: Home, Requests, Payments, Chat (base) | Today, Home, third access; the rest in Home tiles and the drawer | Chrome: bar reads Today, Home, Chat; Home centred within 1px at 375 and 320 |
| Bottom bar: Home, Customers, Quotes, My service (parts) | Today, Home, third access; the rest in Home tiles and the drawer | Chrome: same bar on a site with customers and quotes; third access by long press, right click, Shift+F10, Account; survives reload |
| Home next-action card (overdue, proposal, purchase order, charge, materials, review, price, due) | Today | Chrome: overdue charge card and pending proposal seen on Today. Purchase order, materials, review, price and due variants not exercised in the browser |
| Work home: unattended customers, draft and sent quotes | Today | Chrome: unattended customers, draft and unanswered quotes on Today |
| Next charge, services, works, loyalty points | Home | Chrome: next charge, services, works and loyalty points |
| My service screen | Drawer and Home tile | Chrome: listed in the drawer, `?tab=service` opens it |
| Requests, payments, chat | Home tiles, drawer, third access | Chrome: direct addresses `?tab=payments`, `?tab=chat`, `?tab=requests&r=1` |
| Composer button "+ Solicitud" / "Seguir" | Plus menu, Create | Chrome: Plus, Request is listed. The "Seguir" resume wording is covered by unit test only |
| Composer button "+ Cliente" / "+ Cotización" | Plus menu, Create | Chrome: new customer and new quote open from Plus |
| Drawer "Pedir algo" | Plus menu, Create | Chrome: Plus lists Request, Quote, Customer |
| Drawer "Pagos", "Trabajo" | Drawer parts list | Chrome: Payments and Work in the drawer; `?tab=work` opens and survives reload |
| Drawer "Abrir Merez", "Mi cuenta", other products, business picker, sign out | Unchanged | Chrome: Account, sign out, business picker. Abrir Merez and other products need a signed account: not exercised, their code did not change |
| Drawer "Tus servicios" | Off by default; each person adds them with "Editar menú" | Chrome: off by default, adding one with Edit menu shows it |
| Search field (global) | Same field | Chrome: typed text with no assistant offers "Pedirlo a Inflinds" and opens a request |
| Customers list own search box | Removed; the bottom field filters the list | Chrome: one search field on the list, filter and clear work |
| "Ir al chat", ask from search | Composer sheet | Not exercised in the browser |
| Assistant (text, voice, recharge) | Composer sheet, and a first tab in Chat | Chrome: Merez first in Chat with microphone, provider chat still writes, "Ir al chat" lands on Chat. Voice recording, sending and recharge not exercised |
| Bell | Unchanged | Chrome: opens with the pending list |
| Addresses (`?tab=`, `?account=`, `r`, `w`, `b`, `i`), back, reload | Unchanged, plus `?tab=today` | Chrome: `?tab=today` with back and reload, direct `customers&i=1` and `b=2`, `?tab=work&b=1`. A specific `w` and `account` not exercised |
| Member, ended link, shared record, own domain | Unchanged behaviour with the new screens | Chrome: member, ended link, shared record. Own domain not exercised |

## New in this batch

| Capability | Where | Checked |
|---|---|---|
| Attach a file | Plus menu; held until a request asks for a file | Chrome: file reaches the request question. Chat cannot take files: the server accepts text only |
| Saved customer in one line, one search control | New quote | Chrome: pick, one line with "Cambiar", body carries the customer |
| Price with thousands separator | New quote | Unit test and Chrome: typing, decimals, caret in the middle |
| Share a quote | Quote detail, when `can.share` | Chrome against a mock: nothing sent before confirming, then `deliver: email` |
| Counts never shift the bar | Today, Home, third access | Chrome: 0, 2, 99+ at 320, 375, 1280. Chat has no unread data yet, its number was injected for the test |

## Lote D: certificates, companies and grouped accesses (2026-12-30)

| Capability | Where now | Checked |
|---|---|---|
| Certificates: views, search, record, upload, generate, edit, renew | Part `certificates`; Home access, drawer, third access, Plus | Chrome against a mock; no real server |
| Issuing companies: list, create, edit | Part `companies` | Chrome against a mock |
| Due certificates | Today (two rows and "Ver todos N"), bell, Today count | Chrome against a mock |
| My service screen | Retired: its parts sit in the Mi servicio group on Home. `?tab=service` goes to Home | Chrome |
| Home accesses | Always one line. Under six places of 88 px: grouped by type, up to five groups (the fifth is `assist`, not sent by the server today); five fit at 375 px and up, otherwise the row scrolls. Six or more places of width: all loose up to six; beyond that the most used loose (daily) and folders. Badges count only what waits on the person | Unit tests and Chrome at 1280, 375, 360, 320, 430 and 200 % labels |
| Third access, "Editar menú", Plus, search | Still offer each part on its own | Chrome for Plus |

### Area colours

| Token | Meaning | Where it may appear |
|---|---|---|
| `area-sell`, `area-publish`, `area-run`, `area-assist` | Sell, publish, run, assist; Merez `category-*` | Tiles, folders, list marks |
| `area-service` | What whoever serves you lends: what was hired, what you pay, the help you ask for. Equivalent of Merez `category-service`, client panels only | Tile and folder. Never buttons, notices, state dots or text |
| `area-none` | Fallback for something without a type | Service rows with unknown kind |

State colours stay as small shapes. All area colours are the same for every client.

Not checked: real server (multipart edit with `_method=PATCH`, limits, credit cost), a real phone, `?account=`, a specific `w`, the client own domain, purchase order, materials and review on Today. `scripts/dev/panel-sample.mjs` still samples the old tabs.

## Merez, credits, team and new routes (2026-12-30)

All checked against local mocks with the server's shapes, not a real server or a real payment.

| Capability | Where now | Checked |
|---|---|---|
| Ask Merez, voice note, confirm and dismiss | Composer sheet and Chat, owner and member | Chrome: ask, apply, dismiss, lost reply. Voice and a real microphone not used |
| Conversation on return, dictation mark, suggested replies | Chat and composer sheet | Chrome |
| Without balance: search and ask the provider as before | Strip "Sin saldo para Merez" with "Recargar" (owner) or "Pídele la recarga al dueño" | Chrome |
| Balance, top up with Wompi, return state, movements, turn auto recharge off | Payments, view "Créditos" (owner) | Chrome up to the checkout address and back |
| Invite, resend, remove | Menu, account, "Equipo" (owner) | Chrome, requests sent to mocks |
| Stage, attended date, customer quotes | Customer record | Chrome: stage change sent; date and quotes seen |
| Quote search and totals by status | Composer field on Cotizaciones when it searches, that is without balance | Chrome for search; totals by status by code only |
| Quote links and revoke | Quote record | Chrome, request sent to mocks |
| Hoy number | From `/today` | Chrome |
| Folder name from the Merez app | Home, "Documentos" | Unit test and Chrome |
| Customers isotype | Merez `app-customers` | Chrome |
| Third access notice | Home only, with room below the content | Chrome |

## Search, tools and wide screens (2026-12-30)

| Capability | Where now | Checked |
|---|---|---|
| Find a customer, quote, certificate, company, request or payment by typing | Matches above the field, with and without balance; typing never calls the assistant; Send does | `panel-screens.mjs`, mock server |
| Filter the open list by typing | Tools, "Buscar en esta pantalla"; without balance the field filters as before | `panel-screens.mjs` on quotes |
| Views and actions of the other parts | Tools button left of the field; nothing that the plus creates | `panel-screens.mjs` |
| Today | Empty groups are not shown; all clear reads "Todo al día"; count and rows come from one response | `panel-screens.mjs` |
| Assistant proposal | Its own bubble; the name shows when the side changes, otherwise only to screen readers | Screenshots |
| Resend and remove a team member | One menu per row; rows are two lines | `panel-screens.mjs` |
| Back on Payments, Credits, Team | In the one-line header | `panel-screens.mjs` |
| Revoke a quote link | Shown with `can.edit` of the links response, which matches the write permission the server requires | Read in the controller |
| Content width | 896 max, same axis as the composer; resting composer 672; chat 672 | 1024, 1280, 1440, 1920 |
| Record open | 1024 to 1279: list and record. From 1280: list, record, related (customer quotes, quote links) | 1024, 1280, 1440, 1920 |
| Talking about a record | From 1280: list, conversation over the composer, record on the right | 1280, 1440, 1920 |
| Side menu (from 768) | 64 px by default, 216 open, remembered per person and business on the device; narrows while a record uses three columns; carries what was added with "Editar menú" and the drawer does not repeat it | Width and memory checked; added entries by unit test only |

With 40 rows each column scrolls on its own and the record stays in view. A member with only certificates and nothing due reads "Todo al día".

Screen checks: `node scripts/dev/panel-screens.mjs <out> <puppeteer-core>` after `npm run build`, with `SIZE=phone|short|small|desktop`, or `SET=dark`, `SET=own` (own domain with a local brand), `SET=desk WIDTHS=1024,1280`.

Internal inventory, unread counts, files and certificate cost were added later (see the last sections).

## One desktop structure (2026-12-30, replaces the desktop layout described above)

The composer is at rest everywhere, including Chat: tools button, field with microphone, plus. Open, both outer buttons go away, the single plus sits inside and tools is one of its options; with a balance a mode selector (assistant or search) shows under the text.

The desktop rules live in `src/lib/client/layout.ts` (from 768 px). Phone keeps its screens.

| What there was | Where it is now | Checked |
|---|---|---|
| Side menu hidden while a record used three columns | Rail always there, 64 px; opened by hand it stays only if it fits | `panel-screens.mjs` desk, 1024 to 1920, mock server |
| Three columns from 1280 | List to change, centre to do, right to work. When both sides do not fit with 640 in the centre they take turns; the rail or the part name brings the list back | Same run, focus and typed text included |
| No pin | Pin per list in the list header and in "Editar menú"; off by default, `SUGGESTED_PINS` declares suggestions and never overrides a choice. Pinned at 1280: list 240, right 300; if it does not fit the right side opens over the centre | Unit test for the choice; browser for widths and memory. "Editar menú" checkbox not exercised in the browser |
| Close buttons in different places | Top right of the block it closes. The centre has none while the list is put away | Screenshots |
| Related list with no way to close | X on the right side, button in the centre header to open it again | `panel-screens.mjs` |
| "Tú" and assistant name under bubbles | Screen readers only | Screenshots |
| "Buscar" from Chat went to Home | Searches in Chat | Code; not exercised in the browser |
| "Buscar" without balance showed the old conversation | Shows results; the conversation stays in Chat | `panel-screens.mjs` phone |
| Gap over the Chat tabs on phone | Removed | Screenshot |
| Credit amounts as five buttons | One selector with the same amounts and "Otro valor" | Screenshot |
| Third access notice over the accesses on desktop | Small card by the rail | Screenshot |

### Server contract `db86f1cd`

| Capability | Where | Checked |
|---|---|---|
| Proposals, documents and options per message; root proposals for old messages | Conversation | Unit test |
| Pending top-up: continue, or "Tu pago se está confirmando" (also on 409) | Créditos | Browser against the mock for both pending states; 409 and checkout by code only |
| Certificate `issuing`, `client_request_id`, 503 `charge_not_recorded`, cost before saving | New certificate | Unit test for cost, cap and needed fields; the form was not exercised in the browser |
| Provider chat: unread count, mark read, open and send one file | Chat, request thread, bar | Browser for count, mark read and attachment shown; sending and opening a file not exercised |

All against mocks. Not built: more than one file per message.

## Surfaces, one header per block and inventory (2026-12-30)

| What there was | Where it is now | Checked |
|---|---|---|
| Beige side blocks, square selected row | List, rail and right on the raised surface (`--cp-block`), selected row on `--cp-pick` with rounded corners | `panel-screens.mjs` desk, unit test for white and dark paper |
| Pin filled with ink | Soft selection fill, filled glyph, `aria-pressed` | Screenshots |
| Loose list and related buttons above the record | One header line in the record (list button when the list is stowed, name, related button, overflow) with the X at the top right | Screenshots, heads alignment check at 1280 |
| Stage and arrow in the 240 list | Omitted in a narrow list; the record shows the stage | Names not cut, `panel-screens.mjs` |
| Credit amounts in a selector | One block of radio options; a selector again above four presets | Screenshot |
| Record actions while talking | Customer: overflow menu (call, WhatsApp, attended, edit, quote, stages) | `panel-screens.mjs` more clicks them (call, WhatsApp and attended not clicked) |
| "Borrar", "Ir al chat", "Pedirlo a Inflinds" loose | Overflow menu of the composer sheet | `panel-screens.mjs` more clicks them (call, WhatsApp and attended not clicked) |
| "Buscar" from Chat did nothing | Opens the search field; closing it returns to the conversation | `panel-screens.mjs` more |
| Inventory not built | Part `inventory` (run): list, levels, search from the field, in, out, correction with reason, movements, "Uso interno" for the owner | Unit tests and `panel-screens.mjs` more against a mock |
| Pin from "Editar menú", 409 on top up, certificate 503, send and open a provider file | Unchanged | `panel-screens.mjs` more |

All against mocks. Not checked: real server, real phone.

Page scroll exceptions (C15) at 320x640: Hoy, Chat and Inventario scroll. Not checked: empty inventory, a member with read only permission, a link to a product beyond the first page.

## One side menu and one spacing on computer (2026-12-30)

| What the menu button opened (1024 and up) | Where it is now |
|---|---|
| Business selector (more than one business) | Rail, "Mi cuenta" |
| Sections of the bar | Rail |
| Parts | Rail group (Vender, Documentos, Operar, Asistencia, Mi servicio), opened beside on hover, focus or tap |
| Chosen services | Their rail group |
| "Abrir Merez", other products | Rail, "Mi cuenta" |
| Account sections, "Acceso de abajo", "Cerrar sesión" | Rail, "Mi cuenta" |
| "Editar menú" | Rail, bottom |

The rail is 64 closed and 216 open, with no box. The mark turns into "Expandir menú" on hover or focus. Side blocks share one width (a quarter of the window, 256 to 380), 8 apart, 12 from the edge. Below 1024 the menu button stays.

Load limits passed over, written down: with the three blocks open at rest the content zone has 13 controls (limit 10); the stock record on a phone has 9 (limit 8); at 320x640 Hoy scrolls 48 and Chat 3.

## Menu marks, balance notice and captured fields (2026-12-30)

| What there was | Where it is now | Checked |
|---|---|---|
| Internal screens marked "Inicio" | Computer: the rail group of the screen (Vender, Documentos, Operar, Mi servicio, Mi cuenta). Phone: nothing, as in Merez; Inicio only on Inicio | `panel-screens.mjs` polish |
| "Expandir menú" disabled or ignored when it did not fit | Always works: the pinned list is stowed and comes back on closing; at 1024 the right side goes on top | Unit test and `panel-screens.mjs` polish |
| List button above a record on computer | The X at the top right brings the list back | `panel-screens.mjs` polish and desk |
| "Editar" and "Hacer cotización" loose on the customer record (computer) | Overflow menu of the record. "Marcar como atendido" stays a button | `panel-screens.mjs` polish |
| Stage selector on the customer record (computer) | Stage shown as a fact; "Pasar a …" in the overflow menu | Code; phone keeps the selector |
| "Sin saldo para Merez" with its own "Recargar", ended, shared record and welcome bands | One notice strip with "+N"; the server `balance_notice` title and body; red only for a failed recharge. The composer says it only searches | Mock server, three states |
| Captured form fields with raw keys and tracking keys | Labelled from the data, tracking keys hidden | Unit test and mock server |

Captured fields as sent today: the quote form of a delivered site sends type of work, neighbourhood or town, measurements, description and files. It does not send an option or a colour, and the server does not keep the second WhatsApp number. The server keeps the number of files, but the portal customer response does not include the files.

From 768 to 1023 see the next section.

## Daily actions, form photos and tablet (2026-12-30)

| What there was | Where it is now | Checked |
|---|---|---|
| "Hacer cotización" in the record overflow (computer) | The one filled button of the record, phone and computer, when the business quotes | `panel-screens.mjs` client |
| Stage in the overflow (computer), selector (phone) | The stage fact itself, tapped to change | `panel-screens.mjs` client |
| "Llamar", "WhatsApp" (phone) | One "Contactar" button that opens both; computer keeps the two buttons | `panel-screens.mjs` client |
| "Marcar como atendido" (phone) | Record overflow when the business quotes; filled button when it does not | `panel-screens.mjs` client |
| "Herramientas" on a phone record | Outside the resting composer, as everywhere | Real server, local |
| "Editar" | Record overflow on every size | `panel-screens.mjs` client |
| "Marcar como atendido" filled | Computer: soft button next to "Hacer cotización"; in the overflow while talking and on a phone | Screenshots |
| Form photos: only a count | Thumbnails on the record, large viewer with arrows and Escape. Server: `GET customers/{lead}/photos/{file}`, same permission as the record, images only | Server tests; panel against a mock |
| Second WhatsApp number of the form | Kept on the record as "Otro WhatsApp". Not added to `lead_whatsapp_numbers`: a pending row holds back notices for any later lead with that phone | Server test |
| Menu button from 768 to 1023 | Gone. 72 rail with the group marked: groups and "Mi cuenta" (business, Abrir Merez, products, account, third access, sign out) and "Editar menú" at the bottom | `panel-screens.mjs` client at 768 |
| Stowed list reachable only with the X | Pointing at or focusing the current access brings it over the content without moving the centre; Escape, its X or leaving closes it | `panel-screens.mjs` client |

Photos sent as PDF or other files are counted in "Archivos adjuntos" but not listed. All panel checks are against mocks: no real server, no real phone.

## Against the real Merez server, local (2026-12-30)

Real server with a local MySQL 8 database, simulated mail, payment and AI. Entry through a portal access link; the Inflinds account sign in was not exercised.

| What did not fit | Now |
|---|---|
| Owner saw only the base menu: the server keeps the trade parts in `available` | `readParts` adds them after the menu |
| Form PDFs counted and not listed | Listed with the photos under "Archivos adjuntos", same permission |
| Desktop customer record with two button rows | One row; "Marcar como atendido" in the overflow when the business quotes |
| Pointed list with the X on its own line | One header: name, pin, X, with the soft shadow of the second rail |

## Team permissions, certificate batches and fixes (2026-12-30)

| Capability | Where | Checked |
|---|---|---|
| Change what a team member can do | Account, "Equipo", open the person, "Cambiar permisos" (owner). Server: `PATCH team/{user}` with `profile`; audit `site.member_profile_changed` | Server tests; real server, local |
| Upload several certificates | "Subir varios" on the list and on step 1 of a new one. 20 per batch, one request and one stable key per file, shared data or a pasted sheet, total cost before confirming | Unit tests, MySQL double send, real server, local |
| Quote actions on a phone | One row: main action, share, "Más acciones" | See the screenshots of the batch |
| Recharge movement | Reads "Recarga · $ 20.000"; stored entries unchanged | Server test |
| Ended session | Sign in page says "Tu sesión terminó"; unsent text comes back for the same person | Real server with the account widget off |

Screen check limits that follow newer decisions: the phone customer record has 9 controls (limit 8) because "Herramientas" stays outside the resting composer (R24b); on computer "Marcar como atendido" lives in the record menu when the business quotes.

Known: the portal acceptance link lasts 14 days by default and a quote 15 days from issue, so the link ends one day earlier. It is a default, not a time zone, and was not changed.

## Dates and leftovers (2026-12-30)

| Capability | Where | Checked |
|---|---|---|
| Same certificate file again | Server answers `duplicate_file` before charging; the batch row and the single form ask to confirm | `panel-screens.mjs` changed (batch, mock); single form not exercised in the browser |
| End of a batch | "Listo" (filled) and "Subir otra tanda" | `panel-screens.mjs` changed |
| Current permissions | "Hoy tiene" line and the current profile marked | `panel-screens.mjs` changed, 375 and 1280 |
| Text after a session ends | The composer field and the provider chat field return to the same person only | `panel-screens.mjs` changed (composer, mock) |
