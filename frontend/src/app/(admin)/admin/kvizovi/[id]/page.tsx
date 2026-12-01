import { notFound } from "next/navigation";
import { QuizEditor } from "@/components/admin/editor/quiz-editor";
import { backend } from "@/server/data";

export const metadata = { title: "Uređivanje kviza" };

export default async function EditQuizPage({ params }: PageProps<"/admin/kvizovi/[id]">) {
  const q = await (await backend()).getQuiz((await params).id);
  if (!q) notFound();
  return (
    <QuizEditor
      id={q.id}
      initial={{
        slug: q.slug,
        title: q.title,
        description: q.description,
        image: q.image ?? "",
        lessonPath: q.lessonPath ?? "",
        published: q.published,
        requiresLogin: q.requiresLogin,
        instantFeedback: q.instantFeedback,
        questions: q.questions,
      }}
    />
  );
}
