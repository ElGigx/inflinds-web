# Client panel assistant: server contract

What the panel needs from the server to turn the bottom field into "Habla con Merez". Nothing here exists yet in the portal session. While the server does not send `assistant`, the panel shows no new control and makes no new request.

All routes live under `/portal-session/businesses/{business}` and use the portal session token. Each one runs with the permissions of that person in that business. Behaviour starts from `AdminChatController`, `AdminChatVoiceController` and `AdminChatVoiceSegmentController` (`/{site}/ai/chat`, `/voice`, `/voice/segments`).

## Switch

`GET /portal-session/businesses/{business}` adds `overview.assistant`:

| Field | Type | Meaning |
|---|---|---|
| `available` | boolean | Must be `true` to turn anything on. |
| `name` | string | Shown name. Always "Merez"; the panel replaces an empty or internal agent name. |
| `voice` | boolean | Voice notes allowed for this person. |
| `balance` | number | Credits of the client business, never of the provider. `0` or less means search only. |
| `topup_url` | string, optional | `https` address to recharge. Without it, "Recargar" opens the chat with the provider. |

## Routes

### `POST /assistant/chat`

Body: `message` (required, up to 4000), `conversation_id` (optional), `screen` (optional `{key, id, label}`; the panel does not send it yet).

Reply `200` or `201`:

| Field | Type | Meaning |
|---|---|---|
| `reply` | string, required | Text of the answer. |
| `conversation_id` | string | Sent back on the next turn. |
| `balance` | number | Balance after this turn. |
| `documents` | array of `{id, title, kind}` | Drawn as document cards. |
| `proposals` | array of `{id, title, summary, status}` | `status`: `pending`, `applied` or `dismissed`. |

`reply`, `transcript` and the titles and summaries of documents and proposals must never name the internal agent: the panel only cleans `name`.

The server never applies a change inside this call. Every change comes back as a `pending` proposal. Payments, permanent deletions and access changes are never offered here.

### `POST /assistant/voice`

`multipart/form-data`: `audio` (webm or mp4), `duration_seconds`, `client_note_id` (UUID, makes retries safe), `conversation_id`.

Reply `201`: the chat reply plus `transcript` (string) and `voice.seconds` (number).

### `POST /assistant/voice/segments`

Reserved for long notes, same fields as `/{site}/ai/chat/voice/segments` (`audio`, `note_id`, `seq`). The panel does not call it yet.

### `POST /assistant/proposals/{proposal}/apply` and `/dismiss`

No body. `200` means done. A 4xx means nothing changed. After a lost connection or a 5xx the change may exist: the panel says it could not be confirmed. Both routes should be safe to repeat.

### `GET /assistant/documents/{id}`

The file, with its content type. The panel builds the address from the id and never follows one sent by the server.

## Errors

| Status | `code` | Panel behaviour |
|---|---|---|
| 401 | | Sends the person to sign in. |
| 402 | `no_credits` | Balance becomes 0, search only, offers "Recargar". |
| 403, 404 | | Generic failure; nothing is retried. |
| 409 | `in_progress` | "Esa nota ya se está procesando." |
| 422 | `empty_transcript`, `too_long`, `upload_refused` | Asks for a new or shorter note. |
| 429 | `speech_daily_cap` | Asks to write instead. |
| 503 | `ai_unavailable` | Assistant not available for now. |

When the balance runs out the route must answer 402 `no_credits`. Today the voice controller answers an AI budget denial with 503; unless the portal route maps it, the panel will not switch to search.

Error texts from the server are not shown; the panel writes its own from the status and the code.

## Gaps for the server batch

- The conversation lives only while the panel is open; there is no history route.
- `/{site}/ai/chat` returns `proposed`, `done`, `ui` and `credits`. The portal route has to map them to `proposals`, `documents` and `balance`.
- No portal route exists today for balance, top up or proposals.
