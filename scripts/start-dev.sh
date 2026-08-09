#!/bin/bash
# Start both services: backend in background, frontend (exposed port) in foreground.
set -e

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "Starting ONESTOP HEALTH API (backend)…"
(cd "$ROOT/server" && npm run dev) &
BACKEND_PID=$!

trap 'kill $BACKEND_PID 2>/dev/null' EXIT

echo "Starting ONESTOP HEALTH web app (frontend)…"
cd "$ROOT/client"
npm run dev

kill $BACKEND_PID 2>/dev/null
