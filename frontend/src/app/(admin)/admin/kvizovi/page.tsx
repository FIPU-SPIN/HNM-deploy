import { AdminPageTitle } from "@/components/admin/page-title";
import { QuizTable } from "@/components/admin/quiz-table";
import { ImportQuizButton } from "@/components/admin/import-quiz-button";
import { NewQuizDialog } from "@/components/admin/new-quiz-dialog";
import { quizPageTitle } from "@/lib/nav";
import { countScoredQuestions } from "@/lib/quiz/stats";
import { backend } from "@/server/data";

export const metadata = { title: "Kvizovi" };

export default async function AdminQuizzesPage() {
  const quizzes = await (await backend()).listQuizzes();
  const rows = quizzes.map((q) => ({
    id: q.id,
    slug: q.slug,
    title: q.title,
    published: q.published,
    requiresLogin: q.requiresLogin,
    lesson: quizPageTitle(q.lessonPath),
    steps: q.questions.length,
    scored: countScoredQuestions(q.questions),
    attempts: q.attempts,
    avg: q.avg,
    updatedAt: q.updatedAt,
  }));
  return (
    <>
      <AdminPageTitle
        title="Kvizovi"
        description="Stvarajte, uređujte, objavljujte i razvrstavajte kvizove. Kviz se prikazuje na dnu stranice koju mu odaberete."
        actions={
          <>
            <ImportQuizButton />
            <NewQuizDialog />
          </>
        }
      />
      <div className="p-6">
        <QuizTable rows={rows} />
      </div>
    </>
  );
}
