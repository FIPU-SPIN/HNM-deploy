"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CheckCircle2Icon, CheckIcon, XIcon, LightbulbIcon, RotateCcwIcon, XCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { PlayableQuiz, Question } from "@/lib/quiz/schema";
import { checkAnswer, isAnswered, isScored, scoreQuiz, type Answer, type Answers } from "@/lib/quiz/scoring";
import { stripTags } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import { submitAttemptAction } from "@/server/quiz-actions";
import { QuestionView } from "./question-view";
import { Rich } from "./rich";

type Props = {
  quiz: PlayableQuiz;
  backHref?: string | null;
  /** Admin preview: nothing is saved. */
  preview?: boolean;
};

export function QuizPlayer({ quiz, backHref, preview }: Props) {
  const { questions } = quiz;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [saving, startSaving] = useTransition();

  const q = questions[index];
  const total = questions.length;
  const isLast = index === total - 1;
  const revealed = !!checked[q?.id];
  const needsCheck = q && quiz.instantFeedback && q.type !== "intro" && q.type !== "listen";
  const canProceed = q && (q.type === "intro" || q.type === "listen" || isAnswered(q, answers[q.id]));

  function setAnswer(a: Answer) {
    if (!q || revealed) return;
    setAnswers((prev) => ({ ...prev, [q.id]: a }));
  }

  function finish() {
    setFinished(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (preview) return;
    startSaving(async () => {
      const res = await submitAttemptAction(quiz.id, answers);
      if (res?.error) toast.error(res.error);
    });
  }

  function next() {
    if (needsCheck && !revealed) {
      setChecked((c) => ({ ...c, [q.id]: true }));
      return;
    }
    if (isLast) finish();
    else setIndex((i) => i + 1);
  }

  function restart() {
    setIndex(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
  }

  if (!total) {
    return <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">Ovaj kviz još nema pitanja.</p>;
  }

  if (finished) {
    return <Results quiz={quiz} answers={answers} onRestart={restart} backHref={backHref} saving={saving} preview={preview} />;
  }

  const result = revealed ? checkAnswer(q, answers[q.id]) : null;
  const primaryLabel = needsCheck && !revealed ? "Provjeri" : isLast ? "Završi kviz" : "Dalje";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Progress value={((index + (revealed || !needsCheck ? 1 : 0)) / total) * 100} className="h-2 flex-1" />
        <span className="shrink-0 text-sm font-medium text-muted-foreground tabular-nums">
          {index + 1} / {total}
        </span>
      </div>

      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
        <QuestionView key={q.id} question={q} answer={answers[q.id]} onAnswer={setAnswer} revealed={revealed} />

        {revealed && <Feedback question={q} result={result} />}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="lg" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          <ArrowLeftIcon /> Natrag
        </Button>
        <Button size="lg" className="h-11 min-w-36 px-5 text-base" disabled={!canProceed} onClick={next}>
          {primaryLabel} {primaryLabel !== "Provjeri" && <ArrowRightIcon />}
        </Button>
      </div>
    </div>
  );
}

function Feedback({ question: q, result }: { question: Question; result: boolean | null }) {
  const correctText =
    q.type === "single" && q.correct ? q.correct : q.type === "multi" && q.correct.length ? q.correct.map(stripTags).join(", ") : null;
  return (
    <div className="mt-6 space-y-3" aria-live="polite">
      {result === true && (
        <p className="flex items-center gap-2 rounded-xl bg-success/12 px-4 py-3 font-semibold text-success">
          <CheckCircle2Icon className="size-5" /> Točno!
        </p>
      )}
      {result === false && (
        <div className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive">
          <p className="flex items-center gap-2 font-semibold">
            <XCircleIcon className="size-5" /> Nije točno.
          </p>
          {correctText && (
            <p className="mt-1 text-sm text-foreground/80">
              Točan odgovor: <Rich html={correctText} className="font-serif text-base font-semibold" />
            </p>
          )}
        </div>
      )}
      {q.explanation && (
        <div className="flex gap-3 rounded-xl border border-sun/60 bg-sun/12 px-4 py-3">
          <LightbulbIcon className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <Rich as="p" html={q.explanation} className="leading-relaxed text-foreground/85" />
        </div>
      )}
    </div>
  );
}

function Results({
  quiz,
  answers,
  onRestart,
  backHref,
  saving,
  preview,
}: {
  quiz: PlayableQuiz;
  answers: Answers;
  onRestart: () => void;
  backHref?: string | null;
  saving: boolean;
  preview?: boolean;
}) {
  const { score, max } = useMemo(() => scoreQuiz(quiz.questions, answers), [quiz.questions, answers]);
  const pct = max ? Math.round((score / max) * 100) : 100;
  const reviewable = quiz.questions.filter((q) => q.type !== "intro" && (isScored(q) || q.explanation));
  const message = pct >= 90 ? "Izvrsno!" : pct >= 70 ? "Vrlo dobro!" : pct >= 50 ? "Dobar početak!" : "Vrijedi ponoviti lekciju.";

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-col items-center gap-6 bg-gradient-to-br from-brand/15 via-card to-sun/15 p-8 text-center sm:flex-row sm:text-left">
          <div
            className="grid size-32 shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(var(--brand) ${pct * 3.6}deg, var(--muted) 0deg)` }}
            role="img"
            aria-label={`${pct} %`}
          >
            <div className="grid size-24 place-items-center rounded-full bg-card">
              <span className="font-heading text-3xl font-bold text-brand-deep tabular-nums">{pct}%</span>
            </div>
          </div>
          <div>
            <h2 className="font-heading text-3xl font-semibold text-brand-deep">{message}</h2>
            <p className="mt-2 text-muted-foreground">
              {max > 0 ? (
                <>
                  Točno ste odgovorili na <strong className="text-foreground">{score}</strong> od <strong className="text-foreground">{max}</strong> bodovanih
                  pitanja.
                </>
              ) : (
                "Ovaj kviz nema bodovanih pitanja – Vaši su odgovori služili samoprocjeni."
              )}
            </p>
            {!preview && <p className="mt-1 text-xs text-muted-foreground">{saving ? "Spremanje rezultata…" : "Rezultat je spremljen."}</p>}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-3 border-t p-4 sm:justify-start">
          <Button onClick={onRestart} variant="outline" size="lg">
            <RotateCcwIcon /> Ponovi kviz
          </Button>
          {backHref && (
            <Button asChild variant="outline" size="lg">
              <Link href={backHref}>Natrag na lekciju</Link>
            </Button>
          )}
          {!preview && (
            <Button asChild size="lg">
              <Link href="/kvizovi">Svi kvizovi</Link>
            </Button>
          )}
        </div>
      </div>

      {reviewable.length > 0 && (
        <div className="rounded-2xl border bg-card p-2 shadow-xs sm:p-4">
          <h3 className="px-2 pt-2 font-heading text-xl font-semibold text-brand-deep">Pregled odgovora</h3>
          <Accordion type="multiple" className="mt-2">
            {reviewable.map((q) => {
              const r = checkAnswer(q, answers[q.id]);
              const n = quiz.questions.indexOf(q) + 1;
              return (
                <AccordionItem key={q.id} value={q.id}>
                  <AccordionTrigger className="px-2 hover:no-underline">
                    <span className="flex items-start gap-3 text-left">
                      <span
                        className={cn(
                          "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                          r === true && "bg-success text-white",
                          r === false && "bg-destructive text-white",
                          r === null && "bg-muted text-muted-foreground",
                        )}
                      >
                        {r === true ? <CheckIcon className="size-3.5" /> : r === false ? <XIcon className="size-3.5" /> : n}
                      </span>
                      <span className="line-clamp-2">{stripTags(q.prompt || q.title) || `Pitanje ${n}`}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="px-2">
                    <QuestionView question={q} answer={answers[q.id]} onAnswer={() => {}} revealed />
                    <Feedback question={q} result={r} />
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      )}
    </div>
  );
}
