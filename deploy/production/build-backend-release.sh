#!/usr/bin/env bash
set -euo pipefail

builder_stat_uid() {
  local target="$1"
  if stat -c '%u' "$target" >/dev/null 2>&1; then
    stat -c '%u' "$target"
    return
  fi
  stat -f '%u' "$target"
}

builder_stat_mode() {
  local target="$1"
  if stat -c '%a' "$target" >/dev/null 2>&1; then
    stat -c '%a' "$target"
    return
  fi
  stat -f '%Lp' "$target"
}

builder_validate_output_directory() {
  local target="$1"
  local builder_uid="$2"
  local current="/"
  local remainder
  local component
  local actual_uid
  local actual_mode

  if [[ "$target" != /*
    || ( "$target" != "/" && "$target" == */ )
    || "$target" == *//* ]]; then
    echo "output directory must be a canonical absolute path" >&2
    return 1
  fi

  remainder="${target#/}"
  while true; do
    if [[ ! -d "$current" || -L "$current" ]]; then
      echo "output directory path contains a missing, non-directory, or symbolic-link component: $current" >&2
      return 1
    fi
    actual_uid="$(builder_stat_uid "$current")"
    actual_mode="$(builder_stat_mode "$current")"
    if [[ ! "$actual_uid" =~ ^[0-9]+$
      || ! "$actual_mode" =~ ^[0-7]{3,4}$
      || ( "$actual_uid" != "$builder_uid" && "$actual_uid" != "0" )
      || $((8#$actual_mode & 0022)) -ne 0 ]]; then
      echo "output directory path must be builder/root-owned and not group/other writable: $current" >&2
      return 1
    fi
    if [[ -z "$remainder" ]]; then
      break
    fi
    component="${remainder%%/*}"
    if [[ -z "$component" || "$component" == "." || "$component" == ".." ]]; then
      echo "output directory must be a canonical absolute path" >&2
      return 1
    fi
    current="${current%/}/$component"
    if [[ "$remainder" == */* ]]; then
      remainder="${remainder#*/}"
    else
      remainder=""
    fi
  done

  if [[ "$(builder_stat_uid "$target")" != "$builder_uid" ]]; then
    echo "output directory itself must be owned by the builder account" >&2
    return 1
  fi
}

builder_acquire_lock() {
  local lock_dir="$1"
  if ! (umask 077; mkdir "$lock_dir") 2>/dev/null; then
    echo "another release artifact build is already in progress" >&2
    return 1
  fi
}

builder_release_lock() {
  local lock_dir="$1"
  rmdir "$lock_dir"
}

builder_publish_no_replace() {
  local temporary_path="$1"
  local final_path="$2"
  if [[ ! -f "$temporary_path" || -L "$temporary_path" ]]; then
    echo "artifact publication source must be a regular temporary file" >&2
    return 1
  fi
  if ! ln "$temporary_path" "$final_path" 2>/dev/null; then
    echo "artifact publication refused to replace an existing path" >&2
    return 1
  fi
}

if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then
  return 0
fi

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)"
output_dir="${1:-}"

if [[ -z "$output_dir" || "$output_dir" != /* ]]; then
  echo "output directory must be an absolute path" >&2
  exit 1
fi

if [[ ! -d "$output_dir" || -L "$output_dir" ]]; then
  echo "output directory must already exist as a real directory" >&2
  exit 1
fi
builder_uid="$(id -u)"
builder_validate_output_directory "$output_dir" "$builder_uid" || exit 1
output_dir="$(cd "$output_dir" && pwd -P)"
if [[ "$output_dir" == "$repo_root" || "$output_dir" == "$repo_root/"* ]]; then
  echo "output directory must be outside the Git worktree" >&2
  exit 1
fi

release_commit="$(git -C "$repo_root" rev-parse HEAD)"
if [[ ! "$release_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "release commit must be an exact 40-character Git commit" >&2
  exit 1
fi
if [[ -n "$(git -C "$repo_root" status --porcelain --untracked-files=all)" ]]; then
  echo "release source must be a clean Git worktree" >&2
  exit 1
fi
dependency_os="$(node -p 'process.platform')"
dependency_arch="$(node -p 'process.arch')"
dependency_abi="$(node -p 'process.versions.modules')"
dependency_libc_version="$(node -p 'process.report?.getReport?.().header?.glibcVersionRuntime || ""')"
if [[ "$dependency_os" != "linux"
  || ! "$dependency_arch" =~ ^[a-z0-9_-]+$
  || ! "$dependency_abi" =~ ^[0-9]+$
  || ! "$dependency_libc_version" =~ ^[0-9]+\.[0-9]+$ ]]; then
  echo "Backend dependencies must be built on an identified Linux production-compatible platform" >&2
  exit 1
fi

archive_path="$output_dir/orpheus-release-$release_commit.tar.gz"
dependency_archive_path="$output_dir/orpheus-backend-dependencies-$release_commit.tar.gz"

assembly_dir=""
dependency_assembly_dir=""
frontend_source_dir=""
frontend_build_home=""
dependency_build_home=""
archive_temp_path=""
dependency_archive_temp_path=""
published_archive_path=""
published_dependency_archive_path=""
publication_complete="false"
build_lock_dir="$output_dir/.orpheus-release-build.lock"
build_lock_acquired="false"
cleanup_assembly_dir() {
  if [[ "$publication_complete" != "true" ]]; then
    if [[ -n "${published_archive_path:-}" && -f "$published_archive_path" && ! -L "$published_archive_path" ]]; then
      rm -f -- "$published_archive_path"
    fi
    if [[ -n "${published_dependency_archive_path:-}" && -f "$published_dependency_archive_path" && ! -L "$published_dependency_archive_path" ]]; then
      rm -f -- "$published_dependency_archive_path"
    fi
  fi
  if [[ -n "${archive_temp_path:-}" && -f "$archive_temp_path" && ! -L "$archive_temp_path" ]]; then
    rm -f -- "$archive_temp_path"
  fi
  if [[ -n "${dependency_archive_temp_path:-}" && -f "$dependency_archive_temp_path" && ! -L "$dependency_archive_temp_path" ]]; then
    rm -f -- "$dependency_archive_temp_path"
  fi
  if [[ -n "${assembly_dir:-}" && -d "$assembly_dir" ]]; then
    rm -rf -- "$assembly_dir"
  fi
  if [[ -n "${dependency_assembly_dir:-}" && -d "$dependency_assembly_dir" ]]; then
    rm -rf -- "$dependency_assembly_dir"
  fi
  if [[ -n "${frontend_source_dir:-}" && -d "$frontend_source_dir" ]]; then
    rm -rf -- "$frontend_source_dir"
  fi
  if [[ -n "${frontend_build_home:-}" && -d "$frontend_build_home" ]]; then
    rm -rf -- "$frontend_build_home"
  fi
  if [[ -n "${dependency_build_home:-}" && -d "$dependency_build_home" ]]; then
    rm -rf -- "$dependency_build_home"
  fi
  if [[ "${build_lock_acquired:-false}" == "true"
    && -n "${build_lock_dir:-}" && -d "$build_lock_dir" && ! -L "$build_lock_dir" ]]; then
    if ! builder_release_lock "$build_lock_dir"; then
      echo "could not remove the release artifact build lock" >&2
    fi
  fi
}
trap cleanup_assembly_dir EXIT

builder_acquire_lock "$build_lock_dir" || exit 1
build_lock_acquired="true"
if [[ -e "$archive_path" || -L "$archive_path"
  || -e "$dependency_archive_path" || -L "$dependency_archive_path" ]]; then
  echo "release or dependency archive already exists" >&2
  exit 1
fi

assembly_dir="$(mktemp -d "${TMPDIR:-/tmp}/orpheus-production-release.XXXXXX")"
dependency_assembly_dir="$(mktemp -d "${TMPDIR:-/tmp}/orpheus-production-dependencies.XXXXXX")"
frontend_source_dir="$(mktemp -d "${TMPDIR:-/tmp}/orpheus-production-frontend.XXXXXX")"
frontend_build_home="$(mktemp -d "${TMPDIR:-/tmp}/orpheus-production-frontend-home.XXXXXX")"
dependency_build_home="$(mktemp -d "${TMPDIR:-/tmp}/orpheus-production-dependency-home.XXXXXX")"

git -C "$repo_root" archive \
  --format=tar \
  --prefix=backend/ \
  "$release_commit:backend" \
  | tar -xf - -C "$assembly_dir"
git -C "$repo_root" archive \
  --format=tar \
  "$release_commit:frontend" \
  | tar -xf - -C "$frontend_source_dir"

if find "$frontend_source_dir" -type f \( -name '.env' -o -name '.env.*' \) \
  ! -path "$frontend_source_dir/.env.example" -print -quit | grep -q .; then
  echo "frontend exact-commit source must not contain runtime environment files" >&2
  exit 1
fi
frontend_lock_sha256="$(shasum -a 256 "$frontend_source_dir/package-lock.json" | awk '{print $1}')"
env -i \
  HOME="$frontend_build_home" \
  PATH="$PATH" \
  CI=true \
  NPM_CONFIG_CACHE="$frontend_build_home/npm-cache" \
  npm --prefix "$frontend_source_dir" ci --no-audit --no-fund
env -i \
  HOME="$frontend_build_home" \
  PATH="$PATH" \
  CI=true \
  NPM_CONFIG_CACHE="$frontend_build_home/npm-cache" \
  npm --prefix "$frontend_source_dir" run build:prod
if [[ "$(shasum -a 256 "$frontend_source_dir/package-lock.json" | awk '{print $1}')" != "$frontend_lock_sha256" ]]; then
  echo "frontend build modified the exact release lockfile" >&2
  exit 1
fi
if [[ -n "$(git -C "$repo_root" status --porcelain --untracked-files=all)" ]]; then
  echo "production build must not modify tracked or untracked release source" >&2
  exit 1
fi

frontend_build="$frontend_source_dir/build-prod"
env -i \
  HOME="$frontend_build_home" \
  PATH="$PATH" \
  CI=true \
  node "$frontend_source_dir/scripts/testProductionAdminSurface.js" \
    --build-dir "$frontend_build"
if [[ ! -f "$frontend_build/index.html" ]]; then
  echo "frontend production build is missing its entrypoint" >&2
  exit 1
fi
if find "$frontend_build" -type f -name '*.map' -print -quit | grep -q .; then
  echo "frontend production build must not contain source maps" >&2
  exit 1
fi
if find "$frontend_build" -type l -print -quit | grep -q .; then
  echo "frontend production build must not contain symbolic links" >&2
  exit 1
fi

install -d -m 0755 "$assembly_dir/frontend"
cp -a "$frontend_build" "$assembly_dir/frontend/build-prod"
install -m 0644 "$frontend_source_dir/package-lock.json" "$assembly_dir/frontend/package-lock.json"
printf '%s\n' "$release_commit" > "$assembly_dir/RELEASE_COMMIT"
printf 'PRODUCTION_RUNTIME_REQUIRED=true\nRELEASE_COMMIT=%s\n' \
  "$release_commit" > "$assembly_dir/RELEASE_COMMIT.env"

install -m 0644 "$assembly_dir/backend/package.json" "$dependency_assembly_dir/package.json"
install -m 0644 "$assembly_dir/backend/package-lock.json" "$dependency_assembly_dir/package-lock.json"
printf '%s\n' "$release_commit" > "$dependency_assembly_dir/RELEASE_COMMIT"
printf 'DEPENDENCY_OS=%s\nDEPENDENCY_ARCH=%s\nDEPENDENCY_LIBC=glibc\nDEPENDENCY_LIBC_VERSION=%s\nNODE_MODULES_ABI=%s\n' \
  "$dependency_os" "$dependency_arch" "$dependency_libc_version" "$dependency_abi" \
  > "$dependency_assembly_dir/DEPENDENCY_PLATFORM.env"
env -i \
  HOME="$dependency_build_home" \
  PATH="$PATH" \
  NPM_CONFIG_CACHE="$dependency_build_home/npm-cache" \
  npm --prefix "$dependency_assembly_dir" ci --omit=dev --no-audit --no-fund
env -i \
  HOME="$dependency_build_home" \
  PATH="$PATH" \
  NODE_PATH="$dependency_assembly_dir/node_modules" \
  npm --prefix "$dependency_assembly_dir" ls --omit=dev --all >/dev/null
env -i \
  HOME="$dependency_build_home" \
  PATH="$PATH" \
  NODE_PATH="$dependency_assembly_dir/node_modules" \
  node -e 'const bcrypt = require("bcrypt"); const hash = bcrypt.hashSync("rc-native-load-check", 4); if (!bcrypt.compareSync("rc-native-load-check", hash)) process.exit(1);'
if ! cmp -s "$assembly_dir/backend/package-lock.json" "$dependency_assembly_dir/package-lock.json"; then
  echo "dependency installation modified the exact release lockfile" >&2
  exit 1
fi
if [[ ! -d "$dependency_assembly_dir/node_modules" || -L "$dependency_assembly_dir/node_modules" ]]; then
  echo "dependency installation did not produce a real node_modules directory" >&2
  exit 1
fi
if [[ -e "$dependency_assembly_dir/node_modules/.bin" ]]; then
  rm -rf -- "$dependency_assembly_dir/node_modules/.bin"
fi
if find "$dependency_assembly_dir/node_modules" -type l -print -quit | grep -q .; then
  echo "dependency artifact must not contain symbolic links" >&2
  exit 1
fi
if find "$dependency_assembly_dir/node_modules" ! -type f ! -type d -print -quit | grep -q .; then
  echo "dependency artifact must contain regular files and directories only" >&2
  exit 1
fi

if find "$assembly_dir/backend" -type f \( -name '.env' -o -name '.env.*' \) \
  ! -name '.env.example' -print -quit | grep -q .; then
  echo "release payload must not contain runtime environment files" >&2
  exit 1
fi
if find "$assembly_dir" -type l -print -quit | grep -q .; then
  echo "release payload must not contain symbolic links" >&2
  exit 1
fi

archive_temp_path="$(mktemp "$output_dir/.orpheus-release-$release_commit.tar.gz.tmp.XXXXXX")"
dependency_archive_temp_path="$(mktemp "$output_dir/.orpheus-backend-dependencies-$release_commit.tar.gz.tmp.XXXXXX")"
tar -C "$assembly_dir" -czf "$archive_temp_path" RELEASE_COMMIT RELEASE_COMMIT.env backend frontend
tar -C "$dependency_assembly_dir" -czf "$dependency_archive_temp_path" \
  RELEASE_COMMIT DEPENDENCY_PLATFORM.env package-lock.json node_modules
chmod 0600 "$archive_temp_path" "$dependency_archive_temp_path"

archive_sha256="$(shasum -a 256 "$archive_temp_path" | awk '{print $1}')"
dependency_archive_sha256="$(shasum -a 256 "$dependency_archive_temp_path" | awk '{print $1}')"

# Publish the dependency first; the release archive is the final readiness marker.
builder_publish_no_replace "$dependency_archive_temp_path" "$dependency_archive_path" || exit 1
published_dependency_archive_path="$dependency_archive_path"
builder_publish_no_replace "$archive_temp_path" "$archive_path" || exit 1
published_archive_path="$archive_path"
if [[ "$(shasum -a 256 "$archive_path" | awk '{print $1}')" != "$archive_sha256"
  || "$(shasum -a 256 "$dependency_archive_path" | awk '{print $1}')" != "$dependency_archive_sha256" ]]; then
  echo "published release artifacts failed their post-publication digest check" >&2
  exit 1
fi
rm -f -- "$archive_temp_path" "$dependency_archive_temp_path"
archive_temp_path=""
dependency_archive_temp_path=""
publication_complete="true"
printf 'release_commit=%s\n' "$release_commit"
printf 'archive_path=%s\n' "$archive_path"
printf 'archive_sha256=%s\n' "$archive_sha256"
printf 'dependency_archive_path=%s\n' "$dependency_archive_path"
printf 'dependency_archive_sha256=%s\n' "$dependency_archive_sha256"
