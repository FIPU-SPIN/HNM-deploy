import Sva4PonavljamPage from "@/legacy/pages/sva4ponavljam";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <Sva4PonavljamPage quizCta={<QuizCta lessonPath="/sva4ponavljam" />} />;
}
