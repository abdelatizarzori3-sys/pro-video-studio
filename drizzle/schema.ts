import { integer, pgEnum, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const projectStatusEnum = pgEnum("project_status", ["draft", "scripting", "editing", "rendering", "ready"]);
export const assetKindEnum = pgEnum("asset_kind", ["image", "video", "audio", "other"]);
export const timelineTrackEnum = pgEnum("timeline_track", ["voice", "music"]);
export const exportStatusEnum = pgEnum("export_status", ["queued", "preparing", "rendering", "complete", "failed"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: userRoleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
});

export const videoProjects = pgTable("video_projects", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  durationSeconds: integer("durationSeconds").default(5400).notNull(),
  status: projectStatusEnum("status").default("draft").notNull(),
  aspectRatio: varchar("aspectRatio", { length: 16 }).default("16:9").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
});

export const videoScenes = pgTable("video_scenes", {
  id: serial("id").primaryKey(),
  projectId: integer("projectId").notNull(),
  sceneIndex: integer("sceneIndex").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  durationSeconds: integer("durationSeconds").default(12).notNull(),
  narration: text("narration"),
  visualText: text("visualText"),
  imageUrl: text("imageUrl"),
  transition: varchar("transition", { length: 64 }).default("Dissolve").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
});

export const projectAssets = pgTable("project_assets", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  projectId: integer("projectId").notNull(),
  sceneId: integer("sceneId"),
  name: varchar("name", { length: 255 }).notNull(),
  storageKey: text("storageKey").notNull(),
  url: text("url").notNull(),
  mimeType: varchar("mimeType", { length: 128 }).notNull(),
  kind: assetKindEnum("kind").default("other").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
});

export const timelineClips = pgTable("timeline_clips", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  projectId: integer("projectId").notNull(),
  track: timelineTrackEnum("track").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  startSeconds: integer("startSeconds").default(0).notNull(),
  durationSeconds: integer("durationSeconds").default(30).notNull(),
  volume: integer("volume").default(80).notNull(),
  muted: integer("muted").default(0).notNull(),
  assetUrl: text("assetUrl"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
});

export const exportJobs = pgTable("export_jobs", {
  id: serial("id").primaryKey(),
  projectId: integer("projectId").notNull(),
  userId: integer("userId").notNull(),
  quality: varchar("quality", { length: 32 }).default("1080p HD").notNull(),
  format: varchar("format", { length: 16 }).default("MP4").notNull(),
  status: exportStatusEnum("status").default("queued").notNull(),
  progress: integer("progress").default(0).notNull(),
  outputUrl: text("outputUrl"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type VideoProject = typeof videoProjects.$inferSelect;
export type VideoScene = typeof videoScenes.$inferSelect;
export type ProjectAsset = typeof projectAssets.$inferSelect;
export type ExportJob = typeof exportJobs.$inferSelect;
export type TimelineClip = typeof timelineClips.$inferSelect;
