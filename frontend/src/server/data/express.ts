import "server-only";
import { cookies } from "next/headers";
import type { Answers } from "@/lib/quiz/scoring";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import type { AdminQuizRow, AttemptRow, Backend, QuizRecord, Result, SessionUser, Stats, UserRow } from "./types";

/*
 * Driver for the original Express + MongoDB backend (HNM-deploy/backend), using
 * its /api/v2 routes. The session cookie holds the backend's JWT, which is sent
 * as a bearer token on every call.
 */

const BASE = (process.env.BACKEND_URL ?? "http://127.0.0.1:5000").replace(/\/$/, "");

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public issues?: string[],
  ) {
    super(message);
  }
}

async function token() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

async function api<T>(path: string, init: { method?: string; body?: unknown; auth?: string | null } = {}): Promise<T> {
  const auth = init.auth === undefined ? await token() : init.auth;
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/v2${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
  } catch (err) {
    // Only network failures; Next.js control-flow errors (dynamic rendering, redirects) must pass through.
    if (!(err instanceof TypeError)) throw err;
    console.error(`[backend] ${BASE} nije dostupan:`, err);
    throw new ApiError(503, "Poslužitelj trenutačno nije dostupan.");
  }
  const data = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Greška poslužitelja (${res.status}).`, data?.issues);
  return data as T;
}

async function result<T extends object>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...(await fn()) };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, error: e.message, issues: e.issues };
    throw e;
  }
}

type ApiQuiz = Omit<QuizRecord, "updatedAt"> & { updatedAt: string };
const toRecord = (q: ApiQuiz): QuizRecord => ({ ...q, updatedAt: new Date(q.updatedAt).getTime() });

export const expressBackend: Backend = {
  name: "express",

  login: (email, password) => result(() => api<{ token: string }>("/auth/login", { method: "POST", body: { email, password }, auth: null })),
  register: (name, email, password) => result(() => api<{ token: string }>("/auth/register", { method: "POST", body: { name, email, password }, auth: null })),

  async me(tok) {
    try {
      const me = await api<SessionUser & { kind: string }>("/auth/me", { auth: tok });
      return { id: me.id, email: me.email, name: me.name, role: me.role };
    } catch (e) {
      // invalid token, or backend unreachable: treat as signed out instead of breaking every page
      if (e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 503)) return null;
      throw e;
    }
  },

  async listPublished(lessonPath) {
    const q = lessonPath === undefined ? "" : `?lessonPath=${encodeURIComponent(lessonPath)}`;
    return (await api<ApiQuiz[]>(`/quizzes${q}`, { auth: null })).map(toRecord);
  },

  async getQuizBySlug(slug) {
    try {
      return toRecord(await api<ApiQuiz>(`/quizzes/${encodeURIComponent(slug)}`));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  submitAttempt: (quizId, answers: Answers) =>
    result(() => api<{ score: number; max: number }>(`/quizzes/${quizId}/attempts`, { method: "POST", body: { answers } })),

  stats: () => api<Stats>("/admin/stats"),

  async listQuizzes() {
    return (await api<(ApiQuiz & { attempts: number; avg: number | null })[]>("/admin/quizzes")).map(
      (q): AdminQuizRow => ({ ...toRecord(q), attempts: q.attempts, avg: q.avg }),
    );
  },

  async getQuiz(id) {
    try {
      return toRecord(await api<ApiQuiz>(`/admin/quizzes/${id}`));
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  createQuiz: (input) => result(async () => ({ id: (await api<ApiQuiz>("/admin/quizzes", { method: "POST", body: input })).id })),
  saveQuiz: (id, input) => result(async () => (await api(`/admin/quizzes/${id}`, { method: "PUT", body: input }), {})),

  async setPublished(id, published) {
    await api(`/admin/quizzes/${id}/published`, { method: "PATCH", body: { published } });
  },
  async duplicateQuiz(id) {
    await api(`/admin/quizzes/${id}/duplicate`, { method: "POST" });
  },
  async deleteQuiz(id) {
    await api(`/admin/quizzes/${id}`, { method: "DELETE" });
  },
  async moveQuiz(id, direction) {
    await api(`/admin/quizzes/${id}/move`, { method: "POST", body: { direction } });
  },

  async listAttempts(quizId, limit = 500) {
    const qs = new URLSearchParams({ limit: String(limit), ...(quizId ? { quiz: quizId } : {}) });
    return (await api<(Omit<AttemptRow, "at"> & { at: string })[]>(`/admin/attempts?${qs}`)).map((a) => ({ ...a, at: new Date(a.at).getTime() }));
  },
  async deleteAttempt(id) {
    await api(`/admin/attempts/${id}`, { method: "DELETE" });
  },

  async listUsers() {
    return (await api<(Omit<UserRow, "createdAt"> & { createdAt: string })[]>("/admin/users")).map((u) => ({ ...u, createdAt: new Date(u.createdAt).getTime() }));
  },

  setRole: (user, role, me) =>
    result(async () => {
      if (role === "admin") {
        if (user.kind !== "user") return {};
        await api(`/admin/users/${user.id}/promote`, { method: "POST" });
      } else {
        if (!user.adminId) return {};
        if (user.adminId === me.id) throw new ApiError(400, "Ne možete sebi ukloniti administratorska prava.");
        await api(`/admin/admins/${user.adminId}`, { method: "DELETE" });
      }
      return {};
    }),

  listMedia: () => api<{ name: string; size: number }[]>("/admin/media"),

  deleteUser: (user, me) =>
    result(async () => {
      if (user.id === me.id || user.adminId === me.id) throw new ApiError(400, "Ne možete obrisati vlastiti račun.");
      if (user.kind === "admin") await api(`/admin/admins/${user.id}`, { method: "DELETE" });
      else await api(`/admin/users/${user.id}`, { method: "DELETE" });
      return {};
    }),
};
