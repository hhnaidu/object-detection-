from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from mimetypes import guess_extension
from typing import Any
from urllib.parse import quote
from uuid import uuid4

from supabase import Client, create_client


DEFAULT_DATASET_BUCKET = "detection-assets"
DEFAULT_DATASET_TABLE = "detection_runs"


@dataclass(slots=True)
class DatasetRunPayload:
    source_type: str
    source_label: str
    file_name: str
    content_type: str
    original_image_bytes: bytes
    annotated_image_bytes: bytes
    detections: list[dict[str, Any]]
    inference_ms: float | int | None
    image_width: int
    image_height: int


class SupabaseDatasetStore:
    def __init__(
        self,
        supabase_url: str | None,
        service_role_key: str | None,
        bucket_name: str = DEFAULT_DATASET_BUCKET,
        table_name: str = DEFAULT_DATASET_TABLE,
    ) -> None:
        self.supabase_url = (supabase_url or "").strip()
        self.service_role_key = (service_role_key or "").strip()
        self.bucket_name = bucket_name.strip() or DEFAULT_DATASET_BUCKET
        self.table_name = table_name.strip() or DEFAULT_DATASET_TABLE
        self._client: Client | None = None
        self._bucket_checked = False
        self._has_admin_key = bool(self.service_role_key) and not self.service_role_key.startswith(
            "sb_publishable_"
        )

        if self.supabase_url and self.service_role_key:
            self._client = create_client(self.supabase_url, self.service_role_key)

    @property
    def configured(self) -> bool:
        return self._client is not None

    def status_payload(self, *, available: bool | None = None, message: str | None = None) -> dict[str, Any]:
        is_configured = self.configured
        return {
            "configured": is_configured,
            "available": is_configured if available is None else available,
            "bucket": self.bucket_name,
            "table": self.table_name,
            "message": message
            or (
                "Dataset sync is active."
                if is_configured
                else "Dataset sync is off. Add Supabase credentials to backend/.env to enable it."
            ),
        }

    def list_runs(self, limit: int = 8) -> dict[str, Any]:
        if not self._client:
            return {**self.status_payload(available=False), "runs": []}

        try:
            response = (
                self._client.table(self.table_name)
                .select(
                    "id, source_type, source_label, file_name, object_count, unique_class_count, labels, "
                    "inference_ms, image_width, image_height, original_image_url, annotated_image_url, created_at"
                )
                .order("created_at", desc=True)
                .range(0, max(limit - 1, 0))
                .execute()
            )
        except Exception:
            return {
                **self.status_payload(
                    available=False,
                    message=(
                        "Supabase is configured, but the dataset table is not ready yet. "
                        "Run docs/supabase_dataset.sql in the Supabase SQL editor."
                    ),
                ),
                "runs": [],
            }

        rows = response.data or []
        return {
            **self.status_payload(available=True),
            "runs": [self._serialize_run(row) for row in rows],
        }

    def save_run(self, payload: DatasetRunPayload) -> dict[str, Any]:
        if not self._client:
            return {
                **self.status_payload(available=False),
                "saved": False,
                "run": None,
            }

        try:
            self._ensure_bucket()
            run_id = str(uuid4())
            created_at = datetime.now(timezone.utc).isoformat()

            source_type = payload.source_type if payload.source_type in {"upload", "live"} else "upload"
            original_extension = self._content_type_extension(payload.content_type)
            base_path = datetime.now(timezone.utc).strftime("%Y/%m/%d")
            original_path = f"{base_path}/{run_id}-input{original_extension}"
            annotated_path = f"{base_path}/{run_id}-annotated.jpg"

            self._client.storage.from_(self.bucket_name).upload(
                path=original_path,
                file=payload.original_image_bytes,
                file_options={
                    "content-type": payload.content_type or "image/jpeg",
                },
            )
            self._client.storage.from_(self.bucket_name).upload(
                path=annotated_path,
                file=payload.annotated_image_bytes,
                file_options={
                    "content-type": "image/jpeg",
                },
            )

            labels = sorted({item.get("label", "") for item in payload.detections if item.get("label")})
            row = {
                "id": run_id,
                "source_type": source_type,
                "source_label": payload.source_label,
                "file_name": payload.file_name,
                "object_count": len(payload.detections),
                "unique_class_count": len(labels),
                "labels": labels,
                "detections": payload.detections,
                "inference_ms": payload.inference_ms,
                "image_width": payload.image_width,
                "image_height": payload.image_height,
                "original_image_url": self._public_url(original_path),
                "annotated_image_url": self._public_url(annotated_path),
                "created_at": created_at,
            }

            response = self._client.table(self.table_name).insert(row).execute()
            created_row = (response.data or [row])[0]
        except Exception:
            return {
                **self.status_payload(
                    available=False,
                    message=(
                        "Supabase is configured, but dataset storage is not ready yet. "
                        "Run docs/supabase_dataset.sql and confirm the project can create the storage bucket."
                    ),
                ),
                "saved": False,
                "run": None,
            }

        return {
            **self.status_payload(available=True, message="Detection saved to dataset."),
            "saved": True,
            "run": self._serialize_run(created_row),
        }

    def skipped_save_payload(self, source_type: str) -> dict[str, Any]:
        if self.configured:
            if source_type == "live":
                message = "Live camera frames are not auto-saved. Image uploads are saved to the dataset."
            else:
                message = "Dataset sync is ready."
            return {
                **self.status_payload(available=True, message=message),
                "saved": False,
                "run": None,
            }

        return {
            **self.status_payload(available=False),
            "saved": False,
            "run": None,
        }

    def _ensure_bucket(self) -> None:
        if not self._client or self._bucket_checked:
            return

        if not self._has_admin_key:
            self._bucket_checked = True
            return

        try:
            self._client.storage.get_bucket(self.bucket_name)
        except Exception:
            self._client.storage.create_bucket(
                self.bucket_name,
                options={
                    "public": True,
                    "allowed_mime_types": ["image/*"],
                    "file_size_limit": 10 * 1024 * 1024,
                },
            )

        self._bucket_checked = True

    def _public_url(self, path: str) -> str:
        encoded_path = quote(path, safe="/")
        return f"{self.supabase_url.rstrip('/')}/storage/v1/object/public/{self.bucket_name}/{encoded_path}"

    @staticmethod
    def _content_type_extension(content_type: str) -> str:
        extension = guess_extension((content_type or "").split(";", 1)[0].strip()) or ".jpg"
        if extension == ".jpe":
            return ".jpg"
        return extension

    @staticmethod
    def _serialize_run(row: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": row.get("id"),
            "source_type": row.get("source_type") or "upload",
            "source_label": row.get("source_label") or row.get("file_name") or "Detection input",
            "file_name": row.get("file_name") or "",
            "object_count": int(row.get("object_count") or 0),
            "unique_class_count": int(row.get("unique_class_count") or 0),
            "labels": row.get("labels") or [],
            "inference_ms": row.get("inference_ms"),
            "image_width": row.get("image_width"),
            "image_height": row.get("image_height"),
            "original_image_url": row.get("original_image_url") or "",
            "annotated_image_url": row.get("annotated_image_url") or "",
            "created_at": row.get("created_at"),
        }
