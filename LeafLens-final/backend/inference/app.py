"""FastAPI backend for the plant disease model.

Run:
    uvicorn app:app --host 0.0.0.0 --port 8000

Endpoints:
    GET  /health    -> model status and class list
    POST /predict   -> multipart form with field "file" (an image); returns the prediction as JSON
"""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from PIL import UnidentifiedImageError

from predictor import PlantDiseasePredictor

MODEL_PATH = os.environ.get("MODEL_PATH", "models/resnet50_cpga_P8_seed43_best.pth")
MAX_UPLOAD_MB = float(os.environ.get("MAX_UPLOAD_MB", 10))
# Shrink very large phone photos before P8 (12 MP: ~3.4 s -> ~0.3 s on 2 CPU cores). Set to 0 for exact training preprocessing.
MAX_INPUT_SIDE = int(os.environ.get("MAX_INPUT_SIDE", 1024)) or None
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "*").split(",")   # set to your website's URL in production

state = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    state["predictor"] = PlantDiseasePredictor(MODEL_PATH, max_input_side=MAX_INPUT_SIDE)               # loaded once at startup
    yield
    state.clear()


app = FastAPI(title="Plant Disease Detection API", version="1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_methods=["GET", "POST"], allow_headers=["*"])


@app.get("/health")
def health():
    p = state.get("predictor")
    if p is None:
        raise HTTPException(503, "Model not loaded")
    return {"status": "ok", "device": str(p.device), "model": p.checkpoint_info,
            "num_classes": len(p.class_names), "classes": p.class_names}


@app.post("/predict")
async def predict(file: UploadFile = File(...), top_k: int = 3):
    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(415, "Please upload an image file (JPEG or PNG).")
    data = await file.read()
    if not data:
        raise HTTPException(400, "Empty file.")
    if len(data) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(413, f"Image is larger than {MAX_UPLOAD_MB:g} MB.")
    try:
        # model inference is CPU/GPU work, so run it outside the event loop
        result = await run_in_threadpool(state["predictor"].predict, data, max(1, min(top_k, 10)))
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Could not read the image. Please upload a valid JPEG or PNG.")
    return {"filename": file.filename, **result}
