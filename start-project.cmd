@echo off
setlocal
cd /d "%~dp0"
docker info >nul 2>&1
if errorlevel 1 (
  echo Starting Docker Desktop...
  docker desktop start || exit /b 1
)
if not exist .env (
  echo Copy .env.example to .env and configure it first.
  exit /b 1
)
docker compose up -d --build --wait || exit /b 1
echo IBNextStep started. Run docker compose ps to see the web port.
echo Run docker compose down to stop the app.
