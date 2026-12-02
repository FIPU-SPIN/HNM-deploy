import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { Question } from "@/lib/quiz/schema";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const quizzes = sqliteTable("quizzes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  image: text("image"),
  /** Lesson page path the quiz is attached to, e.g. "/stosveznam/Inventar". */
  lessonPath: text("lesson_path"),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
  requiresLogin: integer("requires_login", { mode: "boolean" })
    .notNull()
    .default(true),
  /** When true, the learner sees feedback after every question. */
  instantFeedback: integer("instant_feedback", { mode: "boolean" })
    .notNull()
    .default(true),
  position: integer("position").notNull().default(0),
  questions: text("questions", { mode: "json" })
    .$type<Question[]>()
    .notNull()
    .default(sql`'[]'`),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export const attempts = sqliteTable("attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  quizId: integer("quiz_id")
    .notNull()
    .references(() => quizzes.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  answers: text("answers", { mode: "json" })
    .$type<Record<string, unknown>>()
    .notNull(),
  score: integer("score").notNull(),
  maxScore: integer("max_score").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

export type User = typeof users.$inferSelect;
export type Quiz = typeof quizzes.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
