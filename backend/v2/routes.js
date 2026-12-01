// /api/v2 – API used by the new Next.js frontend.
//
// Public:   GET  /quizzes?lessonPath=…        published quizzes (optionally for one page)
//           GET  /quizzes/:slug                one quiz (unpublished only for admins)
//           POST /quizzes/:id/attempts         submit answers, scored on the server
// Auth:     POST /auth/login | /auth/register, GET /auth/me
// Admin:    /admin/* (admin JWT, see middleware/isAdmin.js)
const express = require("express");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User, Admin } = require("../mongoose-models");
const isAdmin = require("../middleware/isAdmin");
const { Quiz, QuizAttempt } = require("./models");
const { scoreQuiz } = require("./scoring");
const { validateQuiz, pickQuiz } = require("./validate");

const router = express.Router();
const isId = (v) => mongoose.isValidObjectId(v);
const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error("[api/v2]", err);
  res.status(500).json({ error: "Greška na poslužitelju." });
});

/* ------------------------------------------------------------------ helpers */

function quizJson(q) {
  return {
    id: String(q._id),
    slug: q.slug,
    title: q.title,
    description: q.description || "",
    image: q.image || null,
    lessonPath: q.lessonPath || null,
    published: !!q.published,
    requiresLogin: q.requiresLogin !== false,
    instantFeedback: q.instantFeedback !== false,
    position: q.position || 0,
    questions: q.questions || [],
    createdAt: q.createdAt,
    updatedAt: q.updatedAt,
  };
}

function sign(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "14d" });
}

/** Resolves the bearer token (user or admin) to a profile, or null. */
async function identify(req) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return null;
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
  if (!isId(decoded.id)) return null;
  if (decoded.tip === "admin") {
    const a = await Admin.findById(decoded.id).lean();
    return a && { id: String(a._id), name: a.username, email: a.email, role: "admin", kind: "admin" };
  }
  const u = await User.findById(decoded.id).lean();
  return u && { id: String(u._id), name: u.name, email: u.email, role: "user", kind: "user" };
}

async function uniqueSlug(base, exceptId) {
  let slug = base;
  for (let i = 2; await Quiz.exists(exceptId ? { slug, _id: { $ne: exceptId } } : { slug }); i++) slug = `${base}-${i}`;
  return slug;
}

async function nextPosition() {
  const last = await Quiz.findOne().sort({ position: -1 }).select("position").lean();
  return last ? last.position + 1 : 0;
}

/* --------------------------------------------------------------------- auth */

// One login for both collections: admins may sign in with e-mail or username.
router.post("/auth/login", wrap(async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  const password = String(req.body.password || "");
  if (!email || !password) return res.status(400).json({ error: "Upišite e-adresu i lozinku." });

  const admin = await Admin.findOne({ $or: [{ email }, { username: String(req.body.email || "").trim() }] });
  if (admin && (await bcrypt.compare(password, admin.password))) {
    return res.json({
      token: sign({ id: admin._id, tip: "admin", role: admin.role }),
      user: { id: String(admin._id), name: admin.username, email: admin.email, role: "admin", kind: "admin" },
    });
  }
  const user = await User.findOne({ email });
  if (user && (await bcrypt.compare(password, user.password))) {
    return res.json({
      token: sign({ id: user._id }),
      user: { id: String(user._id), name: user.name, email: user.email, role: "user", kind: "user" },
    });
  }
  res.status(401).json({ error: "Pogrešna e-adresa ili lozinka." });
}));

router.post("/auth/register", wrap(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").toLowerCase().trim();
  const password = String(req.body.password || "");
  if (name.length < 2 || !email.includes("@") || password.length < 8) {
    return res.status(400).json({ error: "Ime, ispravna e-adresa i lozinka od barem 8 znakova su obavezni." });
  }
  if (await User.exists({ email })) return res.status(409).json({ error: "Račun s tom e-adresom već postoji." });
  const user = await new User({ name, email, password }).save(); // hashed by the pre-save hook
  res.status(201).json({
    token: sign({ id: user._id }),
    user: { id: String(user._id), name: user.name, email: user.email, role: "user", kind: "user" },
  });
}));

router.get("/auth/me", wrap(async (req, res) => {
  const me = await identify(req);
  if (!me) return res.status(401).json({ error: "Niste prijavljeni." });
  res.json(me);
}));

/* ------------------------------------------------------------------- public */

router.get("/quizzes", wrap(async (req, res) => {
  const filter = { published: true };
  if (typeof req.query.lessonPath === "string") filter.lessonPath = req.query.lessonPath;
  const list = await Quiz.find(filter).sort({ position: 1, createdAt: 1 }).lean();
  res.json(list.map(quizJson));
}));

