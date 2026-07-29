#!/usr/bin/env bash
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "install-staging-https.sh must run as root" >&2
  exit 1
fi

source_root="${1:-}"
release_commit="${2:-}"
if [[ -z "$source_root" || "$source_root" != /* ]]; then
  echo "deployment source root must be an absolute path" >&2
  exit 1
fi
if [[ ! "$release_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "release commit must be an exact 40-character Git commit" >&2
  exit 1
fi

template="$source_root/nginx.conf.template"
available=/etc/nginx/sites-available/orpheus-staging-api.conf
enabled=/etc/nginx/sites-enabled/orpheus-staging-api.conf
certificate_root=/etc/letsencrypt/live/staging-api.orpheusclass.cn
backup_root=/var/backups/orpheus-staging
backup_dir="$backup_root/https-install-$(date -u +%Y%m%dT%H%M%SZ)-$$"

if [[ ! -f "$template" || -L "$template" ]]; then
  echo "staging HTTPS template is missing" >&2
  exit 1
fi
if [[ ! -f "$certificate_root/fullchain.pem" || ! -f "$certificate_root/privkey.pem" ]]; then
  echo "staging certificate must exist before HTTPS configuration" >&2
  exit 1
fi
if ! systemctl is-active --quiet dance-school.service; then
  echo "production service must remain active during staging HTTPS installation" >&2
  exit 1
fi
if ! systemctl is-active --quiet dance-school-staging.service; then
  echo "staging service must be healthy before public HTTPS installation" >&2
  exit 1
fi

install -d -m 0700 -o root -g root "$backup_dir"
had_available=false
enabled_kind=missing
enabled_target=""
if [[ -L "$available" || ( -e "$available" && ! -f "$available" ) ]]; then
  echo "existing staging Nginx available entry has an unsupported type" >&2
  exit 1
fi
if [[ -e "$available" ]]; then
  cp -a "$available" "$backup_dir/orpheus-staging-api.conf.before"
  had_available=true
fi
if [[ -L "$enabled" ]]; then
  enabled_target="$(readlink "$enabled")"
  enabled_kind=symlink
elif [[ -f "$enabled" ]]; then
  cp -a "$enabled" "$backup_dir/orpheus-staging-api.enabled.before"
  enabled_kind=file
elif [[ -e "$enabled" ]]; then
  echo "existing staging Nginx enabled entry has an unsupported type" >&2
  exit 1
fi

rollback() {
  local status=$?
  set +e
  if [[ "$had_available" == true ]]; then
    cp -a "$backup_dir/orpheus-staging-api.conf.before" "$available"
  else
    rm -f -- "$available"
  fi
  rm -f -- "$enabled"
  case "$enabled_kind" in
    symlink) ln -s "$enabled_target" "$enabled" ;;
    file) cp -a "$backup_dir/orpheus-staging-api.enabled.before" "$enabled" ;;
    missing) ;;
  esac
  nginx -t >/dev/null 2>&1 && systemctl reload nginx
  exit "$status"
}
trap rollback ERR

install -m 0644 -o root -g root "$template" "$available"
ln -sfn "$available" "$enabled"
nginx -t
systemctl reload nginx
systemctl is-active --quiet nginx
systemctl is-active --quiet dance-school.service
systemctl is-active --quiet dance-school-staging.service

health_ok=false
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if curl --fail --silent --show-error --max-time 10 --noproxy '*' \
    --resolve "staging-api.orpheusclass.cn:443:172.25.52.117" \
    https://staging-api.orpheusclass.cn/api/health \
    | grep -F "\"releaseCommit\":\"$release_commit\"" >/dev/null; then
    health_ok=true
    break
  fi
  sleep 1
done
if [[ "$health_ok" != true ]]; then
  echo "staging HTTPS listener did not become healthy after Nginx reload" >&2
  false
fi

trap - ERR
printf 'staging_https=installed\n'
printf 'staging_https_backup=%s\n' "$backup_dir"
