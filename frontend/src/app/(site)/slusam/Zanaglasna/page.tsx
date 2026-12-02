import ZanaglasnaPage from "@/legacy/pages/slusam_Zanaglasna";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <ZanaglasnaPage quizCta={<QuizCta lessonPath="/slusam/Zanaglasna" />} />;
}