router.get("/quizzes/:slug", wrap(async (req, res) => {
  const q = await Quiz.findOne({ slug: req.params.slug }).lean();
  if (!q) return res.status(404).json({ error: "Kviz ne postoji." });
  if (!q.published) {
    const me = await identify(req);
    if (me?.role !== "admin") return res.status(404).json({ error: "Kviz ne postoji." });
  }
  res.json(quizJson(q));
}));

router.post("/quizzes/:id/attempts", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Kviz ne postoji." });
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz || !quiz.published) return res.status(404).json({ error: "Kviz nije dostupan." });
  const me = await identify(req);
  if (quiz.requiresLogin && !me) return res.status(401).json({ error: "Za spremanje rezultata potrebna je prijava." });

  const ids = new Set((quiz.questions || []).map((q) => q.id));
  const raw = req.body?.answers && typeof req.body.answers === "object" ? req.body.answers : {};
  const answers = Object.fromEntries(Object.entries(raw).filter(([k]) => ids.has(k)));
  const { score, max } = scoreQuiz(quiz.questions || [], answers);
  await QuizAttempt.create({
    quiz: quiz._id,
    user: me?.kind === "user" ? me.id : null,
    admin: me?.kind === "admin" ? me.id : null,
    answers,
    score,
    maxScore: max,
  });
  res.status(201).json({ score, max });
}));

/* -------------------------------------------------------------------- admin */

const admin = express.Router();
admin.use(isAdmin);

admin.get("/stats", wrap(async (_req, res) => {
  const [quizzes, published, attempts, users] = await Promise.all([
    Quiz.countDocuments(),
    Quiz.countDocuments({ published: true }),
    QuizAttempt.countDocuments(),
    User.countDocuments(),
  ]);
  res.json({ quizzes, published, attempts, users });
}));

admin.get("/quizzes", wrap(async (_req, res) => {
  const [list, stats] = await Promise.all([
    Quiz.find().sort({ position: 1, createdAt: 1 }).lean(),
    QuizAttempt.aggregate([
      {
        $group: {
          _id: "$quiz",
          n: { $sum: 1 },
          avg: { $avg: { $cond: [{ $gt: ["$maxScore", 0] }, { $multiply: [100, { $divide: ["$score", "$maxScore"] }] }, null] } },
        },
      },
    ]),
  ]);
  const byQuiz = new Map(stats.map((s) => [String(s._id), s]));
  res.json(list.map((q) => ({ ...quizJson(q), attempts: byQuiz.get(String(q._id))?.n || 0, avg: byQuiz.get(String(q._id))?.avg ?? null })));
}));

admin.get("/quizzes/:id", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Kviz ne postoji." });
  const q = await Quiz.findById(req.params.id).lean();
  if (!q) return res.status(404).json({ error: "Kviz ne postoji." });
  res.json(quizJson(q));
}));

admin.post("/quizzes", wrap(async (req, res) => {
  const input = req.body || {};
  const errors = validateQuiz(input);
  if (errors.length) return res.status(400).json({ error: "Neispravan kviz.", issues: errors });
  const data = pickQuiz(input);
  data.slug = await uniqueSlug(data.slug);
  if (input.keepPublished !== true) data.published = false;
  const q = await Quiz.create({ ...data, position: await nextPosition() });
  res.status(201).json(quizJson(q.toObject()));
}));

admin.put("/quizzes/:id", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Kviz ne postoji." });
  const errors = validateQuiz(req.body);
  if (errors.length) return res.status(400).json({ error: "Kviz sadrži greške.", issues: errors });
  const data = pickQuiz(req.body);
  if (await Quiz.exists({ slug: data.slug, _id: { $ne: req.params.id } })) {
    return res.status(409).json({ error: `Adresa „${data.slug}” već je zauzeta.` });
  }
  const q = await Quiz.findByIdAndUpdate(req.params.id, data, { new: true }).lean();
  if (!q) return res.status(404).json({ error: "Kviz ne postoji." });
  res.json(quizJson(q));
}));

admin.patch("/quizzes/:id/published", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Kviz ne postoji." });
  await Quiz.updateOne({ _id: req.params.id }, { published: !!req.body.published });
  res.json({ ok: true });
}));

admin.post("/quizzes/:id/duplicate", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Kviz ne postoji." });
  const q = await Quiz.findById(req.params.id).lean();
  if (!q) return res.status(404).json({ error: "Kviz ne postoji." });
  const copy = await Quiz.create({
    ...pickQuiz(q),
    slug: await uniqueSlug(`${q.slug}-kopija`),
    title: `${q.title} (kopija)`,
    published: false,
    position: await nextPosition(),
  });
  res.status(201).json(quizJson(copy.toObject()));
}));

admin.delete("/quizzes/:id", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Kviz ne postoji." });
  await Promise.all([Quiz.deleteOne({ _id: req.params.id }), QuizAttempt.deleteMany({ quiz: req.params.id })]);
  res.json({ ok: true });
}));

