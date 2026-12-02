import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedQuizzes } from "@/server/quizzes";

export const metadata = { title: "Kvizovi" };

/** List of all published quizzes, built from the original "kviz-cta" box. */
export default async function QuizzesPage() {
  const [quizzes, user] = await Promise.all([getPublishedQuizzes(), getCurrentUser()]);
  return (
    <main className="bodydruga">
      <div className="naslovna">
        <div className="content-container">
          <h1 className="glavni-naslov">Kvizovi</h1>
        </div>
      </div>
      {quizzes.map((q) => (
        <div key={q.id} className="kviz-cta">
          <h3>🧠 {q.title}</h3>
          {q.description && <p>{q.description}</p>}
          {q.requiresLogin && !user ? (
            <button className="start-quiz-btn disabled" disabled>
              Pokreni kviz
            </button>
          ) : (
            <Link href={`/kviz/${q.slug}`} className="start-quiz-btn">
              Pokreni kviz
            </Link>
          )}
        </div>
      ))}
      {quizzes.some((q) => q.requiresLogin) && !user && (
        <div className="kviz-cta">
          <i>Napomena: za pristup kvizu potrebno je biti prijavljen u svoj korisnički račun.</i>
        </div>
      )}
    </main>
  );
}
