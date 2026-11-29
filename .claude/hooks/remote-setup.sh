#!/usr/bin/env bash
# SessionStart hook: prepares a Claude Code cloud session for Animata.
# Does nothing on local machines.
set -euo pipefail

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-$(pwd)}"

# pnpm, pinned by package.json "packageManager"
if ! command -v pnpm >/dev/null 2>&1; then
  corepack enable >/dev/null 2>&1 || npm install -g "pnpm@$(node -p "require('./package.json').packageManager.split('@')[1]")" >/dev/null
fi

# gh CLI, authenticated from GH_TOKEN set in the cloud environment
if ! command -v gh >/dev/null 2>&1; then
  if command -v apt-get >/dev/null 2>&1; then
    (apt-get update -qq && apt-get install -y -qq gh) >/dev/null 2>&1 \
      || echo "remote-setup: could not install gh" >&2
  fi
fi
if command -v gh >/dev/null 2>&1 && [ -n "${GH_TOKEN:-}" ]; then
  gh auth setup-git >/dev/null 2>&1 || true
fi

# Commit identity, from the cloud environment's variables
[ -n "${GIT_AUTHOR_NAME:-}" ] && git config --global user.name "$GIT_AUTHOR_NAME"
[ -n "${GIT_AUTHOR_EMAIL:-}" ] && git config --global user.email "$GIT_AUTHOR_EMAIL"

# Dependencies (HUSKY=0 skips installing git hooks)
HUSKY=0 pnpm install --frozen-lockfile --prefer-offline

# Generated sources the dev server and type checks expect
node ./scripts/build-demo-sources.js >/dev/null
node ./scripts/build-docs-markdown.js >/dev/null

echo "remote-setup: ready (gh: $(gh api user -q .login 2>/dev/null || echo 'not authenticated'))"
