#!/usr/bin/env bash
set -euo pipefail
: "${REAL_SERVER_WORK:?source env.sh first}"
cd "$MEREZ_BACKEND_DIR/public"
nohup php -S "127.0.0.1:$API_PORT" "$REAL_SERVER_SCRIPTS/router.php" > "$REAL_SERVER_WORK/api.log" 2>&1 &
sleep 2
netstat -ano | grep -E "127.0.0.1:$API_PORT .*LISTEN" | awk '{print "api pid " $NF}'
