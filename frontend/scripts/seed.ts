/**
 * Creates/migrates the SQLite database, imports the original quizzes
 * (only those whose slug does not exist yet) and ensures an admin account.
 *
 *   npm run db:seed
 *
 * Admin credentials come from ADMIN_EMAIL / ADMIN_PASSWORD (see .env.example).
 */
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import * as schema from "../src/db/schema";
import { quizInputSchema } from "../src/lib/quiz/schema";

process.loadEnvFile?.(".env.local");

const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "hnm.db");
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const sqlite = new Database(DB_PATH);
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });
migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });

type SeedQuiz = { position: number } & Record<string, unknown>;
const seed: SeedQuiz[] = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "src/db/seed/quizzes.json"), "utf8"),
);

let created = 0;
for (const raw of seed) {
  const q = quizInputSchema.parse(raw);
  const exists = db.select().from(schema.quizzes).where(eq(schema.quizzes.slug, q.slug)).get();
  if (exists) continue;
  db.insert(schema.quizzes)
    .values({ ...q, image: q.image || null, lessonPath: q.lessonPath || null, position: raw.position })
    .run();
  created++;
}
console.log(`Quizzes: ${created} imported, ${seed.length - created} already present.`);

const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
const password = process.env.ADMIN_PASSWORD;
if (email && password) {
  const existing = db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  if (!existing) {
    db.insert(schema.users)
      .values({ email, name: "Administrator", passwordHash: bcrypt.hashSync(password, 12), role: "admin" })
      .run();
    console.log(`Admin account created: ${email}`);
  } else if (existing.role !== "admin") {
    db.update(schema.users).set({ role: "admin" }).where(eq(schema.users.id, existing.id)).run();
    console.log(`Promoted ${email} to admin.`);
  } else {
    console.log(`Admin ${email} already exists.`);
  }
} else {
  console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set – skipped admin creation.");
}
