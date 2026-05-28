#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

ACTION="${1:-dev}"

# ── helpers ────────────────────────────────────────────────────────

kill_dev() {
  # Try lsof first, fall back to pgrep + fuser
  if command -v lsof &>/dev/null; then
    lsof -ti tcp:5173-5180 2>/dev/null || true | while read pid; do
      cmd=$(ps -o comm= -p "$pid" 2>/dev/null || true)
      case "$cmd" in node|bun|*sh) kill -9 "$pid" 2>/dev/null || true;; esac
    done
  elif command -v fuser &>/dev/null; then
    for p in 5173 5174 5175 5176 5177 5178 5179 5180; do
      fuser -k "$p"/tcp 2>/dev/null || true
    done
  fi
}

# ── commands ────────────────────────────────────────────────────────

case "$ACTION" in
  kill)
    echo "→ Killing dev servers..."
    kill_dev
    echo "  done"
    ;;
  clean)
    echo "→ Cleaning build artifacts..."
    rm -rf dist .next .wrangler/state
    echo "  done"
    ;;
  reset)
    kill_dev
    rm -rf dist .next .wrangler/state .wrangler/state/v3/d1
    echo "  done"
    ;;
  wipe)
    kill_dev
    rm -rf node_modules bun.lock dist .next .wrangler
    echo "→ Reinstalling dependencies..."
    bun install
    echo "  done"
    ;;
  build)
    echo "→ Building..."
    vp build
    echo "  done"
    ;;
  db:migrate)
    echo "→ Applying D1 migrations..."
    for f in ./migrations/*.sql; do
      echo "  → $f"
      wrangler d1 execute content-hub-db --local --file="$f" 2>&1 || true
    done
    echo "  done"
    ;;
  seed)
    shift
    bun seeders/cli.ts "$@"
    ;;
  status)
    echo "→ Dev servers:"
    if command -v lsof &>/dev/null; then
      pids=$(lsof -ti tcp:5173-5180 2>/dev/null || true)
    elif command -v fuser &>/dev/null; then
      pids=$(for p in 5173 5174 5175; do fuser "$p"/tcp 2>/dev/null; done || true)
    else
      pids=""
    fi
    found=false
    for pid in $pids; do
      cmd=$(ps -o comm= -p "$pid" 2>/dev/null || true)
      case "$cmd" in node|bun|*sh)
        ps -o pid,command -p "$pid" 2>/dev/null || true
        found=true
      ;; esac
    done
    if ! $found; then echo "  no dev server running"; fi
    ;;
  dev|start)
    kill_dev
    rm -rf dist .next .wrangler/state
    echo "→ Starting dev server..."
    vp dev
    ;;
  fresh)
    kill_dev
    rm -rf dist .next .wrangler
    echo "→ Starting fresh dev server..."
    vp dev
    ;;
  *)
    echo "Usage: ./dev.sh <command>"
    echo ""
    echo "Commands:"
    echo "  dev     kill + clean + start dev server (default)"
    echo "  fresh   like dev but wipes all wrangler state"
    echo "  kill    kill dev servers on ports 5173-5180"
    echo "  clean   remove build artifacts"
    echo "  reset   kill + clean + reset D1 state"
    echo "  wipe    kill + delete node_modules + reinstall"
    echo "  build       run vp build"
    echo "  db:migrate  run D1 migrations locally"
    echo "  seed        run seeders (pass args: [SeederName] [--fresh] [--count=N] [--list])"
    echo "  status      show what's running"
    exit 1
    ;;
esac
