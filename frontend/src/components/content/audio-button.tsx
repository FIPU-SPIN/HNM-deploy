"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2Icon, PauseIcon, LoaderCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* One shared player so starting a clip stops the previous one (as on the original site). */
let current: { audio: HTMLAudioElement; stop: () => void } | null = null;

type Props = {
  src: string;
  label?: React.ReactNode;
  className?: string;
  size?: "sm" | "default" | "lg" | "icon" | "icon-sm";
  variant?: "default" | "outline" | "secondary" | "ghost";
  title?: string;
};

export function AudioButton({ src, label, className, size = "sm", variant = "outline", title }: Props) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const ref = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => ref.current?.pause(), []);

  function toggle() {
    if (state === "playing" && ref.current) {
      ref.current.pause();
      ref.current.currentTime = 0;
      setState("idle");
      return;
    }
    current?.stop();
    const audio = new Audio(src);
    ref.current = audio;
    const stop = () => {
      audio.pause();
      setState("idle");
    };
    current = { audio, stop };
    setState("loading");
    audio.addEventListener("playing", () => setState("playing"));
    audio.addEventListener("ended", () => setState("idle"));
    audio.addEventListener("error", () => setState("idle"));
    audio.play().catch(() => setState("idle"));
  }

  const Icon = state === "playing" ? PauseIcon : state === "loading" ? LoaderCircleIcon : Volume2Icon;
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={toggle}
      title={title ?? "Poslušaj"}
      aria-label={typeof label === "string" ? label : (title ?? "Poslušaj")}
      aria-pressed={state === "playing"}
      className={cn(state === "playing" && "border-brand bg-brand/10 text-brand-deep", className)}
    >
      <Icon className={cn(state === "loading" && "animate-spin")} />
      {label}
    </Button>
  );
}

/** Inline clickable text (e.g. an accented vowel) that plays a clip. */
export function AudioText({ src, children, className }: { src: string; children: React.ReactNode; className?: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        current?.stop();
        const audio = new Audio(src);
        current = { audio, stop: () => { audio.pause(); setPlaying(false); } };
        setPlaying(true);
        audio.addEventListener("ended", () => setPlaying(false));
        audio.play().catch(() => setPlaying(false));
      }}
      className={cn(
        "rounded-md px-1 font-semibold text-primary underline decoration-dotted underline-offset-4 transition-colors hover:bg-brand/10",
        playing && "bg-brand/15",
        className,
      )}
      title="Poslušaj"
    >
      {children}
    </button>
  );
}
