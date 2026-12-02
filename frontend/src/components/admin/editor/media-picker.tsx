"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { CheckIcon, ImageIcon, LoaderCircleIcon, MusicIcon, SearchIcon, UploadIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { AudioButton } from "@/components/content/audio-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type MediaFile = { url: string; name: string; kind: "audio" | "image"; source: "library" | "upload"; size: number };

let cache: MediaFile[] | null = null;

function useMedia(open: boolean) {
  const [files, setFiles] = useState<MediaFile[] | null>(cache);
  useEffect(() => {
    if (!open || cache) return;
    fetch("/api/admin/media")
      .then((r) => r.json())
      .then((d: MediaFile[]) => {
        cache = d;
        setFiles(d);
      })
      .catch(() => toast.error("Učitavanje medija nije uspjelo."));
  }, [open]);
  const add = (f: MediaFile) => {
    cache = [f, ...(cache ?? [])];
    setFiles(cache);
  };
  return { files, add };
}

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} kB`);

/** Picks (or uploads) an audio clip or image from the media library. */
export function MediaPicker({
  kind,
  value,
  onChange,
  children,
}: {
  kind: "audio" | "image";
  value?: string;
  onChange: (url: string) => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { files, add } = useMedia(open);

  const list = useMemo(
    () => (files ?? []).filter((f) => f.kind === kind && (!q || f.name.toLowerCase().includes(q.toLowerCase()))),
    [files, kind, q],
  );

  async function upload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Prijenos nije uspio.");
      add(data);
      onChange(data.url);
      setOpen(false);
      toast.success("Datoteka je prenesena.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{kind === "audio" ? "Odaberite zvučni zapis" : "Odaberite sliku"}</DialogTitle>
          <DialogDescription>Odaberite postojeću datoteku iz knjižnice ili prenesite novu{kind === "audio" ? " (WAV, MP3, M4A, OGG)" : " (PNG, JPG, WEBP, SVG)"}.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Traži po nazivu…" className="pl-8" autoFocus />
          </div>
          <input
            ref={fileInput}
            type="file"
            className="hidden"
            accept={kind === "audio" ? "audio/*" : "image/*"}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) upload(f);
            }}
          />
          <Button variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()}>
            {uploading ? <LoaderCircleIcon className="animate-spin" /> : <UploadIcon />} Prenesi
          </Button>
        </div>
        <ScrollArea className="h-[55vh] rounded-lg border">
          {!files ? (
            <div className="grid h-40 place-items-center text-muted-foreground">
              <LoaderCircleIcon className="animate-spin" />
            </div>
          ) : list.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Nema rezultata.</p>
          ) : kind === "image" ? (
            <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-3">
              {list.map((f) => (
                <button
                  key={f.url}
                  type="button"
                  onClick={() => {
                    onChange(f.url);
                    setOpen(false);
                  }}
                  className={cn("group overflow-hidden rounded-lg border-2 text-left transition hover:border-brand", value === f.url && "border-brand ring-2 ring-brand/30")}
                >
                  <div className="relative aspect-[4/3] bg-white">
                    <Image src={f.url} alt="" fill sizes="200px" className="object-contain p-1" unoptimized />
                  </div>
                  <p className="truncate border-t px-2 py-1 text-xs">{f.name}</p>
                </button>
              ))}
            </div>
          ) : (
            <ul className="divide-y">
              {list.map((f) => (
                <li key={f.url} className={cn("flex items-center gap-3 px-3 py-2", value === f.url && "bg-accent")}>
                  <AudioButton src={f.url} size="icon-sm" />
                  <span className="min-w-0 flex-1 truncate font-mono text-sm">{f.name}</span>
                  {f.source === "upload" && <Badge variant="secondary">preneseno</Badge>}
                  <span className="text-xs text-muted-foreground tabular-nums">{kb(f.size)}</span>
                  <Button
                    size="sm"
                    variant={value === f.url ? "default" : "outline"}
                    onClick={() => {
                      onChange(f.url);
                      setOpen(false);
                    }}
                  >
                    {value === f.url ? <CheckIcon /> : null} Odaberi
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

/** Compact field showing the selected media with pick / clear actions. */
export function MediaField({ kind, value, onChange, placeholder }: { kind: "audio" | "image"; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const Icon = kind === "audio" ? MusicIcon : ImageIcon;
  return (
    <div className="flex items-center gap-2">
      {value && kind === "audio" && <AudioButton src={value} size="icon-sm" />}
      {value && kind === "image" && (
        <span className="relative size-9 shrink-0 overflow-hidden rounded-md border bg-white">
          <Image src={value} alt="" fill sizes="36px" className="object-contain" unoptimized />
        </span>
      )}
      <MediaPicker kind={kind} value={value} onChange={onChange}>
        <Button type="button" variant="outline" className="min-w-0 flex-1 justify-start font-normal">
          <Icon className="text-muted-foreground" />
          <span className={cn("truncate", !value && "text-muted-foreground")}>{value ? decodeURIComponent(value.split("/").pop() ?? value) : (placeholder ?? (kind === "audio" ? "Odaberite zvuk…" : "Odaberite sliku…"))}</span>
        </Button>
      </MediaPicker>
      {value && (
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange("")} aria-label="Ukloni">
          <XIcon />
        </Button>
      )}
    </div>
  );
}
