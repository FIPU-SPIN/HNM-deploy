import { z } from "zod";

/**
 * Quiz content model.
 *
 * A quiz is an ordered list of questions. Every question has a stable `id`
 * (answers are keyed by it) and a `type` that decides how it is rendered,
 * edited and scored. Text fields marked "rich" accept a tiny inline HTML
 * subset (<b>, <i>, <u>, <em>, <strong>, <br>) – see `sanitizeInline`.
 */

export const voiceSchema = z.object({
  label: z.string().trim().default(""),
  src: z.string().trim().min(1, "Odaberite zvučni zapis"),
});
export type Voice = z.infer<typeof voiceSchema>;

const base = {
  id: z.string().min(1),
  /** Optional heading shown above the prompt (rich). */
  title: z.string().default(""),
  /** Main question text (rich). */
  prompt: z.string().default(""),
  image: z.string().default(""),
  voices: z.array(voiceSchema).default([]),
  /** Shown after answering – the "lampica" hint of the original site (rich). */
  explanation: z.string().default(""),
};

export const introQuestion = z.object({
  ...base,
  type: z.literal("intro"),
  note: z.string().default(""),
});

export const singleQuestion = z.object({
  ...base,
  type: z.literal("single"),
  options: z.array(z.string().trim().min(1)).min(2, "Barem dvije opcije"),
  /** `null` = survey question, every answer is accepted. */
  correct: z.string().nullable().default(null),
});

export const multiQuestion = z.object({
  ...base,
  type: z.literal("multi"),
  options: z.array(z.string().trim().min(1)).min(2, "Barem dvije opcije"),
  /** Empty = survey question. */
  correct: z.array(z.string()).default([]),
});

export const listenQuestion = z.object({
  ...base,
  type: z.literal("listen"),
});

export const pairSchema = z.object({
  label: z.string().default(""),
  a: z.string().min(1, "Odaberite zapis A"),
  b: z.string().min(1, "Odaberite zapis B"),
  correct: z.enum(["a", "b"]),
});
export type Pair = z.infer<typeof pairSchema>;

export const pairsQuestion = z.object({
  ...base,
  type: z.literal("pairs"),
  pairs: z.array(pairSchema).min(1, "Barem jedan par"),
});

export const sentenceSchema = z.object({
  prompt: z.string().trim().min(1),
  /** Number of input fields shown to the learner. */
  parts: z.number().int().min(1).max(12),
  /** Optional expected answer, one string per part. Empty = self-check only. */
  answers: z.array(z.string()).default([]),
});
export type Sentence = z.infer<typeof sentenceSchema>;

export const textQuestion = z.object({
  ...base,
  type: z.literal("text"),
  sentences: z.array(sentenceSchema).min(1, "Barem jedna rečenica"),
});

export const questionSchema = z.discriminatedUnion("type", [
  introQuestion,
  singleQuestion,
  multiQuestion,
  listenQuestion,
  pairsQuestion,
  textQuestion,
]);

export type Question = z.infer<typeof questionSchema>;
export type QuestionType = Question["type"];
export type QuestionOf<T extends QuestionType> = Extract<Question, { type: T }>;

export const QUESTION_TYPES: { type: QuestionType; label: string; hint: string }[] = [
  { type: "intro", label: "Uvodni zaslon", hint: "Naslov, tekst i slika bez pitanja" },
  { type: "single", label: "Jedan odgovor", hint: "Odabir jedne opcije, opcionalno sa zvukom" },
  { type: "multi", label: "Više odgovora", hint: "Odabir više točnih opcija" },
  { type: "listen", label: "Slušanje", hint: "Zvučni zapisi bez odgovaranja" },
  { type: "pairs", label: "Zvučni parovi", hint: "U svakom paru odabrati točan zapis" },
  { type: "text", label: "Upis teksta", hint: "Rastavljanje rečenica / upis riječi" },
];

export const quizMetaSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Samo mala slova, brojke i crtice"),
  title: z.string().trim().min(2, "Naslov je obavezan").max(160),
  description: z.string().trim().max(1000).default(""),
  image: z.string().trim().default(""),
  lessonPath: z.string().trim().default(""),
  published: z.boolean().default(false),
  requiresLogin: z.boolean().default(true),
  instantFeedback: z.boolean().default(true),
});

export const quizInputSchema = quizMetaSchema.extend({
  questions: z.array(questionSchema),
});
export type QuizInput = z.infer<typeof quizInputSchema>;

/** Public shape sent to the player (no DB internals). */
export type PlayableQuiz = {
  id: string;
  slug: string;
  title: string;
  description: string;
  image: string | null;
  instantFeedback: boolean;
  questions: Question[];
};

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}

export function emptyQuestion(type: QuestionType): Question {
  const common = { id: newId(), title: "", prompt: "", image: "", voices: [], explanation: "" };
  switch (type) {
    case "intro":
      return { ...common, type, note: "" };
    case "single":
      return { ...common, type, options: ["", ""], correct: null };
    case "multi":
      return { ...common, type, options: ["", ""], correct: [] };
    case "listen":
      return { ...common, type };
    case "pairs":
      return { ...common, type, pairs: [{ label: "", a: "", b: "", correct: "a" }] };
    case "text":
      return { ...common, type, sentences: [{ prompt: "", parts: 2, answers: [] }] };
  }
}

/** Convert a question to another type, keeping what can be kept. */
export function convertQuestion(q: Question, type: QuestionType): Question {
  const next = emptyQuestion(type);
  const carried = {
    id: q.id,
    title: q.title,
    prompt: q.prompt,
    image: q.image,
    voices: q.voices,
    explanation: q.explanation,
  };
  const merged = { ...next, ...carried } as Question;
  if ((merged.type === "single" || merged.type === "multi") && "options" in q) {
    merged.options = [...q.options];
  }
  return merged;
}
