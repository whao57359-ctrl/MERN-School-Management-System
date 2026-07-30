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

staging_env_dir=/etc/dance-school-staging
staging_env="$staging_env_dir/staging.env"
staging_mongo_admin_env="$staging_env_dir/mongo-admin.env"
service_template="$source_root/dance-school-staging.service.template"
service_file=/etc/systemd/system/dance-school-staging.service
mongo_service_template="$source_root/mongod-staging.service.template"
mongo_service_file=/etc/systemd/system/mongod-staging.service
mongo_config_template="$source_root/mongod-staging.conf.template"
mongo_config_file=/etc/mongod-staging.conf
staging_root=/opt/dance-school-staging
staging_db=dance-school-staging-acceptance
staging_db_user=orpheus_staging_acceptance
staging_mongo_admin_user=orpheus_staging_admin
staging_mongo_port=27018
staging_mongo_db_path=/var/lib/mongodb-staging
staging_mongo_log_dir=/var/log/mongodb-staging
backup_root=/var/backups/dance-school-staging
backup_dir="$backup_root/pre-provision-$(date -u +%Y%m%dT%H%M%SZ)-$$"
env_temp="$staging_env_dir/.staging.env.$$"
mongo_admin_env_temp="$staging_env_dir/.mongo-admin.env.$$"

cleanup_sensitive_files() {
  rm -f -- "$env_temp" "$mongo_admin_env_temp"
}
trap cleanup_sensitive_files EXIT

for command_name in mongod mongosh openssl node ss systemctl; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "required server command is missing: $command_name" >&2
    exit 1
  fi
done
for template in \
  "$service_template" \
  "$mongo_service_template" \
  "$mongo_config_template"; do
  if [[ ! -f "$template" || -L "$template" ]]; then
    echo "required staging template is missing" >&2
    exit 1
  fi
done
if [[ ! -f "$app_secret_file" || -L "$app_secret_file" || "$(stat -c '%a:%U:%G' "$app_secret_file")" != "600:root:root" ]]; then
  echo "AppSecret source must exist with mode 600 and root ownership" >&2
  exit 1
fi

app_secret="$(<"$app_secret_file")"
if [[ ! "$app_secret" =~ ^[A-Za-z0-9_-]{16,128}$ ]]; then
  echo "AppSecret source has an unexpected format" >&2
  exit 1
fi

for target in \
  "$staging_env" \
  "$staging_mongo_admin_env" \
  "$service_file" \
  "$mongo_service_file" \
  "$mongo_config_file" \
  "$staging_mongo_db_path" \
  "$staging_mongo_log_dir"; do
  if [[ -e "$target" || -L "$target" ]]; then
    echo "staging runtime target already exists; refusing implicit rotation" >&2
    exit 1
  fi
done
for unit in dance-school-staging.service mongod-staging.service; do
  if systemctl is-active --quiet "$unit"; then
    echo "staging unit is already active; refusing first-provision workflow" >&2
    exit 1
  fi
  if systemctl is-enabled --quiet "$unit"; then
    echo "staging unit is already enabled; refusing first-provision workflow" >&2
    exit 1
  fi
done
if ss -ltnH | awk '{print $4}' | grep -Eq "(^|:)${staging_mongo_port}$"; then
  echo "staging Mongo port is already occupied" >&2
  exit 1
fi
if ! getent passwd dance-school >/dev/null || ! getent group dance-school >/dev/null; then
  echo "dance-school service account is missing" >&2
  exit 1
fi
if ! getent passwd mongodb >/dev/null || ! getent group mongodb >/dev/null; then
  echo "mongodb service account is missing" >&2
  exit 1
fi
if ! systemctl is-active --quiet dance-school.service; then
  echo "production service must remain active during staging provisioning" >&2
  exit 1
fi

install -d -m 0700 -o root -g root "$backup_dir"
printf 'staging_database=%s\n' "$staging_db" > "$backup_dir/prechange-state.txt"
printf 'isolated_mongo_port=%s\n' "$staging_mongo_port" >> "$backup_dir/prechange-state.txt"
printf 'existing_staging_state=none\n' >> "$backup_dir/prechange-state.txt"
printf 'production_database=not_accessed\n' >> "$backup_dir/prechange-state.txt"

