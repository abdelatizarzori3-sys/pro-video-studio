import "dotenv/config";
import postgres from "postgres";
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { storageGetSignedUrl, storagePutFile } from "./storage";

type ExportJob = { id: number; projectId: number; userId: number; quality: string; format: string };
type Scene = { id: number; sceneIndex: number; title: string; durationSeconds: number; narration: string | null; visualText: string | null; imageUrl: string | null };
type Asset = { id: number; sceneId: number | null; name: string; storageKey: string; url: string; mimeType: string; kind: string };
type TimelineClip = { track: string; startSeconds: number; durationSeconds: number; volume: number; muted: number; assetUrl: string | null };
type RenderSize = { width: number; height: number };

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required by the render worker");
const pool = postgres(databaseUrl, { max: 1, idle_timeout: 20, connect_timeout: 10 });
const pollIntervalMs = Number(process.env.RENDER_POLL_INTERVAL_MS ?? 5000);
let stopping = false;
let activeJob = false;

process.on("SIGTERM", () => { stopping = true; console.info("[render-worker] SIGTERM received; finishing the active job before exit."); });
process.on("SIGINT", () => { stopping = true; console.info("[render-worker] SIGINT received; finishing the active job before exit."); });

function renderSize(quality: string): RenderSize {
  if (quality === "720p HD") return { width: 1280, height: 720 };
  if (quality === "4K UHD") return { width: 3840, height: 2160 };
  return { width: 1920, height: 1080 };
}

function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.max(0, Math.round(seconds * 1000));
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const millis = totalMs % 1000;
  return [hours, minutes, secs].map(value => String(value).padStart(2, "0")).join(":") + "," + String(millis).padStart(3, "0");
}