admin.post("/quizzes/:id/move", wrap(async (req, res) => {
  const dir = req.body.direction === -1 ? -1 : 1;
  const all = await Quiz.find().sort({ position: 1, createdAt: 1 }).select("_id").lean();
  const i = all.findIndex((q) => String(q._id) === req.params.id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return res.json({ ok: true });
  [all[i], all[j]] = [all[j], all[i]];
  await Quiz.bulkWrite(all.map((q, pos) => ({ updateOne: { filter: { _id: q._id }, update: { position: pos } } })));
  res.json({ ok: true });
}));

admin.get("/attempts", wrap(async (req, res) => {
  const filter = isId(req.query.quiz) ? { quiz: req.query.quiz } : {};
  const limit = Math.min(Number(req.query.limit) || 500, 1000);
  const rows = await QuizAttempt.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("quiz", "title slug")
    .populate("user", "name email")
    .populate("admin", "username email")
    .lean();
  res.json(
    rows
      .filter((r) => r.quiz)
      .map((r) => ({
        id: String(r._id),
        quizId: String(r.quiz._id),
        quiz: r.quiz.title,
        slug: r.quiz.slug,
        score: r.score,
        max: r.maxScore,
        at: r.createdAt,
        user: r.user?.name ?? r.admin?.username ?? null,
        email: r.user?.email ?? r.admin?.email ?? null,
      }))
  );
}));

admin.delete("/attempts/:id", wrap(async (req, res) => {
  if (isId(req.params.id)) await QuizAttempt.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
}));

// Users and admins live in separate collections; they are merged into one list here.
admin.get("/users", wrap(async (_req, res) => {
  const [users, admins, counts] = await Promise.all([
    User.find({}, "-password").sort({ createdAt: 1 }).lean(),
    Admin.find({}, "-password").sort({ createdAt: 1 }).lean(),
    QuizAttempt.aggregate([{ $match: { user: { $ne: null } } }, { $group: { _id: "$user", n: { $sum: 1 } } }]),
  ]);
  const attempts = new Map(counts.map((c) => [String(c._id), c.n]));
  const adminByEmail = new Map(admins.map((a) => [a.email, a]));
  const rows = users.map((u) => {
    const a = adminByEmail.get(u.email);
    return {
      id: String(u._id),
      kind: "user",
      adminId: a ? String(a._id) : null,
      name: u.name,
      email: u.email,
      role: a ? "admin" : "user",
      createdAt: u.createdAt,
      attempts: attempts.get(String(u._id)) || 0,
    };
  });
  const userEmails = new Set(users.map((u) => u.email));
  for (const a of admins) {
    if (userEmails.has(a.email)) continue;
    rows.push({ id: String(a._id), kind: "admin", adminId: String(a._id), name: a.username, email: a.email, role: "admin", createdAt: a.createdAt, attempts: 0 });
  }
  res.json(rows);
}));

// Promote a user: create an Admin with the same e-mail and password hash.
admin.post("/users/:id/promote", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Korisnik ne postoji." });
  const u = await User.findById(req.params.id).lean();
  if (!u) return res.status(404).json({ error: "Korisnik ne postoji." });
  if (await Admin.exists({ email: u.email })) return res.json({ ok: true });
  let username = u.email;
  for (let i = 2; await Admin.exists({ username }); i++) username = `${u.email}-${i}`;
  await Admin.collection.insertOne({ username, email: u.email, password: u.password, role: "admin", createdAt: new Date(), updatedAt: new Date() });
  res.json({ ok: true });
}));

admin.delete("/admins/:id", wrap(async (req, res) => {
  if (req.params.id === String(req.adminId)) return res.status(400).json({ error: "Ne možete sebi ukloniti administratorska prava." });
  if (!isId(req.params.id)) return res.status(404).json({ error: "Administrator ne postoji." });
  if ((await Admin.countDocuments()) <= 1) return res.status(400).json({ error: "Mora ostati barem jedan administrator." });
  await Admin.deleteOne({ _id: req.params.id });
  res.json({ ok: true });
}));

admin.delete("/users/:id", wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: "Korisnik ne postoji." });
  await User.deleteOne({ _id: req.params.id });
  await QuizAttempt.updateMany({ user: req.params.id }, { user: null });
  res.json({ ok: true });
}));

// Audio clips served statically from backend/public/audio (used by the admin media picker).
admin.get("/media", wrap(async (_req, res) => {
  const dir = path.join(__dirname, "..", "public", "audio");
  const names = await fs.promises.readdir(dir).catch(() => []);
  const audio = names.filter((n) => /\.(wav|mp3|m4a|ogg|webm)$/i.test(n));
  const files = await Promise.all(audio.map(async (name) => ({ name, size: (await fs.promises.stat(path.join(dir, name))).size })));
  res.json(files.sort((a, b) => a.name.localeCompare(b.name, "hr", { numeric: true })));
}));

router.use("/admin", admin);

module.exports = router;