install -d -m 0750 -o dance-school -g dance-school "$staging_root"
install -d -m 0750 -o dance-school -g dance-school "$staging_root/releases"
install -d -m 0700 -o root -g root "$staging_env_dir"

mongo_service_installed=false
mongo_config_installed=false
mongo_data_created=false
mongo_log_created=false
mongo_service_enabled=false
mongo_service_started=false
admin_env_installed=false
env_installed=false
service_installed=false
service_enabled=false
rollback() {
  local status=$?
  set +e
  rm -f -- "$env_temp" "$mongo_admin_env_temp"
  if [[ "$service_enabled" == true ]]; then
    systemctl disable dance-school-staging.service >/dev/null 2>&1
  fi
  if [[ "$mongo_service_started" == true ]]; then
    systemctl stop mongod-staging.service >/dev/null 2>&1
  fi
  if [[ "$mongo_service_enabled" == true ]]; then
    systemctl disable mongod-staging.service >/dev/null 2>&1
  fi
  if [[ "$env_installed" == true && -f "$staging_env" ]]; then
    mv "$staging_env" "$backup_dir/rollback-staging.env"
  fi
  if [[ "$admin_env_installed" == true && -f "$staging_mongo_admin_env" ]]; then
    mv "$staging_mongo_admin_env" "$backup_dir/rollback-mongo-admin.env"
  fi
  if [[ "$service_installed" == true ]]; then
    rm -f -- "$service_file"
  fi
  if [[ "$mongo_service_installed" == true ]]; then
    rm -f -- "$mongo_service_file"
  fi
  if [[ "$mongo_config_installed" == true ]]; then
    rm -f -- "$mongo_config_file"
  fi
  if [[ "$mongo_data_created" == true && -d "$staging_mongo_db_path" ]]; then
    mv "$staging_mongo_db_path" "$backup_dir/rollback-mongodb-data"
  fi
  if [[ "$mongo_log_created" == true && -d "$staging_mongo_log_dir" ]]; then
    mv "$staging_mongo_log_dir" "$backup_dir/rollback-mongodb-logs"
  fi
  systemctl daemon-reload >/dev/null 2>&1
  exit "$status"
}
trap rollback ERR

mongo_data_created=true
install -d -m 0700 -o mongodb -g mongodb "$staging_mongo_db_path"
mongo_log_created=true
install -d -m 0750 -o mongodb -g mongodb "$staging_mongo_log_dir"

service_installed=true
install -m 0644 -o root -g root "$service_template" "$service_file"
mongo_service_installed=true
install -m 0644 -o root -g root "$mongo_service_template" "$mongo_service_file"
mongo_config_installed=true
install -m 0644 -o root -g root "$mongo_config_template" "$mongo_config_file"

staging_mongo_admin_password="$(openssl rand -hex 32)"
staging_db_password="$(openssl rand -hex 32)"
jwt_secret="$(openssl rand -hex 48)"
admin_uri="mongodb://${staging_mongo_admin_user}:${staging_mongo_admin_password}@127.0.0.1:${staging_mongo_port}/admin?authSource=admin"
app_uri="mongodb://${staging_db_user}:${staging_db_password}@127.0.0.1:${staging_mongo_port}/${staging_db}?authSource=${staging_db}"

cat > "$mongo_admin_env_temp" <<EOF
MONGO_ADMIN_URL=${admin_uri}
EOF
chmod 0600 "$mongo_admin_env_temp"

