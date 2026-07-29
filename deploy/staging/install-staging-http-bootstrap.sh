#!/usr/bin/env bash
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "install-staging-http-bootstrap.sh must run as root" >&2
  exit 1
fi

source_root="${1:-}"
if [[ -z "$source_root" || "$source_root" != /* ]]; then
  echo "deployment source root must be an absolute path" >&2
  exit 1
fi

template="$source_root/nginx-http-bootstrap.conf.template"
available=/etc/nginx/sites-available/orpheus-staging-api.conf
enabled=/etc/nginx/sites-enabled/orpheus-staging-api.conf
backup_root=/var/backups/orpheus-staging
backup_dir="$backup_root/http-bootstrap-$(date -u +%Y%m%dT%H%M%SZ)-$$"

if [[ ! -f "$template" || -L "$template" ]]; then
  echo "staging HTTP bootstrap template is missing" >&2
  exit 1
fi
if ! systemctl is-active --quiet dance-school.service; then
  echo "production service must already be active before staging Nginx changes" >&2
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

install -d -m 0755 -o root -g root /var/www/letsencrypt
install -m 0644 -o root -g root "$template" "$available"
ln -sfn "$available" "$enabled"

nginx -t
systemctl reload nginx
systemctl is-active --quiet nginx
systemctl is-active --quiet dance-school.service

trap - ERR
printf 'staging_http_bootstrap=installed\n'
printf 'staging_http_backup=%s\n' "$backup_dir"