function escapeFilterPath(filePath: string): string {
  return filePath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function runFfmpeg(args: string[], onProgress?: (fraction: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    let stdoutBuffer = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", chunk => {
      stdoutBuffer += String(chunk);
      const lines = stdoutBuffer.split(/\r?\n/);
      stdoutBuffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.startsWith("out_time_ms=") && onProgress) {
          const micros = Number(line.slice("out_time_ms=".length));
          if (Number.isFinite(micros)) onProgress(Math.max(0, Math.min(1, micros / 1_000_000)));
        }
      }
    });
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", chunk => { stderr = (stderr + String(chunk)).slice(-12000); });
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}: ${stderr}`)));
  });
}

async function resolveMediaUrl(rawUrl: string, storageKey?: string): Promise<string> {
  if (storageKey) return storageGetSignedUrl(storageKey);
  if (rawUrl.startsWith("/manus-storage/")) {
    const key = decodeURIComponent(rawUrl.slice("/manus-storage/".length));
    return storageGetSignedUrl(key);
  }
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Unsupported media URL protocol");
  return parsed.toString();
}

async function downloadMedia(url: string, destination: string): Promise<void> {
  const response = await fetch(url, { signal: AbortSignal.timeout(600_000) });
  if (!response.ok || !response.body) throw new Error(`Media download failed (${response.status})`);
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > 500 * 1024 * 1024) throw new Error("A source media file exceeds the 500MB worker limit");
  await pipeline(Readable.fromWeb(response.body as never), createWriteStream(destination));
  const downloaded = await stat(destination);
  if (downloaded.size > 500 * 1024 * 1024) throw new Error("A source media file exceeds the 500MB worker limit");
}

async function updateJob(jobId: number, status: string, progress: number, outputUrl?: string | null): Promise<void> {
  if (outputUrl === undefined) {
    await pool.unsafe("UPDATE export_jobs SET status = $1, progress = $2, \"updatedAt\" = NOW() WHERE id = $3", [status, Math.round(progress), jobId]);
  } else {
    await pool.unsafe("UPDATE export_jobs SET status = $1, progress = $2, \"outputUrl\" = $3, \"updatedAt\" = NOW() WHERE id = $4", [status, Math.round(progress), outputUrl, jobId]);
  }
}

async function claimNextJob(): Promise<ExportJob | null> {
  return pool.begin(async tx => {
    // A worker can be terminated by a runner timeout or host shutdown after claiming
    // a job. Re-queue only jobs with no heartbeat for six hours: longer than the
    // GitHub Actions worker timeout, while active renders keep updatedAt fresh.
    const recovered = await tx.unsafe(
      "UPDATE export_jobs SET status = 'queued', progress = 0, \"updatedAt\" = NOW() WHERE status IN ('preparing', 'rendering') AND \"updatedAt\" < NOW() - INTERVAL '6 hours' RETURNING id"
    ) as unknown as Array<{ id: number }>;
    if (recovered.length) {
      console.warn(`[render-worker] Re-queued ${recovered.length} stale export job(s): ${recovered.map(row => row.id).join(", ")}`);
    }

    const rows = await tx.unsafe("SELECT id, \"projectId\", \"userId\", quality, format FROM export_jobs WHERE status = 'queued' ORDER BY \"createdAt\" ASC LIMIT 1 FOR UPDATE SKIP LOCKED") as unknown as ExportJob[];
    const job = rows[0];
    if (!job) return null;
    await tx.unsafe("UPDATE export_jobs SET status = 'preparing', progress = 1, \"updatedAt\" = NOW() WHERE id = $1 AND status = 'queued'", [job.id]);
    return job;
  });
}

async function renderJob(job: ExportJob): Promise<void> {
  const workDir = await mkdtemp(path.join(tmpdir(), `pro-video-export-${job.id}-`));
  try {
    const sceneRows = await pool.unsafe("SELECT id, \"sceneIndex\", title, \"durationSeconds\", narration, \"visualText\", \"imageUrl\" FROM video_scenes WHERE \"projectId\" = $1 ORDER BY \"sceneIndex\" ASC", [job.projectId]) as unknown as Scene[];
    const assetRows = await pool.unsafe("SELECT id, \"sceneId\", name, \"storageKey\", url, \"mimeType\", kind FROM project_assets WHERE \"projectId\" = $1 AND \"userId\" = $2 ORDER BY \"createdAt\" ASC", [job.projectId, job.userId]) as unknown as Asset[];
    const clipRows = await pool.unsafe("SELECT track, \"startSeconds\", \"durationSeconds\", volume, muted, \"assetUrl\" FROM timeline_clips WHERE \"projectId\" = $1 AND \"userId\" = $2 ORDER BY \"startSeconds\" ASC", [job.projectId, job.userId]) as unknown as TimelineClip[];
    if (!sceneRows.length) throw new Error("لا توجد مشاهد محفوظة في هذا المشروع");
    const scenes = sceneRows.map(scene => ({ ...scene, durationSeconds: Math.max(1, Math.min(5400, Number(scene.durationSeconds) || 1)) }));
    const totalDuration = scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0);
    if (totalDuration > 5400) throw new Error("مدة المشروع تتجاوز الحد الحالي البالغ 90 دقيقة");
    const size = renderSize(job.quality);
    const segmentPaths: string[] = [];
    let completedDuration = 0;

    await updateJob(job.id, "rendering", 3);
    for (let index = 0; index < scenes.length; index += 1) {
      const scene = scenes[index]!;
      const subtitlePath = path.join(workDir, `scene-${index + 1}.srt`);
      const segmentPath = path.join(workDir, `scene-${index + 1}.mp4`);
      const title = String(scene.visualText || scene.title || "").replace(/\r?\n/g, " ").trim();
      const narration = String(scene.narration || "").replace(/\r?\n/g, " ").trim();
      const caption = [title, narration].filter(Boolean).join("\n");
      await writeFile(subtitlePath, `1\n00:00:00,000 --> ${formatSrtTimestamp(scene.durationSeconds)}\n${caption}\n\n`, "utf8");
      const matchingVideo = assetRows.find(asset => asset.kind === "video" && asset.sceneId === scene.id) ?? assetRows.find(asset => asset.kind === "video" && asset.sceneId === null);
      const matchingImage = assetRows.find(asset => asset.kind === "image" && asset.sceneId === scene.id) ?? assetRows.find(asset => asset.kind === "image" && asset.sceneId === null);
      const videoPath = matchingVideo ? path.join(workDir, `scene-${index + 1}-video`) : null;
      if (videoPath && matchingVideo) {
        const signed = await resolveMediaUrl(matchingVideo.url, matchingVideo.storageKey);
        await downloadMedia(signed, videoPath);
      }
      const imageUrl = videoPath ? null : scene.imageUrl || matchingImage?.url;
      const imagePath = imageUrl ? path.join(workDir, `scene-${index + 1}-image`) : null;
      if (imagePath && imageUrl) {
        const signed = await resolveMediaUrl(imageUrl, scene.imageUrl ? undefined : matchingImage?.storageKey);
        await downloadMedia(signed, imagePath);
      }
      const subtitleFilter = `subtitles='${escapeFilterPath(subtitlePath)}':force_style='FontName=Noto Sans,FontSize=30,PrimaryColour=&H00FFFFFF,OutlineColour=&H00101010,BorderStyle=3,Outline=1,Shadow=0,Alignment=5,MarginV=90'`;
      const colors = ["0x102A43", "0x243B53", "0x334E68", "0x1F3A5F", "0x3B2F63"];
      const scaleCrop = `scale=${size.width}:${size.height}:force_original_aspect_ratio=increase,crop=${size.width}:${size.height},${subtitleFilter}`;
      const args = videoPath
        ? ["-stream_loop", "-1", "-i", videoPath, "-t", String(scene.durationSeconds), "-vf", scaleCrop]
        : imagePath
          ? ["-loop", "1", "-framerate", "24", "-i", imagePath, "-t", String(scene.durationSeconds), "-vf", scaleCrop]
          : ["-f", "lavfi", "-i", `color=c=${colors[index % colors.length]}:s=${size.width}x${size.height}:r=24:d=${scene.durationSeconds}`, "-t", String(scene.durationSeconds), "-vf", subtitleFilter];
      await runFfmpeg([...args, "-an", "-r", "24", "-c:v", "libx264", "-preset", "veryfast", "-crf", job.quality === "4K UHD" ? "25" : "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-progress", "pipe:1", segmentPath], fraction => {
        const progress = 3 + ((completedDuration + fraction * scene.durationSeconds) / totalDuration) * 72;
        void updateJob(job.id, "rendering", progress);
      });
      segmentPaths.push(segmentPath);
      completedDuration += scene.durationSeconds;
      await updateJob(job.id, "rendering", 3 + (completedDuration / totalDuration) * 72);
    }

    const concatPath = path.join(workDir, "concat.txt");
    await writeFile(concatPath, segmentPaths.map(file => `file '${file}'`).join("\n"), "utf8");
    const silentVideoPath = path.join(workDir, "silent.mp4");
    await runFfmpeg(["-f", "concat", "-safe", "0", "-i", concatPath, "-c", "copy", "-an", silentVideoPath]);

    const audioInputs: Array<{ path: string; startSeconds: number; durationSeconds: number; volume: number }> = [];
    for (let index = 0; index < clipRows.length; index += 1) {
      const clip = clipRows[index]!;
      if (!clip.assetUrl || clip.muted) continue;
      const asset = assetRows.find(item => item.url === clip.assetUrl || item.storageKey === clip.assetUrl);
      try {
        const signed = await resolveMediaUrl(clip.assetUrl, asset?.storageKey);
        const audioPath = path.join(workDir, `audio-${index + 1}`);
        await downloadMedia(signed, audioPath);
        audioInputs.push({ path: audioPath, startSeconds: Math.max(0, Number(clip.startSeconds) || 0), durationSeconds: Math.max(1, Number(clip.durationSeconds) || totalDuration), volume: Math.max(0, Math.min(100, Number(clip.volume) || 0)) / 100 });
      } catch (error) {
        console.warn(`[render-worker] Skipping unavailable audio clip ${index + 1}:`, error);
      }
    }

    const extension = job.format === "WebM" ? "webm" : job.format === "MOV" ? "mov" : "mp4";
    const outputPath = path.join(workDir, `final.${extension}`);
    const finalArgs = ["-i", silentVideoPath];
    for (const audio of audioInputs) finalArgs.push("-i", audio.path);
    if (audioInputs.length) {
      const filters = audioInputs.map((audio, index) => {
        const delay = Math.round(audio.startSeconds * 1000);
        return `[${index + 1}:a]atrim=0:${audio.durationSeconds},asetpts=PTS-STARTPTS,adelay=${delay}|${delay},volume=${audio.volume}[a${index}]`;
      });
      filters.push(`${audioInputs.map((_, index) => `[a${index}]`).join("")}amix=inputs=${audioInputs.length}:duration=longest:dropout_transition=0,atrim=0:${totalDuration}[aout]`);
      finalArgs.push("-filter_complex", filters.join(";"), "-map", "0:v:0", "-map", "[aout]");
    } else {
      finalArgs.push("-map", "0:v:0", "-an");
    }
    if (job.format === "WebM") finalArgs.push("-c:v", "libvpx-vp9", "-deadline", "good", "-cpu-used", "4", "-crf", "32", "-b:v", "0", ...(audioInputs.length ? ["-c:a", "libopus"] : []));
    else finalArgs.push("-c:v", "copy", ...(audioInputs.length ? ["-c:a", "aac", "-b:a", "192k"] : []));
    finalArgs.push("-t", String(totalDuration), "-progress", "pipe:1", outputPath);
    await updateJob(job.id, "rendering", 80);
    await runFfmpeg(finalArgs, fraction => { void updateJob(job.id, "rendering", 80 + fraction * 15); });

    const contentType = job.format === "WebM" ? "video/webm" : job.format === "MOV" ? "video/quicktime" : "video/mp4";
    const uploaded = await storagePutFile(`exports/${job.userId}/${job.projectId}/job-${job.id}-${Date.now()}.${extension}`, outputPath, contentType);
    await updateJob(job.id, "complete", 100, uploaded.url);
    console.info(`[render-worker] Export job ${job.id} completed: ${uploaded.url}`);
  } finally {
    await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

async function main(): Promise<void> {
  console.info("[render-worker] Started; waiting for queued export jobs.");
  while (!stopping) {
    let job: ExportJob | null = null;
    try {
      job = await claimNextJob();
      if (!job) {
        if (process.argv.includes("--once")) break;
        await new Promise(resolve => setTimeout(resolve, pollIntervalMs));
        continue;
      }
      activeJob = true;
      console.info(`[render-worker] Claimed export job ${job.id}`);
      try {
        await renderJob(job);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`[render-worker] Export job ${job.id} failed:`, message);
        await updateJob(job.id, "failed", 0, null);
      } finally {
        activeJob = false;
      }
    } catch (error) {
      console.error("[render-worker] Polling error:", error);
      if (process.argv.includes("--once")) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.max(pollIntervalMs, 10000)));
    }
  }
  if (activeJob) console.info("[render-worker] Shutdown requested; active job finished.");
  await pool.end({ timeout: 5 });
  console.info("[render-worker] Stopped.");
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  void main().catch(async error => {
    console.error("[render-worker] Fatal error:", error);
    await pool.end({ timeout: 5 }).catch(() => undefined);
    process.exitCode = 1;
  });
}
