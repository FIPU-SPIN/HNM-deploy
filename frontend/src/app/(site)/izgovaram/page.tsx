import IzgovaramPage from "@/legacy/pages/izgovaram";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <IzgovaramPage quizCta={<QuizCta lessonPath="/izgovaram" />} />;
}
