import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { LegacyQuizPlayer } from "@/legacy/quiz-player";
import { getCurrentUser } from "@/lib/auth";
import { getQuizBySlug } from "@/server/quizzes";

export async function generateMetadata({ params }: PageProps<"/kviz/[slug]">): Promise<Metadata> {
  const quiz = await getQuizBySlug((await params).slug);
  return { title: quiz ? `Kviz: ${quiz.title}` : "Kviz" };
}

export default async function QuizPage({ params }: PageProps<"/kviz/[slug]">) {
  const { slug } = await params;
  const quiz = await getQuizBySlug(slug);
  const user = await getCurrentUser();
  if (!quiz || (!quiz.published && user?.role !== "admin")) notFound();
  if (quiz.requiresLogin && !user) redirect(`/login?next=/kviz/${slug}`);

  return (
    <LegacyQuizPlayer
      preview={!quiz.published}
      returnUrl={quiz.lessonPath || "/stosveznam"}
      userName={user?.name}
      quiz={{
        id: quiz.id,
        slug: quiz.slug,
        title: quiz.title,
        description: quiz.description,
        image: quiz.image,
        instantFeedback: quiz.instantFeedback,
        questions: quiz.questions,
      }}
    />
  );
}
