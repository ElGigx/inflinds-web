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
