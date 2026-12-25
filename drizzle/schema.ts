import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 16 }).default("user").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [check("users_role_check", sql`${table.role} in ('user', 'admin')`)]);

export const videoProjects = pgTable("video_projects", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  durationSeconds: integer("durationSeconds").default(5400).notNull(),
  status: varchar("status", { length: 16 }).default("draft").notNull(),
  aspectRatio: varchar("aspectRatio", { length: 16 }).default("16:9").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("video_projects_status_check", sql`${table.status} in ('draft', 'scripting', 'editing', 'rendering', 'ready')`),
  index("video_projects_user_updated_idx").on(table.userId, table.updatedAt.desc()),
]);

export const videoScenes = pgTable("video_scenes", {
  id: serial("id").primaryKey(),
  projectId: integer("projectId").notNull(),
  sceneIndex: integer("sceneIndex").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  durationSeconds: integer("durationSeconds").default(12).notNull(),
  narration: text("narration"),
  visualText: text("visualText"),
  visualPrompt: text("visualPrompt"),
  imageUrl: text("imageUrl"),
  transition: varchar("transition", { length: 64 }).default("Dissolve").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("video_scenes_project_index_idx").on(table.projectId, table.sceneIndex)]);

export const projectAssets = pgTable("project_assets", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  projectId: integer("projectId").notNull(),
  sceneId: integer("sceneId"),
  name: varchar("name", { length: 255 }).notNull(),
  storageKey: text("storageKey").notNull(),
  url: text("url").notNull(),
  mimeType: varchar("mimeType", { length: 128 }).notNull(),
  kind: varchar("kind", { length: 16 }).default("other").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("project_assets_kind_check", sql`${table.kind} in ('image', 'video', 'audio', 'other')`),
  index("project_assets_project_user_idx").on(table.projectId, table.userId),
]);

export const timelineClips = pgTable("timeline_clips", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  projectId: integer("projectId").notNull(),
  track: varchar("track", { length: 16 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  startSeconds: integer("startSeconds").default(0).notNull(),
  durationSeconds: integer("durationSeconds").default(30).notNull(),
  volume: integer("volume").default(80).notNull(),
  muted: integer("muted").default(0).notNull(),
  assetUrl: text("assetUrl"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("timeline_clips_track_check", sql`${table.track} in ('voice', 'music')`),
  index("timeline_clips_project_user_idx").on(table.projectId, table.userId),
]);

export const exportJobs = pgTable("export_jobs", {
  id: serial("id").primaryKey(),
  projectId: integer("projectId").notNull(),
  userId: integer("userId").notNull(),
  quality: varchar("quality", { length: 32 }).default("1080p HD").notNull(),
  format: varchar("format", { length: 16 }).default("MP4").notNull(),
  status: varchar("status", { length: 16 }).default("queued").notNull(),
  progress: integer("progress").default(0).notNull(),
  outputUrl: text("outputUrl"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("export_jobs_status_check", sql`${table.status} in ('queued', 'preparing', 'rendering', 'complete', 'failed')`),
  index("export_jobs_user_project_created_idx").on(table.userId, table.projectId, table.createdAt.desc()),
  index("export_jobs_queue_status_created_idx").on(table.status, table.createdAt),
]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type VideoProject = typeof videoProjects.$inferSelect;
export type VideoScene = typeof videoScenes.$inferSelect;
export type ProjectAsset = typeof projectAssets.$inferSelect;
export type ExportJob = typeof exportJobs.$inferSelect;
export type TimelineClip = typeof timelineClips.$inferSelect;
