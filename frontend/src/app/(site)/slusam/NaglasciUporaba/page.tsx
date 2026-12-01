import NaglasciUporabaPage from "@/legacy/pages/slusam_NaglasciUporaba";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <NaglasciUporabaPage quizCta={<QuizCta lessonPath="/slusam/NaglasciUporaba" />} />;
}
