#!/usr/bin/env bash
set -euo pipefail
umask 077

if [[ "$(id -u)" -ne 0 ]]; then
  echo "provision-staging-runtime.sh must run as root" >&2
  exit 1
fi

source_root="${1:-}"
release_commit="${2:-}"
app_secret_file="${3:-}"
if [[ -z "$source_root" || "$source_root" != /* ]]; then
  echo "deployment source root must be an absolute path" >&2
  exit 1
fi
if [[ ! "$release_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "release commit must be an exact 40-character Git commit" >&2
  exit 1
fi
if [[ -z "$app_secret_file" || "$app_secret_file" != /* ]]; then
  echo "AppSecret source must be an absolute path" >&2
  exit 1
fi

production_env=/etc/dance-school/production.env
staging_env_dir=/etc/dance-school-staging
staging_env="$staging_env_dir/staging.env"
service_template="$source_root/dance-school-staging.service.template"
service_file=/etc/systemd/system/dance-school-staging.service
staging_root=/opt/dance-school-staging
staging_db=dance-school-staging-acceptance
staging_db_user=orpheus_staging_acceptance
backup_root=/var/backups/dance-school-staging
backup_dir="$backup_root/pre-provision-$(date -u +%Y%m%dT%H%M%SZ)-$$"
env_temp="$staging_env_dir/.staging.env.$$"
dump_config=

cleanup_sensitive_files() {
  if [[ -n "$dump_config" ]]; then
    rm -f -- "$dump_config"
  fi
}
trap cleanup_sensitive_files EXIT

for command_name in mongosh mongodump openssl node systemctl; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "required server command is missing: $command_name" >&2
    exit 1
  fi
done
if [[ ! -f "$service_template" || -L "$service_template" ]]; then
  echo "staging systemd template is missing" >&2
  exit 1
fi
if [[ ! -f "$production_env" || -L "$production_env" || "$(stat -c '%a:%U:%G' "$production_env")" != "600:root:root" ]]; then
  echo "production environment must exist with mode 600 and root ownership" >&2
  exit 1
fi
if [[ ! -f "$app_secret_file" || -L "$app_secret_file" || "$(stat -c '%a:%U:%G' "$app_secret_file")" != "600:root:root" ]]; then
  echo "AppSecret source must exist with mode 600 and root ownership" >&2
  exit 1
fi
if [[ -e "$staging_env" ]]; then
  echo "staging environment already exists; refusing implicit rotation" >&2
  exit 1
fi
if systemctl is-active --quiet dance-school-staging.service; then
  echo "staging service is already active; refusing first-provision workflow" >&2
  exit 1
fi
if systemctl is-enabled --quiet dance-school-staging.service; then
  echo "staging service is already enabled; refusing first-provision workflow" >&2
  exit 1
fi
if ! systemctl is-active --quiet dance-school.service; then
  echo "production service must remain active during staging provisioning" >&2
  exit 1
fi

mapfile -t mongo_lines < <(grep '^MONGO_URL=' "$production_env" || true)
if [[ "${#mongo_lines[@]}" -ne 1 ]]; then
  echo "production environment must declare exactly one MONGO_URL" >&2
  exit 1
fi
admin_uri="${mongo_lines[0]#MONGO_URL=}"
if [[ "$admin_uri" == \"*\" && "$admin_uri" == *\" ]]; then
  admin_uri="${admin_uri:1:${#admin_uri}-2}"
elif [[ "$admin_uri" == \'*\' && "$admin_uri" == *\' ]]; then
  admin_uri="${admin_uri:1:${#admin_uri}-2}"
fi
if ! ADMIN_URI="$admin_uri" node - <<'NODE'
try {
  const uri = new URL(process.env.ADMIN_URI);
  if (!["mongodb:", "mongodb+srv:"].includes(uri.protocol)) process.exit(1);
  if (!["127.0.0.1", "localhost"].includes(uri.hostname)) process.exit(1);
} catch {
  process.exit(1);
}
NODE
then
  echo "production Mongo URI must target the local server" >&2
  exit 1
fi

app_secret="$(<"$app_secret_file")"
if [[ ! "$app_secret" =~ ^[A-Za-z0-9_-]{16,128}$ ]]; then
  echo "AppSecret source has an unexpected format" >&2
  exit 1
fi

if ADMIN_URI="$admin_uri" STAGING_DB_NAME="$staging_db" \
    STAGING_DB_USER="$staging_db_user" \
    mongosh --nodb --norc --quiet --eval '
      const admin = connect(process.env.ADMIN_URI);
      const target = admin.getSiblingDB(process.env.STAGING_DB_NAME);
      quit(target.getUser(process.env.STAGING_DB_USER) ? 0 : 1);
    ' >/dev/null 2>&1; then
  echo "dedicated staging database user already exists; refusing implicit rotation" >&2
  exit 1
fi

install -d -m 0700 -o root -g root "$backup_dir"
if ! existing_collections="$(
  ADMIN_URI="$admin_uri" STAGING_DB_NAME="$staging_db" \
    mongosh --nodb --norc --quiet --eval '
      const admin = connect(process.env.ADMIN_URI);
      print(admin.getSiblingDB(process.env.STAGING_DB_NAME)
        .getCollectionNames().length);
    ' 2>/dev/null
)"; then
  echo "could not inspect staging database pre-change state" >&2
  exit 1
fi
if [[ ! "$existing_collections" =~ ^[0-9]+$ ]]; then
  echo "could not determine staging database pre-change state" >&2
  exit 1
fi
printf 'database=%s\ncollections_before=%s\n' \
  "$staging_db" "$existing_collections" > "$backup_dir/prechange-state.txt"
if (( existing_collections > 0 )); then
  dump_config="$backup_dir/.mongodump-config.yml"
  ADMIN_URI="$admin_uri" node -e \
    'process.stdout.write(`uri: ${JSON.stringify(process.env.ADMIN_URI)}\n`)' \
    > "$dump_config"
  chmod 0600 "$dump_config"
  if ! mongodump \
      --quiet \
      --config="$dump_config" \
      --db="$staging_db" \
      --archive="$backup_dir/staging-before.archive.gz" \
      --gzip; then
    echo "staging database backup failed" >&2
    exit 1
  fi
  rm -f -- "$dump_config"
  dump_config=
  sha256sum "$backup_dir/staging-before.archive.gz" \
    > "$backup_dir/staging-before.archive.gz.sha256"
else
  printf 'database_backup=not_required_empty_database\n' \
    >> "$backup_dir/prechange-state.txt"
fi

install -d -m 0750 -o dance-school -g dance-school "$staging_root"
install -d -m 0750 -o dance-school -g dance-school "$staging_root/releases"
install -d -m 0700 -o root -g root "$staging_env_dir"
had_service=false
if [[ -L "$service_file" || ( -e "$service_file" && ! -f "$service_file" ) ]]; then
  echo "existing staging systemd unit has an unsupported type" >&2
  exit 1
fi
if [[ -e "$service_file" ]]; then
  cp -a "$service_file" "$backup_dir/dance-school-staging.service.before"
  had_service=true
fi

db_user_created=false
env_installed=false
service_installed=false
service_enabled=false
rollback() {
  local status=$?
  set +e
  rm -f -- "$env_temp"
  if [[ "$env_installed" == true ]]; then
    rm -f -- "$staging_env"
  fi
  if [[ "$service_enabled" == true ]]; then
    systemctl disable dance-school-staging.service >/dev/null 2>&1
  fi
  if [[ "$db_user_created" == true ]]; then
    ADMIN_URI="$admin_uri" STAGING_DB_NAME="$staging_db" \
      STAGING_DB_USER="$staging_db_user" \
      mongosh --nodb --norc --quiet --eval '
        const admin = connect(process.env.ADMIN_URI);
        admin.getSiblingDB(process.env.STAGING_DB_NAME)
          .dropUser(process.env.STAGING_DB_USER);
      ' >/dev/null 2>&1
  fi
  if [[ "$service_installed" == true ]]; then
    if [[ "$had_service" == true ]]; then
      cp -a "$backup_dir/dance-school-staging.service.before" "$service_file"
    else
      rm -f -- "$service_file"
    fi
    systemctl daemon-reload >/dev/null 2>&1
  fi
  exit "$status"
}
trap rollback ERR

service_installed=true
install -m 0644 -o root -g root "$service_template" "$service_file"

staging_db_password="$(openssl rand -hex 32)"
jwt_secret="$(openssl rand -hex 48)"
cat > "$env_temp" <<EOF
NODE_ENV=staging
HOST=127.0.0.1
PORT=5002
CORS_ORIGIN=https://staging-api.orpheusclass.cn
MONGO_URL=mongodb://${staging_db_user}:${staging_db_password}@127.0.0.1:27017/${staging_db}?authSource=${staging_db}
JWT_SECRET=${jwt_secret}
TRANSITION_PUBLIC_API_GATE=true
STAGING_REAL_DEVICE_ACCEPTANCE=true
STAGING_DISABLE_PUBLIC_REGISTER=true
STAGING_DISABLE_GUEST_LOGIN=true
WECHAT_IDENTITY_PROVIDER_MODE=wechat-jscode2session
WECHAT_APP_ID=wx98ca394b60483908
WECHAT_APP_SECRET=${app_secret}
PARENT_FEEDBACK_AI_ENABLED=false
RELEASE_COMMIT=${release_commit}
EOF
chmod 0600 "$env_temp"

STAGING_DB_NAME="$staging_db" \
STAGING_DB_USER="$staging_db_user" \
STAGING_DB_PASSWORD="$staging_db_password" \
ADMIN_URI="$admin_uri" \
  mongosh --nodb --norc --quiet --eval '
    const admin = connect(process.env.ADMIN_URI);
    const target = admin.getSiblingDB(process.env.STAGING_DB_NAME);
    target.createUser({
      user: process.env.STAGING_DB_USER,
      pwd: process.env.STAGING_DB_PASSWORD,
      roles: [{ role: "readWrite", db: process.env.STAGING_DB_NAME }],
    });
  ' >/dev/null
db_user_created=true

install -m 0600 -o root -g root "$env_temp" "$staging_env"
env_installed=true
rm -f -- "$env_temp"

systemctl daemon-reload
service_enabled=true
systemctl enable dance-school-staging.service
systemctl is-active --quiet dance-school.service

trap - ERR
printf 'staging_runtime=provisioned\n'
printf 'staging_database=%s\n' "$staging_db"
printf 'staging_backup=%s\n' "$backup_dir"
printf 'staging_service=enabled_not_started\n'
