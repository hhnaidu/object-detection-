import base64
import io
import os
import time
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def get_allowed_origins() -> list[str]:
    raw_origins = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    return origins or ["*"]


def get_model_source() -> str:
    configured_source = os.getenv("YOLO_MODEL_PATH", "yolov8n.pt").strip() or "yolov8n.pt"

    if configured_source.startswith(("http://", "https://")):
        return configured_source

    configured_path = Path(configured_source)
    if configured_path.is_absolute():
        return str(configured_path)

    local_candidate = BASE_DIR / configured_path
    if local_candidate.exists():
        return str(local_candidate)

    return configured_source


ALLOWED_ORIGINS = get_allowed_origins()
MODEL_SOURCE = get_model_source()

app = FastAPI(title="COCO Object Detection API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = YOLO(MODEL_SOURCE)


@app.get("/health")
async def health() -> dict[str, str | int]:
    model_name = Path(MODEL_SOURCE).stem if Path(MODEL_SOURCE).suffix else Path(MODEL_SOURCE).name
    return {"status": "ok", "model": model_name, "classes": len(model.names)}


@app.post("/detect")
async def detect(file: UploadFile = File(...)) -> dict:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload a valid image file.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=400, detail="Unable to parse the uploaded image.") from exc

    started_at = time.perf_counter()
    results = model(image, verbose=False)[0]
    inference_ms = round((time.perf_counter() - started_at) * 1000, 1)

    detections = []
    for box in results.boxes:
        class_index = int(box.cls.item())
        x1, y1, x2, y2 = [round(float(value), 2) for value in box.xyxy[0].tolist()]
        detections.append(
            {
                "label": model.names[class_index],
                "confidence": round(float(box.conf.item()), 3),
                "bbox": [x1, y1, x2, y2],
            }
        )

    annotated_array = results.plot(font_size=14, line_width=2)
    buffer = io.BytesIO()
    Image.fromarray(annotated_array).save(buffer, format="JPEG", quality=92)

    return {
        "detections": sorted(detections, key=lambda detection: detection["confidence"], reverse=True),
        "annotated_image": base64.b64encode(buffer.getvalue()).decode("utf-8"),
        "inference_ms": inference_ms,
        "image_size": {"width": image.width, "height": image.height},
    }
