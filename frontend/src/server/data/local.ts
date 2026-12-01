import "server-only";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { scoreQuiz, type Answers } from "@/lib/quiz/scoring";
import type { AdminQuizRow, AttemptRow, Backend, QuizRecord, SessionUser, UserRow } from "./types";

const MAX_AGE = 60 * 60 * 24 * 14;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set (min 32 chars) in production");
    return new TextEncoder().encode("dev-only-insecure-secret-change-me-please!!");
  }
  return new TextEncoder().encode(s);
}

const sign = (userId: number) =>
  new SignJWT({ sub: String(userId) }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());

const num = (id: string) => {
  const n = Number(id);
  return Number.isInteger(n) ? n : -1;
};

type QuizRow = typeof schema.quizzes.$inferSelect;
const toRecord = (q: QuizRow): QuizRecord => ({
  id: String(q.id),
  slug: q.slug,
  title: q.title,
  description: q.description,
  image: q.image,
  lessonPath: q.lessonPath,
  published: q.published,
  requiresLogin: q.requiresLogin,
  instantFeedback: q.instantFeedback,
  position: q.position,
  questions: q.questions,
  updatedAt: q.updatedAt.getTime(),
});

function uniqueSlug(base: string, exceptId?: number) {
  let slug = base;
  const taken = (s: string) =>
    db
      .select({ id: schema.quizzes.id })
      .from(schema.quizzes)
      .where(exceptId ? and(eq(schema.quizzes.slug, s), ne(schema.quizzes.id, exceptId)) : eq(schema.quizzes.slug, s))
      .get();
  for (let i = 2; taken(slug); i++) slug = `${base}-${i}`;
  return slug;
}

const nextPosition = () => (db.select({ m: sql<number>`coalesce(max(${schema.quizzes.position}), -1)` }).from(schema.quizzes).get()?.m ?? -1) + 1;

const count = (t: typeof schema.users | typeof schema.quizzes | typeof schema.attempts) =>
  db.select({ n: sql<number>`count(*)` }).from(t).get()?.n ?? 0;

