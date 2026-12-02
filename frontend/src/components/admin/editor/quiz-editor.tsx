"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  GripVerticalIcon,
  LoaderCircleIcon,
  PlayIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { QuestionView } from "@/components/quiz/question-view";
import { QuizPlayer } from "@/components/quiz/quiz-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageSelect } from "@/components/admin/page-select";
import { QUESTION_TYPES, emptyQuestion, newId, questionSchema, type Question, type QuestionType, type QuizInput } from "@/lib/quiz/schema";
import { isScored, type Answer } from "@/lib/quiz/scoring";
import { stripTags } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import { saveQuizAction } from "@/server/admin-actions";
import { MediaField } from "./media-picker";
import { QuestionEditor } from "./question-editor";

const TYPE_LABEL = Object.fromEntries(QUESTION_TYPES.map((t) => [t.type, t.label])) as Record<QuestionType, string>;

function questionIssues(q: Question): string[] {
  const res = questionSchema.safeParse(q);
  const issues = res.success ? [] : res.error.issues.map((i) => i.message);
  if ((q.type === "single" || q.type === "multi") && new Set(q.options).size !== q.options.length) issues.push("Opcije se ponavljaju");
  if (q.type !== "intro" && !q.prompt.trim() && !q.title.trim()) issues.push("Nedostaje tekst pitanja");
  if (q.type === "listen" && q.voices.length === 0) issues.push("Dodajte barem jedan zvučni zapis");
  return issues;
}

