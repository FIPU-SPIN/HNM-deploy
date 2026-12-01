import GlagoliPage from "@/legacy/pages/glagoli";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <GlagoliPage quizCta={<QuizCta lessonPath="/glagoli" />} />;
}
