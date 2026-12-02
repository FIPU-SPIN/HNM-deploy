import MjestoTonTrajanjePage from "@/legacy/pages/slusam_MjestoTonTrajanje";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <MjestoTonTrajanjePage quizCta={<QuizCta lessonPath="/slusam/MjestoTonTrajanje" />} />;
}
