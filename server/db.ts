import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { InsertUser, exportJobs, projectAssets, timelineClips, users, videoProjects, videoScenes } from "../drizzle/schema";
import { ENV } from "./_core/env";

type Database = ReturnType<typeof drizzle>;
let _db: Database | null = null;
let _client: ReturnType<typeof postgres> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _client = postgres(process.env.DATABASE_URL, { max: 10, idle_timeout: 20, connect_timeout: 10 });
      _db = drizzle(_client);
    } catch (error) {
      console.warn("[Database] Failed to initialize PostgreSQL:", error);
      _db = null;
      _client = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Partial<InsertUser> = { updatedAt: new Date() };
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  values.lastSignedIn ??= new Date();
  if (Object.keys(updateSet).length === 1) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId, set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}
export async function listProjects(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(videoProjects).where(eq(videoProjects.userId, userId)).orderBy(desc(videoProjects.updatedAt));
}
export async function createProject(userId: number, title: string, description?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [created] = await db.insert(videoProjects).values({ userId, title, description, durationSeconds: 5400 }).returning({ id: videoProjects.id });
  const id = created!.id;
  await db.insert(videoScenes).values({ projectId: id, sceneIndex: 1, title: "المشهد الافتتاحي", durationSeconds: 18, narration: "ابدأ بقصة واضحة تمهّد لفكرة الفيلم.", visualText: "عنوان الفيلم" });
  return id;
}
export async function updateProject(userId: number, projectId: number, title: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(videoProjects).set({ title: title.trim(), updatedAt: new Date() }).where(and(eq(videoProjects.id, projectId), eq(videoProjects.userId, userId)));
  return { success: true as const };
}
export async function getProject(userId: number, projectId: number) {
  const db = await getDb();
  if (!db) return null;
  const projects = await db.select().from(videoProjects).where(and(eq(videoProjects.id, projectId), eq(videoProjects.userId, userId))).limit(1);
  if (!projects[0]) return null;
  const scenes = await db.select().from(videoScenes).where(eq(videoScenes.projectId, projectId)).orderBy(videoScenes.sceneIndex);
  const assets = await db.select().from(projectAssets).where(and(eq(projectAssets.projectId, projectId), eq(projectAssets.userId, userId))).orderBy(desc(projectAssets.createdAt));
  return { project: projects[0], scenes, assets };
}
export async function addScene(projectId: number, input: { title: string; durationSeconds: number; narration?: string; visualText?: string; visualPrompt?: string; transition?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const rows = await db.select().from(videoScenes).where(eq(videoScenes.projectId, projectId)).orderBy(desc(videoScenes.sceneIndex)).limit(1);
  const nextIndex = (rows[0]?.sceneIndex ?? 0) + 1;
  await db.insert(videoScenes).values({ projectId, sceneIndex: nextIndex, ...input });
  return nextIndex;
}
export async function addScenes(
  userId: number,
  projectId: number,
  scenes: Array<{ title: string; durationSeconds: number; narration?: string; visualText?: string; visualPrompt?: string; transition?: string }>,
) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (scenes.length === 0) return [];

  return db.transaction(async tx => {
    // Lock the owning project row so concurrent generations cannot assign duplicate scene indexes.
    const ownedProjects = await tx
      .select({ id: videoProjects.id })
      .from(videoProjects)
      .where(and(eq(videoProjects.id, projectId), eq(videoProjects.userId, userId)))
      .for("update");
    if (!ownedProjects[0]) throw new Error("المشروع غير متاح للمستخدم الحالي");

    const latest = await tx
      .select({ sceneIndex: videoScenes.sceneIndex })
      .from(videoScenes)
      .where(eq(videoScenes.projectId, projectId))
      .orderBy(desc(videoScenes.sceneIndex))
      .limit(1);
    const firstIndex = (latest[0]?.sceneIndex ?? 0) + 1;

    return tx
      .insert(videoScenes)
      .values(scenes.map((scene, index) => ({ projectId, sceneIndex: firstIndex + index, ...scene })))
      .returning();
  });
}
export async function updateScene(projectId: number, sceneId: number, input: { title?: string; durationSeconds?: number; narration?: string; visualText?: string; visualPrompt?: string; transition?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(videoScenes).set({ ...input, updatedAt: new Date() }).where(and(eq(videoScenes.id, sceneId), eq(videoScenes.projectId, projectId)));
}
export async function reorderScenes(projectId: number, sceneIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  for (let index = 0; index < sceneIds.length; index += 1) {
    const sceneId = sceneIds[index];
    if (sceneId !== undefined) await db.update(videoScenes).set({ sceneIndex: index + 1, updatedAt: new Date() }).where(and(eq(videoScenes.id, sceneId), eq(videoScenes.projectId, projectId)));
  }
}
export async function createExport(userId: number, projectId: number, quality: string, format: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [created] = await db.insert(exportJobs).values({ userId, projectId, quality, format, status: "queued", progress: 0 }).returning({ id: exportJobs.id });
  return created!.id;
}
export async function addAsset(userId: number, projectId: number, input: { name: string; storageKey: string; url: string; mimeType: string; kind: "image" | "video" | "audio" | "other"; sceneId?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [created] = await db.insert(projectAssets).values({ userId, projectId, ...input }).returning({ id: projectAssets.id });
  return created!.id;
}
export async function updateSceneImage(projectId: number, sceneId: number, imageUrl: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(videoScenes).set({ imageUrl, updatedAt: new Date() }).where(and(eq(videoScenes.id, sceneId), eq(videoScenes.projectId, projectId)));
}
export async function getLatestExport(userId: number, projectId: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(exportJobs).where(and(eq(exportJobs.userId, userId), eq(exportJobs.projectId, projectId))).orderBy(desc(exportJobs.createdAt)).limit(1);
  return rows[0] ?? null;
}
export async function listTimelineClips(userId: number, projectId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(timelineClips).where(and(eq(timelineClips.userId, userId), eq(timelineClips.projectId, projectId))).orderBy(timelineClips.startSeconds);
}
export function normalizeTimelineVolume(value: number) { return Math.max(0, Math.min(100, Math.round(value))); }
export async function createTimelineClip(userId: number, projectId: number, input: { track: "voice" | "music"; name: string; startSeconds?: number; durationSeconds?: number; volume?: number; muted?: boolean; assetUrl?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [created] = await db.insert(timelineClips).values({ userId, projectId, ...input, volume: normalizeTimelineVolume(input.volume ?? 80), muted: input.muted ? 1 : 0 }).returning({ id: timelineClips.id });
  return created!.id;
}
export async function updateTimelineClip(userId: number, projectId: number, clipId: number, input: { startSeconds?: number; durationSeconds?: number; volume?: number; muted?: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const { muted, ...rest } = input;
  await db.update(timelineClips).set({ ...rest, ...(input.volume === undefined ? {} : { volume: normalizeTimelineVolume(input.volume) }), ...(muted === undefined ? {} : { muted: muted ? 1 : 0 }), updatedAt: new Date() }).where(and(eq(timelineClips.id, clipId), eq(timelineClips.userId, userId), eq(timelineClips.projectId, projectId)));
}
