import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getQuizzesForLesson } from "@/server/quizzes";

/**
 * "Provjeri svoje znanje" box from the original site, filled with every
 * published quiz an administrator attached to this lesson page.
 */
export async function QuizCta({ lessonPath, text }: { lessonPath: string; text?: string }) {
  let quizzes: Awaited<ReturnType<typeof getQuizzesForLesson>>;
  try {
    quizzes = await getQuizzesForLesson(lessonPath);
  } catch (err) {
    // The lesson page must still render when the quiz backend is down.
    console.error("[QuizCta]", err);
    return null;
  }
  const user = await getCurrentUser();
  if (!quizzes.length) return null;
  const needsLogin = quizzes.some((q) => q.requiresLogin);
  return (
    <div className="kviz-cta">
      <h3>🧠 Provjeri svoje znanje</h3>
      <p>{text || (quizzes.length === 1 && quizzes[0].description) || "Pokreni kviz i provjeri svoje znanje."}</p>
      {quizzes.map((q) => {
        const label = quizzes.length > 1 ? q.title : "Pokreni kviz";
        return q.requiresLogin && !user ? (
          <button key={q.id} className="start-quiz-btn disabled" disabled>
            {label}
          </button>
        ) : (
          <Link key={q.id} href={`/kviz/${q.slug}`} className="start-quiz-btn">
            {label}
          </Link>
        );
      })}
      {needsLogin && !user && (
        <>
          <br />
          <br />
          <i>Napomena: za pristup kvizu potrebno je biti prijavljen u svoj korisnički račun.</i>
        </>
      )}
    </div>
  );
}
