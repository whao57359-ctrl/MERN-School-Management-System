#!/usr/bin/env bash
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "activate-release.sh must run as root" >&2
  exit 1
fi

release_commit="${1:-}"
release_archive="${2:-}"
expected_archive_sha256="${3:-}"
dependency_source="${4:-}"
dependency_package_lock="${5:-}"
release_root="/opt/dance-school-staging/releases"
current_link="/opt/dance-school-staging/current"
env_file="/etc/dance-school-staging/staging.env"
service_name="dance-school-staging.service"

if [[ ! "$release_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "release commit must be an exact 40-character Git commit" >&2
  exit 1
fi
if [[ ! "$expected_archive_sha256" =~ ^[0-9a-f]{64}$ ]]; then
  echo "archive SHA-256 must be an exact 64-character digest" >&2
  exit 1
fi
if [[ ! -f "$release_archive" ]]; then
  echo "release archive does not exist" >&2
  exit 1
fi
if [[ "$(sha256sum "$release_archive" | awk '{print $1}')" != "$expected_archive_sha256" ]]; then
  echo "release archive SHA-256 mismatch" >&2
  exit 1
fi
if tar -tzf "$release_archive" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then
  echo "release archive contains an unsafe path" >&2
  exit 1
fi
if [[ ! -f "$env_file" || "$(stat -c '%a' "$env_file")" != "600" ]]; then
  echo "/etc/dance-school-staging/staging.env must exist with mode 600" >&2
  exit 1
fi
if [[ ! -d "$dependency_source" ]]; then
  echo "verified backend dependency source is required" >&2
  exit 1
fi
if [[ ! -f "$dependency_package_lock" ]]; then
  echo "dependency package lock is required" >&2
  exit 1
fi
if ! grep -qx "RELEASE_COMMIT=$release_commit" "$env_file"; then
  echo "staging.env RELEASE_COMMIT must exactly match the release commit" >&2
  exit 1
fi
required_exact_lines=(
  "NODE_ENV=staging"
  "HOST=127.0.0.1"
  "PORT=5002"
  "STAGING_REAL_DEVICE_ACCEPTANCE=true"
  "STAGING_SYNTHETIC_MINOR_DATA_BYPASS=true"
  "WECHAT_IDENTITY_PROVIDER_MODE=wechat-jscode2session"
  "WECHAT_APP_ID=wx98ca394b60483908"
)
for required_line in "${required_exact_lines[@]}"; do
  if ! grep -qx "$required_line" "$env_file"; then
    echo "staging.env is missing a required acceptance setting" >&2
    exit 1
  fi
done
if ! grep -Eq '^MONGO_URL=.*\/dance-school-staging-acceptance(\?|$)' "$env_file"; then
  echo "staging.env must target the dedicated staging acceptance database" >&2
  exit 1
fi
for secret_key in JWT_SECRET WECHAT_APP_SECRET; do
  if ! grep -Eq "^${secret_key}=.+" "$env_file"; then
    echo "staging.env is missing a required secret" >&2
    exit 1
  fi
done

release_dir="$release_root/$release_commit"
preparing_dir="$release_root/.${release_commit}.preparing.$$"
previous_target=""
if [[ -L "$current_link" ]]; then
  previous_target="$(readlink -f "$current_link")"
fi

install -d -m 0750 -o dance-school -g dance-school "$release_root"
if [[ -e "$release_dir" || -e "$preparing_dir" ]]; then
  echo "release directory already exists: $release_dir" >&2
  exit 1
fi
cleanup_preparing_dir() {
  if [[ -n "${preparing_dir:-}" && -d "$preparing_dir" ]]; then
    rm -rf -- "$preparing_dir"
  fi
}
trap cleanup_preparing_dir EXIT

install -d -m 0750 -o dance-school -g dance-school "$preparing_dir"
tar -xzf "$release_archive" -C "$preparing_dir"

if [[ ! -f "$preparing_dir/backend/index.js" || ! -f "$preparing_dir/backend/package-lock.json" ]]; then
  echo "release archive is missing backend entrypoint or package lock" >&2
  exit 1
fi
if [[ -e "$preparing_dir/backend/node_modules" ]]; then
  echo "release archive must not contain node_modules" >&2
  exit 1
fi
if [[ "$(sha256sum "$preparing_dir/backend/package-lock.json" | awk '{print $1}')" != "$(sha256sum "$dependency_package_lock" | awk '{print $1}')" ]]; then
  echo "dependency package lock does not match the release" >&2
  exit 1
fi
cp -a "$dependency_source" "$preparing_dir/backend/node_modules"
chown -R dance-school:dance-school "$preparing_dir"
mv "$preparing_dir" "$release_dir"
preparing_dir=""

ln -sfn "$release_dir" "${current_link}.next"
mv -Tf "${current_link}.next" "$current_link"

systemctl restart "$service_name"
health_ok=false
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if curl --fail --silent --show-error \
    --max-time 5 \
    "http://127.0.0.1:5002/health" \
    | grep -F "\"releaseCommit\":\"$release_commit\"" >/dev/null; then
    health_ok=true
    break
  fi
  sleep 2
done
if [[ "$health_ok" != true ]]; then
  if [[ -n "$previous_target" && -d "$previous_target" ]]; then
    ln -sfn "$previous_target" "${current_link}.rollback"
    mv -Tf "${current_link}.rollback" "$current_link"
    systemctl restart "$service_name"
  elif [[ -L "$current_link" && "$(readlink -f "$current_link")" == "$release_dir" ]]; then
    rm -f -- "$current_link"
    systemctl stop "$service_name"
  fi
  echo "new staging release health verification failed; code symlink rolled back when possible" >&2
  exit 1
fi

echo "staging release activated: $release_commit"
