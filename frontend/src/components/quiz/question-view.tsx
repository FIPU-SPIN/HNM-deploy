"use client";

import Image from "next/image";
import { CheckIcon, XIcon } from "lucide-react";
import { AudioButton } from "@/components/content/audio-button";
import { Input } from "@/components/ui/input";
import type { Question } from "@/lib/quiz/schema";
import { checkSentence, type Answer } from "@/lib/quiz/scoring";
import { cn } from "@/lib/utils";
import { Rich } from "./rich";

type Props = {
  question: Question;
  answer: Answer | undefined;
  onAnswer: (a: Answer) => void;
  /** When true the answer is locked and correct/incorrect states are shown. */
  revealed: boolean;
};

/** Renders one question of any type – used by the player and the admin live preview. */
export function QuestionView({ question: q, answer, onAnswer, revealed }: Props) {
  return (
    <div className="space-y-5">
      {q.type === "intro" ? (
        q.title && <Rich as="h2" html={q.title} className="font-heading text-2xl font-semibold text-brand-deep sm:text-3xl" />
      ) : (
        q.title && <Rich as="p" html={q.title} className="text-sm font-semibold tracking-wide text-brand" />
      )}
      {q.prompt && (
        <Rich
          as="p"
          html={q.prompt}
          className={cn(q.type === "intro" ? "text-lg leading-relaxed text-foreground/85" : "font-heading text-xl leading-snug font-semibold text-brand-deep sm:text-2xl")}
        />
      )}
      {q.type === "intro" && q.note && (
        <p className="rounded-lg bg-muted px-4 py-3 text-sm text-muted-foreground">
          <Rich html={q.note} />
        </p>
      )}
      {q.image && (
        <div className="overflow-hidden rounded-xl border bg-white p-2">
          <Image src={q.image} alt="" width={1000} height={700} className="mx-auto h-auto max-h-[420px] w-auto object-contain" sizes="(max-width: 768px) 100vw, 720px" unoptimized={q.image.startsWith("/media/")} />
        </div>
      )}
      {q.voices.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {q.voices.map((v, i) => (
            <AudioButton key={i} src={v.src} label={v.label || `Zapis ${i + 1}`} size="default" className="h-9" />
          ))}
        </div>
      )}
      <AnswerArea q={q} answer={answer} onAnswer={onAnswer} revealed={revealed} />
    </div>
  );
}

function optionState(revealed: boolean, selected: boolean, isCorrect: boolean, hasKey: boolean) {
  if (!revealed || !hasKey) return selected ? "selected" : "idle";
  if (isCorrect) return "correct";
  if (selected) return "wrong";
  return "idle";
}

const optionCls = {
  idle: "border-border bg-card hover:border-brand/50 hover:bg-accent/50",
  selected: "border-brand bg-brand/10 ring-2 ring-brand/30",
  correct: "border-success bg-success/10 ring-2 ring-success/30",
  wrong: "border-destructive bg-destructive/10 ring-2 ring-destructive/25",
};

function AnswerArea({ q, answer, onAnswer, revealed }: Omit<Props, "question"> & { q: Question }) {
  switch (q.type) {
    case "intro":
    case "listen":
      return null;

    case "single":
    case "multi": {
      const multi = q.type === "multi";
      const chosen = multi ? ((answer as string[]) ?? []) : answer ? [answer as string] : [];
      const keys = multi ? q.correct : q.correct ? [q.correct] : [];
      return (
        <div role={multi ? "group" : "radiogroup"} className={cn("grid gap-2", q.options.length > 4 && q.options.every((o) => o.length < 14) ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-2")}>
          {q.options.map((opt) => {
            const selected = chosen.includes(opt);
            const st = optionState(revealed, selected, keys.includes(opt), keys.length > 0);
            return (
              <button
                key={opt}
                type="button"
                role={multi ? "checkbox" : "radio"}
                aria-checked={selected}
                disabled={revealed}
                onClick={() => {
                  if (multi) onAnswer(selected ? chosen.filter((c) => c !== opt) : [...chosen, opt]);
                  else onAnswer(opt);
                }}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-[0.98rem] transition disabled:cursor-default",
                  optionCls[st],
                )}
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center border-2 text-white transition",
                    multi ? "rounded-md" : "rounded-full",
                    st === "idle" && "border-muted-foreground/40",
                    st === "selected" && "border-brand bg-brand",
                    st === "correct" && "border-success bg-success",
                    st === "wrong" && "border-destructive bg-destructive",
                  )}
                >
                  {st === "wrong" ? <XIcon className="size-3.5" /> : (selected || st === "correct") && <CheckIcon className="size-3.5" />}
                </span>
                <Rich html={opt} className="font-serif text-lg leading-snug" />
              </button>
            );
          })}
        </div>
      );
    }

    case "pairs": {
      const map = (answer as Record<string, "a" | "b">) ?? {};
      return (
        <div className="space-y-3">
          {q.pairs.map((p, i) => (
            <div key={i} className="rounded-xl border bg-card p-3">
              {p.label && <p className="mb-2 font-serif text-lg font-semibold text-brand-deep">{p.label}</p>}
              <div className="grid grid-cols-2 gap-2">
                {(["a", "b"] as const).map((side) => {
                  const selected = map[i] === side;
                  const st = optionState(revealed, selected, p.correct === side, true);
                  return (
                    <div key={side} className={cn("flex items-center gap-2 rounded-lg border-2 p-2 transition", optionCls[st])}>
                      <AudioButton src={side === "a" ? p.a : p.b} size="icon-sm" title={`Poslušaj ${side === "a" ? "prvi" : "drugi"}`} />
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={revealed}
                        onClick={() => onAnswer({ ...map, [i]: side })}
                        className="flex-1 rounded-md px-2 py-1 text-left text-sm font-medium disabled:cursor-default"
                      >
                        {side === "a" ? "Prvi izgovor" : "Drugi izgovor"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case "text": {
      const rows = (answer as string[][]) ?? [];
      return (
        <div className="space-y-4">
          {q.sentences.map((s, i) => {
            const row = rows[i] ?? [];
            const hasKey = s.answers.some((a) => a.trim());
            const ok = revealed && hasKey ? checkSentence(s.answers, row) : null;
            return (
              <div key={i} className={cn("rounded-xl border bg-card p-4", ok === true && "border-success/60 bg-success/5", ok === false && "border-destructive/50 bg-destructive/5")}>
                <p className="font-serif text-lg text-brand-deep">{s.prompt}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {Array.from({ length: s.parts }).map((_, j) => (
                    <span key={j} className="contents">
                      {j > 0 && <span className="font-bold text-brand">|</span>}
                      <Input
                        value={row[j] ?? ""}
                        disabled={revealed}
                        aria-label={`${s.prompt} – dio ${j + 1}`}
                        placeholder={s.parts > 1 ? `${j + 1}. dio` : "Upišite odgovor"}
                        onChange={(e) => {
                          const next = rows.map((r) => [...(r ?? [])]);
                          while (next.length <= i) next.push([]);
                          next[i][j] = e.target.value;
                          onAnswer(next);
                        }}
                        className="h-10 w-auto min-w-28 flex-1 font-serif text-base"
                      />
                    </span>
                  ))}
                </div>
                {revealed && hasKey && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Točno: <span className="font-serif text-base text-foreground">{s.answers.filter(Boolean).join(" | ")}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      );
    }
  }
}
