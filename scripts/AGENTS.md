# Scripts

All scripts will be placed in the scripts folder/directory.

## Important Rules

- All scripts must run the application using Docker
- Keep scripts simple and focused on one task
- Check environment variables are configured before starting
- Never use emojis in scripts or log output

## Platform Scripts

### 1. start.sh - Start application on Linux and macOS

- Runs docker compose up for backend, frontend, and MongoDB
- Use for local development and testing on Linux and macOS

### 2. start.bat - Start application on Windows

- Runs docker compose up for backend, frontend, and MongoDB
- Use for local development and testing on Windows

### stop.sh - Stop all running services on Linux and macOS

- Runs docker compose down to stop and remove containers
- Use to shut down the application on Linux and macOS

### stop.bat - Stop all running services on Windows

- Runs docker compose down to stop and remove containers
- Use to shut down the application on Windows

## File Names

- start.sh - Start script for Linux and macOS
- start.bat - Start script for Windows
- stop.sh - Stop script for Linux and macOS
- stop.bat - Stop script for Windows
- docker-compose.yml - Docker Compose configuration at project root
- backend/Dockerfile - Backend container definition
- frontend/Dockerfile - Frontend container definition
- backend/.env - Backend environment variables
- frontend/.env - Frontend environment variables
