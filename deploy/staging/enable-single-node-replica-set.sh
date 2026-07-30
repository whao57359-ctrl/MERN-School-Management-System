#!/bin/bash
set -euo pipefail

config=/etc/mongod-staging.conf
service=mongod-staging.service
api_service=dance-school-staging.service
keyfile=/etc/mongodb-staging.key
db_path=/var/lib/mongodb-staging
backup_root=/var/backups/dance-school-staging
stamp=$(date -u +%Y%m%dT%H%M%SZ)
backup_dir=$backup_root/mongo-replica-set-$stamp
bootstrap_config=/run/mongod-staging-bootstrap-$stamp.conf
bootstrap_pidfile=/run/mongod-staging-bootstrap-$stamp.pid
stage=initializing

install -d -m 0700 "$backup_dir"
cp -a "$config" "$backup_dir/mongod-staging.conf.before"

set -a
source /etc/dance-school-staging/staging.env
set +a

has_replication=false
has_keyfile_config=false
has_keyfile_file=false
grep -Eq '^[[:space:]]*replication:' "$config" && has_replication=true
grep -Eq '^[[:space:]]*keyFile:' "$config" && has_keyfile_config=true
[[ -e "$keyfile" ]] && has_keyfile_file=true

resume_partial=false
if [[ $has_replication == true && $has_keyfile_config == true && $has_keyfile_file == true ]]; then
  resume_partial=true
elif [[ $has_replication == true || $has_keyfile_config == true || $has_keyfile_file == true ]]; then
  echo "staging Mongo has an inconsistent partial replica-set configuration" >&2
  exit 1
fi
printf 'stage=state_detected resume_partial=%s\n' "$resume_partial"
mongo_user=$(stat -c '%U' "$db_path")
mongo_group=$(stat -c '%G' "$db_path")

rollback_config=$backup_dir/mongod-staging.conf.before
if [[ $resume_partial == true ]]; then
  expected_standalone=$backup_dir/mongod-staging.conf.expected-standalone
  sed \
    -e '/^[[:space:]]*keyFile:[[:space:]]*/d' \
    -e '/^replication:[[:space:]]*$/,$d' \
    "$config" > "$expected_standalone"
  rollback_config=
  while IFS= read -r candidate; do
    if [[ $candidate != "$backup_dir/mongod-staging.conf.before" ]] \
      && ! grep -Eq '^[[:space:]]*(replication:|keyFile:)' "$candidate" \
      && diff -B -q "$candidate" "$expected_standalone" >/dev/null; then
      rollback_config=$candidate
      break
    fi
  done < <(
    find "$backup_root" -type f -name mongod-staging.conf.before -printf '%T@ %p\n' \
      | sort -nr \
      | cut -d' ' -f2-
  )
  [[ -n $rollback_config ]]
  rollback_database_backup=${rollback_config%/mongod-staging.conf.before}/database-before.archive.gz
  [[ -s $rollback_database_backup ]]
  database_backup_mode=reused
else
  rollback_database_backup=
  while IFS= read -r candidate; do
    candidate_database_backup=${candidate%/mongod-staging.conf.before}/database-before.archive.gz
    if [[ $candidate != "$backup_dir/mongod-staging.conf.before" ]] \
      && diff -q "$candidate" "$config" >/dev/null \
      && [[ -s $candidate_database_backup ]]; then
      rollback_database_backup=$candidate_database_backup
      break
    fi
  done < <(
    find "$backup_root" -type f -name mongod-staging.conf.before -printf '%T@ %p\n' \
      | sort -nr \
      | cut -d' ' -f2-
  )
  if [[ -n $rollback_database_backup ]]; then
    database_backup_mode=reused
  else
    mongodump --quiet --uri "$MONGO_URL" \
      --archive="$backup_dir/database-before.archive.gz" \
      --gzip
    chmod 0600 "$backup_dir/database-before.archive.gz"
    rollback_database_backup=$backup_dir/database-before.archive.gz
    database_backup_mode=created
  fi
