import base64
import io
import os
import time
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from ultralytics import YOLO

from supabase_dataset import (
    DEFAULT_DATASET_BUCKET,
    DEFAULT_DATASET_TABLE,
    DatasetRunPayload,
    SupabaseDatasetStore,
)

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


def get_dataset_bucket() -> str:
    return os.getenv("SUPABASE_DATASET_BUCKET", DEFAULT_DATASET_BUCKET).strip() or DEFAULT_DATASET_BUCKET


def get_dataset_table() -> str:
    return os.getenv("SUPABASE_DATASET_TABLE", DEFAULT_DATASET_TABLE).strip() or DEFAULT_DATASET_TABLE


def get_supabase_server_key() -> str | None:
    return (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_SECRET_KEY")
        or None
    )


ALLOWED_ORIGINS = get_allowed_origins()
MODEL_SOURCE = get_model_source()
DATASET_STORE = SupabaseDatasetStore(
    supabase_url=os.getenv("SUPABASE_URL"),
    service_role_key=get_supabase_server_key(),
    bucket_name=get_dataset_bucket(),
    table_name=get_dataset_table(),
)

app = FastAPI(title="COCO Object Detection API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

model = YOLO(MODEL_SOURCE)


@app.get("/health")
async def health() -> dict[str, str | int | bool]:
    model_name = Path(MODEL_SOURCE).stem if Path(MODEL_SOURCE).suffix else Path(MODEL_SOURCE).name
    return {
        "status": "ok",
        "model": model_name,
        "classes": len(model.names),
        "dataset_configured": DATASET_STORE.configured,
    }


@app.get("/dataset/status")
async def dataset_status() -> dict:
    return DATASET_STORE.status_payload()


@app.get("/dataset/runs")
async def dataset_runs(limit: int = Query(default=8, ge=1, le=24)) -> dict:
    return DATASET_STORE.list_runs(limit=limit)


@app.post("/detect")
async def detect(
    file: UploadFile = File(...),
    source_type: str = Form(default="upload"),
    source_label: str = Form(default="Detection input"),
    persist: bool = Form(default=True),
) -> dict:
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
    annotated_bytes = buffer.getvalue()

    if persist:
        dataset = DATASET_STORE.save_run(
            DatasetRunPayload(
                source_type=source_type,
                source_label=source_label,
                file_name=file.filename or "detection-input",
                content_type=file.content_type,
                original_image_bytes=image_bytes,
                annotated_image_bytes=annotated_bytes,
                detections=sorted(detections, key=lambda detection: detection["confidence"], reverse=True),
                inference_ms=inference_ms,
                image_width=image.width,
                image_height=image.height,
            )
        )
    else:
        dataset = DATASET_STORE.skipped_save_payload(source_type=source_type)

    return {
        "detections": sorted(detections, key=lambda detection: detection["confidence"], reverse=True),
        "annotated_image": base64.b64encode(annotated_bytes).decode("utf-8"),
        "inference_ms": inference_ms,
        "image_size": {"width": image.width, "height": image.height},
        "dataset": dataset,
    }
