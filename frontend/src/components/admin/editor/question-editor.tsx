"use client";

import { ArrowDownIcon, ArrowUpIcon, CheckIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { QUESTION_TYPES, convertQuestion, type Question, type QuestionType, type Voice } from "@/lib/quiz/schema";
import { cn } from "@/lib/utils";
import { MediaField } from "./media-picker";

type Props = { question: Question; onChange: (q: Question) => void };

function move<T>(arr: T[], i: number, d: number) {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function Field({ label, hint, children, className }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-brand-deep">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

const RICH_HINT = (
  <>
    Dopušteno oblikovanje: <code>&lt;b&gt;</code>, <code>&lt;i&gt;</code>, <code>&lt;u&gt;</code>, <code>&lt;br&gt;</code>. Naglasni znakovi (ȁ ȃ à á ā ã a̍) upisuju se izravno.
  </>
);

export function QuestionEditor({ question: q, onChange }: Props) {
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch } as Question);

  return (
    <div className="space-y-4">
      <Section title="Vrsta i tekst">
        <Field label="Vrsta pitanja">
          <Select value={q.type} onValueChange={(t) => onChange(convertQuestion(q, t as QuestionType))}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUESTION_TYPES.map((t) => (
                <SelectItem key={t.type} value={t.type}>
                  {t.label} <span className="text-muted-foreground">– {t.hint}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={q.type === "intro" ? "Naslov" : "Nadnaslov (neobavezno)"} hint={q.type === "intro" ? undefined : "Npr. uputa iznad pitanja."}>
          <Input value={q.title} onChange={(e) => set({ title: e.target.value })} />
        </Field>
        <Field label={q.type === "intro" ? "Uvodni tekst" : "Pitanje"} hint={RICH_HINT}>
          <Textarea value={q.prompt} onChange={(e) => set({ prompt: e.target.value })} rows={3} className="font-serif text-base" />
        </Field>
        {q.type === "intro" && (
          <Field label="Napomena (neobavezno)">
            <Textarea value={q.note} onChange={(e) => set({ note: e.target.value } as Partial<Question>)} rows={2} />
          </Field>
        )}
        <Field label="Slika (neobavezno)">
          <MediaField kind="image" value={q.image} onChange={(image) => set({ image })} />
        </Field>
      </Section>

      {q.type !== "pairs" && <VoicesEditor voices={q.voices} onChange={(voices) => set({ voices })} required={q.type === "listen"} />}

      {(q.type === "single" || q.type === "multi") && <OptionsEditor q={q} onChange={onChange} />}
      {q.type === "pairs" && <PairsEditor q={q} onChange={onChange} />}
      {q.type === "text" && <SentencesEditor q={q} onChange={onChange} />}

      {q.type !== "intro" && (
        <Section title="Objašnjenje (lampica)">
          <Field label="Prikazuje se nakon odgovora" hint={RICH_HINT}>
            <Textarea value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} rows={4} />
          </Field>
        </Section>
      )}
    </div>
  );
}

function VoicesEditor({ voices, onChange, required }: { voices: Voice[]; onChange: (v: Voice[]) => void; required?: boolean }) {
  return (
    <Section
      title={`Zvučni zapisi${required ? "" : " (neobavezno)"}`}
      action={
        <Button type="button" size="sm" variant="outline" onClick={() => onChange([...voices, { label: "", src: "" }])}>
          <PlusIcon /> Dodaj zapis
        </Button>
      }
    >
      {voices.length === 0 && <p className="text-sm text-muted-foreground">Nema zvučnih zapisa.</p>}
      {voices.map((v, i) => (
        <div key={i} className="grid gap-2 rounded-lg border bg-muted/30 p-2 sm:grid-cols-[1fr_1.4fr_auto]">
          <Input value={v.label} placeholder={`Oznaka, npr. Govornik ${i + 1}`} onChange={(e) => onChange(voices.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
          <MediaField kind="audio" value={v.src} onChange={(src) => onChange(voices.map((x, j) => (j === i ? { ...x, src } : x)))} />
          <div className="flex">
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => onChange(move(voices, i, -1))} aria-label="Gore">
              <ArrowUpIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === voices.length - 1} onClick={() => onChange(move(voices, i, 1))} aria-label="Dolje">
              <ArrowDownIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" onClick={() => onChange(voices.filter((_, j) => j !== i))} aria-label="Ukloni">
              <Trash2Icon />
            </Button>
          </div>
        </div>
      ))}
    </Section>
  );
}

function OptionsEditor({ q, onChange }: { q: Extract<Question, { type: "single" | "multi" }>; onChange: (q: Question) => void }) {
  const multi = q.type === "multi";
  const keys = multi ? q.correct : q.correct ? [q.correct] : [];
  const survey = keys.length === 0;

  function setOptions(options: string[], renamed?: [string, string]) {
    // keep correct answers in sync when an option is renamed or removed
    const fix = (k: string) => (renamed && k === renamed[0] ? renamed[1] : k);
    if (multi) onChange({ ...q, options, correct: q.correct.map(fix).filter((k) => options.includes(k)) });
    else {
      const c = q.correct === null ? null : fix(q.correct);
      onChange({ ...q, options, correct: c !== null && options.includes(c) ? c : null });
    }
  }

  function toggleCorrect(opt: string) {
    if (multi) onChange({ ...q, correct: q.correct.includes(opt) ? q.correct.filter((c) => c !== opt) : [...q.correct, opt] });
    else onChange({ ...q, correct: q.correct === opt ? null : opt });
  }

  const dupes = new Set(q.options.filter((o, i) => o && q.options.indexOf(o) !== i));

  return (
    <Section
      title={multi ? "Opcije – označite sve točne" : "Opcije – označite točnu"}
      action={
        <Button type="button" size="sm" variant="outline" onClick={() => setOptions([...q.options, ""])}>
          <PlusIcon /> Dodaj opciju
        </Button>
      }
    >
      {q.options.map((opt, i) => {
        const isKey = keys.includes(opt) && !!opt;
        return (
          <div key={i} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => opt && toggleCorrect(opt)}
              disabled={!opt}
              title={isKey ? "Točan odgovor" : "Označi kao točan"}
              aria-pressed={isKey}
              className={cn(
                "grid size-8 shrink-0 place-items-center border-2 transition disabled:opacity-40",
                multi ? "rounded-md" : "rounded-full",
                isKey ? "border-success bg-success text-white" : "border-muted-foreground/30 text-transparent hover:border-success/60 hover:text-success/60",
              )}
            >
              <CheckIcon className="size-4" />
            </button>
            <Input
              value={opt}
              placeholder={`Opcija ${i + 1}`}
              aria-invalid={dupes.has(opt) || undefined}
              onChange={(e) => {
                const options = q.options.map((o, j) => (j === i ? e.target.value : o));
                setOptions(options, [opt, e.target.value]);
              }}
              className="font-serif text-base"
            />
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => setOptions(move(q.options, i, -1))} aria-label="Gore">
              <ArrowUpIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === q.options.length - 1} onClick={() => setOptions(move(q.options, i, 1))} aria-label="Dolje">
              <ArrowDownIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={q.options.length <= 2} onClick={() => setOptions(q.options.filter((_, j) => j !== i))} aria-label="Ukloni">
              <Trash2Icon />
            </Button>
          </div>
        );
      })}
      {dupes.size > 0 && <p className="text-sm text-destructive">Opcije se ne smiju ponavljati.</p>}
      <p className={cn("rounded-lg px-3 py-2 text-sm", survey ? "bg-sun/20 text-brand-deep" : "bg-success/10 text-success")}>
        {survey
          ? "Nije označen točan odgovor – pitanje je anketno (samoprocjena) i ne boduje se."
          : multi
            ? `Bodovano: učenik mora odabrati točno ${keys.length} ${keys.length === 1 ? "opciju" : "opcije"}.`
            : "Bodovano pitanje s jednim točnim odgovorom."}
      </p>
    </Section>
  );
}

