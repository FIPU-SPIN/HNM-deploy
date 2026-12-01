import GovornaRijecPage from "@/legacy/pages/stosveznam_GovornaRijec";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <GovornaRijecPage quizCta={<QuizCta lessonPath="/stosveznam/GovornaRijec" text="Nakon lekcije pokreni kratki kviz i provjeri koliko dobro razumiješ naglasne sustave." />} />;
}
