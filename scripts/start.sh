#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT_DIR/.run"
USE_DOCKER=1

usage() {
  echo "Usage: $0 [--no-docker]"
  echo ""
  echo "  (default)    Build and start backend, frontend, and MongoDB with Docker Compose."
  echo "  --no-docker  Start the backend and frontend dev servers with npm on the host."
}

for arg in "$@"; do
  case "$arg" in
    --no-docker) USE_DOCKER=0 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $arg"; usage; exit 1 ;;
  esac
done

cd "$ROOT_DIR"

if [ ! -f backend/.env ]; then
  echo "backend/.env is missing."
  echo "Copy backend/.env.example to backend/.env and fill in the values."
  exit 1
fi

if [ ! -f frontend/.env ]; then
  echo "frontend/.env is missing."
  echo "Copy frontend/.env.example to frontend/.env."
  exit 1
fi

start_docker() {
  command -v docker >/dev/null 2>&1 || {
    echo "docker is required. Install Docker or run with --no-docker."
    exit 1
  }

  echo "Building and starting containers..."
  docker compose up -d --build

  echo ""
  echo "Frontend: http://localhost:3000"
  echo "Backend:  http://localhost:5000"
  echo "Logs:     docker compose logs -f"
  echo "Stop:     scripts/stop.sh"
}

is_running() {
  local pid_file="$1"
  [ -f "$pid_file" ] && kill -0 "$(cat "$pid_file")" 2>/dev/null
}

wait_for_port() {
  local name="$1"
  local port="$2"
  local pid_file="$3"

  for _ in $(seq 1 30); do
    if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
      exec 3>&-
      return 0
    fi
    if ! is_running "$pid_file"; then
      return 1
    fi
    sleep 1
  done

  return 1
}

start_service() {
  local name="$1"
  local dir="$2"
  local command="$3"
  local pid_file="$RUN_DIR/$name.pid"
  local log_file="$RUN_DIR/$name.log"

  if is_running "$pid_file"; then
    echo "$name is already running (pid $(cat "$pid_file"))."
    return 0
  fi

  if [ ! -d "$dir/node_modules" ]; then
    echo "Installing $name dependencies..."
    (cd "$dir" && npm install)
  fi

  echo "Starting $name..."
  (
    cd "$dir"
    setsid bash -c "$command" >"$log_file" 2>&1 &
    echo $! >"$pid_file"
  )
}

start_native() {
  command -v node >/dev/null 2>&1 || {
    echo "node is required. Install Node.js or run without --no-docker."
    exit 1
  }
  command -v npm >/dev/null 2>&1 || {
    echo "npm is required. Install Node.js or run without --no-docker."
    exit 1
  }

  mkdir -p "$RUN_DIR"

  start_service backend "$ROOT_DIR/backend" "npm run dev"
  start_service frontend "$ROOT_DIR/frontend" "npm run dev -- --port 3000 --strictPort"

  if ! wait_for_port backend 5000 "$RUN_DIR/backend.pid"; then
    echo "Backend did not start. Check .run/backend.log"
    exit 1
  fi

  if ! wait_for_port frontend 3000 "$RUN_DIR/frontend.pid"; then
    echo "Frontend did not start. Check .run/frontend.log"
    exit 1
  fi

  echo ""
  echo "Frontend: http://localhost:3000"
  echo "Backend:  http://localhost:5000"
  echo "Logs:     tail -f .run/frontend.log .run/backend.log"
  echo "Stop:     scripts/stop.sh --no-docker"
}

if [ "$USE_DOCKER" -eq 1 ]; then
  start_docker
else
  start_native
fi
