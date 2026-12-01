import DistribucijskaPravilaPage from "@/legacy/pages/stosveznam_Distribucijska";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <DistribucijskaPravilaPage quizCta={<QuizCta lessonPath="/stosveznam/Distribucijska" text="Nakon lekcije pokreni kratki kviz i provjeri koliko dobro razumiješ distribucijska pravila." />} />;
}