fi
stage=backup_ready
printf 'stage=%s database_backup_mode=%s\n' "$stage" "$database_backup_mode"

keyfile_created=false
remove_keyfile_on_rollback=$resume_partial
rollback() {
  status=$?
  if [[ $status -ne 0 ]]; then
    printf 'rollback_started_at_stage=%s\n' "$stage" >&2
    if [[ -f "$bootstrap_pidfile" ]]; then
      bootstrap_pid=$(cat "$bootstrap_pidfile")
      if [[ $bootstrap_pid =~ ^[0-9]+$ ]] && kill -0 "$bootstrap_pid" 2>/dev/null; then
        kill -TERM "$bootstrap_pid" || true
        for _attempt in {1..15}; do
          kill -0 "$bootstrap_pid" 2>/dev/null || break
          sleep 1
        done
      fi
    fi
    cp -a "$rollback_config" "$config"
    if [[ $keyfile_created == true || $remove_keyfile_on_rollback == true ]]; then
      rm -f -- "$keyfile"
    fi
    rm -f -- "$bootstrap_config" "$bootstrap_pidfile"
    chown -R "$mongo_user:$mongo_group" "$db_path"
    systemctl restart "$service" || true
    systemctl restart "$api_service" || true
    printf 'rollback_completed=true\n' >&2
  fi
  exit "$status"
}
trap rollback EXIT

if [[ $resume_partial == false ]]; then
  install -m 0400 -o "$mongo_user" -g "$mongo_group" /dev/null "$keyfile"
  openssl rand -base64 756 > "$keyfile"
  chmod 0400 "$keyfile"
  chown "$mongo_user:$mongo_group" "$keyfile"
  keyfile_created=true
  remove_keyfile_on_rollback=true

  sed -i '/^security:[[:space:]]*$/a\  keyFile: /etc/mongodb-staging.key' "$config"
  cat >> "$config" <<'YAML'

replication:
  replSetName: orpheus-staging-rs
YAML
fi

mongod --config "$config" --outputConfig >/dev/null
stage=secured_replica_config_validated
printf 'stage=%s\n' "$stage"

if ! grep -Eq '^[[:space:]]*bindIp:[[:space:]]*127\.0\.0\.1[[:space:]]*$' "$config" \
  || ! grep -Eq '^[[:space:]]*port:[[:space:]]*27018[[:space:]]*$' "$config"; then
  echo "staging Mongo bootstrap must remain isolated on 127.0.0.1:27018" >&2
  exit 1
fi

awk '
  /^security:[[:space:]]*$/ { skipping_security = 1; next }
  skipping_security && /^[[:space:]]/ { next }
  skipping_security { skipping_security = 0 }
  { print }
' "$config" > "$bootstrap_config"
chmod 0600 "$bootstrap_config"
chown "$mongo_user:$mongo_group" "$bootstrap_config"
install -m 0600 -o "$mongo_user" -g "$mongo_group" /dev/null "$bootstrap_pidfile"
mongod --config "$bootstrap_config" --outputConfig >/dev/null

systemctl stop "$service"
chown -R "$mongo_user:$mongo_group" "$db_path"
runuser -u "$mongo_user" -g "$mongo_group" -- \
  mongod --config "$bootstrap_config" --fork --pidfilepath "$bootstrap_pidfile"
stage=local_noauth_bootstrap_started
printf 'stage=%s\n' "$stage"

ready=false
for _attempt in {1..15}; do
  if ss -ltnH | grep -Eq '127\.0\.0\.1:27018[[:space:]]'; then
    ready=true
    break
  fi
  sleep 1
done
[[ $ready == true ]]
stage=local_noauth_bootstrap_ready
printf 'stage=%s\n' "$stage"

cd /opt/dance-school-staging/current/backend
node <<'NODE'
const { MongoClient } = require("mongodb");
let client;

