#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ "$(id -u)" -ne 0 ]]; then
  echo "enable-synthetic-minor-data-bypass.sh must run as root" >&2
  exit 1
fi

env_file=/etc/dance-school-staging/staging.env
service_name=dance-school-staging.service
backup_root=/var/backups/dance-school-staging
backup_dir="$backup_root/pre-synthetic-minor-data-$(date -u +%Y%m%dT%H%M%SZ)-$$"
env_temp="/etc/dance-school-staging/.staging.env.synthetic.$$"

cleanup() {
  rm -f -- "$env_temp"
}
trap cleanup EXIT

if [[ ! -f "$env_file" || -L "$env_file" || "$(stat -c '%a:%U:%G' "$env_file")" != "600:root:root" ]]; then
  echo "staging.env must be a root-owned regular file with mode 600" >&2
  exit 1
fi
for required_line in \
  "NODE_ENV=staging" \
  "STAGING_REAL_DEVICE_ACCEPTANCE=true"; do
  if ! grep -qx "$required_line" "$env_file"; then
    echo "staging.env is missing a required real-device acceptance boundary" >&2
    exit 1
  fi
done
if ! grep -Eq '^MONGO_URL=.*\/dance-school-staging-acceptance(\?|$)' "$env_file"; then
  echo "staging.env is not bound to the dedicated acceptance database" >&2
  exit 1
fi
release_commit="$(sed -n 's/^RELEASE_COMMIT=\([0-9a-f]\{40\}\)$/\1/p' "$env_file")"
if [[ ! "$release_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "staging.env has no exact release commit" >&2
  exit 1
fi

install -d -m 0700 -o root -g root "$backup_dir"
install -m 0600 -o root -g root "$env_file" "$backup_dir/staging.env"

rollback() {
  local status=$?
  set +e
  install -m 0600 -o root -g root "$backup_dir/staging.env" "$env_file"
  systemctl restart "$service_name"
  exit "$status"
}
trap rollback ERR

grep -v '^STAGING_SYNTHETIC_MINOR_DATA_BYPASS=' "$env_file" > "$env_temp"
printf '%s\n' "STAGING_SYNTHETIC_MINOR_DATA_BYPASS=true" >> "$env_temp"
install -m 0600 -o root -g root "$env_temp" "$env_file"
systemctl restart "$service_name"

health_ok=false
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl --fail --silent --show-error --max-time 5 \
    "http://127.0.0.1:5002/health" \
    | grep -F "\"releaseCommit\":\"$release_commit\"" >/dev/null; then
    health_ok=true
    break
  fi
  sleep 2
done
if [[ "$health_ok" != true ]]; then
  echo "staging health verification failed after enabling the synthetic minor-data boundary" >&2
  false
fi

trap - ERR
echo "staging synthetic minor-data boundary enabled with a recoverable backup"
