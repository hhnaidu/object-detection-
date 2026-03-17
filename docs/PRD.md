# Product Requirements Document

## Project

- Product name: COCO Vision Dashboard
- Version: 1.0 MVP
- Status: Live and deployed
- Date: March 18, 2026
- Owner: Harsh Naidu

## 1. Executive Summary

COCO Vision Dashboard is a web application for running object detection on still images and browser camera input. The product uses a FastAPI backend with YOLOv8 for inference and a React dashboard for uploading images, viewing annotated outputs, and inspecting detection metrics.

The current release is an MVP focused on fast end-to-end usability:

- upload an image and run detection
- use a live browser camera mode
- visualize detections with bounding boxes
- review object labels, confidence scores, and image-level summary stats
- save image-upload detections into a Supabase-backed dataset history
- deploy the full stack publicly with simple cloud hosting

This product is best positioned today as a demo app, developer portfolio project, learning tool, and lightweight internal utility for image-based object detection workflows.

## 2. Problem Statement

Object detection models are powerful, but many users cannot easily test them without setting up Python environments, notebooks, or command-line tooling. Even developers often lack a lightweight, browser-based interface for trying inference quickly and sharing results.

The project solves this by packaging a pretrained COCO object detector behind a simple web UI that:

- accepts visual input with minimal friction
- returns human-readable detection results immediately
- visualizes the model output without requiring ML tooling knowledge
- works in both local development and public deployment environments

## 3. Product Vision

Create a simple, visual, and deployable object detection experience that allows any user to move from input to insight in seconds.

In the longer term, the product can become a foundation for:

- custom model support
- secure multi-user access
- saved sessions and inference history
- video and stream processing
- production analytics and monitoring

## 4. Product Goals

### Primary goals

1. Allow a user to upload an image and receive object detection results in one interaction.
2. Allow a user to use a live camera mode for rolling detections without refreshing the page.
3. Present results in a way that is understandable to non-ML users.
4. Keep the backend and deployment model simple enough for low-cost hosting.
5. Provide a clean foundation for future expansion.

### Success criteria for the MVP

- A user can complete a full image upload detection flow without setup beyond opening the site.
- A user can enable camera access and receive sequential live detections in-browser.
- The system returns annotated image output and structured detections for successful inferences.
- Successful image uploads are optionally persisted into a dataset history when Supabase is configured.
- The frontend remains responsive during inference.
- The deployed application is reachable via public frontend and backend URLs.

## 5. Non-Goals

The current version does not aim to provide:

- model training or fine-tuning workflows
- custom dataset management
- user authentication or role-based access
- full project/workspace management
- batch image processing
- uploaded video processing
- true streaming video inference
- GPU autoscaling or enterprise-grade inference infrastructure
- billing, quotas, or usage metering

## 6. Target Users

### Primary users

- students learning computer vision concepts
- developers testing object detection quickly
- hiring managers or collaborators reviewing a portfolio-quality ML demo
- internal teams needing a lightweight proof of concept

### Secondary users

- educators demonstrating object detection in class
- product teams evaluating browser-based computer vision UX
- founders or prototype teams validating a vision-based use case

## 7. Jobs To Be Done

### Upload flow

- When I have an image, I want to upload it and immediately see what objects are detected so I can validate model behavior.

### Live feed flow

- When I want a quick real-world demo, I want to use my camera and see rolling detections so I can observe the model on live input.

### Inspection flow

- When detections are returned, I want to inspect confidence, classes, and bounding boxes so I can interpret the result beyond just a screenshot.

### Demo flow

- When I share the app with others, I want it to run from a public URL without local setup so I can demonstrate it easily.

## 8. Current Product Scope

### In scope for the current release

- image upload from browser
- drag-and-drop file handling
- browser camera access
- sequential frame capture for live mode
- YOLOv8 object detection using pretrained COCO weights
- annotated image rendering
- structured detection listing
- summary metrics
- confidence chart by class
- Supabase-backed dataset persistence
- dataset history panel
- health check endpoint
- environment-based configuration
- frontend deployment on Vercel
- backend deployment on Railway

### Important implementation note

The live mode is not a continuous video-stream inference pipeline. It captures one frame at a time from the browser camera and sends it to the same image detection endpoint approximately every 1.5 seconds. This is a deliberate MVP design choice that reduces concurrency issues and backend load.

## 9. User Experience Overview

### Entry experience

The user lands on a single-page dashboard with a hero header, an input panel, a preview panel, a stats bar, a confidence chart, and a detection table.

### Input modes

The user can switch between:

- Image upload
- Live camera

### Image upload experience

