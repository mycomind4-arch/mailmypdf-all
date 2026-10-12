#!/bin/sh
set -eu

APP_ROOT="/Users/macdizzle/dev/mailmypdf-all-main/mailmypdf"
NODE_BIN="/Users/macdizzle/.codex/cache/codex-primary-runtime/dependencies/node/bin/node"

if [ ! -x "$NODE_BIN" ]; then
  NODE_BIN="/Users/macdizzle/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
fi

cd "$APP_ROOT"
exec "$NODE_BIN" node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4173 --strictPort
