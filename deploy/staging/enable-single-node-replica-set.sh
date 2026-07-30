#!/bin/bash
set -euo pipefail

config=/etc/mongod-staging.conf
service=mongod-staging.service
api_service=dance-school-staging.service
backup_root=/var/backups/dance-school-staging
stamp=$(date -u +%Y%m%dT%H%M%SZ)
backup_dir=$backup_root/mongo-replica-set-$stamp

install -d -m 0700 "$backup_dir"
cp -a "$config" "$backup_dir/mongod-staging.conf.before"

set -a
source /etc/dance-school-staging/staging.env
set +a

mongodump --quiet --uri "$MONGO_URL" --archive="$backup_dir/database-before.archive.gz" --gzip
chmod 0600 "$backup_dir/database-before.archive.gz"

if grep -Eq '^[[:space:]]*replication:' "$config"; then
  echo "staging Mongo already has a replication section" >&2
  exit 1
fi

cat >> "$config" <<'YAML'

replication:
  replSetName: orpheus-staging-rs
YAML

rollback() {
  status=$?
  if [[ $status -ne 0 ]]; then
    cp -a "$backup_dir/mongod-staging.conf.before" "$config"
    systemctl restart "$service" || true
    systemctl restart "$api_service" || true
  fi
  exit "$status"
}
trap rollback EXIT

mongod --config "$config" --outputConfig >/dev/null
systemctl restart "$service"

ready=false
for _attempt in {1..15}; do
  if systemctl is-active --quiet "$service" \
    && bash -c '</dev/tcp/127.0.0.1/27018' >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 1
done
[[ $ready == true ]]

cd /opt/dance-school-staging/current/backend
node <<'NODE'
const { MongoClient } = require("mongodb");

(async () => {
    const parsed = new URL(process.env.MONGO_URL);
    if (!["127.0.0.1", "localhost"].includes(parsed.hostname) || parsed.port !== "27018") {
        throw new Error("STAGING_MONGO_URL_NOT_LOCAL_27018");
    }
    parsed.searchParams.set("directConnection", "true");
    const client = new MongoClient(parsed.toString());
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
    await client.close();
})().catch((error) => {
    console.error(`${error.name}:${error.message}`);
    process.exitCode = 1;
});
NODE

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

systemctl is-active --quiet dance-school.service
systemctl is-active --quiet "$service"
systemctl is-active --quiet "$api_service"

trap - EXIT
printf 'staging_mongo_replica_set=orpheus-staging-rs\n'
printf 'staging_mongo_primary=true\n'
printf 'first_use_transaction_probe=passed\n'
printf 'staging_database_backup_created=true\n'
printf 'production_service=active_untouched\n'
