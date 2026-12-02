"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/auth";
import { NO_PAGE, QUIZ_PAGES } from "@/lib/nav";
import { emptyQuestion, quizInputSchema, type QuizInput } from "@/lib/quiz/schema";
import { backend, type Role, type UserRow } from "./data";

export type SaveResult = { ok: true; savedAt: number } | { ok: false; error: string; issues?: { path: string; message: string }[] };

function refresh() {
  revalidatePath("/", "layout");
}

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/đ/g, "d")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "kviz"
  );
}

const isQuizPage = (path: string) => path === "" || QUIZ_PAGES.some((p) => p.href === path);

/** Checks the editor payload; the same rules apply to both backends. */
function validate(input: QuizInput): { ok: true; data: QuizInput } | { ok: false; error: string; issues?: { path: string; message: string }[] } {
  const parsed = quizInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Kviz sadrži greške – provjerite označena polja.",
      issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    };
  }
  const data = parsed.data;
  if (!isQuizPage(data.lessonPath)) return { ok: false, error: "Odabrana stranica ne podržava kvizove." };
  const ids = data.questions.map((q) => q.id);
  if (new Set(ids).size !== ids.length) return { ok: false, error: "Dva pitanja imaju isti ID." };
  for (const [qi, q] of data.questions.entries()) {
    if (q.type === "single" || q.type === "multi") {
      if (new Set(q.options).size !== q.options.length) return { ok: false, error: `Pitanje ${qi + 1}: opcije se ne smiju ponavljati.` };
      const keys = q.type === "single" ? (q.correct ? [q.correct] : []) : q.correct;
      if (keys.some((k) => !q.options.includes(k))) return { ok: false, error: `Pitanje ${qi + 1}: točan odgovor nije među opcijama.` };
    }
  }
  return { ok: true, data };
}

/** Creates a draft quiz attached to the chosen page and opens it in the editor. */
export async function createQuizAction(formData: FormData) {
  await assertAdmin();
  const title = String(formData.get("title") ?? "").trim().slice(0, 160) || "Novi kviz";
  const page = String(formData.get("lessonPath") ?? "");
  const lessonPath = page === NO_PAGE || !isQuizPage(page) ? "" : page;
  const res = await (await backend()).createQuiz({
    slug: slugify(title),
    title,
    description: "",
    image: "",
    lessonPath,
    published: false,
    requiresLogin: true,
    instantFeedback: true,
    questions: [{ ...emptyQuestion("intro"), title, prompt: "Kratak uvod u kviz." }],
  });
  if (!res.ok) throw new Error(res.error);
  refresh();
  redirect(`/admin/kvizovi/${res.id}`);
}

export async function saveQuizAction(id: string, input: QuizInput): Promise<SaveResult> {
  await assertAdmin();
  const v = validate(input);
  if (!v.ok) return v;
  const res = await (await backend()).saveQuiz(id, v.data);
  if (!res.ok) return { ok: false, error: res.error, issues: res.issues?.map((m) => ({ path: "", message: m })) };
  refresh();
  return { ok: true, savedAt: Date.now() };
}

export async function togglePublishedAction(id: string, published: boolean) {
  await assertAdmin();
  await (await backend()).setPublished(id, published);
  refresh();
}

export async function duplicateQuizAction(id: string) {
  await assertAdmin();
  await (await backend()).duplicateQuiz(id);
  refresh();
}

export async function deleteQuizAction(id: string) {
  await assertAdmin();
  await (await backend()).deleteQuiz(id);
  refresh();
}

export async function moveQuizAction(id: string, direction: -1 | 1) {
  await assertAdmin();
  await (await backend()).moveQuiz(id, direction === -1 ? -1 : 1);
  refresh();
}

export async function importQuizAction(json: string) {
  await assertAdmin();
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false as const, error: "Datoteka nije ispravan JSON." };
  }
  const v = validate(raw as QuizInput);
  if (!v.ok) return { ok: false as const, error: `Neispravan format kviza: ${v.issues?.[0] ? `${v.issues[0].path} – ${v.issues[0].message}` : v.error}` };
  const res = await (await backend()).createQuiz({ ...v.data, published: false });
  if (!res.ok) return { ok: false as const, error: res.error };
  refresh();
  return { ok: true as const, id: res.id };
}

/* ---------------------------- users ---------------------------- */

async function findUser(id: string): Promise<UserRow | undefined> {
  return (await (await backend()).listUsers()).find((u) => u.id === id);
}

export async function setUserRoleAction(userId: string, role: Role) {
  const me = await assertAdmin();
  if (role !== "admin" && role !== "user") return { error: "Nepoznata uloga." };
  const user = await findUser(userId);
  if (!user) return { error: "Korisnik ne postoji." };
  const res = await (await backend()).setRole(user, role, me);
  revalidatePath("/admin/korisnici");
  return res.ok ? {} : { error: res.error };
}

export async function deleteUserAction(userId: string) {
  const me = await assertAdmin();
  const user = await findUser(userId);
  if (!user) return { error: "Korisnik ne postoji." };
  const res = await (await backend()).deleteUser(user, me);
  revalidatePath("/admin/korisnici");
  return res.ok ? {} : { error: res.error };
}

export async function deleteAttemptAction(attemptId: string) {
  await assertAdmin();
  await (await backend()).deleteAttempt(attemptId);
  revalidatePath("/admin/rezultati");
}