export const localBackend: Backend = {
  name: "local",

  async login(email, password) {
    const user = db.select().from(schema.users).where(eq(schema.users.email, email.toLowerCase().trim())).get();
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { ok: false, error: "Pogrešna e-adresa ili lozinka." };
    return { ok: true, token: await sign(user.id) };
  },

  async register(name, email, password) {
    const e = email.toLowerCase().trim();
    if (db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, e)).get()) {
      return { ok: false, error: "Račun s tom e-adresom već postoji." };
    }
    const created = db
      .insert(schema.users)
      .values({ name, email: e, passwordHash: await bcrypt.hash(password, 12) })
      .returning({ id: schema.users.id })
      .get();
    return { ok: true, token: await sign(created.id) };
  },

  async me(token) {
    try {
      const { payload } = await jwtVerify(token, secret());
      const user = db.select().from(schema.users).where(eq(schema.users.id, Number(payload.sub))).get();
      return user ? ({ id: String(user.id), email: user.email, name: user.name, role: user.role } satisfies SessionUser) : null;
    } catch {
      return null;
    }
  },

  async listPublished(lessonPath) {
    const where = lessonPath === undefined ? eq(schema.quizzes.published, true) : and(eq(schema.quizzes.published, true), eq(schema.quizzes.lessonPath, lessonPath));
    return db.select().from(schema.quizzes).where(where).orderBy(asc(schema.quizzes.position), asc(schema.quizzes.id)).all().map(toRecord);
  },

  async getQuizBySlug(slug) {
    const q = db.select().from(schema.quizzes).where(eq(schema.quizzes.slug, slug)).get();
    return q ? toRecord(q) : null;
  },

  async submitAttempt(quizId, answers: Answers) {
    // auth is checked by the caller (quiz-actions) for this driver
    const { getCurrentUser } = await import("@/lib/auth");
    const quiz = db.select().from(schema.quizzes).where(eq(schema.quizzes.id, num(quizId))).get();
    if (!quiz || !quiz.published) return { ok: false, error: "Kviz nije dostupan." };
    const user = await getCurrentUser();
    if (quiz.requiresLogin && !user) return { ok: false, error: "Za spremanje rezultata potrebna je prijava." };
    const ids = new Set(quiz.questions.map((q) => q.id));
    const clean = Object.fromEntries(Object.entries(answers).filter(([k]) => ids.has(k))) as Answers;
    const { score, max } = scoreQuiz(quiz.questions, clean);
    db.insert(schema.attempts).values({ quizId: quiz.id, userId: user ? num(user.id) : null, answers: clean, score, maxScore: max }).run();
    return { ok: true, score, max };
  },

  async stats() {
    return {
      quizzes: count(schema.quizzes),
      published: db.select({ n: sql<number>`count(*)` }).from(schema.quizzes).where(eq(schema.quizzes.published, true)).get()?.n ?? 0,
      attempts: count(schema.attempts),
      users: count(schema.users),
    };
  },

  async listQuizzes() {
    const quizzes = db.select().from(schema.quizzes).orderBy(asc(schema.quizzes.position), asc(schema.quizzes.id)).all();
    const stats = db
      .select({
        quizId: schema.attempts.quizId,
        n: sql<number>`count(*)`,
        avg: sql<number | null>`avg(case when ${schema.attempts.maxScore} > 0 then 100.0 * ${schema.attempts.score} / ${schema.attempts.maxScore} end)`,
      })
      .from(schema.attempts)
      .groupBy(schema.attempts.quizId)
      .all();
    const by = new Map(stats.map((s) => [s.quizId, s]));
    return quizzes.map((q): AdminQuizRow => ({ ...toRecord(q), attempts: by.get(q.id)?.n ?? 0, avg: by.get(q.id)?.avg ?? null }));
  },

  async getQuiz(id) {
    const q = db.select().from(schema.quizzes).where(eq(schema.quizzes.id, num(id))).get();
    return q ? toRecord(q) : null;
  },

  async createQuiz(input) {
    const created = db
      .insert(schema.quizzes)
      .values({ ...input, slug: uniqueSlug(input.slug), image: input.image || null, lessonPath: input.lessonPath || null, position: nextPosition() })
      .returning({ id: schema.quizzes.id })
      .get();
    return { ok: true, id: String(created.id) };
  },

  async saveQuiz(id, input) {
    const clash = db
      .select({ id: schema.quizzes.id })
      .from(schema.quizzes)
      .where(and(eq(schema.quizzes.slug, input.slug), ne(schema.quizzes.id, num(id))))
      .get();
    if (clash) return { ok: false, error: `Adresa „${input.slug}” već je zauzeta.` };
    const res = db
      .update(schema.quizzes)
      .set({ ...input, image: input.image || null, lessonPath: input.lessonPath || null, updatedAt: new Date() })
      .where(eq(schema.quizzes.id, num(id)))
      .run();
    return res.changes ? { ok: true } : { ok: false, error: "Kviz ne postoji." };
  },

  async setPublished(id, published) {
    db.update(schema.quizzes).set({ published, updatedAt: new Date() }).where(eq(schema.quizzes.id, num(id))).run();
  },

  async duplicateQuiz(id) {
    const q = db.select().from(schema.quizzes).where(eq(schema.quizzes.id, num(id))).get();
    if (!q) return;
    db.insert(schema.quizzes)
      .values({
        slug: uniqueSlug(`${q.slug}-kopija`),
        title: `${q.title} (kopija)`,
        description: q.description,
        image: q.image,
        lessonPath: q.lessonPath,
        published: false,
        requiresLogin: q.requiresLogin,
        instantFeedback: q.instantFeedback,
        position: nextPosition(),
        questions: q.questions,
      })
      .run();
  },

  async deleteQuiz(id) {
    db.delete(schema.quizzes).where(eq(schema.quizzes.id, num(id))).run();
  },

  async moveQuiz(id, direction) {
    const all = db.select({ id: schema.quizzes.id }).from(schema.quizzes).orderBy(asc(schema.quizzes.position), asc(schema.quizzes.id)).all();
    const i = all.findIndex((q) => q.id === num(id));
    const j = i + direction;
    if (i < 0 || j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    db.transaction((tx) => all.forEach((q, pos) => tx.update(schema.quizzes).set({ position: pos }).where(eq(schema.quizzes.id, q.id)).run()));
  },

  async listAttempts(quizId, limit = 500) {
    const base = db
      .select({
        id: schema.attempts.id,
        quizId: schema.attempts.quizId,
        score: schema.attempts.score,
        max: schema.attempts.maxScore,
        at: schema.attempts.createdAt,
        quiz: schema.quizzes.title,
        slug: schema.quizzes.slug,
        user: schema.users.name,
        email: schema.users.email,
      })
      .from(schema.attempts)
      .innerJoin(schema.quizzes, eq(schema.quizzes.id, schema.attempts.quizId))
      .leftJoin(schema.users, eq(schema.users.id, schema.attempts.userId));
    const rows = (quizId ? base.where(eq(schema.attempts.quizId, num(quizId))) : base).orderBy(desc(schema.attempts.id)).limit(limit).all();
    return rows.map((r): AttemptRow => ({ ...r, id: String(r.id), quizId: String(r.quizId), at: r.at.getTime() }));
  },

  async deleteAttempt(id) {
    db.delete(schema.attempts).where(eq(schema.attempts.id, num(id))).run();
  },

  async listUsers() {
    return db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        email: schema.users.email,
        role: schema.users.role,
        createdAt: schema.users.createdAt,
        attempts: sql<number>`(select count(*) from ${schema.attempts} where ${schema.attempts.userId} = ${schema.users.id})`,
      })
      .from(schema.users)
      .orderBy(asc(schema.users.id))
      .all()
      .map((u): UserRow => ({ ...u, id: String(u.id), kind: "user", adminId: null, createdAt: u.createdAt.getTime() }));
  },

  async setRole(user, role, me) {
    if (user.id === me.id && role !== "admin") return { ok: false, error: "Ne možete sebi ukloniti administratorska prava." };
    db.update(schema.users).set({ role }).where(eq(schema.users.id, num(user.id))).run();
    return { ok: true };
  },

  async deleteUser(user, me) {
    if (user.id === me.id) return { ok: false, error: "Ne možete obrisati vlastiti račun." };
    db.delete(schema.users).where(eq(schema.users.id, num(user.id))).run();
    return { ok: true };
  },
};
