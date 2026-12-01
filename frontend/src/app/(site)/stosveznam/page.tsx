import StoSveZnamPage from "@/legacy/pages/stosveznam";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <StoSveZnamPage quizCta={<QuizCta lessonPath="/stosveznam" text="Pokreni kratki kviz i odredi kojemu naglasnome sustavu pripada tvoj govor." />} />;
}
