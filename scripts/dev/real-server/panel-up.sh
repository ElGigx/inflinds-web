#!/usr/bin/env bash
set -euo pipefail
: "${REAL_SERVER_WORK:?source env.sh first}"
export NEXT_PUBLIC_MEREZ_API_URL="http://127.0.0.1:$API_PORT/api/v1" MEREZ_CONTENT_API_URL="http://127.0.0.1:$API_PORT/api/v1"
export NEXT_PUBLIC_MEREZ_PORTAL_PARTNER=proveedor-prueba NEXT_PUBLIC_MEREZ_ACCOUNT_URL="http://localhost:$PANEL_PORT/local-account-off.js" NEXT_PUBLIC_GA4_ID= NEXT_TELEMETRY_DISABLED=1
cd "$REAL_SERVER_SCRIPTS/../../.."
node node_modules/next/dist/bin/next build > "$REAL_SERVER_WORK/panel-build.log" 2>&1
nohup node node_modules/next/dist/bin/next start -p "$PANEL_PORT" > "$REAL_SERVER_WORK/panel.log" 2>&1 &
sleep 3
netstat -ano | grep -E ":$PANEL_PORT .*LISTEN" | head -1 | awk '{print "panel pid " $NF}'
