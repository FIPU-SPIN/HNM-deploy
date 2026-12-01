import type { Question, QuizInput } from "@/lib/quiz/schema";
import type { Answers } from "@/lib/quiz/scoring";

export type Role = "user" | "admin";
export type SessionUser = { id: string; email: string; name: string; role: Role };

export type QuizRecord = {
  id: string;
  slug: string;
  title: string;
  description: string;
  image: string | null;
  lessonPath: string | null;
  published: boolean;
  requiresLogin: boolean;
  instantFeedback: boolean;
  position: number;
  questions: Question[];
  updatedAt: number;
};

export type AdminQuizRow = QuizRecord & { attempts: number; avg: number | null };

export type AttemptRow = {
  id: string;
  quizId: string;
  quiz: string;
  slug: string;
  score: number;
  max: number;
  at: number;
  user: string | null;
  email: string | null;
};

/** `kind`/`adminId` only matter for the Express backend, where admins are a separate collection. */
export type UserRow = {
  id: string;
  kind: "user" | "admin";
  adminId: string | null;
  name: string;
  email: string;
  role: Role;
  createdAt: number;
  attempts: number;
};

export type Stats = { quizzes: number; published: number; attempts: number; users: number };
export type Result<T = unknown> = ({ ok: true } & T) | { ok: false; error: string; issues?: string[] };

/**
 * Everything the app needs from storage. Two implementations:
 * - local:   SQLite via Drizzle (src/db)
 * - express: the original Express + MongoDB backend, /api/v2 (HNM-deploy/backend/v2)
 */
export interface Backend {
  readonly name: "local" | "express";

  // auth – `token` is what the session cookie stores
  login(email: string, password: string): Promise<Result<{ token: string }>>;
  register(name: string, email: string, password: string): Promise<Result<{ token: string }>>;
  me(token: string): Promise<SessionUser | null>;

  // public
  listPublished(lessonPath?: string): Promise<QuizRecord[]>;
  getQuizBySlug(slug: string): Promise<QuizRecord | null>;
  submitAttempt(quizId: string, answers: Answers): Promise<Result<{ score: number; max: number }>>;

  // admin
  stats(): Promise<Stats>;
  listQuizzes(): Promise<AdminQuizRow[]>;
  getQuiz(id: string): Promise<QuizRecord | null>;
  createQuiz(input: QuizInput): Promise<Result<{ id: string }>>;
  saveQuiz(id: string, input: QuizInput): Promise<Result>;
  setPublished(id: string, published: boolean): Promise<void>;
  duplicateQuiz(id: string): Promise<void>;
  deleteQuiz(id: string): Promise<void>;
  moveQuiz(id: string, direction: -1 | 1): Promise<void>;
  listAttempts(quizId?: string, limit?: number): Promise<AttemptRow[]>;
  deleteAttempt(id: string): Promise<void>;
  listUsers(): Promise<UserRow[]>;
  setRole(user: UserRow, role: Role, me: SessionUser): Promise<Result>;
  deleteUser(user: UserRow, me: SessionUser): Promise<Result>;
  /** Audio files the backend serves itself (Express only). */
  listMedia?(): Promise<{ name: string; size: number }[]>;
}
