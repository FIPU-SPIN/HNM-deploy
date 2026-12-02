import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");

export const AUDIO_EXT = [".wav", ".mp3", ".m4a", ".ogg", ".webm"];
export const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"];

export type MediaFile = { url: string; name: string; kind: "audio" | "image"; source: "library" | "upload"; size: number };

async function scan(dir: string, urlPrefix: string, source: MediaFile["source"]): Promise<MediaFile[]> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(dir);
  } catch {
    return [];
  }
  const out: MediaFile[] = [];
  for (const name of entries) {
    const ext = path.extname(name).toLowerCase();
    const kind = AUDIO_EXT.includes(ext) ? "audio" : IMAGE_EXT.includes(ext) ? "image" : null;
    if (!kind) continue;
    const stat = await fs.stat(path.join(dir, name));
    out.push({ url: `${urlPrefix}/${encodeURIComponent(name)}`, name, kind, source, size: stat.size });
  }
  return out;
}

/** Audio clips served by the Express backend (its public/audio), proxied under /audio by next.config. */
async function backendAudio(): Promise<MediaFile[]> {
  const { backend } = await import("./data");
  const be = await backend();
  if (!be.listMedia) return [];
  try {
    return (await be.listMedia()).map((f) => ({ url: `/audio/${encodeURIComponent(f.name)}`, name: f.name, kind: "audio" as const, source: "library" as const, size: f.size }));
  } catch {
    return [];
  }
}

export async function listMedia(): Promise<MediaFile[]> {
  const pub = path.join(process.cwd(), "public");
  const [audio, images, uploads] = await Promise.all([
    process.env.BACKEND === "express" ? backendAudio() : scan(path.join(pub, "audio"), "/audio", "library"),
    scan(path.join(pub, "assets", "images"), "/assets/images", "library"),
    scan(UPLOAD_DIR, "/media", "upload"),
  ]);
  return [...uploads, ...audio, ...images].sort((a, b) => (a.source === b.source ? a.name.localeCompare(b.name, "hr", { numeric: true }) : a.source === "upload" ? -1 : 1));
}

export function safeFileName(original: string) {
  const ext = path.extname(original).toLowerCase();
  const base = path
    .basename(original, path.extname(original))
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "datoteka";
  return { base, ext };
}
