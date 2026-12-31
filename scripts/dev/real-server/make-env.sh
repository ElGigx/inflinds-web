#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${MEREZ_BACKEND_DIR:?set MEREZ_BACKEND_DIR to the Merez backend checkout}"
WORK="${REAL_SERVER_WORK:-${TMPDIR:-/tmp}/inflinds-real-server}"
mkdir -p "$WORK"
win() { if command -v cygpath >/dev/null; then cygpath -m "$1"; else echo "$1"; fi; }
KEY="base64:$(openssl rand -base64 32)"
PASS=$(openssl rand -hex 12)
API="${API_PORT:-8123}"
PANEL="${PANEL_PORT:-3396}"
cat > "$WORK/env.sh" <<END
export REAL_SERVER_WORK='$(win "$WORK")'
export REAL_SERVER_SCRIPTS='$(win "$HERE")'
export MEREZ_BACKEND_DIR='$(win "$MEREZ_BACKEND_DIR")'
export OPENSSL_CONF=C:/php/8.3/extras/ssl/openssl.cnf
export APP_ENV=local APP_DEBUG=true APP_KEY='$KEY' APP_URL=http://127.0.0.1:$API
export DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_PORT=3307 DB_DATABASE=merez_client_panel_qa DB_USERNAME=root DB_PASSWORD=
export MAIL_MAILER=log LOG_CHANNEL=single QUEUE_CONNECTION=sync CACHE_STORE=database SESSION_DRIVER=array FILESYSTEM_DISK=local
export CORS_EXTRA_ORIGINS=http://localhost:$PANEL OPENAI_API_KEY=local-fake-key ANTHROPIC_API_KEY= WHATSAPP_TOKEN= TURNSTILE_SECRET= AWS_ACCESS_KEY_ID= AWS_SECRET_ACCESS_KEY=
export MEREZ_VOICE_NOTE_SITES=taller-ejemplo,certifica-muestra,cubiertas-modelo
export PORTAL_ASSISTANT_ENABLED=true QA_PASSWORD=$PASS API_PORT=$API PANEL_PORT=$PANEL
END
echo "$WORK/env.sh"
