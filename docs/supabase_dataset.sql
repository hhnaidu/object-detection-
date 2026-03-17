create extension if not exists pgcrypto;

create table if not exists public.detection_runs (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('upload', 'live')),
  source_label text not null,
  file_name text not null,
  object_count integer not null default 0,
  unique_class_count integer not null default 0,
  labels text[] not null default '{}',
  detections jsonb not null default '[]'::jsonb,
  inference_ms numeric(10, 1),
  image_width integer,
  image_height integer,
  original_image_url text,
  annotated_image_url text,
  created_at timestamptz not null default now()
);

create index if not exists detection_runs_created_at_idx
  on public.detection_runs (created_at desc);

create index if not exists detection_runs_source_type_idx
  on public.detection_runs (source_type);

comment on table public.detection_runs is
  'Saved object-detection runs created by the COCO Vision Dashboard backend.';
