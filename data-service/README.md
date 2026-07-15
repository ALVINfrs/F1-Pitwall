# F1 Pit Wall - Data Service

This service acts as the data integration layer for F1 telemetry, replays, and text-to-speech.

## Setup

1. Create a Python virtual environment (optional but recommended):
```bash
python -m venv venv
```

2. Activate the virtual environment:
- Windows: `venv\Scripts\activate`
- Mac/Linux: `source venv/bin/activate`

3. Install dependencies:
```bash
pip install -r requirements.txt --break-system-packages
```

4. Initialize the Open Pit Wall submodule if you haven't already:
```bash
git submodule update --init --recursive
```

5. Run the server:
```bash
uvicorn main:app --reload --port 8001
```

## Environment Variables
Ensure you have a `.env` file with:
- `FASTF1_CACHE_DIR=./cache`
- `OPENF1_BASE_URL=https://api.openf1.org/v1`
- `PIPER_MODEL_PATH=./models/en_US-lessac-medium.onnx`
