import NaglasciUParadigmiPage from "@/legacy/pages/stosveznam_NaglasciUParadigmi";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <NaglasciUParadigmiPage quizCta={<QuizCta lessonPath="/stosveznam/NaglasciUParadigmi" text="Nakon lekcije pokreni kratki kviz i provjeri koliko dobro razumiješ naglasne sustave." />} />;
}
