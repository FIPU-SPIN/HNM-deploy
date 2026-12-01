"use server";

import { z } from "zod";
import type { Answers } from "@/lib/quiz/scoring";
import { backend } from "./data";

const answersSchema = z.record(z.string(), z.unknown());

/** Stores an attempt; the backend scores it and checks login requirements. */
export async function submitAttemptAction(quizId: string, rawAnswers: Answers) {
  const parsed = answersSchema.safeParse(rawAnswers);
  if (!parsed.success || typeof quizId !== "string") return { error: "Neispravni podaci." };
  const res = await (await backend()).submitAttempt(quizId, parsed.data as Answers);
  return res.ok ? { score: res.score, max: res.max } : { error: res.error };
}