export function QuizEditor({ id, initial }: { id: string; initial: QuizInput }) {
  const [quiz, setQuiz] = useState<QuizInput>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [selected, setSelected] = useState<string | null>(initial.questions[0]?.id ?? null);
  const [saving, startSaving] = useTransition();
  const [tab, setTab] = useState("questions");

  const dirty = useMemo(() => JSON.stringify(quiz) !== saved, [quiz, saved]);
  const current = quiz.questions.find((q) => q.id === selected) ?? null;
  const currentIndex = current ? quiz.questions.indexOf(current) : -1;
  const issues = useMemo(() => new Map(quiz.questions.map((q) => [q.id, questionIssues(q)])), [quiz.questions]);
  const totalIssues = [...issues.values()].reduce((n, l) => n + l.length, 0);

  const setMeta = <K extends keyof QuizInput>(k: K, v: QuizInput[K]) => setQuiz((s) => ({ ...s, [k]: v }));
  const setQuestions = (fn: (qs: Question[]) => Question[]) => setQuiz((s) => ({ ...s, questions: fn(s.questions) }));
  const updateQuestion = (q: Question) => setQuestions((qs) => qs.map((x) => (x.id === q.id ? q : x)));

  const save = useCallback(() => {
    startSaving(async () => {
      const res = await saveQuizAction(id, quiz);
      if (res.ok) {
        setSaved(JSON.stringify(quiz));
        toast.success("Kviz je spremljen.");
      } else {
        toast.error(res.error, { description: res.issues?.slice(0, 3).map((i) => `${i.path}: ${i.message}`).join("\n") });
      }
    });
  }, [id, quiz]);

  // Ctrl/Cmd+S to save, warn before leaving with unsaved changes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !saving) save();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [dirty, saving, save]);

  function addQuestion(type: QuestionType) {
    const q = emptyQuestion(type);
    setQuestions((qs) => {
      const at = currentIndex >= 0 ? currentIndex + 1 : qs.length;
      return [...qs.slice(0, at), q, ...qs.slice(at)];
    });
    setSelected(q.id);
    setTab("questions");
  }

  function duplicate(q: Question) {
    const copy = { ...structuredClone(q), id: newId() };
    setQuestions((qs) => {
      const i = qs.findIndex((x) => x.id === q.id);
      return [...qs.slice(0, i + 1), copy, ...qs.slice(i + 1)];
    });
    setSelected(copy.id);
  }

  function remove(q: Question) {
    const i = quiz.questions.findIndex((x) => x.id === q.id);
    const rest = quiz.questions.filter((x) => x.id !== q.id);
    setQuestions(() => rest);
    setSelected(rest[Math.min(i, rest.length - 1)]?.id ?? null);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(quiz, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `kviz-${quiz.slug}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    setQuestions((qs) => arrayMove(qs, qs.findIndex((q) => q.id === e.active.id), qs.findIndex((q) => q.id === e.over!.id)));
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* toolbar */}
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <Button asChild variant="ghost" size="icon-sm" aria-label="Natrag na kvizove">
          <Link href="/admin/kvizovi">
            <ArrowLeftIcon />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-lg font-semibold text-brand-deep">{quiz.title || "Bez naslova"}</p>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant={quiz.published ? "default" : "outline"} className="h-4 px-1.5 text-[10px]">
              {quiz.published ? "Objavljen" : "Skica"}
            </Badge>
            {quiz.questions.length} koraka · {quiz.questions.filter(isScored).length} bodovanih
            {totalIssues > 0 && (
              <span className="flex items-center gap-1 text-destructive">
                <AlertCircleIcon className="size-3" /> {totalIssues} {totalIssues === 1 ? "problem" : "problema"}
              </span>
            )}
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <PlayIcon /> Isprobaj
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader>
              <DialogTitle>Isprobavanje: {quiz.title}</DialogTitle>
            </DialogHeader>
            <QuizPlayer preview quiz={{ id, slug: quiz.slug, title: quiz.title, description: quiz.description, image: quiz.image || null, instantFeedback: quiz.instantFeedback, questions: quiz.questions }} />
          </DialogContent>
        </Dialog>
        <Button asChild variant="outline" size="sm">
          <Link href={`/kviz/${initial.slug}`} target="_blank">
            <ExternalLinkIcon /> Na stranici
          </Link>
        </Button>
        <Button variant="outline" size="sm" onClick={exportJson}>
          <DownloadIcon /> Izvoz
        </Button>
        <Button size="sm" onClick={save} disabled={!dirty || saving} className="min-w-28">
          {saving ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
          {dirty ? "Spremi" : "Spremljeno"}
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex-1 gap-0">
        <div className="border-b bg-background px-4">
          <TabsList variant="line" className="h-10">
            <TabsTrigger value="questions">Pitanja</TabsTrigger>
            <TabsTrigger value="settings">Postavke kviza</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="settings" className="p-4 sm:p-6">
          <SettingsForm quiz={quiz} setMeta={setMeta} />
        </TabsContent>

        <TabsContent value="questions" className="grid flex-1 gap-4 p-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_minmax(0,0.9fr)]">
          {/* question list */}
          <aside className="space-y-2 lg:sticky lg:top-[7.5rem] lg:max-h-[calc(100dvh-8.5rem)] lg:overflow-y-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="w-full">
                  <PlusIcon /> Dodaj pitanje
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72">
                <DropdownMenuLabel>Vrsta pitanja</DropdownMenuLabel>
                {QUESTION_TYPES.map((t) => (
                  <DropdownMenuItem key={t.type} onSelect={() => addQuestion(t.type)} className="flex-col items-start gap-0">
                    <span className="font-medium">{t.label}</span>
                    <span className="text-xs text-muted-foreground">{t.hint}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DndContext id="quiz-questions" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={quiz.questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
                <ol className="space-y-1.5">
                  {quiz.questions.map((q, i) => (
                    <SortableQuestion key={q.id} q={q} index={i} active={q.id === selected} issues={issues.get(q.id) ?? []} onSelect={() => setSelected(q.id)} />
                  ))}
                </ol>
              </SortableContext>
            </DndContext>
            {quiz.questions.length === 0 && <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">Kviz nema pitanja.</p>}
          </aside>

          {/* editor */}
          <section className="min-w-0">
            {current ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <h2 className="flex-1 font-heading text-lg font-semibold text-brand-deep">
                    {currentIndex + 1}. {TYPE_LABEL[current.type]}
                  </h2>
                  <Button variant="outline" size="sm" onClick={() => duplicate(current)}>
                    <CopyIcon /> Dupliciraj
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => remove(current)}>
                    <Trash2Icon /> Obriši
                  </Button>
                </div>
                {(issues.get(current.id) ?? []).length > 0 && (
                  <ul className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
                    {issues.get(current.id)!.map((m, i) => (
                      <li key={i}>• {m}</li>
                    ))}
                  </ul>
                )}
                <QuestionEditor question={current} onChange={updateQuestion} />
              </div>
            ) : (
              <div className="grid h-64 place-items-center rounded-xl border border-dashed text-muted-foreground">Odaberite ili dodajte pitanje.</div>
            )}
          </section>

          {/* live preview */}
          {current && (
            <aside className="hidden xl:block">
              <div className="sticky top-[7.5rem] space-y-2">
                <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <EyeIcon className="size-4" /> Pregled uživo
                </p>
                <LivePreview key={current.id} question={current} />
              </div>
            </aside>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SortableQuestion({ q, index, active, issues, onSelect }: { q: Question; index: number; active: boolean; issues: string[]; onSelect: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: q.id });
  const text = stripTags(q.prompt || q.title) || "(bez teksta)";
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group flex items-stretch overflow-hidden rounded-lg border bg-card text-sm shadow-xs transition",
        active && "border-brand ring-2 ring-brand/25",
        isDragging && "z-10 opacity-80 shadow-lg",
      )}
    >
      <button type="button" {...attributes} {...listeners} className="cursor-grab touch-none px-1.5 text-muted-foreground/60 hover:text-foreground active:cursor-grabbing" aria-label="Povuci za premještanje">
        <GripVerticalIcon className="size-4" />
      </button>
      <button type="button" onClick={onSelect} className="min-w-0 flex-1 py-2 pr-3 text-left">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="font-semibold tabular-nums">{index + 1}.</span> {TYPE_LABEL[q.type]}
          {isScored(q) && <span className="rounded bg-success/15 px-1 text-[10px] font-semibold text-success">bod</span>}
          {issues.length > 0 && <AlertCircleIcon className="ml-auto size-3.5 text-destructive" />}
        </span>
        <span className="mt-0.5 line-clamp-2 leading-snug">{text}</span>
      </button>
    </li>
  );
}

function LivePreview({ question }: { question: Question }) {
  const [answer, setAnswer] = useState<Answer | undefined>(undefined);
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <QuestionView question={question} answer={answer} onAnswer={setAnswer} revealed={revealed} />
      {revealed && question.explanation && (
        <p className="mt-4 rounded-lg border border-sun/60 bg-sun/12 px-3 py-2 text-sm">{stripTags(question.explanation)}</p>
      )}
      {question.type !== "intro" && (
        <div className="mt-4 flex gap-2 border-t pt-3">
          <Button size="sm" variant="outline" onClick={() => setRevealed((r) => !r)}>
            {revealed ? "Sakrij rješenje" : "Prikaži rješenje"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setAnswer(undefined);
              setRevealed(false);
            }}
          >
            Poništi
          </Button>
        </div>
      )}
    </div>
  );
}

function SettingsForm({ quiz, setMeta }: { quiz: QuizInput; setMeta: <K extends keyof QuizInput>(k: K, v: QuizInput[K]) => void }) {
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div className="grid gap-4 rounded-xl border bg-card p-5">
        <div className="space-y-1.5">
          <Label htmlFor="title">Naslov kviza</Label>
          <Input id="title" value={quiz.title} onChange={(e) => setMeta("title", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="slug">Adresa</Label>
          <div className="flex items-center gap-1">
            <span className="text-sm text-muted-foreground">/kviz/</span>
            <Input
              id="slug"
              value={quiz.slug}
              onChange={(e) =>
                setMeta(
                  "slug",
                  e.target.value
                    .toLowerCase()
                    .normalize("NFKD")
                    .replace(/[̀-ͯ]/g, "")
                    .replace(/đ/g, "d")
                    .replace(/[^a-z0-9-]+/g, "-"),
                )
              }
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="desc">Kratak opis</Label>
          <Textarea id="desc" rows={3} value={quiz.description} onChange={(e) => setMeta("description", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Naslovna slika</Label>
          <MediaField kind="image" value={quiz.image} onChange={(v) => setMeta("image", v)} />
        </div>
        <div className="space-y-1.5">
          <Label>Stranica na kojoj se kviz prikazuje</Label>
          <PageSelect value={quiz.lessonPath} onChange={(v) => setMeta("lessonPath", v)} />
          <p className="text-xs text-muted-foreground">
            Objavljeni kviz prikazuje se u okviru „Provjeri svoje znanje” na dnu odabrane stranice.{" "}
            {quiz.lessonPath && (
              <a href={quiz.lessonPath} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-2">
                Otvori stranicu
              </a>
            )}
          </p>
        </div>
      </div>
      <div className="divide-y rounded-xl border bg-card">
        {(
          [
            ["published", "Objavljen", "Kviz je vidljiv posjetiteljima. Neobjavljene kvizove vide samo administratori."],
            ["requiresLogin", "Zahtijeva prijavu", "Kao na izvornoj stranici: kviz mogu rješavati samo prijavljeni korisnici, a rezultati se spremaju uz njihov račun."],
            ["instantFeedback", "Povratna informacija nakon svakog pitanja", "Učenik nakon svakog pitanja vidi je li odgovorio točno i objašnjenje. Isključeno: rješenja se prikazuju tek na kraju."],
          ] as const
        ).map(([key, label, hint]) => (
          <label key={key} className="flex cursor-pointer items-start justify-between gap-4 p-4">
            <span>
              <span className="block font-medium">{label}</span>
              <span className="block text-sm text-muted-foreground">{hint}</span>
            </span>
            <Switch checked={quiz[key]} onCheckedChange={(v) => setMeta(key, v)} />
          </label>
        ))}
      </div>
    </div>
  );
}