- User drags and drops an image or clicks a file picker.
- Frontend sends a multipart request to the detection API.
- UI updates with an annotated image, stats, chart, and table.

### Live camera experience

- User enables camera permission in the browser.
- Frontend starts the device camera with a preference for the environment-facing camera.
- UI captures a frame after a short startup delay, then continues capturing sequentially every 1.5 seconds.
- User can pause live feed or stop the camera entirely.

### Results experience

The user sees:

- the annotated image preview
- the input source label
- image dimensions
- total objects found
- number of unique classes
- inference time in milliseconds
- a class confidence chart
- a detection table with label, confidence, and bounding box values
- a dataset save status for image-upload detections
- a recent dataset history when Supabase is configured

## 10. Functional Requirements

### FR-1: Application shell

The system shall provide a single-page dashboard that loads without requiring login or onboarding.

Acceptance criteria:

- The landing page renders a hero section and the main dashboard layout.
- The page works on both desktop and mobile viewport sizes.
- The page clearly exposes the two input modes.

### FR-2: Input mode switching

The system shall allow users to switch between image upload and live camera modes.

Acceptance criteria:

- The user can toggle between modes without page reload.
- Switching away from live mode stops the active camera stream and detection loop.
- The current detection output remains visible unless cleared by a failed request that is configured to clear results.

### FR-3: Image upload detection

The system shall allow a user to submit a supported image file for inference.

Acceptance criteria:

- The frontend accepts image files through drag-and-drop and file picker interactions.
- The frontend sends the file to the backend as multipart form data.
- The backend validates that the uploaded payload is an image.
- The backend rejects empty or unreadable files with a clear error message.
- The frontend displays a loading state while inference is in progress.

### FR-4: Live camera detection

The system shall allow a user to run rolling detections from the browser camera.

Acceptance criteria:

- The app requests camera permission through `getUserMedia`.
- If permission is granted, the camera preview becomes visible in the UI.
- The app captures one frame at a time and sends frames sequentially to avoid overlapping requests.
- The first frame is delayed briefly to allow the camera stream to warm up.
- The loop can be paused without fully destroying the session.
- The camera can be stopped completely and all tracks are released.
- If camera access is unavailable or denied, the UI displays a readable error state.

### FR-5: Detection output

The backend shall return both machine-readable and human-readable detection results.

Acceptance criteria:

- For each detection, the API returns a class label, confidence score, and bounding box coordinates.
- Detections are sorted by confidence descending.
- The API returns an annotated image encoded as base64 JPEG.
- The API returns inference time in milliseconds.
- The API returns original image width and height.
- The API returns dataset persistence status information for the current request.

### FR-6: Preview panel

The frontend shall display annotated output returned by the backend.

Acceptance criteria:

- The preview panel shows the annotated image after a successful inference.
- The preview panel shows an empty state before any successful inference.
- The current source label is visible when a result exists.
- The image dimensions are shown when available.

### FR-7: Stats summary

The frontend shall show summary metrics for the current inference result.

Acceptance criteria:

- The UI shows total objects found.
- The UI shows the number of unique classes.
- The UI shows inference time in milliseconds when available.

### FR-8: Confidence visualization

The frontend shall visualize detection confidence at the class level.

Acceptance criteria:

- The chart groups detections by label.
- The chart shows average confidence by class.
- The UI handles the empty state gracefully when no detections exist.

### FR-9: Detection log table

The frontend shall display a structured table of detections.

Acceptance criteria:

- Each row contains label, confidence percentage, and bounding box coordinates.
- Bounding box values are formatted consistently.
- The table supports empty-state rendering when no detections exist.

### FR-10: Error handling

The system shall provide readable errors for failed requests and unavailable hardware.

Acceptance criteria:

- Invalid uploads return a user-facing error.
- Camera failures return a user-facing error.
- Detection request failures do not crash the app.
- The frontend clears or preserves prior results based on request context.

### FR-11: Health and readiness

The backend shall expose a lightweight health endpoint.

Acceptance criteria:

- `GET /health` returns a success payload when the API and model are loaded.
- The payload includes status, model name, class count, and whether dataset sync is configured.

### FR-12: Configuration and deployment

The product shall support environment-driven configuration for both local and deployed environments.

Acceptance criteria:

- Backend model path is configurable via environment variable.
- Backend allowed origins are configurable via environment variable.
- Frontend API base URL is configurable via Vite environment variables.
- Local development can use a Vite proxy fallback.

### FR-13: Dataset persistence

The system shall support optional persistence of successful image-upload detections to Supabase.

Acceptance criteria:

- When Supabase is configured correctly, successful image uploads are saved automatically.
- Saved records include detection metadata, image-level summary fields, and created timestamp.
- Saved records include URLs for the original and annotated image assets.
- Live camera frames are not auto-saved by default.
- If Supabase is not configured, the main detection flow still works without failing.
- If Supabase is partially configured but the table is missing, the app returns a readable setup message.

### FR-14: Dataset history

The frontend shall display recent saved detection runs from the dataset store.

Acceptance criteria:

- The app can fetch a recent list of saved runs from the backend.
- The history panel shows preview image, source type, timestamp, object count, class count, and labels.
- The history panel includes a manual refresh action.
- The history panel communicates whether dataset sync is connected, offline, or incompletely configured.

## 11. API Requirements

### Endpoint: `GET /health`

Purpose:

- verify that the backend is up
- verify that the model has loaded

Expected response:

```json
{
  "status": "ok",
  "model": "yolov8n",
  "classes": 80,
  "dataset_configured": true
}
```

### Endpoint: `POST /detect`

Purpose:

- run object detection against a submitted image

Request:

- method: `POST`
- content type: `multipart/form-data`
- form field: `file`
- optional form field: `source_type`
- optional form field: `source_label`
- optional form field: `persist`

Successful response shape:

```json
{
  "detections": [
    {
      "label": "person",
      "confidence": 0.921,
      "bbox": [10.5, 14.2, 220.4, 490.7]
    }
  ],
  "annotated_image": "<base64-jpeg>",
  "inference_ms": 812.4,
  "image_size": {
    "width": 1280,
    "height": 720
  },
  "dataset": {
    "configured": true,
    "available": true,
    "bucket": "detection-assets",
    "table": "detection_runs",
    "message": "Detection saved to dataset.",
    "saved": true
  }
}
```

Error behavior:

- invalid content type returns HTTP 400
- empty file returns HTTP 400
- unreadable image returns HTTP 400

### Endpoint: `GET /dataset/status`

Purpose:

- report whether dataset sync is configured and available

Expected response:

```json
{
  "configured": true,
  "available": true,
  "bucket": "detection-assets",
  "table": "detection_runs",
  "message": "Dataset sync is active."
}
```

### Endpoint: `GET /dataset/runs`

Purpose:

- return recent saved detections for the dataset history panel

Expected response:

```json
{
  "configured": true,
  "available": true,
  "bucket": "detection-assets",
  "table": "detection_runs",
  "message": "Dataset sync is active.",
  "runs": [
    {
      "id": "6f0a2b25-22ac-4188-9fbc-152c3b154b80",
      "source_type": "upload",
      "source_label": "Detection input",
      "file_name": "bus.jpg",
      "object_count": 6,
      "unique_class_count": 3,
      "labels": ["bus", "person", "stop sign"],
      "inference_ms": 192.3,
      "image_width": 810,
      "image_height": 1080,
      "original_image_url": "<public-url>",
      "annotated_image_url": "<public-url>",
      "created_at": "2026-03-17T19:11:01.044733+00:00"
    }
  ]
}
```

## 12. Technical Requirements

### Frontend

- framework: React with Vite
- HTTP client: Axios
- charting: Recharts
- camera access: browser `MediaDevices.getUserMedia`
- environment variables: `VITE_API_URL` or compatibility fallback to `VITE_API_BASE_URL`

### Backend

- framework: FastAPI
- model runtime: Ultralytics YOLOv8
- image parsing: Pillow
- response image generation: YOLO plotting plus JPEG encoding
- environment loading: `python-dotenv`
- dataset persistence: Supabase Storage + Supabase Postgres

### Deployment

- frontend host: Vercel
- backend host: Railway
- backend containerization: Dockerfile-based deployment
- runtime model: CPU-only PyTorch build

## 13. Non-Functional Requirements

### Performance

- Image-based inference should feel interactive for standard photos.
- The MVP target is sub-2-second median inference on common image sizes under normal load.
- Live mode shall avoid overlapping in-flight detections.

### Reliability

- The backend should recover on process restart without manual intervention.
- The frontend should not hard crash when a single inference fails.

### Scalability

- The MVP is designed for low to moderate traffic.
- The architecture is not currently optimized for high concurrency or burst traffic.

### Accessibility

- Core actions must be available through visible buttons.
- Text states should communicate loading, active, offline, and error conditions.
- The product should remain usable with camera permissions denied.

### Responsiveness

- The dashboard must remain usable on laptop and mobile layouts.
- Charts, tables, and preview panels should degrade gracefully on narrow screens.

## 14. Security and Privacy Requirements

### Current state

The current MVP is a public web application. In its shipped form, it is intended as an accessible demo and not as a locked-down production system.

### Current risks