cat > "$env_temp" <<EOF
NODE_ENV=staging
HOST=127.0.0.1
PORT=5002
CORS_ORIGIN=https://staging-api.orpheusclass.cn
MONGO_URL=${app_uri}
JWT_SECRET=${jwt_secret}
TRANSITION_PUBLIC_API_GATE=true
STAGING_REAL_DEVICE_ACCEPTANCE=true
STAGING_SYNTHETIC_MINOR_DATA_BYPASS=true
STAGING_DISABLE_PUBLIC_REGISTER=true
STAGING_DISABLE_GUEST_LOGIN=true
WECHAT_IDENTITY_PROVIDER_MODE=wechat-jscode2session
WECHAT_APP_ID=wx98ca394b60483908
WECHAT_APP_SECRET=${app_secret}
PARENT_FEEDBACK_AI_ENABLED=false
RELEASE_COMMIT=${release_commit}
EOF
chmod 0600 "$env_temp"

systemctl daemon-reload
mongo_service_enabled=true
systemctl enable mongod-staging.service
mongo_service_started=true
systemctl start mongod-staging.service

mongo_ready=false
for _ in $(seq 1 30); do
  if STAGING_MONGO_BOOTSTRAP_URI="mongodb://127.0.0.1:${staging_mongo_port}/admin" \
      mongosh --nodb --norc --quiet --eval '
        const admin = connect(process.env.STAGING_MONGO_BOOTSTRAP_URI);
        quit(admin.adminCommand({ ping: 1 }).ok ? 0 : 1);
      ' \
      >/dev/null 2>&1; then
    mongo_ready=true
    break
  fi
  sleep 1
done
if [[ "$mongo_ready" != true ]]; then
  echo "isolated staging Mongo did not become ready" >&2
  false
fi

STAGING_MONGO_ADMIN_USER="$staging_mongo_admin_user" \
STAGING_MONGO_ADMIN_PASSWORD="$staging_mongo_admin_password" \
STAGING_MONGO_PORT="$staging_mongo_port" \
STAGING_MONGO_BOOTSTRAP_URI="mongodb://127.0.0.1:${staging_mongo_port}/admin" \
  mongosh --nodb --norc --quiet \
    --eval '
      const admin = connect(process.env.STAGING_MONGO_BOOTSTRAP_URI);
      admin.createUser({
        user: process.env.STAGING_MONGO_ADMIN_USER,
        pwd: process.env.STAGING_MONGO_ADMIN_PASSWORD,
        roles: [{ role: "root", db: "admin" }],
      });
    ' >/dev/null

ADMIN_URI="$admin_uri" \
  mongosh --nodb --norc --quiet --eval '
    const admin = connect(process.env.ADMIN_URI);
    quit(admin.adminCommand({ ping: 1 }).ok ? 0 : 1);
  ' >/dev/null

ADMIN_URI="$admin_uri" \
STAGING_DB_NAME="$staging_db" \
STAGING_DB_USER="$staging_db_user" \
STAGING_DB_PASSWORD="$staging_db_password" \
  mongosh --nodb --norc --quiet --eval '
    const admin = connect(process.env.ADMIN_URI);
    const target = admin.getSiblingDB(process.env.STAGING_DB_NAME);
    target.createUser({
      user: process.env.STAGING_DB_USER,
      pwd: process.env.STAGING_DB_PASSWORD,
      roles: [{ role: "readWrite", db: process.env.STAGING_DB_NAME }],
    });
  ' >/dev/null

APP_URI="$app_uri" \
  mongosh --nodb --norc --quiet --eval '
    const target = connect(process.env.APP_URI);
    quit(target.runCommand({ ping: 1 }).ok ? 0 : 1);
  ' >/dev/null

install -m 0600 -o root -g root \
  "$mongo_admin_env_temp" "$staging_mongo_admin_env"
admin_env_installed=true
rm -f -- "$mongo_admin_env_temp"
install -m 0600 -o root -g root "$env_temp" "$staging_env"
env_installed=true
rm -f -- "$env_temp"

service_enabled=true
systemctl enable dance-school-staging.service
systemctl is-active --quiet mongod-staging.service
systemctl is-active --quiet dance-school.service

trap - ERR
printf 'staging_runtime=provisioned\n'
printf 'staging_database=%s\n' "$staging_db"
printf 'staging_backup=%s\n' "$backup_dir"
printf 'staging_mongo=enabled_active_isolated\n'
printf 'staging_service=enabled_not_started\n'
