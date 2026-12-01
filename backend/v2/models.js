// v2 models used by the new Next.js frontend (admin-editable quizzes).
// The original `quizquestions` / `QuizResult` collections are left untouched.
const mongoose = require("mongoose");

const quizSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    image: { type: String, default: null },
    // Public page whose "Provjeri svoje znanje" box shows this quiz, e.g. "/stosveznam/Inventar".
    lessonPath: { type: String, default: null },
    published: { type: Boolean, default: false },
    requiresLogin: { type: Boolean, default: true },
    instantFeedback: { type: Boolean, default: true },
    position: { type: Number, default: 0 },
    // Ordered list of questions (intro | single | multi | listen | pairs | text). See v2/validate.js.
    questions: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, minimize: false }
);

const attemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    admin: { type: mongoose.Schema.Types.ObjectId, ref: "Admin", default: null },
    answers: { type: mongoose.Schema.Types.Mixed, default: {} },
    score: { type: Number, required: true },
    maxScore: { type: Number, required: true },
  },
  { timestamps: true, minimize: false }
);

const Quiz = mongoose.models.Quiz || mongoose.model("Quiz", quizSchema);
const QuizAttempt = mongoose.models.QuizAttempt || mongoose.model("QuizAttempt", attemptSchema);

module.exports = { Quiz, QuizAttempt };
