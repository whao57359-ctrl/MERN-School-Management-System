#!/usr/bin/env bash
set -euo pipefail
umask 022

portable_stat_uid() {
  local target="$1"
  if stat -c '%u' "$target" >/dev/null 2>&1; then
    stat -c '%u' "$target"
    return
  fi
  stat -f '%u' "$target"
}

portable_stat_mode() {
  local target="$1"
  if stat -c '%a' "$target" >/dev/null 2>&1; then
    stat -c '%a' "$target"
    return
  fi
  stat -f '%Lp' "$target"
}

validate_trusted_directory_chain() {
  local target="$1"
  local trusted_uid="$2"
  local allow_root_owner="$3"
  local path_label="$4"
  local current="/"
  local remainder
  local component
  local actual_uid
  local actual_mode

  if [[ "$target" != /*
    || ( "$target" != "/" && "$target" == */ )
    || "$target" == *//* ]]; then
    echo "$path_label must be a canonical absolute directory path" >&2
    return 1
  fi

  remainder="${target#/}"
  while true; do
    if [[ ! -d "$current" || -L "$current" ]]; then
      echo "$path_label contains a missing, non-directory, or symbolic-link component: $current" >&2
      return 1
    fi
    actual_uid="$(portable_stat_uid "$current")"
    actual_mode="$(portable_stat_mode "$current")"
    if [[ ! "$actual_uid" =~ ^[0-9]+$
      || ! "$actual_mode" =~ ^[0-7]{3,4}$
      || ( "$actual_uid" != "$trusted_uid"
        && ( "$allow_root_owner" != "true" || "$actual_uid" != "0" ) )
      || $((8#$actual_mode & 0022)) -ne 0 ]]; then
      echo "$path_label contains an untrusted owner or group/other-writable component: $current" >&2
      return 1
    fi
    if [[ -z "$remainder" ]]; then
      break
    fi
    component="${remainder%%/*}"
    if [[ -z "$component" || "$component" == "." || "$component" == ".." ]]; then
      echo "$path_label must be a canonical absolute directory path" >&2
      return 1
    fi
    current="${current%/}/$component"
    if [[ "$remainder" == */* ]]; then
      remainder="${remainder#*/}"
    else
      remainder=""
    fi
  done
}

validate_trusted_regular_file() {
  local target="$1"
  local trusted_uid="$2"
  local file_label="$3"
  local actual_uid
  local actual_mode

  if [[ ! -f "$target" || -L "$target" ]]; then
    echo "$file_label must be a regular non-symbolic-link file" >&2
    return 1
  fi
  actual_uid="$(portable_stat_uid "$target")"
  actual_mode="$(portable_stat_mode "$target")"
  if [[ "$actual_uid" != "$trusted_uid"
    || ! "$actual_mode" =~ ^[0-7]{3,4}$
    || $((8#$actual_mode & 0022)) -ne 0 ]]; then
    echo "$file_label must be trusted-owner and not group/other writable" >&2
    return 1
  fi
}

validate_trusted_release_tree() {
  local tree_root="$1"
  local tree_label="$2"
  local entry
  local entry_uid
  local entry_mode

  while IFS= read -r -d '' entry; do
    if [[ -L "$entry" || ( ! -f "$entry" && ! -d "$entry" ) ]]; then
      echo "$tree_label contains a link or special file" >&2
      return 1
    fi
    entry_uid="$(portable_stat_uid "$entry")"
    entry_mode="$(portable_stat_mode "$entry")"
    if [[ "$entry_uid" != "0"
      || ! "$entry_mode" =~ ^[0-7]{3,4}$
      || $((8#$entry_mode & 0022)) -ne 0 ]]; then
      echo "$tree_label contains a non-root-owned or group/other-writable entry" >&2
      return 1
    fi
  done < <(find "$tree_root" -print0)
}

acquire_nonblocking_flock() {
  local flock_binary="$1"
  local lock_path="$2"

  exec 9>>"$lock_path" || {
    echo "could not open the production activation lock" >&2
    return 1
  }
  if ! "$flock_binary" -n 9; then
    echo "another production release activation is already in progress" >&2
    return 1
  fi
}

verify_archive_sha256() {
  local archive_view="$1"
  local expected_sha256="$2"
  local archive_label="$3"
  if [[ "$(sha256sum "$archive_view" | awk '{print $1}')" != "$expected_sha256" ]]; then
    echo "$archive_label archive SHA-256 mismatch" >&2
    return 1
  fi
}

validate_archive_members() {
  local archive="$1"
  tar -tzf "$archive" >/dev/null
  if tar -tzf "$archive" | awk '
    /(^\/|\/\/|(^|\/)\.(\/|$)|(^|\/)\.\.(\/|$))/ { found = 1 }
    END { exit found ? 0 : 1 }
  '; then
    echo "release input archive contains a non-canonical or unsafe path" >&2
    return 1
  fi
  if LC_ALL=C tar -tvzf "$archive" \
    | awk 'substr($1, 1, 1) != "-" && substr($1, 1, 1) != "d" { found = 1 } END { exit found ? 0 : 1 }'; then
    echo "release input archive contains a link or special file" >&2
    return 1
  fi
  if tar -tzf "$archive" | sed -E 's#/+$##' | sort | uniq -d \
    | awk 'NF { found = 1 } END { exit found ? 0 : 1 }'; then
    echo "release input archive contains duplicate members" >&2
    return 1
  fi
}

if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then
  return 0
fi

if [[ "$(id -u)" -ne 0 ]]; then
  echo "activate-release.sh must run as root" >&2
  exit 1
fi
if (( BASH_VERSINFO[0] < 4 )); then
  echo "activate-release.sh requires Bash 4 or newer for descriptor-pinned archive validation" >&2
  exit 1
fi

release_commit="${1:-}"
release_archive="${2:-}"
expected_archive_sha256="${3:-}"
dependency_archive="${4:-}"
expected_dependency_archive_sha256="${5:-}"
application_root="/opt/dance-school"
release_root="/opt/dance-school/releases"
current_link="/opt/dance-school/current"
env_file="/etc/dance-school/production.env"

if [[ ! "$release_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "release commit must be an exact 40-character Git commit" >&2
  exit 1
fi
if [[ ! "$expected_archive_sha256" =~ ^[0-9a-f]{64}$ ]]; then
  echo "archive SHA-256 must be an exact 64-character digest" >&2
  exit 1
fi
if [[ ! -f "$release_archive" || -L "$release_archive" ]]; then
  echo "release archive must be a regular file" >&2
  exit 1
fi
release_archive="$(readlink -f -- "$release_archive")"
release_archive_parent="$(dirname -- "$release_archive")"
release_archive_mode="$(stat -c '%a' "$release_archive")"
release_archive_parent_mode="$(stat -c '%a' "$release_archive_parent")"
validate_trusted_directory_chain "$release_archive_parent" "0" "false" "release archive path" || exit 1
if [[ "$(stat -c '%u' "$release_archive")" != "0"
  || $((8#$release_archive_mode & 0022)) -ne 0
  || $((8#$release_archive_parent_mode & 0022)) -ne 0 ]]; then
  echo "release archive and its path must be root-owned and not group/other writable" >&2
  exit 1
fi
exec {release_archive_fd}<"$release_archive"
release_archive_view="/proc/self/fd/$release_archive_fd"
verify_archive_sha256 "$release_archive_view" "$expected_archive_sha256" "release" || exit 1
if [[ ! "$expected_dependency_archive_sha256" =~ ^[0-9a-f]{64}$ ]]; then
  echo "dependency archive SHA-256 must be an exact 64-character digest" >&2
  exit 1
fi
if [[ ! -f "$dependency_archive" || -L "$dependency_archive" ]]; then
  echo "dependency archive must be a regular file" >&2
  exit 1
fi
dependency_archive="$(readlink -f -- "$dependency_archive")"
dependency_archive_parent="$(dirname -- "$dependency_archive")"
dependency_archive_mode="$(stat -c '%a' "$dependency_archive")"
dependency_archive_parent_mode="$(stat -c '%a' "$dependency_archive_parent")"
validate_trusted_directory_chain "$dependency_archive_parent" "0" "false" "dependency archive path" || exit 1
if [[ "$(stat -c '%u' "$dependency_archive")" != "0"
  || $((8#$dependency_archive_mode & 0022)) -ne 0
  || $((8#$dependency_archive_parent_mode & 0022)) -ne 0 ]]; then
  echo "dependency archive and its path must be root-owned and not group/other writable" >&2
  exit 1
fi
exec {dependency_archive_fd}<"$dependency_archive"
dependency_archive_view="/proc/self/fd/$dependency_archive_fd"
verify_archive_sha256 "$dependency_archive_view" "$expected_dependency_archive_sha256" "dependency" || exit 1
for archive in "$release_archive_view" "$dependency_archive_view"; do
  validate_archive_members "$archive" || exit 1
done
if tar -tzf "$dependency_archive_view" | awk '
  !/^(RELEASE_COMMIT|DEPENDENCY_PLATFORM\.env|package-lock\.json|node_modules(\/.*)?)$/ { found = 1 }
  END { exit found ? 0 : 1 }
'; then
  echo "dependency archive contains an unexpected path" >&2
  exit 1
fi
validate_trusted_directory_chain "$(dirname -- "$env_file")" "0" "false" "production environment path" || exit 1
if [[ ! -f "$env_file"
  || -L "$env_file"
  || "$(stat -c '%a' "$env_file")" != "600"
  || "$(stat -c '%u:%g' "$env_file")" != "0:0" ]]; then
  echo "production environment file must be a root-owned regular mode-600 file" >&2
  exit 1
fi

validate_trusted_directory_chain "/opt" "0" "false" "production application parent" || exit 1
if [[ -L "$application_root" || ( -e "$application_root" && ! -d "$application_root" ) ]]; then
  echo "production application root must be a real directory" >&2
  exit 1
fi
if [[ ! -d "$application_root" ]]; then
  install -d -m 0755 -o root -g root "$application_root"
fi
validate_trusted_directory_chain "$application_root" "0" "false" "production application root" || exit 1
if [[ -L "$release_root" || ( -e "$release_root" && ! -d "$release_root" ) ]]; then
  echo "production release root must be a real directory" >&2
  exit 1
fi
if [[ ! -d "$release_root" ]]; then
  install -d -m 0755 -o root -g root "$release_root"
fi
validate_trusted_directory_chain "$release_root" "0" "false" "production release root" || exit 1

activation_lock_path="$application_root/.activate-release.lock"
if [[ ! -e "$activation_lock_path" && ! -L "$activation_lock_path" ]]; then
  if ! (umask 077; set -o noclobber; : > "$activation_lock_path") 2>/dev/null; then
    echo "could not create the production activation lock" >&2
    exit 1
  fi
fi
validate_trusted_regular_file "$activation_lock_path" "0" "production activation lock" || exit 1
flock_binary=""
for candidate in /usr/bin/flock /bin/flock; do
  if [[ -x "$candidate" ]]; then
    flock_binary="$candidate"
    break
  fi
done
if [[ -z "$flock_binary" ]]; then
  echo "production activation requires util-linux flock" >&2
  exit 1
fi
acquire_nonblocking_flock "$flock_binary" "$activation_lock_path" || exit 1

release_dir="$release_root/$release_commit"
preparing_dir="$release_root/.${release_commit}.preparing.$$"
dependency_preparing_dir="$release_root/.${release_commit}.dependencies.$$"
previous_target=""
if [[ -e "$current_link" && ! -L "$current_link" ]]; then
  echo "current release pointer must be a symbolic link" >&2
  exit 1
fi
if [[ -L "$current_link" ]]; then
  previous_target="$(readlink -f -- "$current_link" || true)"
  previous_commit="${previous_target#"$release_root"/}"
  if [[ ! "$previous_commit" =~ ^[0-9a-f]{40}$
    || "$previous_target" != "$release_root/$previous_commit"
    || ! -d "$previous_target"
    || -L "$previous_target" ]]; then
    echo "current release pointer must resolve to an exact release directory" >&2
    exit 1
  fi
  validate_trusted_directory_chain "$previous_target" "0" "false" "current release target" || exit 1
  validate_trusted_release_tree "$previous_target" "current release target" || exit 1
  if [[ ! -f "$previous_target/RELEASE_COMMIT"
    || -L "$previous_target/RELEASE_COMMIT"
    || "$(wc -l < "$previous_target/RELEASE_COMMIT" | tr -d ' ')" != "1"
    || "$(tr -d '\r\n' < "$previous_target/RELEASE_COMMIT")" != "$previous_commit"
    || ! -f "$previous_target/RELEASE_COMMIT.env"
    || -L "$previous_target/RELEASE_COMMIT.env"
    || "$(wc -l < "$previous_target/RELEASE_COMMIT.env" | tr -d ' ')" != "2" ]] \
    || ! grep -qx "PRODUCTION_RUNTIME_REQUIRED=true" "$previous_target/RELEASE_COMMIT.env" \
    || ! grep -qx "RELEASE_COMMIT=$previous_commit" "$previous_target/RELEASE_COMMIT.env"; then
    echo "current release pointer has no matching release identity" >&2
    exit 1
  fi
fi

if [[ -e "$release_dir" || -L "$release_dir"
  || -e "$preparing_dir" || -L "$preparing_dir"
  || -e "$dependency_preparing_dir" || -L "$dependency_preparing_dir" ]]; then
  echo "release directory already exists" >&2
  exit 1
fi
cleanup_preparing_dir() {
  if [[ -n "${preparing_dir:-}" && -d "$preparing_dir" ]]; then
    rm -rf -- "$preparing_dir"
  fi
  if [[ -n "${dependency_preparing_dir:-}" && -d "$dependency_preparing_dir" ]]; then
    rm -rf -- "$dependency_preparing_dir"
  fi
}
trap cleanup_preparing_dir EXIT

install -d -m 0755 -o root -g root "$preparing_dir"
install -d -m 0755 -o root -g root "$dependency_preparing_dir"
tar --no-same-owner --no-same-permissions -xzf "$release_archive_view" -C "$preparing_dir"
tar --no-same-owner --no-same-permissions -xzf "$dependency_archive_view" -C "$dependency_preparing_dir"

if [[ ! -f "$preparing_dir/RELEASE_COMMIT"
  || -L "$preparing_dir/RELEASE_COMMIT"
  || "$(wc -l < "$preparing_dir/RELEASE_COMMIT" | tr -d ' ')" != "1"
  || "$(tr -d '\r\n' < "$preparing_dir/RELEASE_COMMIT")" != "$release_commit" ]]; then
  echo "release payload commit identity mismatch" >&2
  exit 1
fi
if [[ ! -f "$preparing_dir/RELEASE_COMMIT.env"
  || -L "$preparing_dir/RELEASE_COMMIT.env"
  || "$(wc -l < "$preparing_dir/RELEASE_COMMIT.env" | tr -d ' ')" != "2" ]] \
  || ! grep -qx "PRODUCTION_RUNTIME_REQUIRED=true" "$preparing_dir/RELEASE_COMMIT.env" \
  || ! grep -qx "RELEASE_COMMIT=$release_commit" "$preparing_dir/RELEASE_COMMIT.env"; then
  echo "release payload runtime commit identity mismatch" >&2
  exit 1
fi
if [[ ! -f "$preparing_dir/backend/index.js"
  || ! -f "$preparing_dir/backend/package-lock.json"
  || ! -f "$preparing_dir/frontend/package-lock.json"
  || ! -f "$preparing_dir/frontend/build-prod/index.html" ]]; then
  echo "release payload is missing Backend or Admin H5 artifacts" >&2
  exit 1
fi
if [[ -e "$preparing_dir/backend/node_modules" || -e "$preparing_dir/frontend/node_modules" ]]; then
  echo "release archive must not contain dependency directories" >&2
  exit 1
fi
if find "$preparing_dir/frontend/build-prod" -type f -name '*.map' -print -quit | grep -q .; then
  echo "release payload must not contain source maps" >&2
  exit 1
fi
if find "$preparing_dir" -type l -print -quit | grep -q .; then
  echo "release payload must not contain symbolic links" >&2
  exit 1
fi
if find "$preparing_dir" ! -type f ! -type d -print -quit | grep -q .; then
  echo "release payload must contain regular files and directories only" >&2
  exit 1
fi
if find "$preparing_dir" -type f \( -name '.env' -o -name '.env.*' \) \
  ! -path "$preparing_dir/backend/.env.example" -print -quit | grep -q .; then
  echo "release payload must not contain runtime environment files" >&2
  exit 1
fi
if [[ ! -f "$dependency_preparing_dir/RELEASE_COMMIT"
  || -L "$dependency_preparing_dir/RELEASE_COMMIT"
  || "$(wc -l < "$dependency_preparing_dir/RELEASE_COMMIT" | tr -d ' ')" != "1"
  || "$(tr -d '\r\n' < "$dependency_preparing_dir/RELEASE_COMMIT")" != "$release_commit"
  || ! -f "$dependency_preparing_dir/package-lock.json"
  || -L "$dependency_preparing_dir/package-lock.json"
  || ! -d "$dependency_preparing_dir/node_modules"
  || -L "$dependency_preparing_dir/node_modules" ]]; then
  echo "dependency artifact identity or structure mismatch" >&2
  exit 1
fi
if find "$dependency_preparing_dir" -mindepth 1 -maxdepth 1 \
  ! -name RELEASE_COMMIT ! -name DEPENDENCY_PLATFORM.env ! -name package-lock.json ! -name node_modules \
  -print -quit | grep -q .; then
  echo "dependency artifact contains an unexpected top-level entry" >&2
  exit 1
fi
if find "$dependency_preparing_dir" -type l -print -quit | grep -q .; then
  echo "dependency artifact must not contain symbolic links" >&2
  exit 1
fi
if find "$dependency_preparing_dir" ! -type f ! -type d -print -quit | grep -q .; then
  echo "dependency artifact must contain regular files and directories only" >&2
  exit 1
fi
if [[ ! -x /usr/bin/node ]]; then
  echo "production Node runtime must exist at /usr/bin/node" >&2
  exit 1
fi
target_dependency_os="$(/usr/bin/node -p 'process.platform')"
target_dependency_arch="$(/usr/bin/node -p 'process.arch')"
target_dependency_abi="$(/usr/bin/node -p 'process.versions.modules')"
target_dependency_libc_version="$(/usr/bin/node -p 'process.report?.getReport?.().header?.glibcVersionRuntime || ""')"
if [[ ! -f "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env"
  || -L "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env"
  || "$(wc -l < "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env" | tr -d ' ')" != "5" ]] \
  || ! grep -qx "DEPENDENCY_OS=$target_dependency_os" "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env" \
  || ! grep -qx "DEPENDENCY_ARCH=$target_dependency_arch" "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env" \
  || ! grep -qx "DEPENDENCY_LIBC=glibc" "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env" \
  || ! grep -qx "DEPENDENCY_LIBC_VERSION=$target_dependency_libc_version" "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env" \
  || ! grep -qx "NODE_MODULES_ABI=$target_dependency_abi" "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env"; then
  echo "dependency artifact platform does not match the production Node runtime" >&2
  exit 1
fi
if [[ ! -x /usr/sbin/runuser || "$(id -u dance-school 2>/dev/null || true)" == "" ]]; then
  echo "production service account and runuser are required for native dependency verification" >&2
  exit 1
fi
if ! /usr/sbin/runuser -u dance-school -- \
  env NODE_PATH="$dependency_preparing_dir/node_modules" \
  /usr/bin/node -e 'const bcrypt = require("bcrypt"); const hash = bcrypt.hashSync("rc-native-load-check", 4); if (!bcrypt.compareSync("rc-native-load-check", hash)) process.exit(1);'; then
  echo "production service account could not load the native bcrypt dependency" >&2
  exit 1
fi
if [[ "$(sha256sum "$preparing_dir/backend/package-lock.json" | awk '{print $1}')" \
  != "$(sha256sum "$dependency_preparing_dir/package-lock.json" | awk '{print $1}')" ]]; then
  echo "dependency package lock does not match the release" >&2
  exit 1
fi

mv "$dependency_preparing_dir/node_modules" "$preparing_dir/backend/node_modules"
install -m 0644 "$dependency_preparing_dir/DEPENDENCY_PLATFORM.env" "$preparing_dir/DEPENDENCY_PLATFORM.env"
printf '%s\n' "$expected_archive_sha256" > "$preparing_dir/RELEASE_ARCHIVE_SHA256"
printf '%s\n' "$expected_dependency_archive_sha256" > "$preparing_dir/DEPENDENCY_ARCHIVE_SHA256"
chown -R root:root "$preparing_dir"
chmod -R u=rwX,go=rX "$preparing_dir"
mv "$preparing_dir" "$release_dir"
preparing_dir=""
validate_trusted_directory_chain "$release_dir" "0" "false" "new release target" || exit 1
validate_trusted_release_tree "$release_dir" "new release target" || exit 1

if [[ -e "${current_link}.next" || -L "${current_link}.next" ]]; then
  echo "temporary current release pointer already exists" >&2
  exit 1
fi
ln -sfn "$release_dir" "${current_link}.next"
mv -Tf "${current_link}.next" "$current_link"

health_ok=false
if systemctl restart dance-school.service; then
  for attempt in 1 2 3 4 5 6 7 8 9 10; do
    if curl --fail --silent --show-error \
      --max-time 5 \
      "http://127.0.0.1:5001/health" \
      | grep -F "\"releaseCommit\":\"$release_commit\"" >/dev/null; then
      health_ok=true
      break
    fi
    sleep 2
  done
fi
if [[ "$health_ok" != true ]]; then
  rollback_result="not-available"
  if [[ -n "$previous_target" && -d "$previous_target" ]]; then
    ln -sfn "$previous_target" "${current_link}.rollback"
    mv -Tf "${current_link}.rollback" "$current_link"
    rollback_result="restart-failed"
    if systemctl restart dance-school.service; then
      rollback_result="health-failed"
      for attempt in 1 2 3 4 5; do
        if curl --fail --silent --show-error \
          --max-time 5 \
          "http://127.0.0.1:5001/health" \
          | grep -F "\"releaseCommit\":\"$previous_commit\"" >/dev/null; then
          rollback_result="restored"
          break
        fi
        sleep 2
      done
    fi
  elif [[ -L "$current_link" && "$(readlink -f "$current_link")" == "$release_dir" ]]; then
    rm -f -- "$current_link"
    rollback_result="stop-failed"
    if systemctl stop dance-school.service; then
      rollback_result="new-service-stopped"
    fi
  fi
  echo "new release health verification failed; rollback_result=$rollback_result" >&2
  exit 1
fi

echo "release activated: $release_commit"
