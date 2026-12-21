-- Neon PostgreSQL schema for Pro Video Studio.
-- Applied to Neon project damp-salad-41001750 / database pro_video_studio.
-- Keep this file aligned with the live database schema.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  "openId" VARCHAR(64) NOT NULL UNIQUE,
  name TEXT,
  email VARCHAR(320),
  "loginMethod" VARCHAR(64),
  role VARCHAR(16) NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "lastSignedIn" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS video_projects (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  "durationSeconds" INTEGER NOT NULL DEFAULT 5400,
  status VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scripting','editing','rendering','ready')),
  "aspectRatio" VARCHAR(16) NOT NULL DEFAULT '16:9',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS video_scenes (
  id SERIAL PRIMARY KEY,
  "projectId" INTEGER NOT NULL,
  "sceneIndex" INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  "durationSeconds" INTEGER NOT NULL DEFAULT 12,
  narration TEXT,
  "visualText" TEXT,
  "imageUrl" TEXT,
  transition VARCHAR(64) NOT NULL DEFAULT 'Dissolve',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS project_assets (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "projectId" INTEGER NOT NULL,
  "sceneId" INTEGER,
  name VARCHAR(255) NOT NULL,
  "storageKey" TEXT NOT NULL,
  url TEXT NOT NULL,
  "mimeType" VARCHAR(128) NOT NULL,
  kind VARCHAR(16) NOT NULL DEFAULT 'other' CHECK (kind IN ('image','video','audio','other')),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS timeline_clips (
  id SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "projectId" INTEGER NOT NULL,
  track VARCHAR(16) NOT NULL CHECK (track IN ('voice','music')),
  name VARCHAR(255) NOT NULL,
  "startSeconds" INTEGER NOT NULL DEFAULT 0,
  "durationSeconds" INTEGER NOT NULL DEFAULT 30,
  volume INTEGER NOT NULL DEFAULT 80,
  muted INTEGER NOT NULL DEFAULT 0,
  "assetUrl" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS export_jobs (
  id SERIAL PRIMARY KEY,
  "projectId" INTEGER NOT NULL,
  "userId" INTEGER NOT NULL,
  quality VARCHAR(32) NOT NULL DEFAULT '1080p HD',
  format VARCHAR(16) NOT NULL DEFAULT 'MP4',
  status VARCHAR(16) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','preparing','rendering','complete','failed')),
  progress INTEGER NOT NULL DEFAULT 0,
  "outputUrl" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS video_projects_user_updated_idx ON video_projects ("userId", "updatedAt" DESC);
CREATE INDEX IF NOT EXISTS video_scenes_project_index_idx ON video_scenes ("projectId", "sceneIndex");
CREATE INDEX IF NOT EXISTS project_assets_project_user_idx ON project_assets ("projectId", "userId");
CREATE INDEX IF NOT EXISTS timeline_clips_project_user_idx ON timeline_clips ("projectId", "userId");
CREATE INDEX IF NOT EXISTS export_jobs_user_project_created_idx ON export_jobs ("userId", "projectId", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS export_jobs_queue_status_created_idx ON export_jobs (status, "createdAt");
