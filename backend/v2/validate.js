// Structural validation of a quiz payload coming from the admin editor.
// The Next.js app validates with zod first; this guards the API itself.

const TYPES = ["intro", "single", "multi", "listen", "pairs", "text"];
const str = (v) => typeof v === "string";

function validateQuiz(input) {
  const errors = [];
  if (!input || typeof input !== "object") return ["Neispravan kviz."];
  if (!str(input.slug) || !/^[a-z0-9-]{2,60}$/.test(input.slug)) errors.push("slug: samo mala slova, brojke i crtice");
  if (!str(input.title) || input.title.trim().length < 2) errors.push("title: naslov je obavezan");
  if (input.lessonPath && !str(input.lessonPath)) errors.push("lessonPath: neispravna stranica");
  if (!Array.isArray(input.questions)) errors.push("questions: mora biti popis");
  const ids = new Set();
  (input.questions || []).forEach((q, i) => {
    const at = `questions.${i}`;
    if (!q || typeof q !== "object") return errors.push(`${at}: neispravno pitanje`);
    if (!str(q.id) || !q.id) errors.push(`${at}.id: obavezan`);
    else if (ids.has(q.id)) errors.push(`${at}.id: ponavlja se`);
    ids.add(q.id);
    if (!TYPES.includes(q.type)) errors.push(`${at}.type: nepoznata vrsta`);
    if (q.voices && !Array.isArray(q.voices)) errors.push(`${at}.voices: mora biti popis`);
    if (q.type === "single" || q.type === "multi") {
      if (!Array.isArray(q.options) || q.options.length < 2) errors.push(`${at}.options: barem dvije opcije`);
      else if (new Set(q.options).size !== q.options.length) errors.push(`${at}.options: opcije se ponavljaju`);
      const keys = q.type === "single" ? (q.correct ? [q.correct] : []) : Array.isArray(q.correct) ? q.correct : null;
      if (keys === null) errors.push(`${at}.correct: mora biti popis`);
      else if (keys.some((k) => !(q.options || []).includes(k))) errors.push(`${at}.correct: nije među opcijama`);
    }
    if (q.type === "pairs" && (!Array.isArray(q.pairs) || !q.pairs.length)) errors.push(`${at}.pairs: barem jedan par`);
    if (q.type === "text" && (!Array.isArray(q.sentences) || !q.sentences.length)) errors.push(`${at}.sentences: barem jedna rečenica`);
  });
  return errors;
}

/** Picks only the fields the API stores. */
function pickQuiz(input) {
  return {
    slug: input.slug,
    title: input.title.trim(),
    description: str(input.description) ? input.description : "",
    image: input.image || null,
    lessonPath: input.lessonPath || null,
    published: !!input.published,
    requiresLogin: input.requiresLogin !== false,
    instantFeedback: input.instantFeedback !== false,
    questions: input.questions,
  };
}

module.exports = { validateQuiz, pickQuiz };
