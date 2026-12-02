import type { Question } from "./schema";
import { isScored } from "./scoring";

export function countScoredQuestions(questions: Question[]) {
  return questions.filter(isScored).length;
}
