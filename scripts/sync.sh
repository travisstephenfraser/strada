#!/usr/bin/env bash
# Wiki sync with the extraction model's lifetime bounded to the run.
#
# gemma-4-31b-it-mlx is 34 GB resident. Left loaded after a sync it sits in RAM until
# someone notices, which happened. This loads it, runs the CLI, and unloads it on the
# way out whether the sync succeeded, failed, or was interrupted. `--ttl` is the
# backstop for the one path a trap cannot cover: the shell itself being killed.
#
# Flags pass through to the CLI (--dry-run, --limit N, --model <id>, ...).
# --keep-model leaves the model loaded afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."

LMS="${LMS:-$HOME/.lmstudio/bin/lms}"
MODEL="${STRADA_SYNC_MODEL:-gemma-4-31b-it-mlx}"
TTL_SECONDS=900

keep=0
args=()
for a in "$@"; do
  case "$a" in
    --keep-model) keep=1 ;;
    *) args+=("$a") ;;
  esac
done
# An explicit --model must be the one we load, or the CLI asks LM Studio for a model
# that is not there and JIT loading pulls a second copy in beside the first.
for ((i = 0; i < ${#args[@]}; i++)); do
  [ "${args[$i]}" = "--model" ] && MODEL="${args[$((i + 1))]}"
done

unload() {
  local status=$?
  if [ "$keep" = 1 ]; then
    echo "--keep-model: leaving $MODEL loaded."
  elif "$LMS" unload "$MODEL" >/dev/null 2>&1; then
    echo "Unloaded $MODEL."
  else
    echo "WARNING: could not unload $MODEL. Run: $LMS unload --all" >&2
  fi
  exit "$status"
}
trap unload EXIT

if "$LMS" ps 2>/dev/null | grep -q -- "$MODEL"; then
  echo "$MODEL is already loaded."
else
  echo "Loading $MODEL (unloads after the run, or after ${TTL_SECONDS}s idle)…"
  # The identifier is what the CLI names in its requests, so it must equal the model key.
  "$LMS" load "$MODEL" --identifier "$MODEL" --ttl "$TTL_SECONDS" --yes
fi

npm run sync:cli -- "${args[@]+"${args[@]}"}"