(async () => {
    client = new MongoClient("mongodb://127.0.0.1:27018/admin?directConnection=true");
    await client.connect();
    const admin = client.db("admin");
    const before = await admin.command({ hello: 1 });
    if (!before.setName) {
        await admin.command({
            replSetInitiate: {
                _id: "orpheus-staging-rs",
                members: [{ _id: 0, host: "127.0.0.1:27018" }],
            },
        });
    }
    let primary = false;
    for (let attempt = 0; attempt < 20; attempt += 1) {
        const hello = await admin.command({ hello: 1 });
        if (hello.setName === "orpheus-staging-rs" && hello.isWritablePrimary === true) {
            primary = true;
            break;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!primary) throw new Error("STAGING_REPLICA_SET_PRIMARY_TIMEOUT");
})().catch((error) => {
    console.error(`${error.name}:${error.message}`);
    process.exitCode = 1;
}).finally(async () => {
    if (client) await client.close().catch(() => {});
});
NODE
stage=replica_set_initialized
printf 'stage=%s\n' "$stage"

bootstrap_pid=$(cat "$bootstrap_pidfile")
[[ $bootstrap_pid =~ ^[0-9]+$ ]]
kill -TERM "$bootstrap_pid"
for _attempt in {1..15}; do
  if ! kill -0 "$bootstrap_pid" 2>/dev/null; then
    break
  fi
  sleep 1
done
! kill -0 "$bootstrap_pid" 2>/dev/null
rm -f -- "$bootstrap_config" "$bootstrap_pidfile"
stage=local_noauth_bootstrap_stopped
printf 'stage=%s\n' "$stage"

systemctl start "$service"
service_ready=false
for _attempt in {1..15}; do
  if systemctl is-active --quiet "$service" \
    && ss -ltnH | grep -Eq '127\.0\.0\.1:27018[[:space:]]'; then
    service_ready=true
    break
  fi
  sleep 1
done
[[ $service_ready == true ]]
stage=secured_replica_service_ready
printf 'stage=%s\n' "$stage"

systemctl restart "$api_service"

health_ok=false
for _attempt in {1..15}; do
  health=$(curl --fail --silent --show-error --max-time 5 \
    http://127.0.0.1:5002/health 2>/dev/null || true)
  if [[ $health == *'"environment":"staging"'* \
    && $health == *'"database":{"ready":true,"state":"connected"}'* \
    && $health == *'7717f4ca4fce80e8896fd18e565cfdd00d459efe'* ]]; then
    health_ok=true
    break
  fi
  sleep 1
done
[[ $health_ok == true ]]
stage=staging_api_healthy
printf 'stage=%s\n' "$stage"

node <<'NODE'
const mongoose = require("mongoose");
const Account = require("./models/accountSchema");
const { getAvailableOwnerSetup } = require("./services/firstUseOnboardingService");

(async () => {
    await mongoose.connect(process.env.MONGO_URL);
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    if (hello.setName !== "orpheus-staging-rs" || hello.isWritablePrimary !== true) {
        throw new Error("STAGING_REPLICA_SET_NOT_PRIMARY");
    }
    const latest = await Account.findOne({ identityProvider: "WECHAT" }).sort({ updatedAt: -1 });
    const setup = await getAvailableOwnerSetup({ accountId: latest._id });
    if (!setup?.organizationOwnerSetupReference) {
        throw new Error("STAGING_OWNER_SETUP_TRANSACTION_FAILED");
    }
    await mongoose.disconnect();
})().catch((error) => {
    console.error(`${error.name}:${error.message}`);
    process.exitCode = 1;
});
NODE
stage=first_use_transaction_verified
printf 'stage=%s\n' "$stage"

systemctl is-active --quiet dance-school.service
systemctl is-active --quiet "$service"
systemctl is-active --quiet "$api_service"

trap - EXIT
printf 'staging_mongo_replica_set=orpheus-staging-rs\n'
printf 'staging_mongo_primary=true\n'
printf 'staging_replica_set_initialized_locally=true\n'
printf 'first_use_transaction_probe=passed\n'
printf 'staging_database_backup_created_or_reused=true\n'
printf 'staging_keyfile_created=true\n'
printf 'production_service=active_untouched\n'
