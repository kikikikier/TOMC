#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/app"
ENV_FILE="$APP/.env"

if [ ! -f "$ENV_FILE" ]; then
  PASSWORD="$(python3 - <<'PY'
import secrets
print(secrets.token_urlsafe(18))
PY
)"
  cat > "$ENV_FILE" <<EOF
BOARD_HOST=127.0.0.1
BOARD_PORT=4173
TOMC_ADMIN_BOOTSTRAP_USERNAME=owner
TOMC_ADMIN_BOOTSTRAP_PASSWORD=$PASSWORD
TOMC_SELFHOST_WORKSPACE_ID=selfhost
TOMC_MAX_ASSET_UPLOAD_BYTES=78643200
EOF
fi

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

BOARD_HOST="${BOARD_HOST:-127.0.0.1}"
BOARD_PORT="${BOARD_PORT:-4173}"
TOMC_ADMIN_BOOTSTRAP_USERNAME="${TOMC_ADMIN_BOOTSTRAP_USERNAME:-owner}"

printf '\nTOMC is starting...\n'
printf 'Board: http://%s:%s/\n' "$BOARD_HOST" "$BOARD_PORT"
printf 'Admin: http://%s:%s/admin\n' "$BOARD_HOST" "$BOARD_PORT"
printf 'Admin username: %s\n' "$TOMC_ADMIN_BOOTSTRAP_USERNAME"
printf 'Admin password: %s\n\n' "${TOMC_ADMIN_BOOTSTRAP_PASSWORD:-}"

cd "$APP"
python3 server.py
