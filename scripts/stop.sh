#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT_DIR/.run"
USE_DOCKER=1

usage() {
  echo "Usage: $0 [--no-docker]"
  echo ""
  echo "  (default)    Stop the Docker Compose services."
  echo "  --no-docker  Stop the backend and frontend dev servers started by start.sh."
}

for arg in "$@"; do
  case "$arg" in
    --no-docker) USE_DOCKER=0 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $arg"; usage; exit 1 ;;
  esac
done

cd "$ROOT_DIR"

stop_docker() {
  command -v docker >/dev/null 2>&1 || {
    echo "docker is required. Install Docker or run with --no-docker."
    exit 1
  }

  docker compose down --remove-orphans
  echo "Containers stopped."
}

stop_service() {
  local name="$1"
  local pid_file="$RUN_DIR/$name.pid"

  if [ ! -f "$pid_file" ]; then
    echo "$name is not running."
    return 0
  fi

  local pid
  pid="$(cat "$pid_file")"

  if kill -0 "$pid" 2>/dev/null; then
    echo "Stopping $name (pid $pid)..."
    kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true

    for _ in $(seq 1 10); do
      if ! kill -0 "$pid" 2>/dev/null; then
        break
      fi
      sleep 1
    done

    if kill -0 "$pid" 2>/dev/null; then
      kill -KILL -- "-$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
    fi
  else
    echo "$name is not running."
  fi

  rm -f "$pid_file"
}

stop_native() {
  stop_service frontend
  stop_service backend
  echo "Dev servers stopped."
}

if [ "$USE_DOCKER" -eq 1 ]; then
  stop_docker
else
  stop_native
fi
