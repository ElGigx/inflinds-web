# Client panel: server contract for Merez, credits, team and work parts

Matches `merez-backend` `feat/client-panel-members-2026-12-30` at `53f40d47`. The panel was checked against local mocks with these shapes, not against that server.

All routes live under `/portal-session/businesses/{business}` and use the portal session token.

## Switch

`overview.assistant` (owner) and `GET /panel` `assistant` (member). Absent when the portal assistant is off.

| Field | Meaning |
|---|---|
| `available`, `name` | "Merez". The panel replaces an empty or internal agent name. |
| `voice` | Voice notes allowed for this person. |
| `has_balance` | Decides between talking and searching. |
| `balance` | Real number for the owner; capped at 1 for a member, never shown. |
| `recharge_in_panel` | Owner only. Shows "Recargar", which opens Payments, Credits. |

## Assistant

| Route | Panel behaviour |
|---|---|
| `GET /assistant/conversation` | `conversation_id`, `messages[{role,text,at,dictated,seconds}]`, `proposals[]`. Read once per business; proposals are drawn after the messages. |
| `POST /assistant/chat` | `message`, `conversation_id`, `screen{key,id}`. Reply: `reply`, `conversation_id`, `balance`, `has_balance`, `documents`, `proposals`, `options`. |
| `POST /assistant/voice` | `audio`, `duration_seconds`, `client_note_id`, `conversation_id`, `screen` as JSON text. Reply adds `transcript`, `voice.seconds`. |
| `POST /assistant/proposals/{id}/apply`, `/dismiss` | `{proposal}`; its `status` is what the panel draws. |

`options` are shown only under the latest reply. After a lost chat reply the panel reads the history before offering the text again. After a lost apply or dismiss the proposal reads "Por confirmar" with "Comprobar".

| Status | `code` | Panel sentence |
|---|---|---|
| 402 | `no_credits` | Balance empty, search only. |
| 403 | `not_applied` | The profile or business rules do not allow it. |
| 409 | `in_progress` | The voice note is already being processed. |
| 409 | `not_applied` | The proposal was already resolved. |
| 429 | `assistant_daily_cap`, `speech_daily_cap` | Daily limit, each with its own sentence. |
| 502 | `transcription_failed` | Try the note again. |
| 503 | `ai_unavailable` | Not available for now. |
| 503 | `in_progress` | Could not confirm; check before repeating. |
| 422 | `empty_transcript`, `too_long`, `upload_refused` | New or shorter note. |

`GET /assistant/documents/{id}` is used for document cards when the reply lists them. The server sends none today.

## Credits (owner)

`GET /credits`, `GET /credits/entries?page=`, `POST /credits/topups {amount_cop}`, `POST /credits/topups/{id}/checkout {return_url}` answering `{wompi}`, `GET /credits/topups/{id}`, `PUT /credits/auto-recharge {enabled:false}`.

Presets, minimum and value of a credit come from the server. The panel never turns auto recharge on.

## Team (owner)

`GET /team`, `POST /team {name,email,profile}`, `POST /team/{id}/invitation`, `DELETE /team/{id}`.

## Work parts

`PATCH /customers/{id} {stage_id}`, `GET /customers/{id}/quotes`, `GET /quotes?q=&status=` with `totals` and `counts` (both ignore `q`), `GET /quotes/{id}/links`, `DELETE /quotes/{id}/links/{link}`, `GET /today` (`total` is the Hoy number), `parts[].group {key,label}` or null.

## Not given by the server

- History does not say which message a proposal belongs to, nor keeps `options` or documents.
- No tools list for the composer, so there is no tools button.
- No way here to resume an unpaid top up.