- The frontend is publicly reachable.
- The backend is publicly reachable.
- The detection endpoint does not require authentication.
- Dataset image assets are publicly accessible by URL in the current bucket configuration.
- CORS restrictions alone are not sufficient to prevent direct API access.

### Minimum hardening requirements for the next release

1. Add backend authentication or API key validation.
2. Add rate limiting to the detection endpoint.
3. Replace any publishable backend Supabase key usage with a proper server-side secret or legacy service-role key.
4. Add request logging and abuse monitoring.
5. Define an image retention policy and document whether payloads are persisted.
6. Decide whether dataset assets should remain public or move behind signed URLs.

### Privacy expectations

- Images are processed in memory for inference in the current implementation.
- When dataset sync is enabled, uploaded images and annotated outputs are persisted to Supabase.
- The product should document retention and deletion behavior clearly before broader public rollout.

## 15. Analytics and Observability

### Current observability

- Backend health endpoint
- cloud platform deployment logs
- frontend and backend runtime errors visible through platform logs or browser console

### Recommended instrumentation for next phase

- request count by endpoint
- average inference duration
- failure rate by error category
- live camera session count
- dataset save success rate
- browser support and permission failure rate
- per-class detection frequency

## 16. Success Metrics

### Product metrics

- successful detection completion rate
- live feed session start rate
- dataset save rate
- repeat usage rate
- average detections per session

### Technical metrics

- median and p95 inference latency
- backend availability
- frontend page load time
- detection request error rate

### Demo-quality metrics

- time to first detection
- clarity of output in annotated preview
- percentage of users who can complete the flow without explanation

## 17. Risks and Mitigations

### Risk: public misuse of the API

Mitigation:

- add auth
- add rate limiting
- narrow CORS policy

### Risk: latency on CPU-only inference

Mitigation:

- keep YOLO model lightweight
- resize or constrain very large images in future versions
- scale backend or move to GPU when needed

### Risk: camera permission denial

Mitigation:

- keep image upload as a fully supported fallback
- show readable browser permission messaging

### Risk: model accuracy limitations

Mitigation:

- clearly position the app as COCO-pretrained detection
- document that accuracy depends on model scope and input quality
- allow future model upgrades or fine-tuning

### Risk: large response payloads

Mitigation:

- continue using compressed JPEG for annotated output
- consider optional annotated image download instead of inlined base64 for larger-scale production usage

## 18. Release Plan

### Phase 0: Delivered MVP

- image upload detection
- live camera mode
- annotated preview
- confidence chart
- detection table
- dataset persistence for image uploads
- dataset history
- summary stats
- environment-based config
- public deployment

### Phase 1: Production hardening

- authenticated API access
- rate limiting
- origin tightening
- improved monitoring
- custom domain setup

### Phase 2: Product expansion

- saved inference sessions
- downloadable reports
- confidence thresholds
- model selection
- uploaded video support
- custom-class or custom-model support

### Phase 3: Advanced vision workflows

- persistent projects
- collaboration or sharing
- analytics dashboard
- stream or webcam recording workflows
- enterprise controls

## 19. Acceptance Checklist

- The frontend loads from a public URL.
- The backend loads from a public URL.
- `GET /health` returns a valid readiness response.
- A user can upload an image and receive detections.
- A user can see an annotated image result.
- A user can inspect class-level confidence metrics.
- A user can inspect detection details in a table.
- A user can start and stop the live camera flow.
- Live camera detection runs sequentially without overlapping frame requests.
- Successful image uploads can be saved to the dataset when Supabase is configured.
- The dataset history panel can load recent saved detections.
- The app surfaces clear errors for invalid files and unavailable camera access.

## 20. Open Questions

1. Should the product remain a public demo, or should it become a restricted app?
2. Do we need user accounts, or is an API key model enough?
3. Should results be stored for later retrieval?
4. Should the app support uploaded video files or only still-image inference?
5. Is the next priority hardening, custom models, or better analytics?

## 21. Appendix

### Current stack

- model: YOLOv8n
- backend: FastAPI
- frontend: React + Vite
- persistence: Supabase
- deployment: Railway + Vercel

### Current public deployment

- frontend: `https://frontend-lyart-five-84.vercel.app`
- backend: `https://coco-object-detection-dashboard-production-3f36.up.railway.app`

### Current environment variables

Backend:

- `YOLO_MODEL_PATH`
- `ALLOWED_ORIGINS`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_SECRET_KEY`
- `SUPABASE_ANON_KEY`
- `SUPABASE_DATASET_BUCKET`
- `SUPABASE_DATASET_TABLE`

Frontend:

- `VITE_API_URL`
- `VITE_API_BASE_URL` (legacy compatibility fallback)
