# COCO Object Detection Dashboard

An end-to-end object detection app with a FastAPI backend powered by YOLOv8 and a React dashboard for uploading images, visualizing detections, and inspecting confidence metrics.

## Project structure

```text
.
├── backend
│   ├── Procfile
│   ├── main.py
│   └── requirements.txt
└── frontend
    ├── package.json
    ├── vite.config.js
    └── src
        ├── App.jsx
        ├── components
        │   ├── ConfidenceChart.jsx
        │   ├── DatasetPanel.jsx
        │   ├── DetectionTable.jsx
        │   ├── ImageUploader.jsx
        │   ├── LiveFeedPanel.jsx
        │   └── StatsBar.jsx
        └── styles.css
├── docs
│   ├── PRD.md
│   └── supabase_dataset.sql
```

## Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

`requirements.txt` pins CPU-only `torch` and `torchvision`, which keeps local installs and cloud builds from pulling CUDA-heavy wheels.

Backend configuration lives in `backend/.env`:

```bash
YOLO_MODEL_PATH=yolov8n.pt
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_ANON_KEY=
SUPABASE_DATASET_BUCKET=detection-assets
SUPABASE_DATASET_TABLE=detection_runs
```

The API exposes:

- `GET /health` for a simple readiness check
- `POST /detect` for image upload, detection metadata, annotated image output, and inference timing
- `GET /dataset/status` for dataset connectivity information
- `GET /dataset/runs` for recent saved detections

## Frontend

```bash
cd frontend
corepack pnpm install
cp .env.example .env.local
corepack pnpm dev
```

Set `VITE_API_URL` in `frontend/.env.local` for local development or `frontend/.env.production` for deployed builds.
If you leave it unset during local dev, Vite proxies `/api` to `http://localhost:8000` automatically.

## Dataset History with Supabase

The app can persist successful image-upload detections to Supabase and display them in a dataset history panel.

1. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `backend/.env`
2. Run [docs/supabase_dataset.sql](/home/harsh/hardhik/docs/supabase_dataset.sql) in the Supabase SQL editor
3. Restart the backend

Notes:

- The backend creates the `detection-assets` storage bucket automatically on first save
- Image uploads are saved automatically when Supabase is configured
- Live camera frames are not auto-saved by default, which keeps the dataset from growing too quickly

## Deployment

### Backend on Railway

Deploy the `backend/` directory as its own service.

- The repo includes a [Dockerfile](/home/harsh/hardhik/backend/Dockerfile) so Railway can build a consistent CPU-only image
- Set `YOLO_MODEL_PATH=yolov8n.pt`
- Set `ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app`
- Generate a Railway domain after the service is live

### Frontend on Vercel

Deploy the `frontend/` directory as its own project.

- The repo includes [vercel.json](/home/harsh/hardhik/frontend/vercel.json) for a predictable Vite build
- Set `VITE_API_URL=https://your-backend-domain.up.railway.app`
- Redeploy the frontend after the backend URL is available

### CLI Deploy

Once you are authenticated with the platform CLIs, these are the shortest paths:

```bash
# backend
cd backend
railway up

# frontend
cd ../frontend
vercel --prod
```
