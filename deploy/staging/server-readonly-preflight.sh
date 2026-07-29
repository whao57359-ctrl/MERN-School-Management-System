#!/usr/bin/env bash
set -euo pipefail

production_env=/etc/dance-school/production.env

if [[ -f "$production_env" ]]; then
  printf 'production_env_mode=%s\n' \
    "$(stat -c '%a:%U:%G' "$production_env")"
  for key in WECHAT_APP_ID WECHAT_APP_SECRET MONGO_URL MONGODB_URI; do
    if grep -Eq "^${key}=.+" "$production_env"; then
      printf '%s=present\n' "$key"
    else
      printf '%s=missing\n' "$key"
    fi
  done
else
  echo 'production_env=missing'
fi

if grep -Eq \
  '^[[:space:]]*authorization:[[:space:]]*enabled' \
  /etc/mongod.conf 2>/dev/null; then
  echo 'mongo_config_authorization=enabled'
else
  echo 'mongo_config_authorization=not_enabled_or_not_declared'
fi

if mongosh --quiet mongodb://127.0.0.1:27017/admin \
    --eval 'quit(db.adminCommand({ping:1}).ok ? 0 : 1)' \
    >/dev/null 2>&1; then
  echo 'mongo_unauthenticated_ping=allowed'
else
  echo 'mongo_unauthenticated_ping=denied'
fi

printf 'production_service=%s\n' \
  "$(systemctl is-active dance-school.service 2>/dev/null || true)"
printf 'staging_service=%s\n' \
  "$(systemctl is-active dance-school-staging.service 2>/dev/null || true)"
