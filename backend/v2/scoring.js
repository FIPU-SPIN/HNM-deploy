// Server-side scoring, mirrors src/lib/quiz/scoring.ts in the Next.js app.

function normalizeText(s) {
  return String(s ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.,!?;:"'„“”()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isScored(q) {
  switch (q.type) {
    case "single":
      return q.correct !== null && q.correct !== undefined && q.correct !== "";
    case "multi":
      return Array.isArray(q.correct) && q.correct.length > 0;
    case "pairs":
      return Array.isArray(q.pairs) && q.pairs.length > 0;
    case "text":
      return (
        Array.isArray(q.sentences) &&
        q.sentences.length > 0 &&
        q.sentences.every((s) => Array.isArray(s.answers) && s.answers.some((a) => String(a).trim()))
      );
    default:
      return false;
  }
}

function checkSentence(expected, given) {
  if (!Array.isArray(given)) return false;
  const exp = expected.map(normalizeText).filter(Boolean);
  const got = given.map(normalizeText).filter(Boolean);
  return exp.length === got.length && exp.every((e, i) => e === got[i]);
}

function checkAnswer(q, a) {
  if (!isScored(q)) return null;
  switch (q.type) {
    case "single":
      return a === q.correct;
    case "multi": {
      if (!Array.isArray(a)) return false;
      const given = new Set(a);
      return given.size === q.correct.length && q.correct.every((c) => given.has(c));
    }
    case "pairs":
      if (!a || typeof a !== "object" || Array.isArray(a)) return false;
      return q.pairs.every((p, i) => a[i] === p.correct);
    case "text":
      return q.sentences.every((s, i) => checkSentence(s.answers, Array.isArray(a) ? a[i] : undefined));
    default:
      return null;
  }
}

function scoreQuiz(questions, answers) {
  let score = 0;
  let max = 0;
  for (const q of questions) {
    const r = checkAnswer(q, answers?.[q.id]);
    if (r === null) continue;
    max += 1;
    if (r) score += 1;
  }
  return { score, max };
}

module.exports = { isScored, checkAnswer, scoreQuiz };
