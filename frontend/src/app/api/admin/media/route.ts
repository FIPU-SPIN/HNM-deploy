import fs from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { AUDIO_EXT, IMAGE_EXT, UPLOAD_DIR, listMedia, safeFileName } from "@/server/media";

const MAX_BYTES = 25 * 1024 * 1024;

async function guard() {
  const user = await getCurrentUser();
  return user?.role === "admin";
}

export async function GET() {
  if (!(await guard())) return Response.json({ error: "Zabranjeno" }, { status: 403 });
  return Response.json(await listMedia());
}

export async function POST(req: Request) {
  if (!(await guard())) return Response.json({ error: "Zabranjeno" }, { status: 403 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Nedostaje datoteka." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "Datoteka je veća od 25 MB." }, { status: 413 });
  const { base, ext } = safeFileName(file.name);
  if (![...AUDIO_EXT, ...IMAGE_EXT].includes(ext)) {
    return Response.json({ error: "Dopušteni su samo zvučni zapisi i slike." }, { status: 415 });
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${base}-${Date.now().toString(36)}${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/media/${encodeURIComponent(name)}`, name, kind: AUDIO_EXT.includes(ext) ? "audio" : "image", source: "upload", size: file.size });
}
