import type { Question } from "./schema";

export type Answer = string | string[] | Record<string, "a" | "b"> | string[][] | null;
export type Answers = Record<string, Answer>;

/** Normalises free-text input for lenient comparison. */
export function normalizeText(s: string) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,!?;:"'„“”()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the question has a defined correct answer and can earn a point. */
export function isScored(q: Question): boolean {
  switch (q.type) {
    case "single":
      return q.correct !== null && q.correct !== "";
    case "multi":
      return q.correct.length > 0;
    case "pairs":
      return q.pairs.length > 0;
    case "text":
      return q.sentences.length > 0 && q.sentences.every((s) => s.answers.some((a) => a.trim()));
    default:
      return false;
  }
}

/** Is the learner's answer complete enough to be checked? */
export function isAnswered(q: Question, a: Answer | undefined): boolean {
  switch (q.type) {
    case "intro":
    case "listen":
      return true;
    case "single":
      return typeof a === "string" && a.length > 0;
    case "multi":
      return Array.isArray(a) && a.length > 0;
    case "pairs":
      return !!a && typeof a === "object" && !Array.isArray(a) && Object.keys(a).length === q.pairs.length;
    case "text":
      return (
        Array.isArray(a) &&
        q.sentences.every((s, i) => {
          const row = (a as string[][])[i];
          return Array.isArray(row) && row.slice(0, s.parts).some((p) => p?.trim());
        })
      );
  }
}

export type SentenceResult = { correct: boolean; expected: string[] };

/** Returns `null` for unscored questions, otherwise whether the answer is correct. */
export function checkAnswer(q: Question, a: Answer | undefined): boolean | null {
  if (!isScored(q)) return null;
  switch (q.type) {
    case "single":
      return a === q.correct;
    case "multi": {
      if (!Array.isArray(a)) return false;
      const given = new Set(a as string[]);
      return given.size === q.correct.length && q.correct.every((c) => given.has(c));
    }
    case "pairs": {
      if (!a || typeof a !== "object" || Array.isArray(a)) return false;
      const map = a as Record<string, "a" | "b">;
      return q.pairs.every((p, i) => map[i] === p.correct);
    }
    case "text":
      return q.sentences.every((s, i) => checkSentence(s.answers, (a as string[][] | undefined)?.[i]));
    default:
      return null;
  }
}

export function checkSentence(expected: string[], given: string[] | undefined) {
  if (!given) return false;
  const exp = expected.map(normalizeText).filter(Boolean);
  const got = given.map((g) => normalizeText(g ?? "")).filter(Boolean);
  return exp.length === got.length && exp.every((e, i) => e === got[i]);
}

export function scoreQuiz(questions: Question[], answers: Answers) {
  let score = 0;
  let max = 0;
  for (const q of questions) {
    const r = checkAnswer(q, answers[q.id]);
    if (r === null) continue;
    max += 1;
    if (r) score += 1;
  }
  return { score, max };
}
