import SlusamPage from "@/legacy/pages/slusam";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <SlusamPage quizCta={<QuizCta lessonPath="/slusam" />} />;
}
