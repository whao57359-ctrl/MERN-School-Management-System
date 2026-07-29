#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
output_dir="${1:-}"

if [[ -z "$output_dir" || "$output_dir" != /* ]]; then
  echo "output directory must be an absolute path" >&2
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

mkdir -p "$output_dir"
archive_path="$output_dir/orpheus-staging-backend-$release_commit.tar.gz"
if [[ -e "$archive_path" ]]; then
  echo "release archive already exists: $archive_path" >&2
  exit 1
fi

git -C "$repo_root" archive \
  --format=tar.gz \
  --prefix=backend/ \
  "$release_commit:backend" \
  > "$archive_path"
chmod 0600 "$archive_path"

archive_sha256="$(shasum -a 256 "$archive_path" | awk '{print $1}')"
printf 'release_commit=%s\n' "$release_commit"
printf 'archive_path=%s\n' "$archive_path"
printf 'archive_sha256=%s\n' "$archive_sha256"