function PairsEditor({ q, onChange }: { q: Extract<Question, { type: "pairs" }>; onChange: (q: Question) => void }) {
  const set = (pairs: typeof q.pairs) => onChange({ ...q, pairs });
  return (
    <Section
      title="Zvučni parovi – odaberite točan zapis u paru"
      action={
        <Button type="button" size="sm" variant="outline" onClick={() => set([...q.pairs, { label: "", a: "", b: "", correct: "a" }])}>
          <PlusIcon /> Dodaj par
        </Button>
      }
    >
      {q.pairs.map((p, i) => (
        <div key={i} className="space-y-2 rounded-lg border bg-muted/30 p-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-muted-foreground">{i + 1}.</span>
            <Input value={p.label} placeholder="Oznaka para, npr. na more" onChange={(e) => set(q.pairs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => set(move(q.pairs, i, -1))} aria-label="Gore">
              <ArrowUpIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === q.pairs.length - 1} onClick={() => set(move(q.pairs, i, 1))} aria-label="Dolje">
              <ArrowDownIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={q.pairs.length <= 1} onClick={() => set(q.pairs.filter((_, j) => j !== i))} aria-label="Ukloni">
              <Trash2Icon />
            </Button>
          </div>
          {(["a", "b"] as const).map((side) => (
            <div key={side} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => set(q.pairs.map((x, j) => (j === i ? { ...x, correct: side } : x)))}
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full border-2 transition",
                  p.correct === side ? "border-success bg-success text-white" : "border-muted-foreground/30 text-transparent hover:border-success/60",
                )}
                aria-pressed={p.correct === side}
                title="Točan zapis"
              >
                <CheckIcon className="size-4" />
              </button>
              <span className="w-14 text-sm text-muted-foreground">{side === "a" ? "Prvi" : "Drugi"}</span>
              <div className="flex-1">
                <MediaField kind="audio" value={p[side]} onChange={(src) => set(q.pairs.map((x, j) => (j === i ? { ...x, [side]: src } : x)))} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </Section>
  );
}

function SentencesEditor({ q, onChange }: { q: Extract<Question, { type: "text" }>; onChange: (q: Question) => void }) {
  const set = (sentences: typeof q.sentences) => onChange({ ...q, sentences });
  return (
    <Section
      title="Rečenice za upis"
      action={
        <Button type="button" size="sm" variant="outline" onClick={() => set([...q.sentences, { prompt: "", parts: 2, answers: [] }])}>
          <PlusIcon /> Dodaj rečenicu
        </Button>
      }
    >
      <p className="text-xs text-muted-foreground">
        Učenik dobiva onoliko polja koliko je zadano „dijelova” (npr. govornih riječi). Ako upišete očekivane odgovore za sve rečenice, pitanje se
        boduje; inače služi samoprovjeri.
      </p>
      {q.sentences.map((s, i) => (
        <div key={i} className="space-y-2 rounded-lg border bg-muted/30 p-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-muted-foreground">{i + 1}.</span>
            <Input value={s.prompt} placeholder="Rečenica" className="font-serif text-base" onChange={(e) => set(q.sentences.map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)))} />
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => set(move(q.sentences, i, -1))} aria-label="Gore">
              <ArrowUpIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={i === q.sentences.length - 1} onClick={() => set(move(q.sentences, i, 1))} aria-label="Dolje">
              <ArrowDownIcon />
            </Button>
            <Button type="button" variant="ghost" size="icon-sm" disabled={q.sentences.length <= 1} onClick={() => set(q.sentences.filter((_, j) => j !== i))} aria-label="Ukloni">
              <Trash2Icon />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pl-5">
            <Label className="text-xs text-muted-foreground">Broj polja</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={s.parts}
              className="h-8 w-16"
              onChange={(e) => {
                const parts = Math.min(12, Math.max(1, Number(e.target.value) || 1));
                set(q.sentences.map((x, j) => (j === i ? { ...x, parts, answers: x.answers.slice(0, parts) } : x)));
              }}
            />
            <Label className="ml-2 text-xs text-muted-foreground">Očekivani odgovor</Label>
            {Array.from({ length: s.parts }).map((_, k) => (
              <Input
                key={k}
                value={s.answers[k] ?? ""}
                placeholder={`${k + 1}.`}
                className="h-8 w-auto min-w-24 flex-1 font-serif"
                onChange={(e) => {
                  const answers = Array.from({ length: s.parts }, (_, n) => (n === k ? e.target.value : (s.answers[n] ?? "")));
                  set(q.sentences.map((x, j) => (j === i ? { ...x, answers: answers.every((a) => !a) ? [] : answers } : x)));
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </Section>
  );
}

