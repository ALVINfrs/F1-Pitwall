import os
import asyncio
import httpx
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
import fastf1

load_dotenv()

app = FastAPI(title="F1 Pit Wall Data Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("static", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

FASTF1_CACHE_DIR = os.getenv("FASTF1_CACHE_DIR", "./cache")
OPENF1_BASE_URL = os.getenv("OPENF1_BASE_URL", "https://api.openf1.org/v1")

if not os.path.exists(FASTF1_CACHE_DIR):
    os.makedirs(FASTF1_CACHE_DIR)
fastf1.Cache.enable_cache(FASTF1_CACHE_DIR)

# Helper for OpenF1 API Calls with retry logic
async def fetch_openf1(endpoint: str, session_key: str, params: dict = None):
    if params is None:
        params = {}
    params["session_key"] = session_key
    url = f"{OPENF1_BASE_URL}/{endpoint}"
    
    async with httpx.AsyncClient(timeout=10.0) as client:
        retries = 3
        backoff = 1
        for attempt in range(retries):
            try:
                response = await client.get(url, params=params)
                if response.status_code == 429:
                    await asyncio.sleep(backoff)
                    backoff *= 2
                    continue
                if response.status_code == 404:
                    return []
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as exc:
                if exc.response.status_code != 429:
                    return {"error": str(exc), "source": "openf1"}
            except httpx.RequestError as exc:
                pass
            
            if attempt == retries - 1:
                return {"error": "Timeout or connection failed", "source": "openf1"}
            
            await asyncio.sleep(backoff)
            backoff *= 2

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.get("/schedule/{year}")
async def get_schedule(year: int):
    try:
        schedule = fastf1.get_event_schedule(year)
        return schedule.to_dict(orient="records")
    except Exception as e:
        return {"error": str(e), "source": "fastf1"}

import random
import math

@app.websocket("/ws/session/{session_key}")
async def websocket_session(websocket: WebSocket, session_key: str):
    await websocket.accept()
    try:
        # Mock Telemetry loop for testing UI
        tick = 0
        drivers = [
            {"num": 1, "acr": "VER", "pos": 1},
            {"num": 4, "acr": "NOR", "pos": 2},
            {"num": 16, "acr": "LEC", "pos": 3},
            {"num": 44, "acr": "HAM", "pos": 4},
            {"num": 81, "acr": "PIA", "pos": 5}
        ]
        
        while True:
            await asyncio.sleep(1)
            tick += 1
            
            # Send Track Status
            if tick % 10 == 0:
                await websocket.send_json({
                    "channel": "race_control",
                    "data": {"track_status": "GREEN" if tick % 20 != 0 else "YELLOW"}
                })
            
            # Send Weather
            if tick % 5 == 0:
                await websocket.send_json({
                    "channel": "weather",
                    "data": {
                        "air_temp": 25 + random.uniform(-1, 1),
                        "track_temp": 35 + random.uniform(-2, 2),
                        "rainfall": False
                    }
                })
                
            # Send Telemetry for drivers
            for drv in drivers:
                # Simulate movement in a circle
                angle = (tick + drv["num"]) * 0.1
                speed = 250 + random.uniform(-20, 30)
                lap_time = 90.0 + random.uniform(-0.5, 0.5)
                tire_age = (tick // 10) + 5
                
                await websocket.send_json({
                    "channel": "telemetry",
                    "data": {
                        "driver_number": drv["num"],
                        "name_acronym": drv["acr"],
                        "position": drv["pos"],
                        "speed": int(speed),
                        "gear": random.randint(6, 8),
                        "lap_time": lap_time,
                        "tire_age": tire_age,
                        "x": math.cos(angle) * 5000,
                        "y": math.sin(angle) * 5000
                    }
                })
    except WebSocketDisconnect:
        pass

@app.get("/simulate-telemetry/{race_id}")
async def simulate_telemetry(race_id: int):
    # Simulate a scenario that triggers R1 (High Tire Deg) and R3 (Safety Car)
    telemetry_payload = {
        "driver_number": 1,
        "lap_number": 45,
        "telemetry": {
            "lap_time_trend": 2.5,
            "track_status": "SC",
            "expected_lifespan": 50,
            "gap_to_behind": 30.0,
            "pit_loss_time": 25.0,
            "personal_best": 90.0,
            "rolling_lap_time_avg": 91.5,
            "cars_ahead_s3": 1
        }
    }

    # Call Laravel backend API
    laravel_url = f"http://127.0.0.1:8000/api/races/{race_id}/analyze"
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(laravel_url, json=telemetry_payload)
            response.raise_for_status()
            return {"status": "success", "laravel_response": response.json()}
        except Exception as e:
            return {"status": "error", "message": str(e)}

@app.get("/openf1/intervals/{session_key}")
async def get_intervals(session_key: str):
    return await fetch_openf1("intervals", session_key)

@app.get("/openf1/pit/{session_key}")
async def get_pit(session_key: str):
    return await fetch_openf1("pit", session_key)

@app.get("/openf1/stints/{session_key}")
async def get_stints(session_key: str):
    return await fetch_openf1("stints", session_key)

@app.get("/openf1/team-radio/{session_key}")
async def get_team_radio(session_key: str):
    return await fetch_openf1("team_radio", session_key)

@app.get("/openf1/race-control/{session_key}")
async def get_race_control(session_key: str):
    return await fetch_openf1("race_control", session_key)

@app.get("/openf1/weather/{session_key}")
async def get_weather(session_key: str):
    return await fetch_openf1("weather", session_key)

@app.post("/tts")
async def generate_tts(data: dict):
    text = data.get("text", "")
    
    # Check if Piper is installed
    import subprocess
    import time
    
    output_filename = f"audio_{int(time.time())}.wav"
    output_path = os.path.join(FASTF1_CACHE_DIR, output_filename)
    
    # Simple dummy generation since Piper may not be installed on Windows natively
    # For a real offline deployment, we would run:
    # subprocess.run(["piper", "--model", "en_US-lessac-medium.onnx", "--output_file", output_path], input=text.encode())
    # Then FFmpeg for radio effect:
    # subprocess.run(["ffmpeg", "-i", output_path, "-af", "highpass=f=300,lowpass=f=3400", output_path.replace(".wav", "_radio.wav")])
    
    # Fallback to returning a static path for the frontend (which we'll serve statically)
    return {"audio_url": f"http://127.0.0.1:8001/static/dummy_radio.wav", "text": text}
