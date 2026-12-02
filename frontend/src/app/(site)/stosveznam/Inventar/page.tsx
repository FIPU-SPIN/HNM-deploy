import InventarPage from "@/legacy/pages/stosveznam_Inventar";
import { QuizCta } from "@/legacy/quiz-cta";

export default function Page() {
  return <InventarPage quizCta={<QuizCta lessonPath="/stosveznam/Inventar" text="Nakon lekcije pokreni kviz i provjeri svoje znanje o naglasnome inventaru i znakovlju." />} />;
}
