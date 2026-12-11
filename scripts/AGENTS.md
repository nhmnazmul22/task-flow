# Scripts

All scripts live in the scripts folder.

## Platform Scripts

### start.sh - Start the application on Linux and macOS

- Default: builds and starts backend, frontend, and MongoDB with Docker Compose.
- `--no-docker`: starts the backend and frontend dev servers with npm on the host.
- Requires `backend/.env` and `frontend/.env`.

### stop.sh - Stop the application on Linux and macOS

- Default: stops the Docker Compose services.
- `--no-docker`: stops the dev servers started by `start.sh --no-docker`.

## Rules

- Keep scripts simple and focused on one task.
- Check environment variables are configured before starting.
- Never use emojis in scripts or log output.
- Run Docker as the default path so a fresh checkout starts the same way everywhere.
- The no-docker path is for local development without rebuilding images.

## Docker Files

- `compose.yaml` - Docker Compose configuration at project root.
- `backend/Dockerfile` - Backend container definition.
- `frontend/Dockerfile` - Frontend container definition.
- `frontend/nginx.conf` - Serves the built frontend and handles SPA routes.
- `backend/.env.example` - Backend environment template.
- `frontend/.env.example` - Frontend environment template.
