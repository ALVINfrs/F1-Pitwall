# F1 Pit Wall: AI Race Engineer & Race Simulation Platform

Welcome to the F1 Pit Wall project. This repository contains a full-stack web application that simulates a Formula 1 team's pit wall and race engineering operations.

## Architecture

This is a monorepo consisting of three independent services:
- **`backend/`**: Laravel 12 API, Expert System rule engine, Authentication (Sanctum), and Realtime events (Reverb).
- **`data-service/`**: Python FastAPI handling F1 telemetry fetching, historical replays (via Open Pit Wall), and text-to-speech generation.
- **`frontend/`**: React SPA (Vite + TypeScript + Tailwind) serving the Dashboard UI.

## Getting Started

To run the full stack locally, follow the instructions in the sections below. A local MySQL 8 database is required.

### 1. Database
You can use the provided `docker-compose.yml` to spin up a local MySQL instance:
```bash
docker-compose up -d
```
(Alternatively, ensure you have MySQL 8 running locally with a database named `f1_pitwall`.)

### 2. Backend (Laravel)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```
In separate terminals, run the WebSocket server and queue worker:
```bash
cd backend
php artisan reverb:start

# In another terminal
cd backend
php artisan queue:work
```

### 3. Data Service (Python)
```bash
cd data-service
python -m venv venv
# Windows: venv\Scripts\activate, Mac/Linux: source venv/bin/activate
pip install -r requirements.txt --break-system-packages
uvicorn main:app --reload --port 8001
```

### 4. Frontend (React)
```bash
cd frontend
npm install
npm run dev
```

For more details, consult the individual `README.md` files in each service's directory.
